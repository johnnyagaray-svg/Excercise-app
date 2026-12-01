import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseLegacyProgressFile } from '../progress.js';
import { createPool } from '../server/db.js';
import { loadEnv } from '../server/env.js';
import { findProjectRoot } from '../server/paths.js';
import { importProgressOnce } from '../server/progress-store.js';

type CliOptions = {
  email: string;
  filePath: string;
  targetWeight?: number;
  heightCm?: number;
  dryRun: boolean;
};

type UserRow = {
  id: string;
  email: string;
  name: string;
};

function usage(): string {
  return [
    'Usage: tsx scripts/import-local-progress.ts --email <email> [options]',
    '',
    'Options:',
    '  --email <email>          Target user email (required; must already exist)',
    '  --file <path>            Path to local progress JSON (default: .data/progress.json)',
    '  --target-weight <kg>     Optional target weight in kg (0.1 - 700)',
    '  --height-cm <cm>         Optional height in cm (50 - 300)',
    '  --dry-run                Validate and preview without writing to PostgreSQL',
    '  -h, --help               Show this help message'
  ].join('\n');
}

function takeValue(argv: readonly string[], index: number, flag: string): [string, number] {
  const eqIndex = argv[index].indexOf('=');
  if (eqIndex !== -1) {
    const inlineValue = argv[index].slice(eqIndex + 1);
    if (!inlineValue) {
      throw new Error(`Missing value for ${flag}`);
    }
    return [inlineValue, index];
  }
  const next = argv[index + 1];
  if (!next || next.startsWith('--')) {
    throw new Error(`Missing value for ${flag}`);
  }
  return [next, index + 1];
}

function parseFiniteNumber(raw: string, flag: string): number {
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid numeric value for ${flag}: ${raw}`);
  }
  return value;
}

function parseCliArgs(argv: readonly string[]): CliOptions {
  let email: string | undefined;
  let filePath = join(findProjectRoot(), '.data', 'progress.json');
  let targetWeight: number | undefined;
  let heightCm: number | undefined;
  let dryRun = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      console.log(usage());
      process.exit(0);
    }
    if (arg === '--dry-run') {
      dryRun = true;
      continue;
    }

    const flagName = arg.includes('=') ? arg.slice(0, arg.indexOf('=')) : arg;
    if (flagName === '--email') {
      const [val, nextIndex] = takeValue(argv, i, '--email');
      email = val.trim();
      i = nextIndex;
    } else if (flagName === '--file') {
      const [val, nextIndex] = takeValue(argv, i, '--file');
      filePath = resolve(val);
      i = nextIndex;
    } else if (flagName === '--target-weight') {
      const [val, nextIndex] = takeValue(argv, i, '--target-weight');
      targetWeight = parseFiniteNumber(val, '--target-weight');
      i = nextIndex;
    } else if (flagName === '--height-cm') {
      const [val, nextIndex] = takeValue(argv, i, '--height-cm');
      heightCm = parseFiniteNumber(val, '--height-cm');
      i = nextIndex;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!email) {
    throw new Error('Missing required --email <email> argument.');
  }

  return { email, filePath, targetWeight, heightCm, dryRun };
}

async function main(): Promise<void> {
  loadEnv();

  let options: CliOptions;
  try {
    options = parseCliArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`[import] ${(error as Error).message}`);
    console.error('');
    console.error(usage());
    process.exitCode = 1;
    return;
  }

  let rawText: string;
  try {
    rawText = await readFile(options.filePath, 'utf8');
  } catch (error) {
    console.error(
      `[import] Could not read progress file at ${options.filePath}: ${(error as Error).message}`
    );
    process.exitCode = 1;
    return;
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText);
  } catch (error) {
    console.error(
      `[import] Invalid JSON in ${options.filePath}: ${(error as Error).message}`
    );
    process.exitCode = 1;
    return;
  }

  const converted = parseLegacyProgressFile(rawJson, {
    ...(options.targetWeight !== undefined ? { targetWeight: options.targetWeight } : {}),
    ...(options.heightCm !== undefined ? { heightCm: options.heightCm } : {})
  });
  if (!converted) {
    console.error(
      `[import] Progress data in ${options.filePath} did not pass Muscle House Pro schema validation.`
    );
    process.exitCode = 1;
    return;
  }

  const pool = createPool();
  try {
    const userResult = await pool.query<UserRow>(
      'SELECT id, email, name FROM "user" WHERE lower(email) = lower($1)',
      [options.email]
    );
    if (userResult.rows.length === 0) {
      console.error(
        `[import] No user found with email "${options.email}". Sign up in the app first before importing.`
      );
      process.exitCode = 1;
      return;
    }
    if (userResult.rows.length > 1) {
      console.error(`[import] Multiple user records matched "${options.email}"; aborting.`);
      process.exitCode = 1;
      return;
    }

    const user = userResult.rows[0];
    console.log(
      `[import] Summary for ${user.email} (${user.name}, id=${user.id}) from ${options.filePath}:`
    );
    console.log(
      `  completedWorkouts=${converted.completedWorkouts.length}, setLogs=${Object.keys(converted.setLogs).length}, exerciseOverrides=${Object.keys(converted.exerciseOverrides).length}, loggedMeals=${converted.loggedMeals.length}, weightLogs=${converted.weightLogs.length}`
    );
    console.log(
      `  profile=${JSON.stringify(converted.profile)}, measurements=${JSON.stringify(converted.measurements)}, fasting=${converted.fastingActive ? `${converted.fastingHours}h` : 'inactive'}`
    );

    if (options.dryRun) {
      console.log('[import] Dry run complete; no database changes written.');
      return;
    }

    const outcome = await importProgressOnce(pool, user.id, converted);
    if (!outcome.imported) {
      console.error(
        `[import] Refused to import (${outcome.reason}): user ${user.email} already has progress saved in PostgreSQL. No existing data was overwritten.`
      );
      process.exitCode = 1;
      return;
    }

    console.log(
      `[import] Successfully imported progress for ${user.email} at revision ${outcome.revision}.`
    );
  } finally {
    await pool.end();
  }
}

main().catch(error => {
  console.error('[import] Failed:', error);
  process.exitCode = 1;
});
