import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { getMigrations } from 'better-auth/db/migration';
import ExcelJS from 'exceljs';
import {
  ADMIN_REPORT_TYPES,
  type AdminDatabaseSummary,
  type AdminReportExportEntry,
  type AdminReportType,
  type AdminUserSummary,
  type CustomExercise,
  type CustomMeal,
  type UserActivitySummary
} from '../catalog.js';
import { EMPTY_PEPTIDE_PROTOCOL_SECTIONS } from '../catalog.js';
import {
  DASHBOARD_TEXT,
  EXCEL_TEXT,
  EXERCISE_TRANSLATIONS_ES,
  PEPTIDES_TEXT,
  localizeMealChoice,
  localizeMealTag
} from '../i18n.js';
import { PEPTIDE_CATEGORIES, PEPTIDE_LIBRARY } from '../peptides-data.js';
import {
  BODY_AREAS,
  GUIDES,
  GUIDE_GROUPS,
  REFERENCE_STACKS
} from '../peptide-tools-content.js';
import {
  calendarFile,
  convertSolution,
  isCalendarDate,
  scheduleEvents
} from '../peptide-tools-logic.js';
import {
  BADGE_UNLOCK_XP,
  CATEGORIES,
  DAILY_COMPLETION_XP,
  EXERCISE_BANK,
  NUTRITION_PLAN,
  PROTEIN_GOAL_CONFIG,
  REWARD_BADGE_META,
  calculateBmiAnalysis,
  calculateBodyProgressSummary,
  calculateDailyCompletion,
  calculateDailyDietTargets,
  calculateDailyHydration,
  calculateDailyProtein,
  claimDailyCompletionReward,
  getEffectiveBodyWeightKg,
  getProteinGoalConfig,
  getRewardLevel,
  getSelectedMealChoice,
  type MealTag
} from '../plan-data.js';
import {
  MAX_WATER_GLASSES,
  PROTEIN_GOALS,
  emptyRewards,
  initialProgress,
  isSavedProgress,
  parseLegacyProgressFile,
  type Progress,
  type RewardState,
  type SavedProgress
} from '../progress.js';
import { recordUserLogin } from '../server/activity-store.js';
import { parseAdminEmails } from '../server/admin.js';
import { createApp } from '../server/app.js';
import {
  createAuth,
  resolveRequireEmailVerification,
  resolveSocialProvidersFromEnv
} from '../server/auth.js';
import { createPool } from '../server/db.js';
import { sanitizeCellText } from '../server/excel-export.js';
import { runMigrations } from '../server/migrate.js';
import { startPeptideReminderWorker } from '../server/peptide-schedules.js';
import { findProjectRoot } from '../server/paths.js';

type ResetCapture = {
  email: string;
  url: string;
  token: string;
};

class CookieClient {
  private readonly cookies = new Map<string, string>();
  constructor(private readonly baseURL: string) {}

  private cookieHeader(): string | undefined {
    if (this.cookies.size === 0) return undefined;
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }

