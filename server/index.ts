import { join } from 'node:path';
import { recordUserLogin } from './activity-store.js';
import { parseAdminEmails } from './admin.js';
import { createApp } from './app.js';
import {
  createAuth,
  resolveRequireEmailVerification,
  resolveSocialProvidersFromEnv
} from './auth.js';
import { createPool } from './db.js';
import {
  createResetPasswordSender,
  createVerificationEmailSender
} from './email.js';
import { loadEnv } from './env.js';
import { startPeptideReminderWorker } from './peptide-schedules.js';
import { findProjectRoot } from './paths.js';

const LOCAL_DEV_SECRET = 'muscle-house-pro-local-dev-secret-do-not-use-in-prod';

function resolveAuthSecret(isProd: boolean): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (isProd) {
    if (!secret || secret.length < 32) {
      throw new Error(
        'BETTER_AUTH_SECRET must be configured with at least 32 characters in production.'
      );
    }
    return secret;
  }

  if (secret && secret.length >= 32) {
    return secret;
  }

  if (secret && secret.length < 32) {
    console.warn(
      '[server] BETTER_AUTH_SECRET is shorter than 32 characters; using local dev fallback secret.'
    );
  } else {
    console.warn(
      '[server] BETTER_AUTH_SECRET is not set; using local dev fallback secret.'
    );
  }

  return LOCAL_DEV_SECRET;
}

function resolvePort(): number {
  const rawPort = process.env.API_PORT || process.env.PORT || '3000';
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid port value: ${rawPort}`);
  }
  return port;
}

function resolveTrustedOrigins(baseURL: string, port: number, isProd: boolean): string[] {
  const origins = new Set<string>([baseURL.replace(/\/+$/, '')]);
  const extra = process.env.TRUSTED_ORIGINS;
  if (extra) {
    for (const candidate of extra.split(',')) {
      const normalized = candidate.trim().replace(/\/+$/, '');
      if (normalized) origins.add(normalized);
    }
  }
  if (!isProd) {
    origins.add('http://127.0.0.1:5173');
    origins.add('http://localhost:5173');
    origins.add(`http://127.0.0.1:${port}`);
    origins.add(`http://localhost:${port}`);
  }
  return Array.from(origins);
}

loadEnv();

const isProd = process.env.NODE_ENV === 'production';
const port = resolvePort();
const host = process.env.HOST?.trim() || (isProd ? '0.0.0.0' : '127.0.0.1');
const baseURL = (
  process.env.APP_URL?.trim() ||
  process.env.BETTER_AUTH_URL?.trim() ||
  process.env.RENDER_EXTERNAL_URL?.trim() ||
  `http://127.0.0.1:${port}`
).replace(/\/+$/, '');
const secret = resolveAuthSecret(isProd);
const trustedOrigins = resolveTrustedOrigins(baseURL, port, isProd);
const { config: socialProviders, enabled: enabledSocialProviders } =
  resolveSocialProvidersFromEnv();

const pool = createPool();
const adminEmails = parseAdminEmails(process.env.ADMIN_EMAILS);
const requireEmailVerification = resolveRequireEmailVerification();

const auth = createAuth({
  pool,
  baseURL,
  secret,
  trustedOrigins,
  sendResetPassword: createResetPasswordSender(),
  sendVerificationEmail: createVerificationEmailSender(),
  requireEmailVerification,
  socialProviders,
  onUserCreated: userId => recordUserLogin(pool, userId),
  onSessionCreated: userId => recordUserLogin(pool, userId)
});

const distDir = join(findProjectRoot(), 'dist');
const app = createApp({
  pool,
  auth,
  distDir,
  trustedOrigins,
  enabledSocialProviders,
  adminEmails,
  isProd
});

const enabledSocialList = Object.entries(enabledSocialProviders)
  .filter(([, isEnabled]) => isEnabled)
  .map(([provider]) => provider);

const stopReminderWorker = startPeptideReminderWorker(pool);
const server = app.listen(port, host, () => {
  console.log(
    `[server] Listening on http://${host}:${port} (baseURL=${baseURL}, social=${
      enabledSocialList.length > 0 ? enabledSocialList.join(',') : 'none'
    }, emailVerification=${requireEmailVerification ? 'required' : 'optional'}, db=postgresql)`
  );
});

server.on('error', error => {
  console.error('[server] Failed to bind HTTP server:', error);
  void pool.end().finally(() => {
    process.exit(1);
  });
});

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] Received ${signal}, shutting down cleanly...`);
  await new Promise<void>(resolve => {
    server.close(() => resolve());
  });
  await stopReminderWorker();
  await pool.end();
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void shutdown(signal)
      .then(() => {
        process.exit(0);
      })
      .catch(error => {
        console.error('[server] Error during shutdown:', error);
        process.exit(1);
      });
  });
}
