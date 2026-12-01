import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Pool } from 'pg';
import { createPool } from './db.js';
import { loadEnv } from './env.js';
import { findProjectRoot } from './paths.js';

/**
 * Applies pending `.sql` migrations from `migrations/` inside individual transactions.
 */
export async function runMigrations(pool: Pool): Promise<string[]> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const migrationsDir = join(findProjectRoot(), 'migrations');
  const entries = await readdir(migrationsDir, { withFileTypes: true });
  const migrationFiles = entries
    .filter(entry => entry.isFile() && entry.name.endsWith('.sql'))
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const appliedResult = await pool.query<{ id: string }>('SELECT id FROM schema_migrations');
  const appliedIds = new Set(appliedResult.rows.map(row => row.id));
  const newlyApplied: string[] = [];

  for (const filename of migrationFiles) {
    if (appliedIds.has(filename)) continue;

    const sql = await readFile(join(migrationsDir, filename), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [filename]);
      await client.query('COMMIT');
      newlyApplied.push(filename);
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Ignore rollback failure so the original migration error propagates.
      }
      throw error;
    } finally {
      client.release();
    }
  }

  return newlyApplied;
}

async function main(): Promise<void> {
  loadEnv();
  const pool = createPool();
  try {
    const applied = await runMigrations(pool);
    if (applied.length === 0) {
      console.log('[migrate] Database is up to date; no pending migrations.');
    } else {
      console.log(`[migrate] Applied ${applied.length} migration(s): ${applied.join(', ')}`);
    }
  } finally {
    await pool.end();
  }
}

const isDirectExecution =
  process.argv[1] !== undefined &&
  resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);

if (isDirectExecution) {
  main().catch(error => {
    console.error('[migrate] Failed:', error);
    process.exitCode = 1;
  });
}
