import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Walks up from `startDir` until a directory containing `package.json` is found.
 */
export function findProjectRoot(startDir = dirname(fileURLToPath(import.meta.url))): string {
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
