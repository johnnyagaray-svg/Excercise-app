import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { loadEnv } from '../server/env.js';
import { findProjectRoot } from '../server/paths.js';

loadEnv();

const dataDir = process.env.LOCAL_PG_DATA_DIR?.trim()
  ? resolve(process.env.LOCAL_PG_DATA_DIR.trim())
  : join(findProjectRoot(), '.data', 'pglite');

const rawPort = process.env.LOCAL_PG_PORT?.trim() || '54329';
const port = Number(rawPort);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error(`Invalid LOCAL_PG_PORT value: ${rawPort}`);
}

mkdirSync(dataDir, { recursive: true });

const db = new PGlite(dataDir);
await db.waitReady;

const server = new PGLiteSocketServer({
  db,
  host: '127.0.0.1',
  port,
  maxConnections: 20
});

await server.start();
console.log(
  `[local-pg] Listening on postgres://postgres:postgres@${server.getServerConn()}/postgres (data: ${dataDir})`
);

let stopping = false;

async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  console.log(`[local-pg] Received ${signal}, stopping...`);
  await server.stop();
  await db.close();
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void shutdown(signal)
      .then(() => {
        process.exit(0);
      })
      .catch(error => {
        console.error('[local-pg] Shutdown failed:', error);
        process.exit(1);
      });
  });
}