  private absorbSetCookies(response: Response): void {
    const rawCookies = response.headers.getSetCookie();
    for (const line of rawCookies) {
      const pair = line.split(';')[0];
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const value = pair.slice(eqIdx + 1).trim();
      if (!value) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  async request(
    path: string,
    init: {
      method?: string;
      headers?: Record<string, string>;
      body?: string;
      includeOrigin?: boolean;
      rawHeaders?: Record<string, string>;
    } = {}
  ): Promise<Response> {
    const headers = new Headers(init.rawHeaders ?? init.headers ?? {});
    const cookie = this.cookieHeader();
    if (cookie && !headers.has('cookie')) {
      headers.set('cookie', cookie);
    }
    if (init.includeOrigin && !headers.has('origin')) {
      headers.set('origin', this.baseURL);
    }

    const response = await fetch(`${this.baseURL}${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body,
      redirect: 'manual'
    });
    this.absorbSetCookies(response);
    return response;
  }

  async json(
    path: string,
    options: {
      method?: string;
      body?: unknown;
      origin?: string | null;
      contentType?: string;
      headers?: Record<string, string>;
    } = {}
  ): Promise<{ status: number; headers: Headers; data: unknown }> {
    const headers: Record<string, string> = { ...(options.headers ?? {}) };
    if (options.contentType !== undefined) {
      headers['content-type'] = options.contentType;
    } else if (options.body !== undefined) {
      headers['content-type'] = 'application/json';
    }
    if (options.origin !== null) {
      headers.origin = options.origin ?? this.baseURL;
    }

    const response = await this.request(path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });
    const text = await response.text();
    const data = text.length > 0 ? (JSON.parse(text) as unknown) : null;
    return { status: response.status, headers: response.headers, data };
  }
}

function findForbiddenSecretKeys(
  value: unknown,
  forbiddenKeys: ReadonlySet<string>,
  path = 'root'
): string[] {
  const hits: string[] = [];
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      hits.push(...findForbiddenSecretKeys(item, forbiddenKeys, `${path}[${index}]`));
    });
    return hits;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (forbiddenKeys.has(key.toLowerCase())) {
        hits.push(`${path}.${key}`);
      }
      hits.push(...findForbiddenSecretKeys(nested, forbiddenKeys, `${path}.${key}`));
    }
  }
  return hits;
}

type CliResult = { status: number | null; stdout: string; stderr: string };

function runCliAsync(
  command: string,
  args: readonly string[],
  options: { cwd: string; env: NodeJS.ProcessEnv }
): Promise<CliResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, [...args], {
      cwd: options.cwd,
      env: options.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', chunk => {
      stdout += String(chunk);
    });
    child.stderr?.on('data', chunk => {
      stderr += String(chunk);
    });
    child.once('error', reject);
    child.once('exit', code => {
      resolve({ status: code, stdout, stderr });
    });
  });
}

async function run(): Promise<void> {
  const rootDir = findProjectRoot();
  const tmpDir = mkdtempSync(join(tmpdir(), 'muscle-house-pro-test-'));
  const distDir = join(tmpDir, 'dist');
  mkdirSync(join(distDir, 'assets'), { recursive: true });
  writeFileSync(join(distDir, 'index.html'), '<!doctype html><html><body>SPA OK</body></html>');
  writeFileSync(join(distDir, 'assets', 'bundle-test.js'), 'console.log("asset");');

  const pg = new PGlite();
  await pg.waitReady;

  const pgServer = new PGLiteSocketServer({
    db: pg,
    host: '127.0.0.1',
    port: 0,
    maxConnections: 20
  });
  await pgServer.start();

  const databaseUrl = `postgres://postgres:postgres@${pgServer.getServerConn()}/postgres`;
  const previousDatabaseSsl = process.env.DATABASE_SSL;
  process.env.DATABASE_SSL = 'false';
  const pool = createPool(databaseUrl);

  const capturedResets: ResetCapture[] = [];
  let httpServer: ReturnType<ReturnType<typeof createApp>['listen']> | undefined;

  try {
    // 1. Migrations + idempotency + clean Notion/Sheets removal + Better Auth schema alignment
    assert.equal(existsSync(join(rootDir, 'server', 'notion-sync.ts')), false);
    assert.equal(existsSync(join(rootDir, 'server', 'google-sheets-sync.ts')), false);
    assert.equal(existsSync(join(rootDir, 'scripts', 'setup-notion-databases.ts')), false);
    const pkgJson = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
    };
    assert.equal(pkgJson.scripts?.['notion:setup'], undefined);

    const firstMigrations = await runMigrations(pool);
    assert.deepEqual(firstMigrations, [
      '001_initial.sql',
      '002_meal_selections_and_protein.sql',
      '003_notion_sync_and_catalog.sql',
      '004_google_sheets_sync.sql',
      '005_internal_db_reports.sql',
      '006_activity_and_rewards.sql',
      '007_profile_sex.sql',
      '008_measurement_logs.sql',
      '009_peptide_protocols.sql',
      '010_peptide_protocol_sections.sql',
      '011_peptide_schedules.sql'
    ]);
    const secondMigrations = await runMigrations(pool);
    assert.deepEqual(secondMigrations, []);

    const constraintCheck = await pool.query<{ conname: string }>(
      `SELECT conname FROM pg_constraint WHERE conname IN ('user_progress_protein_goal_check', 'user_progress_preferred_lang_check') AND conrelid = 'user_progress'::regclass ORDER BY conname`
    );
    assert.deepEqual(
      constraintCheck.rows.map(row => row.conname),
      ['user_progress_preferred_lang_check', 'user_progress_protein_goal_check']
    );

    const catalogTablesCheck = await pool.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('admin_report_exports', 'custom_exercises', 'custom_meals', 'sheets_user_sync', 'sheets_sync_logs', 'user_activity') ORDER BY table_name`
    );
    assert.deepEqual(
      catalogTablesCheck.rows.map(row => row.table_name),
      [
        'admin_report_exports',
        'custom_exercises',
        'custom_meals',
        'sheets_sync_logs',
        'sheets_user_sync',
        'user_activity'
      ]
    );

    const sheetColCheck = await pool.query<{ table_name: string; column_name: string }>(
      `SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN ('custom_exercises', 'custom_meals') AND column_name = 'sheet_row_number' ORDER BY table_name`
    );
    assert.equal(sheetColCheck.rows.length, 2);

    const rewardsColCheck = await pool.query<{ column_name: string; data_type: string }>(
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_progress' AND column_name = 'rewards'`
    );
    assert.equal(rewardsColCheck.rows.length, 1);
    assert.equal(rewardsColCheck.rows[0].data_type, 'jsonb');

    const userActivityColsCheck = await pool.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_activity' ORDER BY column_name`
    );
    assert.deepEqual(
      userActivityColsCheck.rows.map(row => row.column_name),
      [
        'last_activity_at',
        'last_login_at',
        'login_count',
        'previous_login_at',
        'updated_at',
        'user_id'
      ]
    );

    // Direct SQL re-execution of 001..006 must remain idempotent
    for (const migrationFile of firstMigrations) {
      const sql = readFileSync(join(rootDir, 'migrations', migrationFile), 'utf8');
      await pool.query(sql);
    }

    const secret = 'test-secret-with-more-than-32-characters-12345';
    let resolvedBaseURL = 'http://127.0.0.1';

    // Temporary auth instance for schema verification before port binding
    const schemaAuth = createAuth({
      pool,
      baseURL: 'http://127.0.0.1:3000',
      secret,
      trustedOrigins: ['http://127.0.0.1:3000'],
      sendResetPassword: async () => {}
    });
    const migrationPlan = await getMigrations(schemaAuth.options);
    assert.equal(migrationPlan.toBeCreated.length, 0, 'Expected 0 missing Better Auth tables');
    assert.equal(migrationPlan.toBeAdded.length, 0, 'Expected 0 missing Better Auth columns');
    assert.equal(
      migrationPlan.toBeAddedIndexes.length,
      0,
      'Expected 0 missing Better Auth indexes'
    );
    assert.equal(migrationPlan.schemaProblems.length, 0, 'Expected 0 schema problems');
    console.log('[verify-api] 1. Migrations and Better Auth schema check passed.');

    // Launch app on ephemeral port
    let auth!: ReturnType<typeof createAuth>;
    let serverPort = 0;

    let activeApp!: ReturnType<typeof createApp>;
    httpServer = createServer((req, res) => activeApp(req, res));
    await new Promise<void>(resolve => {
      httpServer!.listen(0, '127.0.0.1', () => resolve());
    });
    serverPort = (httpServer.address() as AddressInfo).port;
    resolvedBaseURL = `http://127.0.0.1:${serverPort}`;

    auth = createAuth({
      pool,
      baseURL: resolvedBaseURL,
      secret,
      trustedOrigins: [resolvedBaseURL],
      sendResetPassword: async payload => {
        capturedResets.push({
          email: payload.user.email,
          url: payload.url,
          token: payload.token
        });
      },
      onUserCreated: userId => recordUserLogin(pool, userId),
      onSessionCreated: userId => recordUserLogin(pool, userId)
    });
    activeApp = createApp({
      pool,
      auth,
      distDir,
      trustedOrigins: [resolvedBaseURL]
    });

    // 2. Health endpoint + security headers
    const anon = new CookieClient(resolvedBaseURL);
    const healthRes = await anon.request('/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('cache-control'), 'no-store');
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(
      healthRes.headers.get('referrer-policy'),
      'strict-origin-when-cross-origin'
    );
    assert.equal(healthRes.headers.get('x-powered-by'), null);
    const healthJson = (await healthRes.json()) as {
      status: string;
      database: string;
      timestamp: string;
    };
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.database, 'ok');
    assert.ok(!Number.isNaN(Date.parse(healthJson.timestamp)));
    console.log('[verify-api] 2. Health check and security headers passed.');

    // 3. Signed-out 401 and unknown API 404
    const unauthGet = await anon.json('/api/progress');
    assert.equal(unauthGet.status, 401);
    assert.equal(unauthGet.headers.get('cache-control'), 'no-store');

    const unauthPut = await anon.json('/api/progress', {
      method: 'PUT',
      body: { revision: 0, progress: initialProgress() }
    });
    assert.equal(unauthPut.status, 401);

    const unknownApi = await anon.json('/api/does-not-exist');
    assert.equal(unknownApi.status, 404);
    assert.deepEqual(unknownApi.data, { error: 'Not found' });

    const defaultProviders = await anon.json('/api/auth-providers');
    assert.equal(defaultProviders.status, 200);
    assert.equal(defaultProviders.headers.get('cache-control'), 'no-store');
    assert.deepEqual(defaultProviders.data, {
      providers: { google: false, facebook: false, apple: false }
    });
    console.log('[verify-api] 3. Unauthenticated 401, auth-providers default, and API 404 checks passed.');

    // 4. Sign up two isolated accounts + save/reload isolation
    const userAClient = new CookieClient(resolvedBaseURL);
    const userBClient = new CookieClient(resolvedBaseURL);

    const userAEmail = 'alice@example.com';
    const userAPassword = 'AliceStrongPassword1!';
    const signUpA = await userAClient.json('/api/auth/sign-up/email', {
      method: 'POST',
      body: { name: 'Alice', email: userAEmail, password: userAPassword }
    });
    assert.equal(signUpA.status, 200);
    const userAId = (signUpA.data as { user: { id: string } }).user.id;

    const userBEmail = 'bob@example.com';
    const userBPassword = 'BobStrongPassword1!';
    const signUpB = await userBClient.json('/api/auth/sign-up/email', {
      method: 'POST',
      body: { name: 'Bob', email: userBEmail, password: userBPassword }
    });
    assert.equal(signUpB.status, 200);
    const userBId = (signUpB.data as { user: { id: string } }).user.id;
    assert.notEqual(userAId, userBId);
    const schedulePath = '/api/peptide-schedules';
    const date = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const plan = { id: crypto.randomUUID(), title: 'Private schedule', start: date, end: date, frequency: 'once', entries: [6] };
    const remindersConfig = {
      WHATSAPP_API_VERSION: 'v27.0', WHATSAPP_PHONE_NUMBER_ID: '1234567', WHATSAPP_ACCESS_TOKEN: 'local-test-token',
      WHATSAPP_REMINDER_TEMPLATE: 'test_reminder', WHATSAPP_TEMPLATE_LANGUAGE: 'en_US'
    };
    const previousReminderConfig = Object.fromEntries(Object.keys(remindersConfig).map(key => [key, process.env[key]]));
    const optedIn = { ...plan, whatsapp: { phone: '+12025550101', time: '10:30', zone: 'America/Guayaquil', consent: true } };
    const actualFetch = globalThis.fetch;
    try {
      Object.assign(process.env, remindersConfig);
      assert.equal((await new CookieClient(resolvedBaseURL).json(schedulePath)).status, 401);
      assert.equal((await userAClient.json(schedulePath, { method: 'POST', body: { legacy: [optedIn] } })).status, 204);
      assert.deepEqual((await userAClient.json(schedulePath)).data, { plans: [plan], whatsappAvailable: true,
        googleClientId: process.env.GOOGLE_CALENDAR_CLIENT_ID?.trim() || null });
      assert.deepEqual((await userBClient.json(schedulePath)).data, { plans: [], whatsappAvailable: true,
        googleClientId: process.env.GOOGLE_CALENDAR_CLIENT_ID?.trim() || null });
      assert.equal((await userBClient.json(schedulePath, { method: 'DELETE', body: { id: plan.id } })).status, 204);
      assert.equal((await userAClient.json(schedulePath, { method: 'PUT', body: optedIn })).status, 200);
      const queued = await pool.query<{ due: string }>(
        "SELECT to_char(due_at AT TIME ZONE 'UTC', 'HH24:MI') AS due FROM peptide_reminders WHERE user_id=$1 AND plan_id=$2",
        [userAId,plan.id]
      );
      assert.deepEqual(queued.rows, [{ due: '15:30' }]);
      assert.equal((await userAClient.json(schedulePath, { method: 'PUT', body: plan })).status, 200);
      assert.equal((await pool.query('SELECT 1 FROM peptide_reminders WHERE plan_id=$1', [plan.id])).rowCount, 0);
      assert.equal((await userAClient.json(schedulePath, { method: 'PUT', body: optedIn })).status, 200);
      await pool.query("UPDATE peptide_reminders SET due_at=NOW() WHERE plan_id=$1", [plan.id]);
      const messages: unknown[] = [];
      globalThis.fetch = async (input, init) => {
        if (!String(input).startsWith('https://graph.facebook.com/')) return actualFetch(input, init);
        messages.push(JSON.parse(String(init?.body)));
        return new Response('{}');
      };
      const workers = [startPeptideReminderWorker(pool), startPeptideReminderWorker(pool)];
      await Promise.all(workers.map(stop => stop()));
      assert.deepEqual(messages, [{ messaging_product: 'whatsapp', to: '12025550101', type: 'template',
        template: { name: 'test_reminder', language: { code: 'en_US' } } }]);
      assert.equal((await userAClient.json(schedulePath, { method: 'DELETE', body: { id: plan.id } })).status, 204);
      assert.equal((await pool.query('SELECT 1 FROM peptide_reminders WHERE plan_id=$1', [plan.id])).rowCount, 0);
    } finally {
      globalThis.fetch = actualFetch;
      for (const [key, value] of Object.entries(previousReminderConfig)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
    console.log('[verify-api] Peptide schedules, account isolation, opt-out, timezone and single WhatsApp dispatch passed.');


    const initialA = await userAClient.json('/api/progress');
    assert.equal(initialA.status, 200);
    assert.deepEqual(initialA.data, { revision: 0, progress: initialProgress() });

    const progressA1: Progress = {
      ...initialProgress(),
      profile: { sex: null, startingWeight: 90, targetWeight: 82, heightCm: 181 },
      completedWorkouts: ['1-1', '1-2'],
      setLogs: { '1-1-0-0': { weight: 100, reps: 8, done: true } },
      exerciseOverrides: { '1-1-0': 'Incline Dumbbell Press' },
      loggedMeals: ['1-Monday-m1'],
      mealSelections: { '1-Monday-m1': 2, '1-Monday-m3': 3 },
      proteinGoal: 'fat-loss',
      wellness: {
        date: '2026-11-30',
        waterGlasses: 6,
        habits: { sleep: true, mobility: false, creatine: true, steps: true }
      },
      fastingActive: true,
      fastingHours: 16,
      weightLogs: [{ week: 0, weight: 90 }, { week: 1, weight: 89.2 }],
      measurements: { waist: 86, chest: 105, arms: 39, thighs: 61 }
    };

    const saveA1 = await userAClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 0, progress: progressA1 }
    });
    assert.equal(saveA1.status, 200);
    assert.deepEqual(saveA1.data, { revision: 1 });

    const reloadA1 = await userAClient.json('/api/progress');
    assert.equal(reloadA1.status, 200);
    assert.ok(isSavedProgress(reloadA1.data));
    assert.deepEqual(reloadA1.data, { revision: 1, progress: progressA1 });

    // User B must still see untouched initial progress
    const readB0 = await userBClient.json('/api/progress');
    assert.equal(readB0.status, 200);
    assert.deepEqual(readB0.data, { revision: 0, progress: initialProgress() });

    const progressB1: Progress = {
      ...initialProgress(),
      profile: { sex: null, startingWeight: 72, targetWeight: 75, heightCm: 174 },
      completedWorkouts: ['2-1']
    };
    const saveB1 = await userBClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 0, progress: progressB1 }
    });
    assert.equal(saveB1.status, 200);
    assert.deepEqual(saveB1.data, { revision: 1 });
    console.log('[verify-api] 4. Multi-account isolation and persistence passed.');

    // 5. Query/body userId tamper rejection
    const tamperQueryGet = await userAClient.json(
      `/api/progress?userId=${encodeURIComponent(userBId)}`
    );
    assert.equal(tamperQueryGet.status, 200);
    assert.deepEqual(tamperQueryGet.data, { revision: 1, progress: progressA1 });

    const tamperBodyPut = await userAClient.json('/api/progress', {
      method: 'PUT',
      body: { userId: userBId, revision: 1, progress: progressA1 }
    });
    assert.equal(tamperBodyPut.status, 400);

    const progressA2: Progress = {
      ...progressA1,
      completedWorkouts: [...progressA1.completedWorkouts, '1-3']
    };
    const tamperQueryPut = await userAClient.json(
      `/api/progress?userId=${encodeURIComponent(userBId)}`,
      {
        method: 'PUT',
        body: { revision: 1, progress: progressA2 }
      }
    );
    assert.equal(tamperQueryPut.status, 200);
    assert.deepEqual(tamperQueryPut.data, { revision: 2 });

    // Verify User B remained untouched
    const verifyB = await userBClient.json('/api/progress');
    assert.equal(verifyB.status, 200);
    assert.deepEqual(verifyB.data, { revision: 1, progress: progressB1 });
    console.log('[verify-api] 5. Query/body userId tamper rejection passed.');

    // 6. Optimistic concurrency conflict (409)
    const staleRevisionPut = await userAClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 1, progress: progressA1 }
    });
    assert.equal(staleRevisionPut.status, 409);

    const staleZeroConflict = await userBClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 0, progress: progressB1 }
    });
    assert.equal(staleZeroConflict.status, 409);
    console.log('[verify-api] 6. Optimistic concurrency 409 conflict checks passed.');

    // 7. Validation (400), Content-Type (415), Origin (403), Payload limit (413), Method (405)
    const invalidProgressPut = await userAClient.json('/api/progress', {
      method: 'PUT',
      body: {
        revision: 2,
        progress: { ...progressA2, fastingHours: 30 }
      }
    });
    assert.equal(invalidProgressPut.status, 400);

    for (const invalidMealSelections of [
      { '1-Monday-m1': 4 },
      { '1-Monday-m1': -1 },
      { '1-Monday-m1': 1.5 },
      { '25-Monday-m1': 1 },
      { '1-Monday-m6': 1 },
      { '1-Funday-m1': 1 }
    ]) {
      const badMealsPut = await userAClient.json('/api/progress', {
        method: 'PUT',
        body: {
          revision: 2,
          progress: { ...progressA2, mealSelections: invalidMealSelections }
        }
      });
      assert.equal(
        badMealsPut.status,
        400,
        `Expected 400 for invalid mealSelections ${JSON.stringify(invalidMealSelections)}`
      );
    }

    const badProteinGoalPut = await userAClient.json('/api/progress', {
      method: 'PUT',
      body: {
        revision: 2,
        progress: { ...progressA2, proteinGoal: 'bulk' }
      }
    });
    assert.equal(badProteinGoalPut.status, 400);

    const malformedJsonRes = await userAClient.request('/api/progress', {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        origin: resolvedBaseURL
      },
      body: '{"revision": 2, "progress":'
    });
    assert.equal(malformedJsonRes.status, 400);

    const wrongContentType = await userAClient.request('/api/progress', {
      method: 'PUT',
      headers: {
        'content-type': 'text/plain',
        origin: resolvedBaseURL
      },
      body: JSON.stringify({ revision: 2, progress: progressA2 })
    });
    assert.equal(wrongContentType.status, 415);

    const crossOriginPut = await userAClient.json('/api/progress', {
      method: 'PUT',
      origin: 'https://evil.example',
      body: { revision: 2, progress: progressA2 }
    });
    assert.equal(crossOriginPut.status, 403);

    const oversizedString = 'x'.repeat(270 * 1024);
    const oversizedPut = await userAClient.json('/api/progress', {
      method: 'PUT',
      body: {
        revision: 2,
        progress: {
          ...progressA2,
          exerciseOverrides: { '1-1-0': oversizedString }
        }
      }
    });
    assert.equal(oversizedPut.status, 413);

    const methodNotAllowed = await userAClient.request('/api/progress', {
      method: 'POST',
      headers: { origin: resolvedBaseURL }
    });
    assert.equal(methodNotAllowed.status, 405);
    assert.equal(methodNotAllowed.headers.get('allow'), 'GET, PUT');
    console.log('[verify-api] 7. Security and input validation checks (400/415/403/413/405) passed.');

    // 8. Sign-out invalidates session
    const signOutRes = await userAClient.json('/api/auth/sign-out', {
      method: 'POST',
      body: {}
    });
    assert.equal(signOutRes.status, 200);

    const afterSignOutGet = await userAClient.json('/api/progress');
    assert.equal(afterSignOutGet.status, 401);
    console.log('[verify-api] 8. Sign-out session invalidation passed.');

    // 9. Password reset flow (captures token, revokes existing sessions, enforces new password)
    const signInAgainA = await userAClient.json('/api/auth/sign-in/email', {
      method: 'POST',
      body: { email: userAEmail, password: userAPassword }
    });
    assert.equal(signInAgainA.status, 200);

    const requestReset = await anon.json('/api/auth/request-password-reset', {
      method: 'POST',
      body: {
        email: userAEmail,
        redirectTo: `${resolvedBaseURL}/reset-password`
      }
    });
    assert.equal(requestReset.status, 200);
    assert.equal(capturedResets.length, 1);
    assert.equal(capturedResets[0].email, userAEmail);
    assert.ok(capturedResets[0].token.length > 0);

    const newAPassword = 'AliceUpdatedPassword9!';
    const resetRes = await anon.json('/api/auth/reset-password', {
      method: 'POST',
      body: {
        newPassword: newAPassword,
        token: capturedResets[0].token
      }
    });
    assert.equal(resetRes.status, 200);

    // Session created before password reset must be revoked
    const oldSessionAfterReset = await userAClient.json('/api/progress');
    assert.equal(oldSessionAfterReset.status, 401);

    const oldPasswordSignIn = await userAClient.json('/api/auth/sign-in/email', {
      method: 'POST',
      body: { email: userAEmail, password: userAPassword }
    });
    assert.equal(oldPasswordSignIn.status, 401);

    const newPasswordSignIn = await userAClient.json('/api/auth/sign-in/email', {
      method: 'POST',
      body: { email: userAEmail, password: newAPassword }
    });
    assert.equal(newPasswordSignIn.status, 200);

    const progressAfterReset = await userAClient.json('/api/progress');
    assert.equal(progressAfterReset.status, 200);
    assert.deepEqual(progressAfterReset.data, { revision: 2, progress: progressA2 });
    console.log('[verify-api] 9. Password reset + session revocation passed.');

    // 10. One-time local progress import CLI using a temp synthetic legacy JSON fixture
    const userCClient = new CookieClient(resolvedBaseURL);
    const userCEmail = 'charlie@example.com';
    const signUpC = await userCClient.json('/api/auth/sign-up/email', {
      method: 'POST',
      body: { name: 'Charlie', email: userCEmail, password: 'CharliePassword1!' }
    });
    assert.equal(signUpC.status, 200);

    const legacyFixturePath = join(tmpDir, 'legacy-progress.json');
    const legacyPayload = {
      completedWorkouts: ['1-1', '1-2'],
      setLogs: { '1-1-0-0': { weight: 65, reps: 10, done: true } },
      exerciseOverrides: { '1-1-0': 'Barbell Bench Press' },
      loggedMeals: ['1-Monday-m1'],
      wellness: {
        date: '2026-11-29',
        waterGlasses: 5,
        habits: { sleep: true, mobility: true, creatine: false, steps: true }
      },
      fastingActive: false,
      fastingHours: 14,
      weightLogs: [
        { week: 0, weight: 88.5 },
        { week: 1, weight: 87.9 }
      ],
      measurements: { waist: 85, chest: 102, arms: 38, thighs: 59 }
    };
    const rawFixtureBytes = JSON.stringify(legacyPayload, null, 2);
    writeFileSync(legacyFixturePath, rawFixtureBytes);

    const tsxCli = join(rootDir, 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const importScript = join(rootDir, 'scripts', 'import-local-progress.ts');
    const cliEnv = {
      ...process.env,
      DATABASE_URL: databaseUrl,
      DATABASE_SSL: 'false'
    };

    // Dry run must succeed and write nothing
    const dryRun = await runCliAsync(
      process.execPath,
      [
        tsxCli,
        importScript,
        '--email',
        userCEmail,
        '--file',
        legacyFixturePath,
        '--target-weight',
        '80',
        '--height-cm',
        '180',
        '--dry-run'
      ],
      { cwd: rootDir, env: cliEnv }
    );
    assert.equal(dryRun.status, 0, `Dry run failed: ${dryRun.stderr}`);

    const afterDryRun = await userCClient.json('/api/progress');
    assert.equal(afterDryRun.status, 200);
    assert.deepEqual(afterDryRun.data, { revision: 0, progress: initialProgress() });

    // Real import must succeed once
    const realImport = await runCliAsync(
      process.execPath,
      [
        tsxCli,
        importScript,
        '--email',
        userCEmail,
        '--file',
        legacyFixturePath,
        '--target-weight',
        '80',
        '--height-cm',
        '180'
      ],
      { cwd: rootDir, env: cliEnv }
    );
    assert.equal(realImport.status, 0, `Real import failed: ${realImport.stderr}`);

    const afterImport = await userCClient.json('/api/progress');
    assert.equal(afterImport.status, 200);
    const importedData = afterImport.data as SavedProgress;
    assert.equal(importedData.revision, 1);
    assert.deepEqual(importedData.progress.profile, {
      sex: null,
      startingWeight: 88.5,
      targetWeight: 80,
      heightCm: 180
    });
    assert.deepEqual(importedData.progress.completedWorkouts, ['1-1', '1-2']);
    assert.deepEqual(importedData.progress.mealSelections, {});
    assert.equal(importedData.progress.proteinGoal, 'recomp');

    // Mutate User C to revision 2 to verify second import neither overwrites nor succeeds
    const bumpC = await userCClient.json('/api/progress', {
      method: 'PUT',
      body: {
        revision: 1,
        progress: {
          ...importedData.progress,
          completedWorkouts: ['1-1', '1-2', '1-3']
        }
      }
    });
    assert.equal(bumpC.status, 200);
    assert.deepEqual(bumpC.data, { revision: 2 });

    const secondImport = await runCliAsync(
      process.execPath,
      [
        tsxCli,
        importScript,
        '--email',
        userCEmail,
        '--file',
        legacyFixturePath
      ],
      { cwd: rootDir, env: cliEnv }
    );
    assert.notEqual(secondImport.status, 0, 'Second import must fail without overwriting');

    const verifyCUnchanged = await userCClient.json('/api/progress');
    assert.equal(verifyCUnchanged.status, 200);
    assert.equal((verifyCUnchanged.data as SavedProgress).revision, 2);
    assert.deepEqual((verifyCUnchanged.data as SavedProgress).progress.completedWorkouts, [
      '1-1',
      '1-2',
      '1-3'
    ]);

    // Missing user email must fail non-zero
    const missingUserImport = await runCliAsync(
      process.execPath,
      [
        tsxCli,
        importScript,
        '--email',
        'nobody@example.com',
        '--file',
        legacyFixturePath
      ],
      { cwd: rootDir, env: cliEnv }
    );
    assert.notEqual(missingUserImport.status, 0);

    // Ensure source file remained untouched
    assert.equal(readFileSync(legacyFixturePath, 'utf8'), rawFixtureBytes);
    console.log('[verify-api] 10. One-time local progress import CLI tests passed.');

    // 11. Static assets & SPA fallback check
    const assetRes = await anon.request('/assets/bundle-test.js');
    assert.equal(assetRes.status, 200);
    assert.equal(
      assetRes.headers.get('cache-control'),
      'public, max-age=31536000, immutable'
    );

    const spaRes = await anon.request('/workouts/week-1');
    assert.equal(spaRes.status, 200);
    assert.equal(spaRes.headers.get('cache-control'), 'no-cache');
    assert.match(await spaRes.text(), /SPA OK/);

    const unknownApiWithSpa = await anon.json('/api/missing-route');
    assert.equal(unknownApiWithSpa.status, 404);
    assert.deepEqual(unknownApiWithSpa.data, { error: 'Not found' });
    console.log('[verify-api] 11. Static serving and SPA fallback checks passed.');

    // 12. Social OAuth providers (Google, Facebook, Apple) configuration & authorize URL generation
    const { config: socialProviders, enabled: enabledSocialProviders } =
      resolveSocialProvidersFromEnv({
        GOOGLE_CLIENT_ID: 'google-test-client-id',
        GOOGLE_CLIENT_SECRET: 'google-test-client-secret',
        FACEBOOK_CLIENT_ID: 'facebook-test-client-id',
        FACEBOOK_CLIENT_SECRET: 'facebook-test-client-secret',
        APPLE_CLIENT_ID: 'com.musclehouse.web',
        APPLE_CLIENT_SECRET: 'apple-test-client-secret',
        APPLE_APP_BUNDLE_IDENTIFIER: 'com.musclehouse.ios'
      });
    assert.deepEqual(enabledSocialProviders, {
      google: true,
      facebook: true,
      apple: true
    });

    let socialBaseURL = 'http://127.0.0.1';
    let socialApp!: ReturnType<typeof createApp>;
    const socialServer = createServer((req, res) => socialApp(req, res));
    try {
      await new Promise<void>(resolve => {
        socialServer.listen(0, '127.0.0.1', () => resolve());
      });
      const socialPort = (socialServer.address() as AddressInfo).port;
      socialBaseURL = `http://127.0.0.1:${socialPort}`;

      const socialAuth = createAuth({
        pool,
        baseURL: socialBaseURL,
        secret,
        trustedOrigins: [socialBaseURL],
        sendResetPassword: async () => {},
        socialProviders
      });
      const socialMigrationPlan = await getMigrations(socialAuth.options);
      assert.equal(socialMigrationPlan.toBeCreated.length, 0);
      assert.equal(socialMigrationPlan.toBeAdded.length, 0);
      assert.equal(socialMigrationPlan.toBeAddedIndexes.length, 0);

      socialApp = createApp({
        pool,
        auth: socialAuth,
        trustedOrigins: [socialBaseURL],
        enabledSocialProviders
      });

      const socialClient = new CookieClient(socialBaseURL);
      const providersRes = await socialClient.json('/api/auth-providers');
      assert.equal(providersRes.status, 200);
      assert.deepEqual(providersRes.data, {
        providers: { google: true, facebook: true, apple: true }
      });

      const expectedHosts: Record<'google' | 'facebook' | 'apple', string> = {
        google: 'accounts.google.com',
        facebook: 'www.facebook.com',
        apple: 'appleid.apple.com'
      };
      for (const provider of ['google', 'facebook', 'apple'] as const) {
        const res = await socialClient.json('/api/auth/sign-in/social', {
          method: 'POST',
          body: { provider, callbackURL: socialBaseURL }
        });
        assert.equal(res.status, 200, `${provider} social sign-in returned ${res.status}`);
        const payload = res.data as { url?: string; redirect?: boolean };
        assert.ok(typeof payload.url === 'string' && payload.url.length > 0, `Missing URL for ${provider}`);
        const parsed = new URL(payload.url);
        assert.equal(parsed.hostname, expectedHosts[provider]);
        const redirectUri = parsed.searchParams.get('redirect_uri') ?? '';
        assert.ok(
          redirectUri.includes(`/api/auth/callback/${provider}`),
          `Expected callback for ${provider}, got ${redirectUri}`
        );
      }
    } finally {
      await new Promise<void>(resolve => {
        socialServer.close(() => resolve());
      });
    }
    console.log('[verify-api] 12. Social OAuth providers (Google, Facebook, Apple) checks passed.');

    // 13. Bilingual Excel (.xlsx) export: auth, 6 sheets, user isolation, and formula neutralization
    const unauthExcel = await anon.request('/api/export/excel');
    assert.equal(unauthExcel.status, 401);
    assert.equal(unauthExcel.headers.get('cache-control'), 'no-store');

    const loadWorkbook = async (client: CookieClient, lang: 'en' | 'es') => {
      const response = await client.request(`/api/export/excel?lang=${lang}`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(
        response.headers.get('content-type'),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      const disposition = response.headers.get('content-disposition') ?? '';
      assert.match(disposition, new RegExp(`attachment; filename="muscle-house-pro-${lang}-\\d{4}-\\d{2}-\\d{2}\\.xlsx"`));
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(await response.arrayBuffer());
      return workbook;
    };

    const sheetToStrings = (sheet: ExcelJS.Worksheet): string[] => {
      const values: string[] = [];
      sheet.eachRow(row => {
        row.eachCell(cell => {
          values.push(String(cell.value ?? ''));
        });
      });
      return values;
    };

    // Alice EN export
    const aliceEnWb = await loadWorkbook(userAClient, 'en');
    const enSheets = EXCEL_TEXT.en.sheetNames;
    assert.deepEqual(
      aliceEnWb.worksheets.map(s => s.name),
      [
        enSheets.overview,
        enSheets.workouts,
        enSheets.sets,
        enSheets.nutrition,
        enSheets.weight,
        enSheets.library
      ]
    );

    const aliceEnOverview = new Map<string, unknown>();
    aliceEnWb.getWorksheet(enSheets.overview)!.eachRow((row, idx) => {
      if (idx === 1) return;
      aliceEnOverview.set(String(row.getCell(1).value), row.getCell(2).value);
    });
    const aliceExpectedProtein = calculateDailyProtein({ progress: progressA2 });
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.userName), 'Alice');
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.email), userAEmail);
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.workoutsCompleted), '3 / 96');
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.weightChange), -0.8);
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.totalLiftedVolume), 800);
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.exerciseSwapsCount), 1);
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.mealsLoggedCount), 1);
    assert.equal(
      aliceEnOverview.get(EXCEL_TEXT.en.overview.proteinGoal),
      EXCEL_TEXT.en.overview.proteinGoalLabels['fat-loss']
    );
    assert.equal(
      aliceEnOverview.get(EXCEL_TEXT.en.overview.dailyProteinTarget),
      aliceExpectedProtein.dailyProteinG
    );
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.proteinRate), 2.2);
    assert.equal(
      aliceEnOverview.get(EXCEL_TEXT.en.overview.perMealProteinTarget),
      aliceExpectedProtein.perMealProteinG
    );
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.effectiveBodyWeight), 89.2);
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.customizedMealChoicesCount), 2);
    assert.equal(aliceEnOverview.get(EXCEL_TEXT.en.overview.waist), 86);

    const aliceEnWorkouts = aliceEnWb.getWorksheet(enSheets.workouts)!;
    assert.equal(aliceEnWorkouts.rowCount, 529);
    const aliceEnFirstSlot = aliceEnWorkouts.getRow(2);
    assert.equal(aliceEnFirstSlot.getCell(6).value, 'Yes');
    assert.equal(aliceEnFirstSlot.getCell(9).value, 'Incline Dumbbell Press');
    assert.equal(aliceEnFirstSlot.getCell(10).value, 'Yes');
    assert.equal(aliceEnFirstSlot.getCell(14).value, 1);
    assert.equal(aliceEnFirstSlot.getCell(17).value, 800);

    const aliceEnSets = aliceEnWb.getWorksheet(enSheets.sets)!;
    assert.equal(aliceEnSets.rowCount, 2);
    assert.equal(aliceEnSets.getRow(2).getCell(3).value, 'Incline Dumbbell Press');
    assert.equal(aliceEnSets.getRow(2).getCell(6).value, 100);
    assert.equal(aliceEnSets.getRow(2).getCell(7).value, 8);
    assert.equal(aliceEnSets.getRow(2).getCell(10).value, 800);
    assert.equal(aliceEnSets.getRow(2).getCell(11).value, 127);

    // Every exercise in EXERCISE_BANK (136) must have distinct non-empty EN & ES names and notes
    const allBankExercises = CATEGORIES.flatMap(category => EXERCISE_BANK[category]);
    assert.equal(allBankExercises.length, 136);
    for (const exercise of allBankExercises) {
      const es = EXERCISE_TRANSLATIONS_ES[exercise.name];
      assert.ok(es, `Missing Spanish translation for exercise: ${exercise.name}`);
      assert.ok(es.name.trim().length > 0 && es.name !== exercise.name, `Expected distinct ES name for ${exercise.name}`);
      assert.ok(es.note.trim().length > 0 && es.note !== exercise.note, `Expected distinct ES note for ${exercise.name}`);
    }

    const aliceEnNutrition = aliceEnWb.getWorksheet(enSheets.nutrition)!;
    assert.equal(aliceEnNutrition.rowCount, 841);
    const aliceMonM1 = NUTRITION_PLAN[0].days[0].meals[0];
    const aliceMonM1Choice3 = getSelectedMealChoice(aliceMonM1, '1-Monday-m1', progressA2.mealSelections);
    assert.equal(aliceMonM1Choice3.choiceIndex, 2);
    const aliceEnNutritionRow2 = aliceEnNutrition.getRow(2);
    assert.equal(aliceEnNutritionRow2.getCell(9).value, 3);
    assert.equal(
      aliceEnNutritionRow2.getCell(10).value,
      aliceMonM1Choice3.tags.map(tag => localizeMealTag(tag, 'en')).join(', ')
    );
    assert.equal(aliceEnNutritionRow2.getCell(11).value, aliceMonM1Choice3.food);
    assert.equal(aliceEnNutritionRow2.getCell(12).value, aliceMonM1Choice3.kcal);
    assert.equal(aliceEnNutritionRow2.getCell(13).value, aliceMonM1Choice3.p);
    assert.equal(aliceEnNutritionRow2.getCell(14).value, aliceMonM1Choice3.c);
    assert.equal(aliceEnNutritionRow2.getCell(15).value, aliceMonM1Choice3.f);
    assert.equal(aliceEnNutritionRow2.getCell(16).value, 'Yes');
    assert.equal(
      aliceEnNutritionRow2.getCell(17).value,
      localizeMealChoice(aliceMonM1, 0, 1, 0, 'en').food
    );
    assert.equal(
      aliceEnNutritionRow2.getCell(18).value,
      localizeMealChoice(aliceMonM1, 1, 1, 0, 'en').food
    );
    assert.equal(
      aliceEnNutritionRow2.getCell(19).value,
      localizeMealChoice(aliceMonM1, 2, 1, 0, 'en').food
    );
    assert.equal(
      aliceEnNutritionRow2.getCell(20).value,
      localizeMealChoice(aliceMonM1, 3, 1, 0, 'en').food
    );

    const aliceEnWeight = aliceEnWb.getWorksheet(enSheets.weight)!;
    assert.equal(aliceEnWeight.getRow(3).getCell(3).value, 89.2);
    assert.equal(aliceEnWeight.getRow(3).getCell(4).value, -0.8);
    assert.ok(sheetToStrings(aliceEnWeight).includes('86'));

    const aliceEnLibrary = aliceEnWb.getWorksheet(enSheets.library)!;
    assert.equal(aliceEnLibrary.rowCount, 137);

    // Alice ES export
    const aliceEsWb = await loadWorkbook(userAClient, 'es');
    const esSheets = EXCEL_TEXT.es.sheetNames;
    assert.deepEqual(
      aliceEsWb.worksheets.map(s => s.name),
      [
        esSheets.overview,
        esSheets.workouts,
        esSheets.sets,
        esSheets.nutrition,
        esSheets.weight,
        esSheets.library
      ]
    );
    assert.equal(aliceEsWb.getWorksheet(esSheets.workouts)!.rowCount, 529);
    assert.equal(aliceEsWb.getWorksheet(esSheets.workouts)!.getRow(2).getCell(6).value, 'Sí');
    const aliceEsNutrition = aliceEsWb.getWorksheet(esSheets.nutrition)!;
    assert.equal(aliceEsNutrition.rowCount, 841);
    const aliceEsNutritionRow2 = aliceEsNutrition.getRow(2);
    assert.equal(aliceEsNutritionRow2.getCell(9).value, 3);
    assert.equal(
      aliceEsNutritionRow2.getCell(11).value,
      localizeMealChoice(aliceMonM1, 2, 1, 0, 'es').food
    );
    assert.equal(aliceEsNutritionRow2.getCell(16).value, 'Sí');
    assert.equal(
      aliceEsNutritionRow2.getCell(20).value,
      localizeMealChoice(aliceMonM1, 3, 1, 0, 'es').food
    );
    assert.equal(aliceEsWb.getWorksheet(esSheets.library)!.rowCount, 137);

    // Bob export isolation check (ZERO Alice data)
    const bobEnWb = await loadWorkbook(userBClient, 'en');
    const bobOverviewText = sheetToStrings(bobEnWb.getWorksheet(enSheets.overview)!);
    assert.ok(bobOverviewText.includes('Bob'));
    assert.ok(bobOverviewText.includes(userBEmail));
    assert.ok(!bobOverviewText.includes('Alice'));
    assert.ok(!bobOverviewText.includes(userAEmail));
    assert.ok(!bobOverviewText.includes('86'));

    const bobWorkoutsText = sheetToStrings(bobEnWb.getWorksheet(enSheets.workouts)!);
    assert.ok(!bobWorkoutsText.includes('Incline Dumbbell Press'));
    assert.equal(bobEnWb.getWorksheet(enSheets.workouts)!.getRow(2).getCell(6).value, 'No');
    assert.equal(bobEnWb.getWorksheet(enSheets.sets)!.rowCount, 2);
    assert.equal(
      bobEnWb.getWorksheet(enSheets.sets)!.getRow(2).getCell(1).value,
      EXCEL_TEXT.en.sets.emptyInfo
    );
    assert.equal(bobEnWb.getWorksheet(enSheets.nutrition)!.getRow(2).getCell(9).value, 1);
    assert.equal(bobEnWb.getWorksheet(enSheets.nutrition)!.getRow(2).getCell(16).value, 'No');
    assert.ok(!sheetToStrings(bobEnWb.getWorksheet(enSheets.weight)!).includes('89.2'));

    // Formula injection neutralization + numeric negative preservation
    assert.equal(sanitizeCellText('=1+1'), "'=1+1");
    assert.equal(sanitizeCellText('  +cmd|calc'), "'  +cmd|calc");
    assert.equal(sanitizeCellText('-100'), "'-100");
    assert.equal(sanitizeCellText('@SUM(A1)'), "'@SUM(A1)");
    assert.equal(sanitizeCellText('\tcmd'), "'\tcmd");
    assert.equal(sanitizeCellText('\rcmd'), "'\rcmd");
    assert.equal(sanitizeCellText('Safe text'), 'Safe text');

    const formulaClient = new CookieClient(resolvedBaseURL);
    const signUpFormula = await formulaClient.json('/api/auth/sign-up/email', {
      method: 'POST',
      body: {
        name: '=SUM(1,1)',
        email: 'formula@example.com',
        password: 'FormulaPassword1!'
      }
    });
    assert.equal(signUpFormula.status, 200);
    const formulaProgress: Progress = {
      ...initialProgress(),
      profile: { sex: null, startingWeight: 90, targetWeight: 80, heightCm: 175 },
      setLogs: { '1-1-0-1': { weight: 95, reps: 10, done: false } },
      exerciseOverrides: { '1-1-0': '+HYPERLINK("http://evil")' },
      weightLogs: [{ week: 0, weight: 90 }, { week: 1, weight: 87.5 }]
    };
    const saveFormula = await formulaClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 0, progress: formulaProgress }
    });
    assert.equal(saveFormula.status, 200);

    const formulaWb = await loadWorkbook(formulaClient, 'en');
    const formulaUserNameCell = formulaWb.getWorksheet(enSheets.overview)!.getRow(2).getCell(2);
    assert.equal(formulaUserNameCell.value, "'=SUM(1,1)");
    assert.equal(formulaUserNameCell.formula, undefined);

    const formulaOverrideCell = formulaWb.getWorksheet(enSheets.workouts)!.getRow(2).getCell(9);
    assert.equal(formulaOverrideCell.value, "'+HYPERLINK(\"http://evil\")");
    assert.equal(formulaOverrideCell.formula, undefined);

    const formulaSetsRow = formulaWb.getWorksheet(enSheets.sets)!.getRow(2);
    assert.equal(formulaSetsRow.getCell(9).value, 'No');
    assert.equal(formulaSetsRow.getCell(10).value, 0);
    assert.equal(formulaSetsRow.getCell(11).value, 0);

    const negativeWeightChangeCell = formulaWb.getWorksheet(enSheets.weight)!.getRow(3).getCell(4);
    assert.equal(negativeWeightChangeCell.value, -2.5);
    console.log('[verify-api] 13. Bilingual Excel (.xlsx) export checks passed.');

    // 14. Programmatic audit of 840-option meal catalog (6 months × 7 days × 5 meals × 4 choices)
    const validMealTags = new Set<MealTag>([
      'signature',
      'high-protein',
      'poultry',
      'beef',
      'seafood',
      'dairy-eggs',
      'plant-forward',
      'quick',
      'cheat'
    ]);
    assert.equal(NUTRITION_PLAN.length, 6);
    let totalSlots = 0;
    let totalChoices = 0;
    for (const monthData of NUTRITION_PLAN) {
      assert.equal(monthData.days.length, 7);
      monthData.days.forEach((dayData, dayIdx) => {
        assert.equal(dayData.meals.length, 5);
        for (const meal of dayData.meals) {
          totalSlots += 1;
          assert.equal(meal.choices.length, 4, `Expected 4 choices for M${monthData.month} D${dayIdx} ${meal.id}`);
          const expectedCheat = meal.id === 'm5' && (dayIdx === 2 || dayIdx === 5);
          assert.equal(Boolean(meal.isCheat), expectedCheat);

          // Choice 1 preserved verbatim
          const c0 = meal.choices[0];
          assert.equal(meal.kcal, c0.kcal);
          assert.equal(meal.p, c0.p);
          assert.equal(meal.c, c0.c);
          assert.equal(meal.f, c0.f);
          assert.equal(meal.food, c0.food);

          const enDescriptions = new Set<string>();
          const esDescriptions = new Set<string>();

          meal.choices.forEach((choice, idx) => {
            totalChoices += 1;
            assert.equal(choice.choiceIndex, idx);
            assert.equal(Boolean(choice.isCheat), expectedCheat);
            assert.ok(choice.tags.length > 0);
            for (const tag of choice.tags) {
              assert.ok(validMealTags.has(tag), `Unexpected meal tag: ${tag}`);
            }
            if (idx > 0) {
              const expectedKcal = Math.round(4 * choice.p + 4 * choice.c + 9 * choice.f);
              assert.ok(
                Math.abs(choice.kcal - expectedKcal) <= 5,
                `Macro kcal mismatch on M${monthData.month} D${dayIdx} ${meal.id} C${idx + 1}: ${choice.kcal} vs ${expectedKcal}`
              );
            }
            const enLoc = localizeMealChoice(meal, idx, monthData.month, dayIdx, 'en');
            const esLoc = localizeMealChoice(meal, idx, monthData.month, dayIdx, 'es');
            assert.ok(enLoc.food.trim().length > 0);
            assert.ok(esLoc.food.trim().length > 0);
            assert.notEqual(
              enLoc.food,
              esLoc.food,
              `Expected distinct EN/ES text on M${monthData.month} D${dayIdx} ${meal.id} C${idx + 1}`
            );
            enDescriptions.add(enLoc.food);
            esDescriptions.add(esLoc.food);
          });

          assert.equal(enDescriptions.size, 4, `Duplicate EN choices on M${monthData.month} D${dayIdx} ${meal.id}`);
          assert.equal(esDescriptions.size, 4, `Duplicate ES choices on M${monthData.month} D${dayIdx} ${meal.id}`);
        }
      });
    }
    assert.equal(totalSlots, 210);
    assert.equal(totalChoices, 840);
    console.log('[verify-api] 14. 840-option meal catalog & bilingual validation passed.');

    // 15. Evidence-based protein calculator & live weight sync unit checks
    const baselineProtein = calculateDailyProtein({ progress: initialProgress() });
    assert.equal(baselineProtein.hasWeightProfile, false);
    assert.equal(baselineProtein.referenceWeightKind, 'baseline');
    assert.equal(baselineProtein.dailyProteinG, 180);
    assert.equal(baselineProtein.perMealProteinG, 36);

    const startOnlyProgress: Progress = {
      ...initialProgress(),
      profile: { sex: null, startingWeight: 85, targetWeight: 78, heightCm: 178 }
    };
    assert.equal(getEffectiveBodyWeightKg(startOnlyProgress), 85);
    const updatedWeightProgress: Progress = {
      ...startOnlyProgress,
      weightLogs: [
        { week: 2, weight: 82 },
        { week: 0, weight: 85 },
        { week: 1, weight: 83.5 }
      ]
    };
    assert.equal(getEffectiveBodyWeightKg(updatedWeightProgress), 82);

    const expectedRates: Record<(typeof PROTEIN_GOALS)[number], number> = {
      'fat-loss': 2.2,
      recomp: 2.0,
      'muscle-gain': 1.8,
      maintenance: 1.6
    };
    for (const goal of PROTEIN_GOALS) {
      const calc = calculateDailyProtein({
        progress: { ...updatedWeightProgress, proteinGoal: goal }
      });
      assert.equal(calc.multiplierUsed, expectedRates[goal]);
      assert.equal(calc.dailyProteinG, Math.round(82 * expectedRates[goal]));
      assert.equal(calc.perMealProteinG, Math.round(calc.dailyProteinG / 5));
      const slotSum = Object.values(calc.slotProteinG).reduce((acc, g) => acc + g, 0);
      assert.equal(slotSum, calc.dailyProteinG);

      // Clamping checks
      const clampedLow = calculateDailyProtein({
        progress: updatedWeightProgress,
        goal,
        customMultiplier: 0.5
      });
      assert.equal(clampedLow.multiplierUsed, PROTEIN_GOAL_CONFIG[goal].minMultiplier);
      const clampedHigh = calculateDailyProtein({
        progress: updatedWeightProgress,
        goal,
        customMultiplier: 5.0
      });
      assert.equal(clampedHigh.multiplierUsed, PROTEIN_GOAL_CONFIG[goal].maxMultiplier);
    }

    // High BMI (>= 30) auto target adjustment on fat-loss/recomp
    const highBmiProgress: Progress = {
      ...initialProgress(),
      proteinGoal: 'fat-loss',
      profile: { sex: null, startingWeight: 110, targetWeight: 80, heightCm: 175 },
      weightLogs: [{ week: 0, weight: 110 }]
    };
    const autoAdjusted = calculateDailyProtein({ progress: highBmiProgress, weightBasis: 'auto' });
    assert.equal(autoAdjusted.isAutoTargetAdjusted, true);
    assert.equal(autoAdjusted.referenceWeightKind, 'target');
    assert.equal(autoAdjusted.referenceWeightKg, 80);
    assert.equal(autoAdjusted.dailyProteinG, Math.round(80 * 2.2));

    const currentBasisOverride = calculateDailyProtein({
      progress: highBmiProgress,
      weightBasis: 'current'
    });
    assert.equal(currentBasisOverride.isAutoTargetAdjusted, false);
    assert.equal(currentBasisOverride.referenceWeightKind, 'current');
    assert.equal(currentBasisOverride.referenceWeightKg, 110);
    assert.equal(currentBasisOverride.dailyProteinG, Math.round(110 * 2.2));

    const muscleGainAuto = calculateDailyProtein({
      progress: { ...highBmiProgress, proteinGoal: 'muscle-gain' },
      weightBasis: 'auto'
    });
    assert.equal(muscleGainAuto.isAutoTargetAdjusted, false);
    assert.equal(muscleGainAuto.referenceWeightKind, 'current');
    console.log('[verify-api] 15. Evidence-based protein calculator checks passed.');

    // 16. Admin RBAC (401/403/dev earliest-user/prod ADMIN_EMAILS) & GET /api/admin/users metrics + secret-free assertion
    const adminGetRoutes = [
      '/api/admin/me',
      '/api/admin/users',
      '/api/admin/database/summary',
      '/api/admin/reports/excel',
      '/api/admin/exercises',
      '/api/admin/meals'
    ];
    const adminMutationRoutes: Array<{ method: 'POST' | 'PATCH' | 'DELETE' | 'PUT'; path: string; body?: unknown }> = [
      { method: 'POST', path: '/api/admin/exercises', body: {} },
      { method: 'PATCH', path: '/api/admin/exercises/missing', body: {} },
      { method: 'DELETE', path: '/api/admin/exercises/missing' },
      { method: 'POST', path: '/api/admin/meals', body: {} },
      { method: 'PATCH', path: '/api/admin/meals/missing', body: {} },
      { method: 'DELETE', path: '/api/admin/meals/missing' },
      { method: 'PUT', path: '/api/admin/peptide-protocols/1', body: { es: '', en: '', revision: 0 } }
    ];

    const anonCatalog = await anon.json('/api/catalog');
    assert.equal(anonCatalog.status, 401);
    assert.equal(anonCatalog.headers.get('cache-control'), 'no-store');
    for (const route of adminGetRoutes) {
      const res = await anon.json(route);
      assert.equal(res.status, 401, `Expected 401 for anon GET ${route}`);
      assert.equal(res.headers.get('cache-control'), 'no-store');
    }
    for (const reqSpec of adminMutationRoutes) {
      const res = await anon.json(reqSpec.path, {
        method: reqSpec.method,
        ...(reqSpec.body !== undefined ? { body: reqSpec.body } : {})
      });
      assert.equal(res.status, 401, `Expected 401 for anon ${reqSpec.method} ${reqSpec.path}`);
    }

    // Regular signed-in user (Bob, 2nd registered user) can read /api/catalog and /api/admin/me (false) but gets 403 on admin routes
    const bobCatalog0 = await userBClient.json('/api/catalog');
    assert.equal(bobCatalog0.status, 200);
    assert.deepEqual(bobCatalog0.data, { exercises: [], meals: [] });

    const bobMe = await userBClient.json('/api/admin/me');
    assert.equal(bobMe.status, 200);
    assert.deepEqual(bobMe.data, { isAdmin: false });

    for (const route of [
      '/api/admin/users',
      '/api/admin/database/summary',
      '/api/admin/reports/excel',
      '/api/admin/exercises',
      '/api/admin/meals'
    ]) {
      const res = await userBClient.json(route);
      assert.equal(res.status, 403, `Expected 403 for non-admin GET ${route}`);
    }
    for (const reqSpec of adminMutationRoutes) {
      const res = await userBClient.json(reqSpec.path, {
        method: reqSpec.method,
        ...(reqSpec.body !== undefined ? { body: reqSpec.body } : {})
      });
      assert.equal(res.status, 403, `Expected 403 for non-admin ${reqSpec.method} ${reqSpec.path}`);
    }

    // Dev mode with empty ADMIN_EMAILS: earliest user (Alice) is admin
    const aliceMe = await userAClient.json('/api/admin/me');
    assert.equal(aliceMe.status, 200);
    assert.deepEqual(aliceMe.data, { isAdmin: true });

    const protocolPath = '/api/peptide-protocols/1';
    const adminProtocolPath = '/api/admin/peptide-protocols/1';
    const blankProtocol = { es: '', en: '', revision: 0, sections: EMPTY_PEPTIDE_PROTOCOL_SECTIONS };
    assert.equal((await anon.json(protocolPath)).status, 401);
    assert.deepEqual((await userBClient.json(protocolPath)).data, blankProtocol);
    assert.equal((await userAClient.json('/api/admin/peptide-protocols/9999', {
      method: 'PUT', body: blankProtocol
    })).status, 404);
    assert.equal((await userAClient.json(adminProtocolPath, {
      method: 'PUT', body: { ...blankProtocol, es: 9 }
    })).status, 400);
    const protocolContent = { es: 'Texto de prueba\nSegunda línea', en: 'Sample text', revision: 0 };
    const protocolSave = await userAClient.json(adminProtocolPath, { method: 'PUT', body: protocolContent });
    assert.equal(protocolSave.status, 200);
    assert.deepEqual(protocolSave.data, { ...blankProtocol, ...protocolContent, revision: 1 });
    assert.deepEqual((await userBClient.json(protocolPath)).data, protocolSave.data);
    assert.deepEqual((await userBClient.json('/api/peptide-protocols/2')).data, blankProtocol);
    assert.equal((await userAClient.json(adminProtocolPath, {
      method: 'PUT', body: { ...protocolContent, es: 'Texto desactualizado' }
    })).status, 409);
    const sectionContent = {
      dosing: { es: 'Texto A', en: '' },
      phases: { es: '', en: 'Text B' },
      reconstitution: { es: 'Texto C', en: 'Text C' }
    };
    const sectionsSave = await userAClient.json(adminProtocolPath, {
      method: 'PUT', body: { ...protocolContent, sections: sectionContent, revision: 1 }
    });
    assert.equal(sectionsSave.status, 200);
    assert.deepEqual((await userBClient.json(protocolPath)).data, {
      ...protocolContent, revision: 2, sections: sectionContent
    });
    const invalidSections = await userAClient.json(adminProtocolPath, {
      method: 'PUT', body: { ...protocolContent, sections: { dosing: sectionContent.dosing }, revision: 2 }
    });
    assert.equal(invalidSections.status, 400);
    const legacySave = await userAClient.json(adminProtocolPath, {
      method: 'PUT', body: { ...protocolContent, revision: 2 }
    });
    assert.equal(legacySave.status, 200);
    assert.deepEqual((await userBClient.json(protocolPath)).data, {
      ...protocolContent, revision: 3, sections: sectionContent
    });
    const protocolClear = await userAClient.json(adminProtocolPath, {
      method: 'PUT', body: { ...blankProtocol, revision: 3 }
    });
    assert.equal(protocolClear.status, 200);
    assert.deepEqual((await userBClient.json(protocolPath)).data, { ...blankProtocol, revision: 4 });

    const adminUsersRes = await userAClient.json('/api/admin/users');
    assert.equal(adminUsersRes.status, 200);
    assert.equal(adminUsersRes.headers.get('cache-control'), 'no-store');
    const adminUsersList = (adminUsersRes.data as { users: AdminUserSummary[] }).users;
    assert.equal(adminUsersList.length, 4);

    const aliceSummary = adminUsersList.find(u => u.id === userAId);
    assert.ok(aliceSummary, 'Alice must appear in GET /api/admin/users');
    const expectedAliceCalc = calculateDailyProtein({ progress: progressA2 });
    assert.equal(aliceSummary.name, 'Alice');
    assert.equal(aliceSummary.email, userAEmail);
    assert.deepEqual(aliceSummary.providers, ['credential']);
    assert.equal(aliceSummary.preferredLang, 'en');
    assert.equal(aliceSummary.progressRevision, 2);
    assert.equal(aliceSummary.startingWeightKg, 90);
    assert.equal(aliceSummary.currentWeightKg, 89.2);
    assert.equal(aliceSummary.targetWeightKg, 82);
    assert.equal(aliceSummary.heightCm, 181);
    assert.equal(aliceSummary.bmi, expectedAliceCalc.bmi);
    assert.equal(aliceSummary.proteinGoal, 'fat-loss');
    assert.equal(aliceSummary.dailyProteinTargetG, expectedAliceCalc.dailyProteinG);
    assert.equal(aliceSummary.completedWorkoutsCount, 3);
    assert.equal(aliceSummary.totalWorkouts, 96);
    assert.equal(aliceSummary.adherencePercent, Math.round((3 / 96) * 100));
    assert.equal(aliceSummary.completedSetsCount, 1);
    assert.equal(aliceSummary.exerciseOverridesCount, 1);
    assert.equal(aliceSummary.loggedMealsCount, 1);
    assert.equal(aliceSummary.customizedMealChoicesCount, 2);
    assert.equal(aliceSummary.waterGlasses, 6);
    assert.equal(aliceSummary.wellnessDate, '2026-11-30');
    assert.equal(aliceSummary.fastingActive, true);
    assert.equal(aliceSummary.fastingHours, 16);
    assert.deepEqual(aliceSummary.measurements, progressA2.measurements);
    for (const removedField of ['sheetRowNumber', 'syncStatus', 'syncedAt', 'syncError']) {
      assert.equal(
        removedField in (aliceSummary as unknown as Record<string, unknown>),
        false,
        `Unexpected removed Sheets field ${removedField} on AdminUserSummary`
      );
    }

    // Secret-free assertion on GET /api/admin/users
    const forbiddenSecretKeys = new Set([
      'password',
      'passwordhash',
      'token',
      'accesstoken',
      'refreshtoken',
      'idtoken',
      'sessiontoken',
      'secret',
      'privatekey'
    ]);
    assert.deepEqual(findForbiddenSecretKeys(adminUsersRes.data, forbiddenSecretKeys), []);
    const serializedAdminUsers = JSON.stringify(adminUsersRes.data);
    assert.ok(!serializedAdminUsers.includes(newAPassword));
    assert.ok(!serializedAdminUsers.includes(userBPassword));
    const dbAccountSecrets = await pool.query<{
      password: string | null;
      accessToken: string | null;
      refreshToken: string | null;
      idToken: string | null;
    }>('SELECT password, "accessToken", "refreshToken", "idToken" FROM "account"');
    for (const row of dbAccountSecrets.rows) {
      for (const secretVal of [row.password, row.accessToken, row.refreshToken, row.idToken]) {
        if (secretVal) {
          assert.ok(!serializedAdminUsers.includes(secretVal), 'Account secret leaked in /api/admin/users');
        }
      }
    }
    const dbSessionTokens = await pool.query<{ token: string }>('SELECT token FROM "session"');
    for (const row of dbSessionTokens.rows) {
      assert.ok(!serializedAdminUsers.includes(row.token), 'Session token leaked in /api/admin/users');
    }

    // Production RBAC: empty ADMIN_EMAILS grants admin to nobody; explicit ADMIN_EMAILS matches case-insensitively
    assert.deepEqual(parseAdminEmails('  ALICE@example.com; bob@EXAMPLE.COM , alice@example.com '), [
      'alice@example.com',
      'bob@example.com'
    ]);

    for (const rbacCase of [
      { isProd: true, adminEmails: [] as string[], expectAliceAdmin: false, expectBobAdmin: false },
      {
        isProd: true,
        adminEmails: parseAdminEmails('  BOB@EXAMPLE.COM  '),
        expectAliceAdmin: false,
        expectBobAdmin: true
      }
    ]) {
      let rbacApp!: ReturnType<typeof createApp>;
      const rbacServer = createServer((req, res) => rbacApp(req, res));
      try {
        await new Promise<void>(resolve => {
          rbacServer.listen(0, '127.0.0.1', () => resolve());
        });
        const rbacPort = (rbacServer.address() as AddressInfo).port;
        const rbacBaseUrl = `http://127.0.0.1:${rbacPort}`;
        const rbacAuth = createAuth({
          pool,
          baseURL: rbacBaseUrl,
          secret,
          trustedOrigins: [rbacBaseUrl],
          sendResetPassword: async () => {}
        });
        rbacApp = createApp({
          pool,
          auth: rbacAuth,
          trustedOrigins: [rbacBaseUrl],
          isProd: rbacCase.isProd,
          adminEmails: rbacCase.adminEmails
        });

        const rbacAlice = new CookieClient(rbacBaseUrl);
        const signInRbacAlice = await rbacAlice.json('/api/auth/sign-in/email', {
          method: 'POST',
          body: { email: userAEmail, password: newAPassword }
        });
        assert.equal(signInRbacAlice.status, 200);

        const rbacBob = new CookieClient(rbacBaseUrl);
        const signInRbacBob = await rbacBob.json('/api/auth/sign-in/email', {
          method: 'POST',
          body: { email: userBEmail, password: userBPassword }
        });
        assert.equal(signInRbacBob.status, 200);

        const rbacAliceMe = await rbacAlice.json('/api/admin/me');
        assert.equal(rbacAliceMe.status, 200);
        assert.equal((rbacAliceMe.data as { isAdmin: boolean }).isAdmin, rbacCase.expectAliceAdmin);
        const rbacAliceUsers = await rbacAlice.json('/api/admin/users');
        assert.equal(rbacAliceUsers.status, rbacCase.expectAliceAdmin ? 200 : 403);

        const rbacBobMe = await rbacBob.json('/api/admin/me');
        assert.equal(rbacBobMe.status, 200);
        assert.equal((rbacBobMe.data as { isAdmin: boolean }).isAdmin, rbacCase.expectBobAdmin);
        const rbacBobUsers = await rbacBob.json('/api/admin/users');
        assert.equal(rbacBobUsers.status, rbacCase.expectBobAdmin ? 200 : 403);
      } finally {
        await new Promise<void>(resolve => {
          rbacServer.close(() => resolve());
        });
      }
    }
    console.log('[verify-api] 16. Admin RBAC and /api/admin/users metrics & secret-free checks passed.');

    // 17. Custom Exercises & Custom Meals CRUD, /api/catalog, custom:<id> mealSelections, & Excel EN/ES verification
    for (const invalidEx of [
      { category: 'shoulders', nameEn: 'Lateral Raise', equipment: 'Free Weights' },
      { category: 'chest', nameEn: 'Bad | Pipe', equipment: 'Free Weights' },
      { category: 'chest', nameEn: '   ', equipment: 'Free Weights' },
      { category: 'chest', nameEn: 'Good Name', equipment: 'UnknownGear' }
    ]) {
      const badEx = await userAClient.json('/api/admin/exercises', {
        method: 'POST',
        body: invalidEx
      });
      assert.equal(badEx.status, 400);
    }

    const crossOriginAdminPost = await userAClient.json('/api/admin/exercises', {
      method: 'POST',
      origin: 'https://evil.example',
      body: {
        category: 'chest',
        nameEn: 'Blocked Cross Origin',
        equipment: 'Free Weights'
      }
    });
    assert.equal(crossOriginAdminPost.status, 403);

    const createEx1 = await userAClient.json('/api/admin/exercises', {
      method: 'POST',
      body: {
        category: 'chest',
        nameEn: 'Quito Chest Squeeze Press',
        nameEs: 'Press Compresión Pecho Quito',
        equipment: 'Free Weights',
        noteEn: 'Keep scapulae retracted',
        noteEs: 'Mantén escápulas retraídas',
        isActive: true
      }
    });
    assert.equal(createEx1.status, 201);
    const customEx1 = (createEx1.data as { exercise: CustomExercise }).exercise;
    assert.equal(customEx1.nameEn, 'Quito Chest Squeeze Press');
    assert.equal(customEx1.source, 'app');
    assert.equal(customEx1.isActive, true);

    const createExInactive = await userAClient.json('/api/admin/exercises', {
      method: 'POST',
      body: {
        category: 'back',
        nameEn: 'Archived Row',
        nameEs: 'Remo Archivado',
        equipment: 'Machine',
        noteEn: 'Hidden inactive row',
        noteEs: 'Remo oculto',
        isActive: false
      }
    });
    assert.equal(createExInactive.status, 201);
    const customExInactive = (createExInactive.data as { exercise: CustomExercise }).exercise;

    const patchEx1 = await userAClient.json(`/api/admin/exercises/${customEx1.id}`, {
      method: 'PATCH',
      body: {
        noteEn: 'Keep scapulae retracted & control eccentric',
        noteEs: 'Controla la fase excéntrica'
      }
    });
    assert.equal(patchEx1.status, 200);
    const updatedEx1 = (patchEx1.data as { exercise: CustomExercise }).exercise;
    assert.equal(updatedEx1.noteEn, 'Keep scapulae retracted & control eccentric');

    const patchMissingEx = await userAClient.json('/api/admin/exercises/does-not-exist', {
      method: 'PATCH',
      body: { isActive: false }
    });
    assert.equal(patchMissingEx.status, 404);

    // Custom Meals validation & CRUD
    for (const invalidMeal of [
      { mealSlot: 'm9', titleEn: 'Bad Slot', foodEn: 'Food', p: 20, c: 20, f: 5 },
      { month: 7, mealSlot: 'm1', titleEn: 'Bad Month', foodEn: 'Food', p: 20, c: 20, f: 5 },
      { dayOfWeek: 'Funday', mealSlot: 'm1', titleEn: 'Bad Day', foodEn: 'Food', p: 20, c: 20, f: 5 },
      { mealSlot: 'm1', titleEn: 'Too Much Protein', foodEn: 'Food', p: 350, c: 20, f: 5 },
      { mealSlot: 'm1', titleEn: 'Bad Tag', foodEn: 'Food', p: 20, c: 20, f: 5, tags: ['bogus'] }
    ]) {
      const badMeal = await userAClient.json('/api/admin/meals', {
        method: 'POST',
        body: invalidMeal
      });
      assert.equal(badMeal.status, 400);
    }

    const createMeal1 = await userAClient.json('/api/admin/meals', {
      method: 'POST',
      body: {
        month: 1,
        dayOfWeek: 'Monday',
        mealSlot: 'm2',
        titleEn: 'Quito Chocho Power Bowl',
        titleEs: 'Bowl Poderoso de Chocho',
        foodEn: '200g Lupini beans (chochos), 2 boiled eggs, avocado & tomato',
        foodEs: '200g chochos, 2 huevos duros, aguacate y tomate',
        p: 32,
        c: 24,
        f: 14,
        tags: ['high-protein', 'plant-forward'],
        isCheat: false,
        isActive: true
      }
    });
    assert.equal(createMeal1.status, 201);
    const customMeal1 = (createMeal1.data as { meal: CustomMeal }).meal;
    assert.equal(customMeal1.kcal, 350);

    const createMealInactive = await userAClient.json('/api/admin/meals', {
      method: 'POST',
      body: {
        month: null,
        dayOfWeek: null,
        mealSlot: 'm4',
        titleEn: 'Hidden Shake',
        titleEs: 'Batido Oculto',
        foodEn: 'Hidden shake ingredients',
        foodEs: 'Ingredientes ocultos',
        p: 25,
        c: 10,
        f: 2,
        kcal: 158,
        tags: ['quick'],
        isCheat: false,
        isActive: false
      }
    });
    assert.equal(createMealInactive.status, 201);
    const customMealInactive = (createMealInactive.data as { meal: CustomMeal }).meal;

    const patchMeal1 = await userAClient.json(`/api/admin/meals/${customMeal1.id}`, {
      method: 'PATCH',
      body: {
        kcal: 360,
        titleEs: 'Bowl Andino de Chocho'
      }
    });
    assert.equal(patchMeal1.status, 200);
    const updatedMeal1 = (patchMeal1.data as { meal: CustomMeal }).meal;
    assert.equal(updatedMeal1.kcal, 360);
    assert.equal(updatedMeal1.titleEs, 'Bowl Andino de Chocho');

    // Admin list returns active + inactive; /api/catalog returns ONLY active
    const adminExList = await userAClient.json('/api/admin/exercises');
    assert.equal(adminExList.status, 200);
    assert.equal((adminExList.data as { exercises: CustomExercise[] }).exercises.length, 2);

    const adminMealList = await userAClient.json('/api/admin/meals');
    assert.equal(adminMealList.status, 200);
    assert.equal((adminMealList.data as { meals: CustomMeal[] }).meals.length, 2);

    const bobCatalog1 = await userBClient.json('/api/catalog');
    assert.equal(bobCatalog1.status, 200);
    const bobCatalogData = bobCatalog1.data as { exercises: CustomExercise[]; meals: CustomMeal[] };
    assert.deepEqual(
      bobCatalogData.exercises.map(ex => ex.id),
      [customEx1.id]
    );
    assert.deepEqual(
      bobCatalogData.meals.map(m => m.id),
      [customMeal1.id]
    );

    // Invalid custom meal ref in PUT /api/progress -> 400
    for (const invalidRef of ['custom:bad!', 'custom:ab', 'notcustom:1234']) {
      const badCustomRefPut = await userAClient.json('/api/progress', {
        method: 'PUT',
        body: {
          revision: 2,
          progress: {
            ...progressA2,
            mealSelections: { ...progressA2.mealSelections, '1-Monday-m2': invalidRef }
          }
        }
      });
      assert.equal(badCustomRefPut.status, 400, `Expected 400 for invalid mealSelection ${invalidRef}`);
    }

    // Valid custom:<id> meal selection + custom exercise override in PUT /api/progress
    const customMealRef = `custom:${customMeal1.id}`;
    const progressA3: Progress = {
      ...progressA2,
      exerciseOverrides: {
        ...progressA2.exerciseOverrides,
        '1-1-1': customEx1.nameEn
      },
      mealSelections: {
        ...progressA2.mealSelections,
        '1-Monday-m2': customMealRef
      }
    };
    const saveA3 = await userAClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 2, progress: progressA3 }
    });
    assert.equal(saveA3.status, 200);
    assert.deepEqual(saveA3.data, { revision: 3 });

    const monM2 = NUTRITION_PLAN[0].days[0].meals[1];
    const resolvedCustomChoice = getSelectedMealChoice(
      monM2,
      '1-Monday-m2',
      progressA3.mealSelections,
      [updatedMeal1]
    );
    assert.equal(resolvedCustomChoice.choiceIndex, -1);
    assert.equal(resolvedCustomChoice.customMealId, customMeal1.id);
    assert.equal(resolvedCustomChoice.kcal, 360);
    assert.equal(resolvedCustomChoice.p, 32);

    // Formula neutralization check on custom catalog items in Excel export
    const createFormulaEx = await userAClient.json('/api/admin/exercises', {
      method: 'POST',
      body: {
        category: 'chest',
        nameEn: '=HYPERLINK("http://evil.example")',
        nameEs: '+CMD("calc")',
        equipment: 'Free Weights',
        noteEn: '@SUM(1,2)',
        noteEs: '-100',
        isActive: true
      }
    });
    assert.equal(createFormulaEx.status, 201);
    const formulaCustomEx = (createFormulaEx.data as { exercise: CustomExercise }).exercise;

    // Excel EN export includes active custom exercises on Sheet 6 and selected custom meal on Sheet 4
    const customEnWb = await loadWorkbook(userAClient, 'en');
    const customEnWorkouts = customEnWb.getWorksheet(enSheets.workouts)!;
    assert.equal(customEnWorkouts.getRow(3).getCell(9).value, 'Quito Chest Squeeze Press');
    assert.equal(customEnWorkouts.getRow(3).getCell(10).value, 'Yes');

    const customEnNutrition = customEnWb.getWorksheet(enSheets.nutrition)!;
    const customEnM2Row = customEnNutrition.getRow(3);
    assert.equal(customEnM2Row.getCell(7).value, 'Quito Chocho Power Bowl');
    assert.equal(customEnM2Row.getCell(9).value, 'Custom (Quito Chocho Power Bowl)');
    assert.equal(
      customEnM2Row.getCell(11).value,
      '200g Lupini beans (chochos), 2 boiled eggs, avocado & tomato'
    );
    assert.equal(customEnM2Row.getCell(12).value, 360);
    assert.equal(customEnM2Row.getCell(13).value, 32);
    assert.equal(customEnM2Row.getCell(14).value, 24);
    assert.equal(customEnM2Row.getCell(15).value, 14);

    const customEnLibrary = customEnWb.getWorksheet(enSheets.library)!;
    assert.equal(customEnLibrary.rowCount, 139); // 1 header + 136 bank + 2 active custom (inactive excluded)
    const customEnLibraryStrings = sheetToStrings(customEnLibrary);
    assert.ok(customEnLibraryStrings.includes('Quito Chest Squeeze Press'));
    assert.ok(customEnLibraryStrings.includes('Keep scapulae retracted & control eccentric'));
    assert.ok(!customEnLibraryStrings.includes('Archived Row'));
    assert.ok(customEnLibraryStrings.includes("'=HYPERLINK(\"http://evil.example\")"));
    assert.ok(customEnLibraryStrings.includes("'@SUM(1,2)"));

    // Excel ES export includes localized ES custom exercise on Sheet 6 and localized ES custom meal on Sheet 4
    const customEsWb = await loadWorkbook(userAClient, 'es');
    const customEsWorkouts = customEsWb.getWorksheet(esSheets.workouts)!;
    assert.equal(customEsWorkouts.getRow(3).getCell(9).value, 'Press Compresión Pecho Quito');
    assert.equal(customEsWorkouts.getRow(3).getCell(10).value, 'Sí');

    const customEsNutrition = customEsWb.getWorksheet(esSheets.nutrition)!;
    const customEsM2Row = customEsNutrition.getRow(3);
    assert.equal(customEsM2Row.getCell(7).value, 'Bowl Andino de Chocho');
    assert.equal(customEsM2Row.getCell(9).value, 'Personalizada (Bowl Andino de Chocho)');
    assert.equal(
      customEsM2Row.getCell(11).value,
      '200g chochos, 2 huevos duros, aguacate y tomate'
    );

    const customEsLibrary = customEsWb.getWorksheet(esSheets.library)!;
    assert.equal(customEsLibrary.rowCount, 139);
    const customEsLibraryStrings = sheetToStrings(customEsLibrary);
    assert.ok(customEsLibraryStrings.includes('Press Compresión Pecho Quito'));
    assert.ok(customEsLibraryStrings.includes('Controla la fase excéntrica'));
    assert.ok(customEsLibraryStrings.includes("'+CMD(\"calc\")"));
    assert.ok(customEsLibraryStrings.includes("'-100"));

    // Clean up formula test exercise, then delete customMeal1 and verify safe fallback to Option 1
    const deleteFormulaEx = await userAClient.json(`/api/admin/exercises/${formulaCustomEx.id}`, {
      method: 'DELETE'
    });
    assert.equal(deleteFormulaEx.status, 200);

    const deleteMeal1 = await userAClient.json(`/api/admin/meals/${customMeal1.id}`, {
      method: 'DELETE'
    });
    assert.equal(deleteMeal1.status, 200);
    assert.deepEqual(deleteMeal1.data, { deleted: true, id: customMeal1.id });

    const deleteMeal1Again = await userAClient.json(`/api/admin/meals/${customMeal1.id}`, {
      method: 'DELETE'
    });
    assert.equal(deleteMeal1Again.status, 404);

    // Safe fallback after deletion in both helper & Excel export
    const fallbackChoice = getSelectedMealChoice(
      monM2,
      '1-Monday-m2',
      progressA3.mealSelections,
      []
    );
    assert.equal(fallbackChoice.choiceIndex, 0);
    assert.equal(fallbackChoice.food, monM2.choices[0].food);

    const afterDeleteWb = await loadWorkbook(userAClient, 'en');
    const afterDeleteM2Row = afterDeleteWb.getWorksheet(enSheets.nutrition)!.getRow(3);
    assert.equal(afterDeleteM2Row.getCell(9).value, 1);
    assert.equal(
      afterDeleteM2Row.getCell(11).value,
      localizeMealChoice(monM2, 0, 1, 0, 'en').food
    );

    // Clean up remaining test custom items
    assert.equal(
      (await userAClient.json(`/api/admin/meals/${customMealInactive.id}`, { method: 'DELETE' })).status,
      200
    );
    assert.equal(
      (await userAClient.json(`/api/admin/exercises/${customEx1.id}`, { method: 'DELETE' })).status,
      200
    );
    assert.equal(
      (await userAClient.json(`/api/admin/exercises/${customExInactive.id}`, { method: 'DELETE' })).status,
      200
    );
    assert.deepEqual((await userBClient.json('/api/catalog')).data, { exercises: [], meals: [] });
    console.log('[verify-api] 17. Custom Exercises/Meals CRUD, /api/catalog, custom:<id> selection & EN/ES Excel checks passed.');

    // 18. Internal Database Summary, 404 removed Sheets routes & all 7 bilingual Admin Excel reports
    for (const removedRoute of [
      { method: 'GET' as const, path: '/api/admin/sheets/status' },
      { method: 'POST' as const, path: '/api/admin/sheets/sync-users' },
      { method: 'POST' as const, path: '/api/admin/sheets/sync-catalog' },
      { method: 'POST' as const, path: '/api/admin/sheets/bootstrap' }
    ]) {
      const res = await userAClient.json(removedRoute.path, { method: removedRoute.method });
      assert.equal(
        res.status,
        404,
        `Expected 404 for removed Sheets route ${removedRoute.method} ${removedRoute.path}`
      );
      assert.deepEqual(res.data, { error: 'Not found' });
    }

    // Seed active & inactive custom catalog items (with formula-injection payloads) for Step 18 reports
    const createReportExActive = await userAClient.json('/api/admin/exercises', {
      method: 'POST',
      body: {
        category: 'legs',
        nameEn: '=Report Custom Squat',
        nameEs: '+Sentadilla Reporte',
        equipment: 'Free Weights',
        noteEn: '@Note EN',
        noteEs: '-Note ES',
        isActive: true
      }
    });
    assert.equal(createReportExActive.status, 201);
    const reportExActive = (createReportExActive.data as { exercise: CustomExercise }).exercise;

    const createReportExInactive = await userAClient.json('/api/admin/exercises', {
      method: 'POST',
      body: {
        category: 'chest',
        nameEn: 'Inactive Report Press',
        nameEs: 'Press Inactivo Reporte',
        equipment: 'Machine',
        noteEn: 'Inactive custom exercise',
        noteEs: 'Ejercicio personalizado inactivo',
        isActive: false
      }
    });
    assert.equal(createReportExInactive.status, 201);
    const reportExInactive = (createReportExInactive.data as { exercise: CustomExercise }).exercise;

    const createReportMealActive = await userAClient.json('/api/admin/meals', {
      method: 'POST',
      body: {
        month: 1,
        dayOfWeek: 'Monday',
        mealSlot: 'm2',
        titleEn: '=Report Salmon Bowl',
        titleEs: '+Bowl Salmón Reporte',
        foodEn: '@200g salmon & rice',
        foodEs: '-200g salmón y arroz',
        p: 38,
        c: 42,
        f: 12,
        tags: ['seafood', 'high-protein'],
        isCheat: false,
        isActive: true
      }
    });
    assert.equal(createReportMealActive.status, 201);
    const reportMealActive = (createReportMealActive.data as { meal: CustomMeal }).meal;

    const createReportMealInactive = await userAClient.json('/api/admin/meals', {
      method: 'POST',
      body: {
        month: null,
        dayOfWeek: null,
        mealSlot: 'm4',
        titleEn: 'Inactive Report Meal',
        titleEs: 'Comida Inactiva Reporte',
        foodEn: 'Inactive custom meal description',
        foodEs: 'Descripción de comida inactiva',
        p: 28,
        c: 20,
        f: 6,
        tags: ['quick'],
        isCheat: false,
        isActive: false
      }
    });
    assert.equal(createReportMealInactive.status, 201);
    const reportMealInactive = (createReportMealInactive.data as { meal: CustomMeal }).meal;

    // 18a. GET /api/admin/database/summary RBAC & live PostgreSQL metrics
    const anonDbSummary = await anon.json('/api/admin/database/summary');
    assert.equal(anonDbSummary.status, 401);
    assert.equal(anonDbSummary.headers.get('cache-control'), 'no-store');

    const bobDbSummary = await userBClient.json('/api/admin/database/summary');
    assert.equal(bobDbSummary.status, 403);

    const adminDbSummaryRes = await userAClient.json('/api/admin/database/summary');
    assert.equal(adminDbSummaryRes.status, 200);
    assert.equal(adminDbSummaryRes.headers.get('cache-control'), 'no-store');
    assert.deepEqual(findForbiddenSecretKeys(adminDbSummaryRes.data, forbiddenSecretKeys), []);

    const dbSummaryPayload = adminDbSummaryRes.data as {
      summary: AdminDatabaseSummary;
      recentExports: AdminReportExportEntry[];
    };
    assert.equal(dbSummaryPayload.summary.engine, 'PostgreSQL');
    assert.equal(dbSummaryPayload.summary.connected, true);
    assert.ok(!Number.isNaN(Date.parse(dbSummaryPayload.summary.generatedAt)));
    assert.deepEqual(dbSummaryPayload.summary.totals, {
      users: 4,
      usersWithProgress: 4,
      totalCompletedWorkouts: 7,
      totalCompletedSets: 2,
      totalMealsLogged: 2,
      totalWeightEntries: 6,
      activeCustomExercises: 1,
      totalCustomExercises: 2,
      activeCustomMeals: 1,
      totalCustomMeals: 2
    });
    assert.deepEqual(dbSummaryPayload.summary.availableReports, [
      { id: 'full-database', rowEstimate: 37 },
      { id: 'users-directory', rowEstimate: 4 },
      { id: 'workouts-adherence', rowEstimate: 7 },
      { id: 'nutrition-protein', rowEstimate: 4 },
      { id: 'body-analytics', rowEstimate: 10 },
      { id: 'activity-rewards', rowEstimate: 4 },
      { id: 'catalog', rowEstimate: 146 }
    ]);
    assert.deepEqual(dbSummaryPayload.recentExports, []);

    // 18b. GET /api/admin/reports/excel RBAC & invalid type validation
    const anonReportRes = await anon.json('/api/admin/reports/excel?type=full-database&lang=en');
    assert.equal(anonReportRes.status, 401);
    assert.equal(anonReportRes.headers.get('cache-control'), 'no-store');

    const bobReportRes = await userBClient.json('/api/admin/reports/excel?type=full-database&lang=en');
    assert.equal(bobReportRes.status, 403);

    for (const invalidTypeQuery of ['?type=invalid-report&lang=en', '?type=&lang=es']) {
      const badTypeRes = await userAClient.json(`/api/admin/reports/excel${invalidTypeQuery}`);
      assert.equal(badTypeRes.status, 400, `Expected 400 for ${invalidTypeQuery}`);
    }

    // 18c. Download & parse all 7 admin report types in both EN and ES with ExcelJS
    const freshAccountSecrets = await pool.query<{
      password: string | null;
      accessToken: string | null;
      refreshToken: string | null;
      idToken: string | null;
    }>('SELECT password, "accessToken", "refreshToken", "idToken" FROM "account"');
    const freshSessionTokens = await pool.query<{ token: string }>('SELECT token FROM "session"');
    const forbiddenReportSecrets = new Set<string>([
      newAPassword,
      userBPassword,
      'CharliePassword1!',
      'FormulaPassword1!'
    ]);
    for (const row of freshAccountSecrets.rows) {
      for (const secretVal of [row.password, row.accessToken, row.refreshToken, row.idToken]) {
        if (secretVal) forbiddenReportSecrets.add(secretVal);
      }
    }
    for (const row of freshSessionTokens.rows) {
      if (row.token) forbiddenReportSecrets.add(row.token);
    }

    const downloadAdminReportWorkbook = async (
      client: CookieClient,
      reportType: AdminReportType,
      lang: 'en' | 'es'
    ) => {
      const response = await client.request(
        `/api/admin/reports/excel?type=${encodeURIComponent(reportType)}&lang=${lang}`
      );
      assert.equal(response.status, 200, `Expected 200 for ${reportType} (${lang})`);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(
        response.headers.get('content-type'),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      const disposition = response.headers.get('content-disposition') ?? '';
      assert.match(
        disposition,
        new RegExp(`attachment; filename="muscle-house-report-${reportType}-${lang}-\\d{4}-\\d{2}-\\d{2}\\.xlsx"`)
      );
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(await response.arrayBuffer());
      return workbook;
    };

    const expectedReportSheetSpecs: Record<
      'en' | 'es',
      Record<
        AdminReportType,
        Array<{ name: string; minRows: number; headerChecks: Array<{ col: number; text: string }> }>
      >
    > = {
      en: {
        'full-database': [
          { name: 'Database Summary', minRows: 14, headerChecks: [{ col: 1, text: 'Metric' }, { col: 2, text: 'Value' }] },
          { name: 'Users Directory', minRows: 5, headerChecks: [{ col: 1, text: 'User ID' }, { col: 3, text: 'Email' }] },
          { name: 'Workouts & Adherence', minRows: 5, headerChecks: [{ col: 4, text: 'Completed Workouts' }, { col: 9, text: 'Total Lifted Volume (kg)' }] },
          { name: 'Nutrition & Protein', minRows: 5, headerChecks: [{ col: 4, text: 'Protein Goal' }, { col: 6, text: 'Daily Protein Target (g)' }] },
          { name: 'Body Metrics & Weight', minRows: 5, headerChecks: [{ col: 4, text: 'Starting Weight (kg)' }, { col: 10, text: 'BMI' }] },
          { name: 'Activity & Engagement', minRows: 5, headerChecks: [{ col: 6, text: 'Days Since Last Activity' }] },
          { name: 'Custom Exercises', minRows: 3, headerChecks: [{ col: 5, text: 'Name (EN)' }, { col: 6, text: 'Name (ES)' }] },
          { name: 'Custom Meals', minRows: 3, headerChecks: [{ col: 7, text: 'Title (EN)' }, { col: 8, text: 'Title (ES)' }] }
        ],
        'users-directory': [
          { name: 'Users Directory', minRows: 5, headerChecks: [{ col: 1, text: 'User ID' }, { col: 2, text: 'Name' }, { col: 3, text: 'Email' }] }
        ],
        'workouts-adherence': [
          { name: 'Workouts & Adherence', minRows: 5, headerChecks: [{ col: 4, text: 'Completed Workouts' }, { col: 9, text: 'Total Lifted Volume (kg)' }] },
          { name: 'Set-by-Set Logs', minRows: 4, headerChecks: [{ col: 6, text: 'Exercise' }, { col: 13, text: 'Volume (kg)' }] }
        ],
        'nutrition-protein': [
          { name: 'Nutrition & Protein', minRows: 5, headerChecks: [{ col: 4, text: 'Protein Goal' }, { col: 6, text: 'Daily Protein Target (g)' }] }
        ],
        'body-analytics': [
          { name: 'Body Metrics & Weight', minRows: 5, headerChecks: [{ col: 4, text: 'Starting Weight (kg)' }, { col: 10, text: 'BMI' }] },
          { name: 'Weekly Weigh-In Logs', minRows: 7, headerChecks: [{ col: 4, text: 'Week #' }, { col: 5, text: 'Label' }] }
        ],
        'activity-rewards': [
          { name: 'Activity & Engagement', minRows: 5, headerChecks: [{ col: 6, text: 'Days Since Last Activity' }, { col: 9, text: 'Daily Completion Est. (%)' }] }
        ],
        catalog: [
          { name: 'Exercise Catalog', minRows: 139, headerChecks: [{ col: 1, text: 'Source' }, { col: 4, text: 'EN Name' }] },
          { name: 'Meals & Plan Overview', minRows: 11, headerChecks: [{ col: 1, text: 'Source' }, { col: 6, text: 'EN Title' }] }
        ]
      },
      es: {
        'full-database': [
          { name: 'Resumen Base de Datos', minRows: 14, headerChecks: [{ col: 1, text: 'Métrica' }, { col: 2, text: 'Valor' }] },
          { name: 'Directorio de Usuarios', minRows: 5, headerChecks: [{ col: 1, text: 'ID de Usuario' }, { col: 3, text: 'Correo Electrónico' }] },
          { name: 'Entrenos y Adherencia', minRows: 5, headerChecks: [{ col: 4, text: 'Entrenos Completados' }, { col: 9, text: 'Volumen Total Levantado (kg)' }] },
          { name: 'Nutrición y Proteína', minRows: 5, headerChecks: [{ col: 4, text: 'Meta de Proteína' }, { col: 6, text: 'Meta Diaria Proteína (g)' }] },
          { name: 'Métricas Corporales y Peso', minRows: 5, headerChecks: [{ col: 4, text: 'Peso Inicial (kg)' }, { col: 10, text: 'IMC' }] },
          { name: 'Actividad y Logros', minRows: 5, headerChecks: [{ col: 6, text: 'Días Sin Actividad' }] },
          { name: 'Ejercicios Personalizados', minRows: 3, headerChecks: [{ col: 5, text: 'Nombre (EN)' }, { col: 6, text: 'Nombre (ES)' }] },
          { name: 'Comidas Personalizadas', minRows: 3, headerChecks: [{ col: 7, text: 'Título (EN)' }, { col: 8, text: 'Título (ES)' }] }
        ],
        'users-directory': [
          { name: 'Directorio de Usuarios', minRows: 5, headerChecks: [{ col: 1, text: 'ID de Usuario' }, { col: 2, text: 'Nombre' }, { col: 3, text: 'Correo Electrónico' }] }
        ],
        'workouts-adherence': [
          { name: 'Entrenos y Adherencia', minRows: 5, headerChecks: [{ col: 4, text: 'Entrenos Completados' }, { col: 9, text: 'Volumen Total Levantado (kg)' }] },
          { name: 'Detalle de Series', minRows: 4, headerChecks: [{ col: 6, text: 'Ejercicio' }, { col: 13, text: 'Volumen (kg)' }] }
        ],
        'nutrition-protein': [
          { name: 'Nutrición y Proteína', minRows: 5, headerChecks: [{ col: 4, text: 'Meta de Proteína' }, { col: 6, text: 'Meta Diaria Proteína (g)' }] }
        ],
        'body-analytics': [
          { name: 'Métricas Corporales y Peso', minRows: 5, headerChecks: [{ col: 4, text: 'Peso Inicial (kg)' }, { col: 10, text: 'IMC' }] },
          { name: 'Registro Semanal de Peso', minRows: 7, headerChecks: [{ col: 4, text: 'Semana #' }, { col: 5, text: 'Etiqueta' }] }
        ],
        'activity-rewards': [
          { name: 'Actividad y Logros', minRows: 5, headerChecks: [{ col: 6, text: 'Días Sin Actividad' }, { col: 9, text: 'Completado Diario Est. (%)' }] }
        ],
        catalog: [
          { name: 'Catálogo de Ejercicios', minRows: 139, headerChecks: [{ col: 1, text: 'Origen' }, { col: 4, text: 'Nombre (EN)' }] },
          { name: 'Comidas y Plan 6 Meses', minRows: 11, headerChecks: [{ col: 1, text: 'Origen' }, { col: 6, text: 'Título (EN)' }] }
        ]
      }
    };

    const assertWorkbookSafeAndSecretFree = (
      wb: ExcelJS.Workbook,
      reportType: AdminReportType,
      lang: 'en' | 'es'
    ) => {
      const allCellStrings: string[] = [];
      for (const sheet of wb.worksheets) {
        sheet.eachRow(row => {
          row.eachCell(cell => {
            assert.equal(
              cell.formula,
              undefined,
              `Unexpected Excel formula in ${reportType} (${lang}) sheet "${sheet.name}"`
            );
            if (typeof cell.value === 'string' && cell.value.length > 0) {
              const trimmedStart = cell.value.trimStart();
              assert.ok(
                !/^[=+\-@\t\r]/.test(cell.value) && !/^[=+\-@\t\r]/.test(trimmedStart),
                `Unescaped formula-like string in ${reportType} (${lang}) sheet "${sheet.name}": ${cell.value}`
              );
            }
            allCellStrings.push(String(cell.value ?? ''));
          });
        });
      }
      const joinedWorkbookText = allCellStrings.join('\n');
      for (const secretVal of forbiddenReportSecrets) {
        assert.ok(
          !joinedWorkbookText.includes(secretVal),
          `Secret value leaked into ${reportType} (${lang}) workbook`
        );
      }
    };

    for (const reportType of ADMIN_REPORT_TYPES) {
      for (const lang of ['en', 'es'] as const) {
        const wb = await downloadAdminReportWorkbook(userAClient, reportType, lang);
        const specs = expectedReportSheetSpecs[lang][reportType];
        assert.deepEqual(
          wb.worksheets.map(s => s.name),
          specs.map(s => s.name),
          `Unexpected worksheet names for ${reportType} (${lang})`
        );

        for (const spec of specs) {
          const sheet = wb.getWorksheet(spec.name)!;
          assert.ok(
            sheet.rowCount >= spec.minRows,
            `Expected at least ${spec.minRows} rows on ${reportType} (${lang}) "${spec.name}", got ${sheet.rowCount}`
          );
          const headerRow = sheet.getRow(1);
          for (const hc of spec.headerChecks) {
            assert.equal(
              headerRow.getCell(hc.col).value,
              hc.text,
              `Header mismatch on ${reportType} (${lang}) "${spec.name}" col ${hc.col}`
            );
          }
        }

        assertWorkbookSafeAndSecretFree(wb, reportType, lang);

        switch (reportType) {
          case 'full-database': {
            const summarySheet = wb.getWorksheet(specs[0].name)!;
            assert.equal(summarySheet.rowCount, 14);
            assert.equal(summarySheet.getRow(2).getCell(2).value, 'PostgreSQL');
            assert.equal(summarySheet.getRow(5).getCell(2).value, 4);

            const usersStrings = sheetToStrings(wb.getWorksheet(specs[1].name)!);
            assert.ok(usersStrings.includes('Alice'));
            assert.ok(usersStrings.includes('Bob'));
            assert.ok(usersStrings.includes('Charlie'));
            assert.ok(usersStrings.includes("'=SUM(1,1)"));

            const bodySheet = wb.getWorksheet(specs[4].name)!;
            assert.equal(bodySheet.getRow(2).getCell(7).value, -0.8);

            const customExStrings = sheetToStrings(wb.getWorksheet(specs[6].name)!);
            assert.ok(customExStrings.includes("'=Report Custom Squat"));
            assert.ok(customExStrings.includes("'+Sentadilla Reporte"));
            assert.ok(customExStrings.includes("'@Note EN"));
            assert.ok(customExStrings.includes("'-Note ES"));
            assert.ok(customExStrings.includes('Inactive Report Press'));

            const customMealStrings = sheetToStrings(wb.getWorksheet(specs[7].name)!);
            assert.ok(customMealStrings.includes("'=Report Salmon Bowl"));
            assert.ok(customMealStrings.includes("'+Bowl Salmón Reporte"));
            assert.ok(customMealStrings.includes("'@200g salmon & rice"));
            assert.ok(customMealStrings.includes("'-200g salmón y arroz"));
            assert.ok(customMealStrings.includes('Inactive Report Meal'));
            break;
          }
          case 'users-directory': {
            const strings = sheetToStrings(wb.getWorksheet(specs[0].name)!);
            assert.ok(strings.includes('Alice'));
            assert.ok(strings.includes("'=SUM(1,1)"));
            break;
          }
          case 'workouts-adherence': {
            const summaryStrings = sheetToStrings(wb.getWorksheet(specs[0].name)!);
            assert.ok(summaryStrings.includes("'=SUM(1,1)"));
            const setLogsStrings = sheetToStrings(wb.getWorksheet(specs[1].name)!);
            assert.ok(setLogsStrings.includes("'+HYPERLINK(\"http://evil\")"));
            assert.ok(setLogsStrings.includes('Incline Dumbbell Press'));
            break;
          }
          case 'nutrition-protein': {
            const strings = sheetToStrings(wb.getWorksheet(specs[0].name)!);
            assert.ok(strings.includes("'=SUM(1,1)"));
            assert.ok(strings.includes(EXCEL_TEXT[lang].overview.proteinGoalLabels['fat-loss']));
            break;
          }
          case 'body-analytics': {
            const bodyStrings = sheetToStrings(wb.getWorksheet(specs[0].name)!);
            assert.ok(bodyStrings.includes("'=SUM(1,1)"));
            const weighInStrings = sheetToStrings(wb.getWorksheet(specs[1].name)!);
            assert.ok(weighInStrings.includes(EXCEL_TEXT[lang].weight.week0Label));
            break;
          }
          case 'activity-rewards': {
            const strings = sheetToStrings(wb.getWorksheet(specs[0].name)!);
            assert.ok(strings.includes("'=SUM(1,1)"));
            break;
          }
          case 'catalog': {
            const exCatalogStrings = sheetToStrings(wb.getWorksheet(specs[0].name)!);
            assert.ok(exCatalogStrings.includes(lang === 'es' ? 'Integrado' : 'Built-In'));
            assert.ok(exCatalogStrings.includes(lang === 'es' ? 'Personalizado (App)' : 'Custom (App)'));
            assert.ok(exCatalogStrings.includes("'=Report Custom Squat"));
            assert.ok(exCatalogStrings.includes("'+Sentadilla Reporte"));
            assert.ok(exCatalogStrings.includes("'@Note EN"));
            assert.ok(exCatalogStrings.includes("'-Note ES"));
            assert.ok(exCatalogStrings.includes('Inactive Report Press'));

            const mealCatalogStrings = sheetToStrings(wb.getWorksheet(specs[1].name)!);
            assert.ok(mealCatalogStrings.includes("'=Report Salmon Bowl"));
            assert.ok(mealCatalogStrings.includes("'+Bowl Salmón Reporte"));
            assert.ok(mealCatalogStrings.includes("'@200g salmon & rice"));
            assert.ok(mealCatalogStrings.includes("'-200g salmón y arroz"));
            assert.ok(mealCatalogStrings.includes('Inactive Report Meal'));
            assert.ok(mealCatalogStrings.includes(lang === 'es' ? 'Semanas 1–4' : 'Weeks 1–4'));
            break;
          }
        }
      }
    }

    // 18d. Verify GET /api/admin/database/summary recentExports recorded all 14 downloads cleanly
    const afterExportsSummaryRes = await userAClient.json('/api/admin/database/summary');
    assert.equal(afterExportsSummaryRes.status, 200);
    assert.deepEqual(findForbiddenSecretKeys(afterExportsSummaryRes.data, forbiddenSecretKeys), []);

    const afterExportsPayload = afterExportsSummaryRes.data as {
      summary: AdminDatabaseSummary;
      recentExports: AdminReportExportEntry[];
    };
    assert.equal(afterExportsPayload.recentExports.length, 14);
    assert.equal(afterExportsPayload.recentExports[0].reportType, 'catalog');
    assert.equal(afterExportsPayload.recentExports[0].lang, 'es');

    const recordedExportKeys = new Set<string>();
    for (const exportEntry of afterExportsPayload.recentExports) {
      assert.ok(exportEntry.id > 0);
      assert.equal(exportEntry.adminEmail, userAEmail);
      assert.equal(exportEntry.adminName, 'Alice');
      assert.ok(exportEntry.rowCount > 0);
      assert.ok(!Number.isNaN(Date.parse(exportEntry.createdAt)));
      recordedExportKeys.add(`${exportEntry.reportType}:${exportEntry.lang}`);
    }
    assert.equal(recordedExportKeys.size, 14);
    for (const reportType of ADMIN_REPORT_TYPES) {
      for (const lang of ['en', 'es'] as const) {
        assert.ok(
          recordedExportKeys.has(`${reportType}:${lang}`),
          `Missing recentExports entry for ${reportType} (${lang})`
        );
      }
    }

    // Clean up Step 18 custom catalog items
    for (const exId of [reportExActive.id, reportExInactive.id]) {
      assert.equal(
        (await userAClient.json(`/api/admin/exercises/${exId}`, { method: 'DELETE' })).status,
        200
      );
    }
    for (const mealId of [reportMealActive.id, reportMealInactive.id]) {
      assert.equal(
        (await userAClient.json(`/api/admin/meals/${mealId}`, { method: 'DELETE' })).status,
        200
      );
    }
    console.log('[verify-api] 18. Internal DB summary, 404 removed Sheets routes & all 7 bilingual Admin Excel reports passed.');

    // 19. Login & Activity Inactivity Tracking (GET /api/user/activity, admin users & activity-rewards Excel report)
    const unauthActivity = await anon.json('/api/user/activity');
    assert.equal(unauthActivity.status, 401);
    assert.equal(unauthActivity.headers.get('cache-control'), 'no-store');

    const userDClient = new CookieClient(resolvedBaseURL);
    const userDEmail = 'diana@example.com';
    const userDPassword = 'DianaStrongPassword1!';
    const signUpD = await userDClient.json('/api/auth/sign-up/email', {
      method: 'POST',
      body: { name: 'Diana', email: userDEmail, password: userDPassword }
    });
    assert.equal(signUpD.status, 200);
    const userDId = (signUpD.data as { user: { id: string } }).user.id;
    forbiddenReportSecrets.add(userDPassword);

    const dianaActivity0Res = await userDClient.json('/api/user/activity');
    assert.equal(dianaActivity0Res.status, 200);
    assert.equal(dianaActivity0Res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(findForbiddenSecretKeys(dianaActivity0Res.data, forbiddenSecretKeys), []);
    const dianaAct0 = dianaActivity0Res.data as UserActivitySummary;
    assert.equal(dianaAct0.daysWithoutLogin, 0);
    assert.ok(dianaAct0.loginCount >= 1);
    assert.equal(dianaAct0.hasRegisteredInfo, false);
    assert.equal(dianaAct0.daysWithoutRegisteringInfo, null);
    assert.equal(dianaAct0.daysAwayBeforeThisLogin, null);
    assert.ok(dianaAct0.lastLoginAt !== null);
    assert.equal(dianaAct0.lastActivityAt, null);

    // Save initial meaningful progress + baseline rewards so hasRegisteredInfo becomes true before aging timestamps
    const dianaRewards1: RewardState = {
      points: 150,
      claimedDates: ['2026-11-26'],
      unlockedBadges: ['first-day-complete', 'hydration-hero'],
      currentStreak: 1,
      bestStreak: 2
    };
    const progressD1: Progress = {
      ...initialProgress(),
      profile: { sex: null, startingWeight: 78, targetWeight: 72, heightCm: 175 },
      rewards: dianaRewards1
    };
    const saveD1 = await userDClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 0, progress: progressD1 }
    });
    assert.equal(saveD1.status, 200);
    assert.deepEqual(saveD1.data, { revision: 1 });

    // Simulate aged login and data-registration timestamps in PostgreSQL
    await pool.query(
      `
        UPDATE user_activity
        SET
          last_login_at = NOW() - INTERVAL '3 days',
          previous_login_at = NOW() - INTERVAL '6 days',
          last_activity_at = NOW() - INTERVAL '5 days'
        WHERE user_id = $1
      `,
      [userDId]
    );

    const dianaActivityAgedRes = await userDClient.json('/api/user/activity');
    assert.equal(dianaActivityAgedRes.status, 200);
    assert.deepEqual(findForbiddenSecretKeys(dianaActivityAgedRes.data, forbiddenSecretKeys), []);
    const dianaActAged = dianaActivityAgedRes.data as UserActivitySummary;
    assert.ok(
      dianaActAged.daysWithoutLogin >= 3,
      `Expected daysWithoutLogin >= 3, got ${dianaActAged.daysWithoutLogin}`
    );
    assert.ok(
      dianaActAged.daysWithoutRegisteringInfo !== null &&
        dianaActAged.daysWithoutRegisteringInfo >= 5,
      `Expected daysWithoutRegisteringInfo >= 5, got ${dianaActAged.daysWithoutRegisteringInfo}`
    );
    assert.ok(
      dianaActAged.daysAwayBeforeThisLogin !== null &&
        dianaActAged.daysAwayBeforeThisLogin >= 3,
      `Expected daysAwayBeforeThisLogin >= 3, got ${dianaActAged.daysAwayBeforeThisLogin}`
    );
    assert.equal(dianaActAged.hasRegisteredInfo, true);

    const assertNoDatabaseSecretsInPayload = async (serialized: string, label: string) => {
      const accountRows = await pool.query<{
        password: string | null;
        accessToken: string | null;
        refreshToken: string | null;
        idToken: string | null;
      }>('SELECT password, "accessToken", "refreshToken", "idToken" FROM "account"');
      for (const row of accountRows.rows) {
        for (const val of [row.password, row.accessToken, row.refreshToken, row.idToken]) {
          if (val) {
            forbiddenReportSecrets.add(val);
            assert.ok(!serialized.includes(val), `Account secret leaked in ${label}`);
          }
        }
      }
      const sessionRows = await pool.query<{ token: string }>('SELECT token FROM "session"');
      for (const row of sessionRows.rows) {
        if (row.token) {
          forbiddenReportSecrets.add(row.token);
          assert.ok(!serialized.includes(row.token), `Session token leaked in ${label}`);
        }
      }
      for (const secretVal of forbiddenReportSecrets) {
        assert.ok(!serialized.includes(secretVal), `Secret leaked in ${label}`);
      }
    };

    const serializeWorkbookText = (wb: ExcelJS.Workbook): string =>
      wb.worksheets.flatMap(s => sheetToStrings(s)).join('\n');

    // Verify admin users & activity-rewards report reflect Diana's aged inactivity + rewards with zero leaks
    const adminUsersAgedRes = await userAClient.json('/api/admin/users');
    assert.equal(adminUsersAgedRes.status, 200);
    assert.deepEqual(findForbiddenSecretKeys(adminUsersAgedRes.data, forbiddenSecretKeys), []);
    await assertNoDatabaseSecretsInPayload(
      JSON.stringify(adminUsersAgedRes.data),
      '/api/admin/users (aged)'
    );
    const dianaAdminAged = (adminUsersAgedRes.data as { users: AdminUserSummary[] }).users.find(
      u => u.id === userDId
    );
    assert.ok(dianaAdminAged, 'Diana must appear in /api/admin/users');
    assert.equal(dianaAdminAged.daysWithoutLogin, dianaActAged.daysWithoutLogin);
    assert.equal(dianaAdminAged.daysWithoutRegisteringInfo, dianaActAged.daysWithoutRegisteringInfo);
    assert.equal(dianaAdminAged.loginCount, dianaActAged.loginCount);
    assert.equal(dianaAdminAged.rewardPoints, 150);
    assert.equal(dianaAdminAged.rewardLevel, 'consistent');
    assert.equal(dianaAdminAged.currentStreak, 1);
    assert.equal(dianaAdminAged.bestStreak, 2);
    assert.equal(dianaAdminAged.unlockedBadgesCount, 2);

    const agedActivityWb = await downloadAdminReportWorkbook(userAClient, 'activity-rewards', 'en');
    assertWorkbookSafeAndSecretFree(agedActivityWb, 'activity-rewards', 'en');
    await assertNoDatabaseSecretsInPayload(
      serializeWorkbookText(agedActivityWb),
      'activity-rewards EN (aged)'
    );
    const agedActivitySheet = agedActivityWb.getWorksheet('Activity & Engagement')!;
    let agedDianaRow: ExcelJS.Row | undefined;
    agedActivitySheet.eachRow((row, idx) => {
      if (idx > 1 && row.getCell(1).value === userDId) {
        agedDianaRow = row;
      }
    });
    assert.ok(agedDianaRow, 'Diana row must appear in aged activity-rewards Excel report');
    assert.equal(agedDianaRow.getCell(6).value, dianaActAged.daysWithoutRegisteringInfo);
    assert.equal(agedDianaRow.getCell(13).value, dianaActAged.loginCount);
    assert.equal(agedDianaRow.getCell(14).value, dianaActAged.daysWithoutLogin);
    assert.equal(agedDianaRow.getCell(15).value, dianaActAged.daysAwayBeforeThisLogin);
    assert.equal(agedDianaRow.getCell(16).value, dianaActAged.daysWithoutRegisteringInfo);
    assert.equal(agedDianaRow.getCell(17).value, 150);
    assert.equal(agedDianaRow.getCell(18).value, DASHBOARD_TEXT.en.levels.consistent);
    assert.equal(agedDianaRow.getCell(19).value, 1);
    assert.equal(agedDianaRow.getCell(20).value, 2);
    assert.equal(agedDianaRow.getCell(21).value, `2 / ${REWARD_BADGE_META.length}`);
    assert.equal(agedDianaRow.getCell(22).value, 1);

    // Sign in again via /api/auth/sign-in/email -> daysWithoutLogin resets to 0, daysAwayBeforeThisLogin >= 3, loginCount increments
    const dianaSecondClient = new CookieClient(resolvedBaseURL);
    const signInD2 = await dianaSecondClient.json('/api/auth/sign-in/email', {
      method: 'POST',
      body: { email: userDEmail, password: userDPassword }
    });
    assert.equal(signInD2.status, 200);

    const dianaAfterLoginRes = await dianaSecondClient.json('/api/user/activity');
    assert.equal(dianaAfterLoginRes.status, 200);
    const dianaActAfterLogin = dianaAfterLoginRes.data as UserActivitySummary;
    assert.equal(dianaActAfterLogin.daysWithoutLogin, 0);
    assert.ok(
      dianaActAfterLogin.daysAwayBeforeThisLogin !== null &&
        dianaActAfterLogin.daysAwayBeforeThisLogin >= 3,
      `Expected daysAwayBeforeThisLogin >= 3, got ${dianaActAfterLogin.daysAwayBeforeThisLogin}`
    );
    assert.equal(dianaActAfterLogin.loginCount, dianaActAged.loginCount + 1);
    assert.ok(
      dianaActAfterLogin.daysWithoutRegisteringInfo !== null &&
        dianaActAfterLogin.daysWithoutRegisteringInfo >= 5
    );

    // Save meaningful progress via PUT /api/progress -> daysWithoutRegisteringInfo immediately resets to 0
    const progressD2: Progress = {
      ...progressD1,
      completedWorkouts: ['1-1'],
      wellness: {
        date: '2026-12-01',
        waterGlasses: 4,
        habits: { sleep: true, mobility: false, creatine: true, steps: false }
      }
    };
    const saveD2 = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 1, progress: progressD2 }
    });
    assert.equal(saveD2.status, 200);
    assert.deepEqual(saveD2.data, { revision: 2 });

    const dianaAfterSaveRes = await dianaSecondClient.json('/api/user/activity');
    assert.equal(dianaAfterSaveRes.status, 200);
    const dianaActAfterSave = dianaAfterSaveRes.data as UserActivitySummary;
    assert.equal(dianaActAfterSave.daysWithoutRegisteringInfo, 0);
    assert.equal(dianaActAfterSave.hasRegisteredInfo, true);
    assert.equal(dianaActAfterSave.daysWithoutLogin, 0);
    assert.equal(dianaActAfterSave.loginCount, dianaActAged.loginCount + 1);
    assert.ok(
      dianaActAfterSave.daysAwayBeforeThisLogin !== null &&
        dianaActAfterSave.daysAwayBeforeThisLogin >= 3
    );

    // Re-verify /api/admin/users and activity-rewards Excel report after sign-in & meaningful save
    const adminUsersResetRes = await userAClient.json('/api/admin/users');
    assert.equal(adminUsersResetRes.status, 200);
    assert.deepEqual(findForbiddenSecretKeys(adminUsersResetRes.data, forbiddenSecretKeys), []);
    await assertNoDatabaseSecretsInPayload(
      JSON.stringify(adminUsersResetRes.data),
      '/api/admin/users (reset)'
    );
    const dianaAdminReset = (adminUsersResetRes.data as { users: AdminUserSummary[] }).users.find(
      u => u.id === userDId
    );
    assert.ok(dianaAdminReset);
    assert.equal(dianaAdminReset.daysWithoutLogin, 0);
    assert.equal(dianaAdminReset.daysWithoutRegisteringInfo, 0);
    assert.equal(dianaAdminReset.loginCount, dianaActAged.loginCount + 1);
    assert.ok(
      dianaAdminReset.daysAwayBeforeThisLogin !== null &&
        dianaAdminReset.daysAwayBeforeThisLogin >= 3
    );
    assert.equal(dianaAdminReset.rewardPoints, 150);
    assert.equal(dianaAdminReset.rewardLevel, 'consistent');
    assert.equal(dianaAdminReset.currentStreak, 1);
    assert.equal(dianaAdminReset.bestStreak, 2);
    assert.equal(dianaAdminReset.unlockedBadgesCount, 2);

    const resetActivityEsWb = await downloadAdminReportWorkbook(userAClient, 'activity-rewards', 'es');
    assertWorkbookSafeAndSecretFree(resetActivityEsWb, 'activity-rewards', 'es');
    await assertNoDatabaseSecretsInPayload(
      serializeWorkbookText(resetActivityEsWb),
      'activity-rewards ES (reset)'
    );
    const resetActivityEsSheet = resetActivityEsWb.getWorksheet('Actividad y Logros')!;
    let resetDianaEsRow: ExcelJS.Row | undefined;
    resetActivityEsSheet.eachRow((row, idx) => {
      if (idx > 1 && row.getCell(1).value === userDId) {
        resetDianaEsRow = row;
      }
    });
    assert.ok(resetDianaEsRow, 'Diana row must appear in ES activity-rewards Excel report');
    assert.equal(resetDianaEsRow.getCell(6).value, 0);
    assert.equal(resetDianaEsRow.getCell(13).value, dianaActAged.loginCount + 1);
    assert.equal(resetDianaEsRow.getCell(14).value, 0);
    assert.ok(Number(resetDianaEsRow.getCell(15).value) >= 3);
    assert.equal(resetDianaEsRow.getCell(16).value, 0);
    assert.equal(resetDianaEsRow.getCell(17).value, 150);
    assert.equal(resetDianaEsRow.getCell(18).value, DASHBOARD_TEXT.es.levels.consistent);
    assert.equal(resetDianaEsRow.getCell(19).value, 1);
    assert.equal(resetDianaEsRow.getCell(20).value, 2);
    assert.equal(resetDianaEsRow.getCell(21).value, `2 / ${REWARD_BADGE_META.length}`);
    assert.equal(resetDianaEsRow.getCell(22).value, 1);
    console.log('[verify-api] 19. Login & activity inactivity tracking checks passed.');

    // 20. Daily Completion Meter, Reward System, Excel Overview Rewards, Validation & Legacy Compatibility
    const completionToday = '2026-12-01';

    // 20a. calculateDailyCompletion unit checks: 0%, 25%, 50%, 75%, fractional, stale date, and 100%
    const comp0 = calculateDailyCompletion({
      progress: initialProgress(),
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 0,
      todayDate: completionToday
    });
    assert.equal(comp0.percent, 0);
    assert.equal(comp0.remainingPercent, 100);
    assert.equal(comp0.completedPillars, 0);
    assert.equal(comp0.remainingPillars, 4);
    assert.equal(comp0.isComplete, false);
    assert.equal(comp0.canClaimDailyReward, false);
    assert.equal(comp0.alreadyClaimedToday, false);
    assert.deepEqual(
      comp0.pillars.map(p => ({ id: p.id, remaining: p.remaining, isComplete: p.isComplete })),
      [
        { id: 'hydration', remaining: 8, isComplete: false },
        { id: 'habits', remaining: 4, isComplete: false },
        { id: 'meals', remaining: 5, isComplete: false },
        { id: 'workout', remaining: 12, isComplete: false }
      ]
    );

    const prog25: Progress = {
      ...initialProgress(),
      wellness: {
        date: completionToday,
        waterGlasses: 8,
        habits: { sleep: false, mobility: false, creatine: false, steps: false }
      }
    };
    const comp25 = calculateDailyCompletion({
      progress: prog25,
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 0,
      todayDate: completionToday
    });
    assert.equal(comp25.percent, 25);
    assert.equal(comp25.remainingPercent, 75);
    assert.equal(comp25.completedPillars, 1);
    assert.equal(comp25.remainingPillars, 3);
    assert.deepEqual(
      comp25.pillars.map(p => p.remaining),
      [0, 4, 5, 12]
    );

    const prog50: Progress = {
      ...prog25,
      wellness: {
        date: completionToday,
        waterGlasses: 8,
        habits: { sleep: true, mobility: true, creatine: true, steps: true }
      }
    };
    const comp50 = calculateDailyCompletion({
      progress: prog50,
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 0,
      todayDate: completionToday
    });
    assert.equal(comp50.percent, 50);
    assert.equal(comp50.remainingPercent, 50);
    assert.equal(comp50.completedPillars, 2);
    assert.equal(comp50.remainingPillars, 2);
    assert.deepEqual(
      comp50.pillars.map(p => p.remaining),
      [0, 0, 5, 12]
    );

    const prog75: Progress = {
      ...prog50,
      loggedMeals: ['1-Monday-m1', '1-Monday-m2', '1-Monday-m3', '1-Monday-m4', '1-Monday-m5']
    };
    const comp75 = calculateDailyCompletion({
      progress: prog75,
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 0,
      todayDate: completionToday
    });
    assert.equal(comp75.percent, 75);
    assert.equal(comp75.remainingPercent, 25);
    assert.equal(comp75.completedPillars, 3);
    assert.equal(comp75.remainingPillars, 1);
    assert.deepEqual(
      comp75.pillars.map(p => p.remaining),
      [0, 0, 0, 12]
    );

    const compPartial = calculateDailyCompletion({
      progress: {
        ...initialProgress(),
        wellness: {
          date: completionToday,
          waterGlasses: 4,
          habits: { sleep: true, mobility: false, creatine: true, steps: false }
        },
        loggedMeals: ['1-Monday-m1', '1-Monday-m2', '1-Monday-m3']
      },
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 6,
      todayDate: completionToday
    });
    assert.equal(compPartial.percent, 53);
    assert.equal(compPartial.remainingPercent, 47);
    assert.equal(compPartial.isComplete, false);
    assert.deepEqual(
      compPartial.pillars.map(p => p.remaining),
      [4, 2, 2, 6]
    );

    // Stale wellness.date does not carry over hydration/habits into today's completion
    const compStaleWellness = calculateDailyCompletion({
      progress: {
        ...prog50,
        wellness: {
          date: '2026-11-01',
          waterGlasses: 8,
          habits: { sleep: true, mobility: true, creatine: true, steps: true }
        }
      },
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 0,
      todayDate: completionToday
    });
    assert.equal(compStaleWellness.percent, 0);
    assert.equal(compStaleWellness.remainingPercent, 100);
    assert.deepEqual(
      compStaleWellness.pillars.map(p => p.remaining),
      [8, 4, 5, 12]
    );

    const prog100: Progress = {
      ...prog75,
      completedWorkouts: ['1-1']
    };
    const comp100 = calculateDailyCompletion({
      progress: prog100,
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 12,
      todayDate: completionToday
    });
    assert.equal(comp100.percent, 100);
    assert.equal(comp100.remainingPercent, 0);
    assert.equal(comp100.completedPillars, 4);
    assert.equal(comp100.remainingPillars, 0);
    assert.equal(comp100.isComplete, true);
    assert.equal(comp100.canClaimDailyReward, true);
    assert.equal(comp100.alreadyClaimedToday, false);
    assert.deepEqual(
      comp100.pillars.map(p => ({ remaining: p.remaining, isComplete: p.isComplete })),
      [
        { remaining: 0, isComplete: true },
        { remaining: 0, isComplete: true },
        { remaining: 0, isComplete: true },
        { remaining: 0, isComplete: true }
      ]
    );

    // 20b. claimDailyCompletionReward & getRewardLevel unit tests
    const rookieLevel = getRewardLevel(0);
    assert.equal(rookieLevel.key, 'rookie');
    assert.equal(rookieLevel.nextKey, 'consistent');
    assert.equal(rookieLevel.pointsToNext, 150);

    const day1Claim = claimDailyCompletionReward(emptyRewards(), comp100, '2026-11-25');
    assert.equal(day1Claim.alreadyClaimed, false);
    assert.deepEqual(day1Claim.newlyUnlockedBadges, [
      'first-day-complete',
      'hydration-hero',
      'habit-master',
      'macro-pro',
      'iron-finisher'
    ]);
    assert.equal(day1Claim.pointsEarned, DAILY_COMPLETION_XP + 5 * BADGE_UNLOCK_XP);
    assert.equal(day1Claim.nextRewards.points, 225);
    assert.equal(day1Claim.nextRewards.currentStreak, 1);
    assert.equal(day1Claim.nextRewards.bestStreak, 1);
    assert.deepEqual(day1Claim.nextRewards.claimedDates, ['2026-11-25']);
    assert.equal(getRewardLevel(day1Claim.nextRewards.points).key, 'consistent');

    // Duplicate same-day claim must award 0 XP and keep rewards unchanged
    const dupDay1Claim = claimDailyCompletionReward(day1Claim.nextRewards, comp100, '2026-11-25');
    assert.equal(dupDay1Claim.alreadyClaimed, true);
    assert.equal(dupDay1Claim.pointsEarned, 0);
    assert.deepEqual(dupDay1Claim.newlyUnlockedBadges, []);
    assert.deepEqual(dupDay1Claim.nextRewards, day1Claim.nextRewards);

    const compAlreadyClaimed = calculateDailyCompletion({
      progress: { ...prog100, rewards: day1Claim.nextRewards },
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 12,
      todayDate: '2026-11-25'
    });
    assert.equal(compAlreadyClaimed.alreadyClaimedToday, true);
    assert.equal(compAlreadyClaimed.canClaimDailyReward, false);

    // Incomplete day cannot claim reward
    const incompleteClaim = claimDailyCompletionReward(day1Claim.nextRewards, comp75, '2026-11-26');
    assert.equal(incompleteClaim.alreadyClaimed, false);
    assert.equal(incompleteClaim.pointsEarned, 0);
    assert.deepEqual(incompleteClaim.nextRewards, day1Claim.nextRewards);

    // Consecutive 7-day streak progression + streak-3, points-500, streak-7 & level thresholds
    const day2Claim = claimDailyCompletionReward(day1Claim.nextRewards, comp100, '2026-11-26');
    assert.equal(day2Claim.pointsEarned, DAILY_COMPLETION_XP);
    assert.equal(day2Claim.nextRewards.points, 325);
    assert.equal(day2Claim.nextRewards.currentStreak, 2);
    assert.equal(day2Claim.nextRewards.bestStreak, 2);

    const day3Claim = claimDailyCompletionReward(day2Claim.nextRewards, comp100, '2026-11-27');
    assert.deepEqual(day3Claim.newlyUnlockedBadges, ['streak-3']);
    assert.equal(day3Claim.pointsEarned, DAILY_COMPLETION_XP + BADGE_UNLOCK_XP);
    assert.equal(day3Claim.nextRewards.points, 450);
    assert.equal(day3Claim.nextRewards.currentStreak, 3);
    assert.equal(day3Claim.nextRewards.bestStreak, 3);
    assert.equal(getRewardLevel(day3Claim.nextRewards.points).key, 'iron-athlete');

    const day4Claim = claimDailyCompletionReward(day3Claim.nextRewards, comp100, '2026-11-28');
    assert.deepEqual(day4Claim.newlyUnlockedBadges, ['points-500']);
    assert.equal(day4Claim.pointsEarned, DAILY_COMPLETION_XP + BADGE_UNLOCK_XP);
    assert.equal(day4Claim.nextRewards.points, 575);
    assert.equal(day4Claim.nextRewards.currentStreak, 4);
    assert.equal(day4Claim.nextRewards.bestStreak, 4);

    const day5Claim = claimDailyCompletionReward(day4Claim.nextRewards, comp100, '2026-11-29');
    assert.equal(day5Claim.nextRewards.points, 675);
    assert.equal(day5Claim.nextRewards.currentStreak, 5);

    const day6Claim = claimDailyCompletionReward(day5Claim.nextRewards, comp100, '2026-11-30');
    assert.equal(day6Claim.nextRewards.points, 775);
    assert.equal(day6Claim.nextRewards.currentStreak, 6);

    const day7Claim = claimDailyCompletionReward(day6Claim.nextRewards, comp100, '2026-12-01');
    assert.deepEqual(day7Claim.newlyUnlockedBadges, ['streak-7']);
    assert.equal(day7Claim.pointsEarned, DAILY_COMPLETION_XP + BADGE_UNLOCK_XP);
    assert.equal(day7Claim.nextRewards.points, 900);
    assert.equal(day7Claim.nextRewards.currentStreak, 7);
    assert.equal(day7Claim.nextRewards.bestStreak, 7);
    assert.equal(day7Claim.nextRewards.unlockedBadges.length, REWARD_BADGE_META.length);
    assert.equal(day7Claim.nextRewards.claimedDates.length, 7);

    const eliteLevel = getRewardLevel(day7Claim.nextRewards.points);
    assert.equal(eliteLevel.key, 'elite');
    assert.equal(eliteLevel.nextKey, 'legend');
    assert.equal(eliteLevel.pointsToNext, 600);

    const legendLevel = getRewardLevel(1500);
    assert.equal(legendLevel.key, 'legend');
    assert.equal(legendLevel.nextKey, null);
    assert.equal(legendLevel.pointsToNext, 0);
    assert.equal(legendLevel.progressPercent, 100);

    // Skipping a day resets currentStreak to 1 while preserving bestStreak
    const gapDayClaim = claimDailyCompletionReward(day7Claim.nextRewards, comp100, '2026-12-03');
    assert.equal(gapDayClaim.nextRewards.currentStreak, 1);
    assert.equal(gapDayClaim.nextRewards.bestStreak, 7);

    // 20c. Persist claimed rewards via PUT /api/progress, reload via GET /api/progress, and verify /api/export/excel Overview
    const progressDWithRewards: Progress = {
      ...progressD2,
      ...prog100,
      rewards: day7Claim.nextRewards
    };
    const saveDRewards = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 2, progress: progressDWithRewards }
    });
    assert.equal(saveDRewards.status, 200);
    assert.deepEqual(saveDRewards.data, { revision: 3 });

    const reloadDRewards = await dianaSecondClient.json('/api/progress');
    assert.equal(reloadDRewards.status, 200);
    assert.ok(isSavedProgress(reloadDRewards.data));
    assert.deepEqual(reloadDRewards.data.progress.rewards, day7Claim.nextRewards);

    const dianaEnWb = await loadWorkbook(dianaSecondClient, 'en');
    const dianaEnOverview = new Map<string, unknown>();
    dianaEnWb.getWorksheet(enSheets.overview)!.eachRow((row, idx) => {
      if (idx === 1) return;
      dianaEnOverview.set(String(row.getCell(1).value), row.getCell(2).value);
    });
    assert.equal(dianaEnOverview.get(EXCEL_TEXT.en.overview.rewardPoints), 900);
    assert.equal(
      dianaEnOverview.get(EXCEL_TEXT.en.overview.rewardLevel),
      EXCEL_TEXT.en.overview.rewardLevelLabels.elite
    );
    assert.equal(dianaEnOverview.get(EXCEL_TEXT.en.overview.currentStreak), 7);
    assert.equal(dianaEnOverview.get(EXCEL_TEXT.en.overview.bestStreak), 7);
    assert.equal(
      dianaEnOverview.get(EXCEL_TEXT.en.overview.badgesUnlocked),
      `8 / ${REWARD_BADGE_META.length}`
    );
    assert.equal(dianaEnOverview.get(EXCEL_TEXT.en.overview.dailyClaimedDays), 7);

    const dianaEsWb = await loadWorkbook(dianaSecondClient, 'es');
    const dianaEsOverview = new Map<string, unknown>();
    dianaEsWb.getWorksheet(esSheets.overview)!.eachRow((row, idx) => {
      if (idx === 1) return;
      dianaEsOverview.set(String(row.getCell(1).value), row.getCell(2).value);
    });
    assert.equal(dianaEsOverview.get(EXCEL_TEXT.es.overview.rewardPoints), 900);
    assert.equal(
      dianaEsOverview.get(EXCEL_TEXT.es.overview.rewardLevel),
      EXCEL_TEXT.es.overview.rewardLevelLabels.elite
    );
    assert.equal(dianaEsOverview.get(EXCEL_TEXT.es.overview.currentStreak), 7);
    assert.equal(dianaEsOverview.get(EXCEL_TEXT.es.overview.bestStreak), 7);
    assert.equal(
      dianaEsOverview.get(EXCEL_TEXT.es.overview.badgesUnlocked),
      `8 / ${REWARD_BADGE_META.length}`
    );
    assert.equal(dianaEsOverview.get(EXCEL_TEXT.es.overview.dailyClaimedDays), 7);

    // 20d. Reject invalid rewards payloads with HTTP 400
    const invalidRewardCases: Array<{ label: string; rewards: unknown }> = [
      { label: 'points: -1', rewards: { ...day7Claim.nextRewards, points: -1 } },
      { label: 'points: 1000001', rewards: { ...day7Claim.nextRewards, points: 1000001 } },
      { label: 'points: 12.5', rewards: { ...day7Claim.nextRewards, points: 12.5 } },
      {
        label: 'invalid badge ID',
        rewards: { ...day7Claim.nextRewards, unlockedBadges: ['bogus-badge'] }
      },
      {
        label: 'duplicate badge ID',
        rewards: {
          ...day7Claim.nextRewards,
          unlockedBadges: ['first-day-complete', 'first-day-complete']
        }
      },
      {
        label: 'bad date format',
        rewards: { ...day7Claim.nextRewards, claimedDates: ['2026/12/01'] }
      },
      {
        label: 'invalid calendar date',
        rewards: { ...day7Claim.nextRewards, claimedDates: ['2026-02-30'] }
      },
      {
        label: 'duplicate claimed date',
        rewards: { ...day7Claim.nextRewards, claimedDates: ['2026-12-01', '2026-12-01'] }
      },
      {
        label: 'negative currentStreak',
        rewards: { ...day7Claim.nextRewards, currentStreak: -1 }
      },
      {
        label: 'excessive bestStreak',
        rewards: { ...day7Claim.nextRewards, bestStreak: 3651 }
      }
    ];
    for (const invalidCase of invalidRewardCases) {
      const badRewardsPut = await dianaSecondClient.json('/api/progress', {
        method: 'PUT',
        body: {
          revision: 3,
          progress: { ...progressDWithRewards, rewards: invalidCase.rewards }
        }
      });
      assert.equal(
        badRewardsPut.status,
        400,
        `Expected 400 for invalid rewards (${invalidCase.label})`
      );
    }

    // Confirm valid saved rewards remained untouched after rejected payloads
    const reloadAfterInvalidRewards = await dianaSecondClient.json('/api/progress');
    assert.equal(reloadAfterInvalidRewards.status, 200);
    assert.deepEqual(reloadAfterInvalidRewards.data, {
      revision: 3,
      progress: progressDWithRewards
    });

    // 20e. Legacy progress.json without rewards or sex defaults cleanly
    const parsedLegacyDirect = parseLegacyProgressFile(legacyPayload);
    assert.ok(parsedLegacyDirect !== null);
    assert.deepEqual(parsedLegacyDirect.rewards, emptyRewards());
    assert.equal(parsedLegacyDirect.profile.sex, null);

    const parsedLegacyWrapped = parseLegacyProgressFile({ progress: legacyPayload });
    assert.ok(parsedLegacyWrapped !== null);
    assert.deepEqual(parsedLegacyWrapped.rewards, emptyRewards());
    assert.equal(parsedLegacyWrapped.profile.sex, null);
    console.log('[verify-api] 20. Daily completion meter, reward engine, Excel overview, validation & legacy compatibility checks passed.');

    // 21. Sex-Aware Body Analytics (IMC/BMI, Est. Body Fat, Hydration, Protein & Daily Diet Targets)
    const maleEqualInput = { currentWeightKg: 75, heightCm: 172, sex: 'male' as const };
    const femaleEqualInput = { currentWeightKg: 75, heightCm: 172, sex: 'female' as const };

    const maleBmi = calculateBmiAnalysis(maleEqualInput);
    const femaleBmi = calculateBmiAnalysis(femaleEqualInput);
    assert.equal(maleBmi.bmi, 25.4);
    assert.equal(femaleBmi.bmi, 25.4);
    assert.equal(maleBmi.category, 'overweight');
    assert.equal(femaleBmi.category, 'overweight');
    assert.deepEqual(maleBmi.optimalBmiRange, [20.0, 24.9]);
    assert.deepEqual(femaleBmi.optimalBmiRange, [18.5, 23.9]);
    assert.ok(
      maleBmi.idealWeightKg !== null &&
        femaleBmi.idealWeightKg !== null &&
        maleBmi.idealWeightKg > femaleBmi.idealWeightKg
    );
    assert.ok(
      maleBmi.estimatedBodyFatPct !== null &&
        femaleBmi.estimatedBodyFatPct !== null &&
        femaleBmi.estimatedBodyFatPct > maleBmi.estimatedBodyFatPct
    );
    assert.deepEqual(maleBmi.healthyBodyFatRange, [10, 20]);
    assert.deepEqual(femaleBmi.healthyBodyFatRange, [18, 28]);

    const maleHydration = calculateDailyHydration(maleEqualInput);
    const femaleHydration = calculateDailyHydration(femaleEqualInput);
    assert.ok(maleHydration.glasses > femaleHydration.glasses);
    assert.ok(maleHydration.targetLiters > femaleHydration.targetLiters);
    assert.equal(maleHydration.namTotalWaterLiters, 3.7);
    assert.equal(femaleHydration.namTotalWaterLiters, 2.7);
    assert.equal(calculateDailyHydration({ sex: 'male' }).glasses, 8);
    assert.equal(calculateDailyHydration({ sex: 'female' }).glasses, 6);

    const maleDiet = calculateDailyDietTargets({ ...maleEqualInput, goal: 'recomp' });
    const femaleDiet = calculateDailyDietTargets({ ...femaleEqualInput, goal: 'recomp' });
    assert.ok(maleDiet.bmr !== null && femaleDiet.bmr !== null && maleDiet.bmr > femaleDiet.bmr);
    assert.ok(maleDiet.tdee !== null && femaleDiet.tdee !== null && maleDiet.tdee > femaleDiet.tdee);
    assert.ok(maleDiet.kcal > femaleDiet.kcal);
    assert.ok(maleDiet.proteinG > femaleDiet.proteinG);
    assert.equal(getProteinGoalConfig('male').recomp.defaultMultiplier, 2.0);
    assert.equal(getProteinGoalConfig('female').recomp.defaultMultiplier, 1.8);
    assert.equal(
      4 * maleDiet.proteinG + 4 * maleDiet.carbsG + 9 * maleDiet.fatsG,
      maleDiet.kcal
    );
    assert.equal(
      4 * femaleDiet.proteinG + 4 * femaleDiet.carbsG + 9 * femaleDiet.fatsG,
      femaleDiet.kcal
    );

    const femaleNoWeightDiet = calculateDailyDietTargets({ sex: 'female', goal: 'recomp' });
    const maleNoWeightDiet = calculateDailyDietTargets({ sex: 'male', goal: 'recomp' });
    assert.equal(femaleNoWeightDiet.proteinG, 135);
    assert.equal(maleNoWeightDiet.proteinG, 180);
    assert.ok(maleNoWeightDiet.kcal > femaleNoWeightDiet.kcal);

    // Dynamic recalculation when height & weight change
    const heavierFemaleDiet = calculateDailyDietTargets({
      currentWeightKg: 82,
      heightCm: 175,
      sex: 'female',
      goal: 'muscle-gain'
    });
    assert.ok(heavierFemaleDiet.kcal > femaleDiet.kcal);
    assert.ok(
      calculateDailyHydration({ currentWeightKg: 82, heightCm: 175, sex: 'female' }).glasses >=
        femaleHydration.glasses
    );

    // Daily completion dynamically uses sex+weight hydration target
    const femaleSlimComp = calculateDailyCompletion({
      progress: {
        ...prog100,
        profile: { sex: 'female', startingWeight: 62, targetWeight: 58, heightCm: 165 },
        weightLogs: [{ week: 0, weight: 62 }],
        wellness: { ...prog100.wellness, waterGlasses: 5 }
      },
      selectedWeek: 1,
      selectedDay: 'Monday',
      workoutDayIndex: 1,
      totalWorkoutSets: 12,
      completedWorkoutSets: 12,
      todayDate: completionToday
    });
    assert.equal(femaleSlimComp.pillars[0].target, 5);
    assert.equal(femaleSlimComp.pillars[0].isComplete, true);
    assert.equal(femaleSlimComp.percent, 100);

    // Reject invalid profile.sex and out-of-range waterGlasses (> MAX_WATER_GLASSES)
    const badSexPut = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: {
        revision: 3,
        progress: {
          ...progressDWithRewards,
          profile: { ...progressDWithRewards.profile, sex: 'other' }
        }
      }
    });
    assert.equal(badSexPut.status, 400);

    const badWaterPut = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: {
        revision: 3,
        progress: {
          ...progressDWithRewards,
          wellness: { ...progressDWithRewards.wellness, waterGlasses: MAX_WATER_GLASSES + 1 }
        }
      }
    });
    assert.equal(badWaterPut.status, 400);

    // Save Female profile and verify DB persistence + Admin summary
    const progressDFemale: Progress = {
      ...progressDWithRewards,
      profile: { sex: 'female', startingWeight: 62, targetWeight: 58, heightCm: 165 },
      weightLogs: [{ week: 0, weight: 62 }],
      wellness: { ...progressDWithRewards.wellness, date: '2026-12-01', waterGlasses: 5 }
    };
    const saveDFemale = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 3, progress: progressDFemale }
    });
    assert.equal(saveDFemale.status, 200);
    assert.deepEqual(saveDFemale.data, { revision: 4 });

    const reloadDFemale = await dianaSecondClient.json('/api/progress');
    assert.equal(reloadDFemale.status, 200);
    assert.deepEqual(reloadDFemale.data, { revision: 4, progress: progressDFemale });

    const adminAfterFemaleRes = await userAClient.json('/api/admin/users');
    assert.equal(adminAfterFemaleRes.status, 200);
    const dianaAdminFemale = (adminAfterFemaleRes.data as { users: AdminUserSummary[] }).users.find(
      u => u.email === 'diana@example.com'
    );
    assert.ok(dianaAdminFemale);
    assert.equal(dianaAdminFemale.sex, 'female');
    assert.equal(dianaAdminFemale.hydrationTargetGlasses, 5);
    assert.ok(dianaAdminFemale.estimatedBodyFatPct !== null);
    assert.ok(dianaAdminFemale.dailyCalorieTarget > 1200);

    // Switch to Male profile (105 kg, 185 cm, 10 cups water) and verify persistence + scaling + Excel exports
    const progressDMale: Progress = {
      ...progressDFemale,
      profile: { sex: 'male', startingWeight: 105, targetWeight: 95, heightCm: 185 },
      weightLogs: [{ week: 0, weight: 105 }],
      wellness: { ...progressDFemale.wellness, waterGlasses: 10 }
    };
    const saveDMale = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 4, progress: progressDMale }
    });
    assert.equal(saveDMale.status, 200);
    assert.deepEqual(saveDMale.data, { revision: 5 });

    const adminAfterMaleRes = await userAClient.json('/api/admin/users');
    assert.equal(adminAfterMaleRes.status, 200);
    const dianaAdminMale = (adminAfterMaleRes.data as { users: AdminUserSummary[] }).users.find(
      u => u.email === 'diana@example.com'
    );
    assert.ok(dianaAdminMale);
    assert.equal(dianaAdminMale.sex, 'male');
    assert.equal(dianaAdminMale.waterGlasses, 10);
    assert.equal(dianaAdminMale.hydrationTargetGlasses, 10);
    assert.ok(dianaAdminMale.dailyCalorieTarget > dianaAdminFemale.dailyCalorieTarget);
    assert.ok(dianaAdminMale.dailyProteinTargetG > dianaAdminFemale.dailyProteinTargetG);

    const dianaMaleEnWb = await loadWorkbook(dianaSecondClient, 'en');
    const dianaMaleEnOverview = new Map<string, unknown>();
    dianaMaleEnWb.getWorksheet(enSheets.overview)!.eachRow((row, idx) => {
      if (idx === 1) return;
      dianaMaleEnOverview.set(String(row.getCell(1).value), row.getCell(2).value);
    });
    assert.equal(dianaMaleEnOverview.get(EXCEL_TEXT.en.overview.sex), EXCEL_TEXT.en.overview.sexMale);
    assert.equal(
      dianaMaleEnOverview.get(EXCEL_TEXT.en.overview.dailyCalorieTarget),
      dianaAdminMale.dailyCalorieTarget
    );
    assert.equal(
      dianaMaleEnOverview.get(EXCEL_TEXT.en.overview.dailyCarbsTarget),
      dianaAdminMale.dailyCarbsTargetG
    );
    assert.equal(
      dianaMaleEnOverview.get(EXCEL_TEXT.en.overview.dailyFatsTarget),
      dianaAdminMale.dailyFatsTargetG
    );
    assert.equal(
      dianaMaleEnOverview.get(EXCEL_TEXT.en.overview.estimatedBodyFat),
      dianaAdminMale.estimatedBodyFatPct
    );
    assert.equal(
      dianaMaleEnOverview.get(EXCEL_TEXT.en.overview.dailyHydrationTarget),
      '10 cups (3.75 L)'
    );

    const dianaMaleEsWb = await loadWorkbook(dianaSecondClient, 'es');
    const dianaMaleEsOverview = new Map<string, unknown>();
    dianaMaleEsWb.getWorksheet(esSheets.overview)!.eachRow((row, idx) => {
      if (idx === 1) return;
      dianaMaleEsOverview.set(String(row.getCell(1).value), row.getCell(2).value);
    });
    assert.equal(dianaMaleEsOverview.get(EXCEL_TEXT.es.overview.sex), EXCEL_TEXT.es.overview.sexMale);
    assert.equal(
      dianaMaleEsOverview.get(EXCEL_TEXT.es.overview.dailyCalorieTarget),
      dianaAdminMale.dailyCalorieTarget
    );

    const adminDirWb = await downloadAdminReportWorkbook(userAClient, 'users-directory', 'es');
    const adminDirHeaderRow = adminDirWb.getWorksheet('Directorio de Usuarios')!.getRow(1);
    assert.equal(adminDirHeaderRow.getCell(24).value, 'Sexo');
    assert.equal(adminDirHeaderRow.getCell(25).value, 'Calorías Diarias (kcal)');
    assert.equal(adminDirHeaderRow.getCell(26).value, 'Meta Hidratación (Vasos)');

    const adminNutriWb = await downloadAdminReportWorkbook(userAClient, 'nutrition-protein', 'en');
    const adminNutriHeaderRow = adminNutriWb.getWorksheet('Nutrition & Protein')!.getRow(1);
    assert.equal(adminNutriHeaderRow.getCell(15).value, 'Sex');
    assert.equal(adminNutriHeaderRow.getCell(16).value, 'Daily Calories (kcal)');
    assert.equal(adminNutriHeaderRow.getCell(19).value, 'Hydration Target (Cups)');

    const adminBodyWb = await downloadAdminReportWorkbook(userAClient, 'body-analytics', 'es');
    const adminBodyHeaderRow = adminBodyWb.getWorksheet('Métricas Corporales y Peso')!.getRow(1);
    assert.equal(adminBodyHeaderRow.getCell(16).value, 'Sexo');
    assert.equal(adminBodyHeaderRow.getCell(17).value, 'Grasa Est. (%)');

    console.log('[verify-api] 21. Sex-aware IMC/BMI, hydration, protein, calories & Excel/admin sync checks passed.');

    // 22. Email Verification on Sign-Up, 403 Unverified Sign-In Block, Resend & Verification Link Flow
    assert.equal(resolveRequireEmailVerification({}), false);
    assert.equal(
      resolveRequireEmailVerification({ SMTP_HOST: 'smtp.example.com', EMAIL_FROM: 'no-reply@example.com' }),
      true
    );
    assert.equal(
      resolveRequireEmailVerification({ REQUIRE_EMAIL_VERIFICATION: 'true' }),
      true
    );
    assert.equal(
      resolveRequireEmailVerification({
        REQUIRE_EMAIL_VERIFICATION: 'false',
        SMTP_HOST: 'smtp.example.com',
        EMAIL_FROM: 'no-reply@example.com'
      }),
      false
    );

    const capturedVerifications: ResetCapture[] = [];
    const verifyServer = createServer();
    await new Promise<void>(resolve => verifyServer.listen(0, '127.0.0.1', resolve));
    const verifyAddr = verifyServer.address() as AddressInfo;
    const verifyBaseURL = `http://127.0.0.1:${verifyAddr.port}`;
    try {
      const verifyAuth = createAuth({
        pool,
        baseURL: verifyBaseURL,
        secret: 'verify-email-test-secret-at-least-32-chars!!',
        trustedOrigins: [verifyBaseURL],
        sendResetPassword: async () => {},
        sendVerificationEmail: async ({ user, url, token }) => {
          capturedVerifications.push({ email: user.email, url, token });
        },
        requireEmailVerification: true,
        onUserCreated: userId => recordUserLogin(pool, userId),
        onSessionCreated: userId => recordUserLogin(pool, userId)
      });
      const verifyApp = createApp({
        pool,
        auth: verifyAuth,
        trustedOrigins: [verifyBaseURL],
        isProd: false
      });
      verifyServer.on('request', verifyApp);

      const verifyClient = new CookieClient(verifyBaseURL);
      const verifyEmail = 'verify-user@example.com';
      const verifyPassword = 'VerifyStrongPassword1!';

      const signUpVerify = await verifyClient.json('/api/auth/sign-up/email', {
        method: 'POST',
        body: {
          name: 'Verified User',
          email: verifyEmail,
          password: verifyPassword,
          callbackURL: `${verifyBaseURL}/?verified=1`
        }
      });
      assert.equal(signUpVerify.status, 200);
      assert.equal((signUpVerify.data as { token: string | null }).token, null);
      assert.equal(capturedVerifications.length, 1);
      assert.equal(capturedVerifications[0].email, verifyEmail);
      assert.ok(capturedVerifications[0].token.length > 8);

      // Unverified account must NOT have a session or be allowed to sign in
      const unverifiedProgress = await verifyClient.json('/api/progress');
      assert.equal(unverifiedProgress.status, 401);

      const blockedSignIn = await verifyClient.json('/api/auth/sign-in/email', {
        method: 'POST',
        body: { email: verifyEmail, password: verifyPassword }
      });
      assert.equal(blockedSignIn.status, 403);

      // Resend verification email works and issues a verification link
      const resendRes = await verifyClient.json('/api/auth/send-verification-email', {
        method: 'POST',
        body: { email: verifyEmail, callbackURL: `${verifyBaseURL}/?verified=1` }
      });
      assert.equal(resendRes.status, 200);
      assert.ok(capturedVerifications.length >= 2);

      // Click the latest verification URL -> marks emailVerified=true in Postgres & auto-signs in
      const latestVerification = capturedVerifications.at(-1)!;
      const verifyPath = new URL(latestVerification.url).pathname + new URL(latestVerification.url).search;
      const clickVerifyRes = await verifyClient.request(verifyPath, {
        method: 'GET'
      });
      assert.ok(
        clickVerifyRes.status === 302 || clickVerifyRes.status === 200,
        `Expected 302 or 200 from verification link, got ${clickVerifyRes.status}`
      );

      const dbVerifiedRow = await pool.query<{ emailVerified: boolean }>(
        'SELECT "emailVerified" FROM "user" WHERE email = $1',
        [verifyEmail]
      );
      assert.equal(dbVerifiedRow.rows[0]?.emailVerified, true);

      // Fresh client can now sign in and access /api/progress
      const verifiedSignInClient = new CookieClient(verifyBaseURL);
      const verifiedSignIn = await verifiedSignInClient.json('/api/auth/sign-in/email', {
        method: 'POST',
        body: { email: verifyEmail, password: verifyPassword }
      });
      assert.equal(verifiedSignIn.status, 200);

      const verifiedProgress = await verifiedSignInClient.json('/api/progress');
      assert.equal(verifiedProgress.status, 200);
    } finally {
      await new Promise<void>(resolve => verifyServer.close(() => resolve()));
    }
    console.log('[verify-api] 22. Email verification on sign-up, 403 unverified block, resend & verification link flow passed.');

    // 23. Tape Measurement History (measurementLogs) & Weight/Measurements Reduction Progress %
    const sampleBodyProg: Progress = {
      ...initialProgress(),
      profile: { sex: 'male', startingWeight: 100, targetWeight: 80, heightCm: 180 },
      weightLogs: [
        { week: 0, weight: 100 },
        { week: 4, weight: 90 }
      ],
      measurements: { waist: 90, chest: 106, arms: 38, thighs: 58 },
      measurementLogs: [
        { date: '2026-11-01', waist: 100, chest: 110, arms: 40, thighs: 60 },
        { date: '2026-12-01', waist: 90, chest: 106, arms: 38, thighs: 58 }
      ]
    };
    const bodyProgSummary = calculateBodyProgressSummary(sampleBodyProg);
    assert.equal(bodyProgSummary.weightGoalProgressPct, 50);
    assert.equal(bodyProgSummary.weightChangeKg, -10);
    assert.equal(bodyProgSummary.weightReductionPct, 10);
    assert.equal(bodyProgSummary.measurementEntriesCount, 2);
    assert.equal(bodyProgSummary.comparedSitesCount, 4);
    assert.equal(bodyProgSummary.totalCmReduced, 18);
    assert.equal(bodyProgSummary.totalCmChange, -18);
    assert.equal(bodyProgSummary.measurementReductionPct, Number(((18 / 310) * 100).toFixed(1)));
    assert.equal(bodyProgSummary.waistChangeCm, -10);
    assert.equal(bodyProgSummary.waistReductionPct, 10);

    // Reject invalid measurementLogs (empty entry or unsorted/duplicate dates) with 400
    const badEmptyMeasLogPut = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: {
        revision: 5,
        progress: {
          ...progressDMale,
          measurementLogs: [{ date: '2026-12-01', waist: null, chest: null, arms: null, thighs: null }]
        }
      }
    });
    assert.equal(badEmptyMeasLogPut.status, 400);

    const badDupMeasLogPut = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: {
        revision: 5,
        progress: {
          ...progressDMale,
          measurementLogs: [
            { date: '2026-12-01', waist: 92, chest: 105, arms: 38, thighs: 59 },
            { date: '2026-12-01', waist: 91, chest: 105, arms: 38, thighs: 59 }
          ]
        }
      }
    });
    assert.equal(badDupMeasLogPut.status, 400);

    // Persist valid measurementLogs to PostgreSQL and reload
    const progressDMeasLogs: Progress = {
      ...progressDMale,
      measurements: { waist: 90, chest: 104, arms: 38.5, thighs: 58 },
      measurementLogs: [
        { date: '2026-11-15', waist: 95, chest: 106, arms: 39, thighs: 60 },
        { date: '2026-12-01', waist: 90, chest: 104, arms: 38.5, thighs: 58 }
      ]
    };
    const saveDMeasLogs = await dianaSecondClient.json('/api/progress', {
      method: 'PUT',
      body: { revision: 5, progress: progressDMeasLogs }
    });
    assert.equal(saveDMeasLogs.status, 200);
    assert.deepEqual(saveDMeasLogs.data, { revision: 6 });

    const reloadDMeasLogs = await dianaSecondClient.json('/api/progress');
    assert.equal(reloadDMeasLogs.status, 200);
    assert.deepEqual(reloadDMeasLogs.data, { revision: 6, progress: progressDMeasLogs });

    // Legacy progress.json without measurementLogs defaults cleanly to []
    const parsedLegacyForMeas = parseLegacyProgressFile(legacyPayload);
    assert.ok(parsedLegacyForMeas !== null);
    assert.deepEqual(parsedLegacyForMeas.measurementLogs, []);

    console.log('[verify-api] 23. Tape measurement history (measurementLogs) & weight/measurement reduction % checks passed.');

    // 24. Peptide Reference Library catalog integrity & bilingual category coverage
    assert.equal(PEPTIDE_LIBRARY.length, 73);
    const seenPeptideIds = new Set<number>();
    let newBadgeCount = 0;
    for (const entry of PEPTIDE_LIBRARY) {
      assert.ok(!seenPeptideIds.has(entry.id), `Duplicate peptide id ${entry.id}`);
      seenPeptideIds.add(entry.id);
      assert.ok(entry.name.trim().length > 0);
      assert.ok(entry.descriptionEs.trim().length > 0);
      assert.ok(entry.descriptionEn.trim().length > 0, `Missing English summary for peptide ${entry.id}`);
      assert.equal(entry.protocol.publicationStatus, 'requires_clinical_review');
      assert.ok(PEPTIDE_CATEGORIES.includes(entry.sourceCategory));
      assert.ok(PEPTIDES_TEXT.en.categories[entry.sourceCategory].length > 0);
      assert.ok(PEPTIDES_TEXT.es.categories[entry.sourceCategory].length > 0);
      for (const link of entry.research.sourceListedLinks) {
        assert.ok(link.startsWith('https://'), `Expected https research link, got ${link}`);
      }
      if (entry.sourceNewBadge) newBadgeCount += 1;
    }
    assert.equal(seenPeptideIds.size, 73);
    assert.equal(newBadgeCount, 8);
    console.log('[verify-api] 24. Peptide Reference Library (73 entries, 16 categories, clinical-review metadata) checks passed.');

    // 25. Peptide Tools (Panel totals, Schedule + .ics, Map areas, Stacks, Calculator acceptance example, Learn guides)
    let entriesWithSpecificLinks = 0;
    let totalSpecificLinks = 0;
    let totalUnresolvedLinks = 0;
    for (const entry of PEPTIDE_LIBRARY) {
      if (entry.research.sourceListedLinks.length > 0) entriesWithSpecificLinks += 1;
      totalSpecificLinks += entry.research.sourceListedLinks.length;
      totalUnresolvedLinks += entry.research.unresolvedSourceLinks;
    }
    assert.equal(entriesWithSpecificLinks, 35);
    assert.equal(totalSpecificLinks, 112);
    assert.equal(totalUnresolvedLinks, 108);
    assert.equal(REFERENCE_STACKS.length, 10);
    assert.equal(GUIDE_GROUPS.length, 4);
    assert.equal(GUIDES.length, 12);
    assert.equal(BODY_AREAS.length, 7);

    // Schedule recurrence (once, daily, weekly, 366 inclusive days limit) + .ics export
    assert.equal(isCalendarDate('2026-12-03'), true);
    assert.equal(isCalendarDate('2026-02-30'), false);

    const weeklyPlan = {
      id: 'plan-weekly-1',
      title: 'Recordatorio semanal; prueba, 1',
      start: '2026-12-01',
      end: '2026-12-22',
      frequency: 'weekly' as const,
      entries: [6, 62]
    };
    const weeklyEvents = scheduleEvents(weeklyPlan);
    assert.deepEqual(
      weeklyEvents.map(e => e.date),
      ['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-22']
    );
    assert.equal(weeklyEvents[0].uid, 'plan-weekly-1-2026-12-01');

    const ics = calendarFile(weeklyEvents, new Date('2026-12-01T12:00:00Z'));
    assert.ok(ics.includes('BEGIN:VCALENDAR'));
    assert.ok(ics.includes('UID:plan-weekly-1-2026-12-01@muscle-house'));
    assert.ok(ics.includes('DTSTART;VALUE=DATE:20261201'));
    assert.ok(ics.includes('SUMMARY:Recordatorio semanal\\; prueba\\, 1'));
    assert.ok(ics.includes('END:VCALENDAR'));

    // Range > 366 inclusive days rejected
    assert.deepEqual(
      scheduleEvents({
        ...weeklyPlan,
        start: '2026-01-01',
        end: '2027-01-02',
        frequency: 'daily'
      }),
      []
    );

    // Calculator acceptance example from muscle-house-peptide-tools.json
    const calcAccept = convertSolution({
      mass: '5',
      volume: '2',
      target: '250',
      unit: 'mcg',
      capacity: '0.5',
      graduationsPerMl: '100'
    });
    assert.ok(calcAccept !== null);
    assert.equal(calcAccept.concentration, 2.5);
    assert.equal(calcAccept.measuredMl, 0.1);
    assert.equal(calcAccept.marks, 10);
    assert.equal(calcAccept.portionCount, 20);
    assert.equal(calcAccept.exceedsAvailable, false);
    assert.equal(calcAccept.exceedsCapacity, false);

    // Decimal comma + overflow flags + invalid inputs
    const calcCommaOverflow = convertSolution({
      mass: '5',
      volume: '2',
      target: '6',
      unit: 'mg',
      capacity: '0,5',
      graduationsPerMl: '100'
    });
    assert.ok(calcCommaOverflow !== null);
    assert.equal(calcCommaOverflow.exceedsAvailable, true);
    assert.equal(calcCommaOverflow.exceedsCapacity, true);
    assert.equal(
      convertSolution({ mass: '0', volume: '2', target: '250', unit: 'mcg', capacity: '1' }),
      null
    );
    assert.equal(
      convertSolution({ mass: '5', volume: '-1', target: '250', unit: 'mcg', capacity: '1' }),
      null
    );
    console.log('[verify-api] 25. Peptide tools (totals, recurring schedule/.ics, 7 map areas, 10 stacks, calculator example, 12 guides) passed.');

    console.log('[verify-api] ALL CHECKS PASSED!');
  } finally {
    if (previousDatabaseSsl === undefined) {
      delete process.env.DATABASE_SSL;
    } else {
      process.env.DATABASE_SSL = previousDatabaseSsl;
    }

    if (httpServer) {
      await new Promise<void>(resolve => {
        httpServer!.close(() => resolve());
      });
    }
    await pool.end();
    await pgServer.stop();
    await pg.close();
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch(error => {
  console.error('[verify-api] FAILED:', error);
  process.exitCode = 1;
});
