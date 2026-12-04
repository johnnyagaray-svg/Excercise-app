import { createHash } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Google Drive can fail when npm extracts many files directly onto its mounted drive.
const appData = process.env.LOCALAPPDATA;
if (!appData) throw new Error('Use npm run dev on this platform.');

const workspace = fileURLToPath(new URL('.', import.meta.url));
const runtime = join(appData, 'MuscleHousePro', 'app-exercise');
const vite = join(runtime, 'node_modules', 'vite', 'bin', 'vite.js');
const devEntry = join(runtime, 'scripts', 'dev.mjs');
const lockHashFile = join(runtime, '.deps-lock.sha256');
const criticalEntrypoints = [
  vite,
  join(runtime, 'node_modules', 'tsx', 'dist', 'cli.mjs'),
  join(runtime, 'node_modules', 'better-auth', 'package.json'),
  join(runtime, 'node_modules', 'exceljs', 'package.json')
];

const sourceFiles = [
  'index.html',
  'main.tsx',
  'muscle_house_plan.tsx',
  'DashboardPage.tsx',
  'PeptideLibraryPage.tsx',
  'PeptideProtocolEditor.tsx',
  'PeptideProtocolDetails.tsx',
  'PeptideToolsPage.tsx',
  'AdminPanel.tsx',
  'AuthScreen.tsx',
  'auth-client.ts',
  'catalog.ts',
  'peptides-data.ts',
  'peptide-research.ts',
  'peptide-tools-content.ts',
  'peptides-descriptions-en.ts',
  'peptide-tools-logic.ts',
  'progress.ts',
  'plan-data.ts',
  'i18n.ts',
  'styles.css',
  'tsconfig.json',
  'tsconfig.server.json',
  'tsconfig.scripts.json',
  'use-progress.ts',
  'vite.config.ts'
];

const sourceDirs = ['migrations', 'server', 'scripts'];

console.info('Tip: If your repo is on a local NTFS drive, you can run `npm.cmd run dev` directly.');

mkdirSync(runtime, { recursive: true });
rmSync(join(runtime, 'progress-api.ts'), { force: true });

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readSha256(filePath) {
  try {
    return sha256(readFileSync(filePath));
  } catch {
    return null;
  }
}

function syncFile(relativePath, { ignoreErrors = true } = {}) {
  const srcPath = join(workspace, relativePath);
  const destination = join(runtime, relativePath);
  try {
    if (!existsSync(srcPath)) return false;
    const source = readFileSync(srcPath);
    if (existsSync(destination)) {
      try {
        if (statSync(destination).isDirectory()) {
          rmSync(destination, { recursive: true, force: true });
        } else if (source.equals(readFileSync(destination))) {
          return false;
        }
      } catch {
        // Re-write destination if reading or inspecting it failed transiently.
      }
    }
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, source);
    return true;
  } catch (error) {
    if (!ignoreErrors) throw error;
    console.error(`Could not sync ${relativePath}:`, error.message);
    return false;
  }
}

function syncDir(relativeDir) {
  const srcDir = join(workspace, relativeDir);
  const destDir = join(runtime, relativeDir);
  let srcEntries;
  try {
    if (!existsSync(srcDir)) return;
    srcEntries = readdirSync(srcDir, { withFileTypes: true });
  } catch (error) {
    console.error(`Could not read directory ${relativeDir}:`, error.message);
    return;
  }

  try {
    if (existsSync(destDir) && !statSync(destDir).isDirectory()) {
      rmSync(destDir, { force: true });
    }
    mkdirSync(destDir, { recursive: true });
  } catch (error) {
    console.error(`Could not prepare directory ${relativeDir}:`, error.message);
    return;
  }

  const expectedNames = new Set();
  for (const entry of srcEntries) {
    const relPath = join(relativeDir, entry.name);
    if (entry.isDirectory()) {
      expectedNames.add(entry.name);
      syncDir(relPath);
    } else if (entry.isFile()) {
      expectedNames.add(entry.name);
      syncFile(relPath);
    }
  }

  try {
    for (const destEntry of readdirSync(destDir, { withFileTypes: true })) {
      if (!expectedNames.has(destEntry.name)) {
        rmSync(join(destDir, destEntry.name), { recursive: true, force: true });
      }
    }
  } catch (error) {
    console.error(`Could not remove stale entries in ${relativeDir}:`, error.message);
  }
}

