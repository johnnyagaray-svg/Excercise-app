import { join } from 'node:path';
import { findProjectRoot } from './paths.js';

/**
 * Loads environment variables from `.env` without overwriting variables already set in `process.env`.
 */
export function loadEnv(envFile = join(findProjectRoot(), '.env')): void {
  try {
    process.loadEnvFile(envFile);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | null)?.code;
    if (code !== 'ENOENT') {
      throw error;
    }
  }
}
