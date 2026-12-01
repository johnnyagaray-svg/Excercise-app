import { Pool, type PoolConfig } from 'pg';

/**
 * Creates a PostgreSQL connection pool from `connectionString` (defaults to `DATABASE_URL`).
 */
export function createPool(connectionString = process.env.DATABASE_URL): Pool {
  if (!connectionString || !connectionString.trim()) {
    throw new Error('DATABASE_URL environment variable is required to connect to PostgreSQL.');
  }

  let ssl: PoolConfig['ssl'];
  if (process.env.DATABASE_SSL === 'false') {
    ssl = false;
  } else if (
    process.env.DATABASE_SSL === 'true' ||
    /[?&]sslmode=(require|verify-ca|verify-full)/i.test(connectionString)
  ) {
    ssl = { rejectUnauthorized: false };
  }

  const pool = new Pool({
    connectionString,
    ssl
  });

  pool.on('error', error => {
    console.error('[db] Unexpected idle client error:', error);
  });

  return pool;
}

/**
 * Executes a lightweight query to verify database connectivity.
 */
export async function checkDatabaseHealth(pool: Pool): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}