syncFile('package.json', { ignoreErrors: false });
const lockChanged = syncFile('package-lock.json', { ignoreErrors: false });
const runtimeLockPath = join(runtime, 'package-lock.json');
const currentLockHash = readSha256(runtimeLockPath);
const storedLockHash = existsSync(lockHashFile) ? readFileSync(lockHashFile, 'utf8').trim() : '';
const entrypointsReady = criticalEntrypoints.every(entry => existsSync(entry));

if (lockChanged || !currentLockHash || storedLockHash !== currentLockHash || !entrypointsReady) {
  const args = ['ci', '--no-audit', '--no-fund'];
  const npm = process.env.npm_execpath
    ? spawnSync(process.execPath, [process.env.npm_execpath, ...args], {
        cwd: runtime,
        stdio: 'inherit',
        windowsHide: true
      })
    : spawnSync('cmd.exe', ['/d', '/c', 'npm.cmd', ...args], {
        cwd: runtime,
        stdio: 'inherit',
        windowsHide: true
      });
  if (npm.status !== 0) throw npm.error ?? new Error('Dependency installation failed.');
  if (!criticalEntrypoints.every(entry => existsSync(entry))) {
    throw new Error('Dependency installation completed, but required runtime entrypoints are missing.');
  }
  if (currentLockHash) {
    writeFileSync(lockHashFile, `${currentLockHash}\n`);
  }
}

function syncSource() {
  for (const file of sourceFiles) syncFile(file);
  for (const dir of sourceDirs) syncDir(dir);
}

syncSource();

const initialWorkspaceLockHash = readSha256(join(workspace, 'package-lock.json'));
const initialSelfHash = readSha256(join(workspace, 'dev-local.mjs'));
let warnedLockChange = false;
let warnedSelfChange = false;

const entryScript = existsSync(devEntry) ? devEntry : vite;
const useIpc = entryScript === devEntry;
const child = spawn(process.execPath, [entryScript, ...process.argv.slice(2)], {
  cwd: runtime,
  stdio: useIpc ? ['inherit', 'inherit', 'inherit', 'ipc'] : 'inherit',
  windowsHide: true
});

let stopping = false;
let forceKillTimer = null;

function forceTerminateChildTree() {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === 'win32' && child.pid) {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  }
  if (child.exitCode === null && child.signalCode === null) {
    try {
      child.kill('SIGKILL');
    } catch {
      // Ignore already-terminated child errors.
    }
  }
}

const watcher = setInterval(() => {
  try {
    syncSource();

    if (!warnedLockChange && initialWorkspaceLockHash) {
      const nextLockHash = readSha256(join(workspace, 'package-lock.json'));
      if (nextLockHash && nextLockHash !== initialWorkspaceLockHash) {
        warnedLockChange = true;
        console.warn('[dev-local] package-lock.json changed while running. Restart dev-local.mjs to reinstall dependencies.');
      }
    }

    if (!warnedSelfChange && initialSelfHash) {
      const nextSelfHash = readSha256(join(workspace, 'dev-local.mjs'));
      if (nextSelfHash && nextSelfHash !== initialSelfHash) {
        warnedSelfChange = true;
        console.warn('[dev-local] dev-local.mjs changed while running. Restart dev-local.mjs to apply launcher updates.');
      }
    }
  } catch (error) {
    console.error('Could not sync the workspace:', error.message);
  }
}, 750);

child.once('exit', code => {
  clearInterval(watcher);
  if (forceKillTimer) clearTimeout(forceKillTimer);
  process.exitCode = stopping ? 0 : (code ?? 0);
});
child.once('error', error => {
  clearInterval(watcher);
  if (forceKillTimer) clearTimeout(forceKillTimer);
  console.error(error);
  process.exitCode = 1;
});

function stop(signal) {
  if (stopping) return;
  stopping = true;
  clearInterval(watcher);
  if (child.exitCode !== null || child.signalCode !== null) return;

  if (useIpc && child.connected) {
    try {
      child.send({ type: 'shutdown', signal });
    } catch {
      forceTerminateChildTree();
      return;
    }
    forceKillTimer = setTimeout(forceTerminateChildTree, 3000);
    forceKillTimer.unref();
    return;
  }

  if (process.platform === 'win32') {
    if (signal === 'SIGINT') {
      forceKillTimer = setTimeout(forceTerminateChildTree, 1500);
      forceKillTimer.unref();
    } else {
      forceTerminateChildTree();
    }
  } else {
    child.kill(signal);
    forceKillTimer = setTimeout(forceTerminateChildTree, 3000);
    forceKillTimer.unref();
  }
}

process.once('SIGINT', () => stop('SIGINT'));
process.once('SIGTERM', () => stop('SIGTERM'));
