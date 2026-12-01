import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

function findProjectRoot(startDir) {
  let currentDir = resolve(startDir);
  while (true) {
    if (existsSync(join(currentDir, 'package.json'))) {
      return currentDir;
    }
    const parentDir = dirname(currentDir);
    if (parentDir === currentDir) {
      throw new Error('Could not locate project root containing package.json');
    }
    currentDir = parentDir;
  }
}

function loadEnvFile(envPath) {
  try {
    process.loadEnvFile(envPath);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }
  }
}

function probeTcp(host, port) {
  return new Promise(resolveProbe => {
    const socket = net.connect({ host, port });
    const done = ok => {
      socket.removeAllListeners();
      socket.destroy();
      resolveProbe(ok);
    };
    socket.setTimeout(500);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function waitForLocalPg(host, port, pgChild, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (shuttingDown) {
      return false;
    }
    if (pgChild.exitCode !== null) {
      throw new Error(`local-pg exited prematurely with code ${pgChild.exitCode}`);
    }
    if (await probeTcp(host, port)) {
      return true;
    }
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for local-pg on ${host}:${port}`);
}

const rootDir = findProjectRoot(dirname(fileURLToPath(import.meta.url)));
loadEnvFile(join(rootDir, '.env'));

const tsxLoader = join(rootDir, 'node_modules', 'tsx', 'dist', 'loader.mjs');
const tsxLoaderUrl = pathToFileURL(tsxLoader).href;
const viteCli = join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');

const env = { ...process.env };
const children = new Set();
let shuttingDown = false;
let graceTimer = null;
let forceExitTimer = null;

function finishIfDone() {
  if (!shuttingDown || children.size > 0) return;
  if (graceTimer) {
    clearTimeout(graceTimer);
    graceTimer = null;
  }
  if (forceExitTimer) {
    clearTimeout(forceExitTimer);
    forceExitTimer = null;
  }
  if (process.connected) {
    process.disconnect();
  }
}

function terminateChildren(signal) {
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) {
      try {
        if (process.platform === 'win32') {
          child.kill();
        } else {
          child.kill(signal);
        }
      } catch {
        // Ignore already-terminated child errors.
      }
    }
  }
  finishIfDone();
}

function beginShutdown(signal, { graceMs = 0 } = {}) {
  if (shuttingDown) return;
  shuttingDown = true;

  if (graceMs > 0 && children.size > 0) {
    graceTimer = setTimeout(() => terminateChildren(signal), graceMs);
    graceTimer.unref();
  } else {
    terminateChildren(signal);
  }

  forceExitTimer = setTimeout(() => {
    terminateChildren('SIGKILL');
    process.exit(process.exitCode ?? 0);
  }, graceMs + 1500);
  forceExitTimer.unref();
}

function registerChild(name, child) {
  children.add(child);
  child.once('exit', (code, signal) => {
    children.delete(child);
    if (shuttingDown) {
      finishIfDone();
      return;
    }
    if (code !== 0) {
      console.error(`[dev] ${name} exited unexpectedly (code=${code}, signal=${signal}).`);
      process.exitCode = code ?? 1;
    }
    beginShutdown('SIGTERM');
  });
  child.once('error', error => {
    children.delete(child);
    if (shuttingDown) {
      finishIfDone();
      return;
    }
    console.error(`[dev] Failed to run ${name}:`, error);
    process.exitCode = 1;
    beginShutdown('SIGTERM');
  });
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    const graceMs = process.platform === 'win32' && signal === 'SIGINT' ? 1500 : 0;
    beginShutdown(signal, { graceMs });
  });
}

process.on('message', message => {
  if (message && typeof message === 'object' && message.type === 'shutdown') {
    const signal = message.signal === 'SIGINT' ? 'SIGINT' : 'SIGTERM';
    const graceMs = process.platform === 'win32' && signal === 'SIGINT' ? 1500 : 0;
    beginShutdown(signal, { graceMs });
  }
});

process.once('disconnect', () => {
  beginShutdown('SIGTERM');
});

async function main() {
  const hasDatabaseUrl = Boolean(env.DATABASE_URL?.trim());
  if (!hasDatabaseUrl) {
    const rawPgPort = env.LOCAL_PG_PORT?.trim() || '54329';
    const pgPort = Number(rawPgPort);
    if (!Number.isInteger(pgPort) || pgPort <= 0 || pgPort > 65535) {
      throw new Error(`Invalid LOCAL_PG_PORT value: ${rawPgPort}`);
    }

    const localPg = spawn(process.execPath, ['--import', tsxLoaderUrl, 'scripts/local-pg.ts'], {
      cwd: rootDir,
      env,
      stdio: 'inherit',
      windowsHide: true
    });
    registerChild('local-pg', localPg);
    const pgReady = await waitForLocalPg('127.0.0.1', pgPort, localPg);
    if (!pgReady || shuttingDown) return;

    env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${pgPort}/postgres`;
    if (!env.DATABASE_SSL) {
      env.DATABASE_SSL = 'false';
    }
  }

  if (shuttingDown) return;

  const migrateResult = spawnSync(process.execPath, ['--import', tsxLoaderUrl, 'server/migrate.ts'], {
    cwd: rootDir,
    env,
    stdio: 'inherit',
    windowsHide: true
  });
  if (shuttingDown) return;
  if (migrateResult.status !== 0) {
    process.exitCode = migrateResult.status ?? 1;
    beginShutdown('SIGTERM');
    return;
  }

  const apiPort = env.API_PORT?.trim() || env.PORT?.trim() || '3000';
  const apiOrigin = env.API_ORIGIN?.trim() || `http://127.0.0.1:${apiPort}`;
  const apiEnv = {
    ...env,
    API_PORT: apiPort,
    APP_URL: env.APP_URL?.trim() || 'http://127.0.0.1:5173'
  };
  if (!apiEnv.DATABASE_SSL && !/[?&]sslmode=/i.test(apiEnv.DATABASE_URL ?? '')) {
    apiEnv.DATABASE_SSL = 'false';
  }

  const apiChild = spawn(process.execPath, ['--import', tsxLoaderUrl, 'server/index.ts'], {
    cwd: rootDir,
    env: apiEnv,
    stdio: 'inherit',
    windowsHide: true
  });
  registerChild('api', apiChild);

  const viteChild = spawn(process.execPath, [viteCli, ...process.argv.slice(2)], {
    cwd: rootDir,
    env: {
      ...env,
      API_PORT: apiPort,
      API_ORIGIN: apiOrigin
    },
    stdio: 'inherit',
    windowsHide: true
  });
  registerChild('vite', viteChild);
}

main().catch(error => {
  if (shuttingDown) return;
  console.error('[dev] Startup failed:', error);
  process.exitCode = 1;
  beginShutdown('SIGTERM');
});
