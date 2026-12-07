import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import express, {
  type ErrorRequestHandler,
  type Express,
  type Request,
  type Response
} from 'express';
import type { Pool } from 'pg';
import {
  EMPTY_PEPTIDE_PROTOCOL_SECTIONS,
  MAX_PEPTIDE_PROTOCOL_LENGTH,
  PEPTIDE_PROTOCOL_SECTIONS,
  isValidAdminReportType,
  validateCustomExerciseInput,
  validateCustomExercisePatch,
  validateCustomMealInput,
  validateCustomMealPatch
} from '../catalog.js';
import type { PeptideProtocol, PeptideProtocolSections, ProtocolText } from '../catalog.js';
import { normalizeLang } from '../i18n.js';
import { PEPTIDE_LIBRARY } from '../peptides-data.js';
import { isSavedProgress } from '../progress.js';
import {
  getUserActivitySummary,
  hasMeaningfulRegisteredData,
  recordUserActivity
} from './activity-store.js';
import {
  buildAdminReportWorkbookBuffer,
  getAdminDatabaseSummary,
  listRecentReportExports,
  recordAdminReportExport
} from './admin-reports.js';
import { isUserAdmin, listAdminUsers } from './admin.js';
import type { AuthInstance, EnabledSocialProviders } from './auth.js';
import {
  createCustomExercise,
  createCustomMeal,
  deleteCustomExercise,
  deleteCustomMeal,
  getCustomExerciseById,
  getCustomMealById,
  listCustomExercises,
  listCustomMeals,
  updateCustomExercise,
  updateCustomMeal
} from './catalog-store.js';
import { checkDatabaseHealth } from './db.js';
import { buildProgressWorkbookBuffer } from './excel-export.js';
import { registerPeptideSchedules } from './peptide-schedules.js';
import { getUserProgress, saveUserProgress } from './progress-store.js';

export type CreateAppOptions = {
  pool: Pool;
  auth: AuthInstance;
  distDir?: string;
  trustedOrigins: readonly string[];
  enabledSocialProviders?: EnabledSocialProviders;
  adminEmails?: readonly string[];
  isProd?: boolean;
};

const DEFAULT_ENABLED_SOCIAL_PROVIDERS: EnabledSocialProviders = {
  google: false,
  facebook: false,
  apple: false
};

const jsonBodyParser = express.json({ limit: '256kb' });
const peptideIds = new Set(PEPTIDE_LIBRARY.map(entry => String(entry.id)));

function isProtocolText(value: unknown): value is ProtocolText {
  if (!value || typeof value !== 'object') return false;
  const { es, en } = value as Partial<ProtocolText>;
  return [es, en].every(text =>
    typeof text === 'string' && text.length <= MAX_PEPTIDE_PROTOCOL_LENGTH && !text.includes('\0'));
}

function isProtocolSections(value: unknown): value is PeptideProtocolSections {
  if (!value || typeof value !== 'object') return false;
  const sections = value as Partial<PeptideProtocolSections>;
  return PEPTIDE_PROTOCOL_SECTIONS.every(key => isProtocolText(sections[key]));
}

function parseJsonBody(req: Request, res: Response): Promise<boolean> {
  return new Promise(resolve => {
    jsonBodyParser(req, res, error => {
      if (!error) {
        resolve(true);
        return;
      }
      const errObj = error as { type?: string; status?: number };
      if (errObj.type === 'entity.too.large' || errObj.status === 413) {
        res.status(413).json({ error: 'Payload exceeds 256KB limit' });
      } else {
        res.status(400).json({ error: 'Malformed JSON payload' });
      }
      resolve(false);
    });
  });
}

function isAllowedOrigin(
  req: Request,
  origin: string,
  trustedOriginSet: ReadonlySet<string>
): boolean {
  const host = req.get('host');
  const sameOrigin = host ? `${req.protocol}://${host}` : null;
  return origin === sameOrigin || trustedOriginSet.has(origin);
}

function extractParamId(raw: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 128) return null;
  return trimmed;
}

/**
 * Builds the Express 5 application handling Better Auth, progress API, catalog, internal admin DB & Excel report APIs, healthcheck, and static files.
 */
export function createApp({
  pool,
  auth,
  distDir,
  trustedOrigins,
  enabledSocialProviders = DEFAULT_ENABLED_SOCIAL_PROVIDERS,
  adminEmails = [],
  isProd = false
}: CreateAppOptions): Express {
  const app = express();
  const authHandler = toNodeHandler(auth);
  const trustedOriginSet = new Set(trustedOrigins.map(origin => origin.replace(/\/+$/, '')));

  function enforceSameOrigin(req: Request, res: Response): boolean {
    const origin = req.get('origin');
    if (origin !== undefined && !isAllowedOrigin(req, origin, trustedOriginSet)) {
      res.status(403).json({ error: 'Same-origin requests only' });
      return false;
    }
    return true;
  }

  async function parseJsonMutation(req: Request, res: Response): Promise<boolean> {
    if (!enforceSameOrigin(req, res)) return false;
    const contentType = req.headers['content-type']?.split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
      res.status(415).json({ error: 'Use application/json' });
      return false;
    }
    return parseJsonBody(req, res);
  }

  async function requireSession(req: Request, res: Response) {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers)
    });
    if (!session?.user?.id) {
      res.status(401).json({ error: 'Authentication required' });
      return null;
    }
    return session;
  }

  async function requireAdminSession(req: Request, res: Response) {
    const session = await requireSession(req, res);
    if (!session) return null;
    const admin = await isUserAdmin(
      pool,
      { id: session.user.id, email: session.user.email },
      { isProd, adminEmails }
    );
    if (!admin) {
      res.status(403).json({ error: 'Admin access required' });
      return null;
    }
    return session;
  }

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  registerPeptideSchedules(app, {
    pool, parseMutation: parseJsonMutation,
    requireUser: async (req, res) => (await requireSession(req, res))?.user.id
  });

  app.get('/api/health', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const databaseHealthy = await checkDatabaseHealth(pool);
    const timestamp = new Date().toISOString();
    if (databaseHealthy) {
      res.status(200).json({ status: 'ok', database: 'ok', timestamp });
      return;
    }
    res.status(503).json({ status: 'degraded', database: 'error', timestamp });
  });

  app.get('/api/auth-providers', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ providers: enabledSocialProviders });
  });

  // Mount Better Auth before any JSON body parser so it consumes raw request streams directly.
  app.all('/api/auth/*splat', async (req, res) => {
    await authHandler(req, res);
  });

  app.all('/api/progress', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'GET' && req.method !== 'PUT') {
      res.setHeader('Allow', 'GET, PUT');
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const session = await requireSession(req, res);
    if (!session) return;
    const userId = session.user.id;

    if (req.method === 'GET') {
      const saved = await getUserProgress(pool, userId);
      res.status(200).json(saved);
      return;
    }

    if (!(await parseJsonMutation(req, res))) {
      return;
    }

    if (!isSavedProgress(req.body)) {
      res.status(400).json({ error: 'Invalid progress data' });
      return;
    }

    const rawLangHeader = req.get('x-app-lang');
    const preferredLang = rawLangHeader !== undefined ? normalizeLang(rawLangHeader) : undefined;

    const revision = await saveUserProgress(pool, userId, req.body, preferredLang);
    if (revision === null) {
      res.status(409).json({ error: 'Progress changed in another tab' });
      return;
    }

    if (hasMeaningfulRegisteredData(req.body.progress)) {
      await recordUserActivity(pool, userId);
    }

    res.status(200).json({ revision });
  });

  app.get('/api/user/activity', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireSession(req, res);
    if (!session) return;

    const activity = await getUserActivitySummary(pool, session.user.id);
    if (!activity) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.status(200).json(activity);
  });

  app.get('/api/catalog', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireSession(req, res);
    if (!session) return;

    const [exercises, meals] = await Promise.all([
      listCustomExercises(pool, { activeOnly: true }),
      listCustomMeals(pool, { activeOnly: true })
    ]);
    res.status(200).json({ exercises, meals });
  });

  app.get('/api/peptide-protocols/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!(await requireSession(req, res))) return;
    if (!peptideIds.has(req.params.id)) {
      res.status(404).json({ error: 'Peptide not found' });
      return;
    }
    const result = await pool.query<PeptideProtocol>(
      'SELECT text_es AS es, text_en AS en, revision, sections FROM peptide_protocols WHERE peptide_id = $1',
      [req.params.id]
    );
    res.json(result.rows[0] ?? { es: '', en: '', revision: 0, sections: EMPTY_PEPTIDE_PROTOCOL_SECTIONS });
  });

  app.put('/api/admin/peptide-protocols/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!(await requireAdminSession(req, res))) return;
    if (!(await parseJsonMutation(req, res))) return;
    if (!peptideIds.has(req.params.id)) {
      res.status(404).json({ error: 'Peptide not found' });
      return;
    }

    const input = (req.body ?? {}) as Partial<PeptideProtocol>;
    const { revision, sections } = input;
    if (!isProtocolText(input) || (sections !== undefined && !isProtocolSections(sections)) || typeof revision !== 'number' ||
      !Number.isInteger(revision) || revision < 0 || revision >= 2_147_483_647) {
      res.status(400).json({ error: 'Invalid protocol text or revision' });
      return;
    }

    const cleanSections = sections && Object.fromEntries(PEPTIDE_PROTOCOL_SECTIONS.map(key => [
      key, { es: sections[key].es.trim(), en: sections[key].en.trim() }
    ]));
    const result = await pool.query<PeptideProtocol>(
      `INSERT INTO peptide_protocols (peptide_id, text_es, text_en, revision, sections)
       SELECT $1::integer, $2, $3, 1, COALESCE($5::jsonb, $6::jsonb)
       WHERE $4::integer = 0 OR EXISTS (SELECT 1 FROM peptide_protocols WHERE peptide_id = $1)
       ON CONFLICT (peptide_id) DO UPDATE
       SET text_es = EXCLUDED.text_es, text_en = EXCLUDED.text_en,
           sections = COALESCE($5::jsonb, peptide_protocols.sections),
           revision = peptide_protocols.revision + 1, updated_at = NOW()
       WHERE peptide_protocols.revision = $4
       RETURNING text_es AS es, text_en AS en, revision, sections`,
      [req.params.id, input.es.trim(), input.en.trim(), revision, cleanSections ?? null, EMPTY_PEPTIDE_PROTOCOL_SECTIONS]
    );
    if (!result.rows[0]) {
      res.status(409).json({ error: 'Protocol has changed' });
      return;
    }
    res.json(result.rows[0]);
  });

  app.get('/api/admin/me', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireSession(req, res);
    if (!session) return;

    const isAdmin = await isUserAdmin(
      pool,
      { id: session.user.id, email: session.user.email },
      { isProd, adminEmails }
    );

    res.status(200).json({ isAdmin });
  });

  app.get('/api/admin/users', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;

    const users = await listAdminUsers(pool);
    res.status(200).json({ users });
  });

  app.get('/api/admin/database/summary', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;

    const [summary, recentExports] = await Promise.all([
      getAdminDatabaseSummary(pool),
      listRecentReportExports(pool, 15)
    ]);
    res.status(200).json({ summary, recentExports });
  });

  app.get('/api/admin/reports/excel', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;

    const rawType = req.query.type;
    if (rawType !== undefined && !isValidAdminReportType(rawType)) {
      res.status(400).json({ error: 'Invalid report type' });
      return;
    }
    const reportType = rawType ?? 'full-database';
    const lang = normalizeLang(req.query.lang);

    const { buffer, filename, rowCount } = await buildAdminReportWorkbookBuffer({
      pool,
      reportType,
      lang
    });
    await recordAdminReportExport(pool, {
      adminUserId: session.user.id,
      reportType,
      lang,
      rowCount
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(buffer);
  });

  app.get('/api/admin/exercises', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;

    const exercises = await listCustomExercises(pool);
    res.status(200).json({ exercises });
  });

  app.post('/api/admin/exercises', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;
    if (!(await parseJsonMutation(req, res))) return;

    const validated = validateCustomExerciseInput(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const exercise = await createCustomExercise(pool, validated.data, {
      createdBy: session.user.id,
      source: 'app'
    });

    res.status(201).json({ exercise });
  });

  app.patch('/api/admin/exercises/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;

    const id = extractParamId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid exercise id' });
      return;
    }
    if (!(await parseJsonMutation(req, res))) return;

    const validated = validateCustomExercisePatch(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const exercise = await updateCustomExercise(pool, id, validated.data);
    if (!exercise) {
      res.status(404).json({ error: 'Exercise not found' });
      return;
    }

    res.status(200).json({ exercise });
  });

  app.delete('/api/admin/exercises/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;
    if (!enforceSameOrigin(req, res)) return;

    const id = extractParamId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid exercise id' });
      return;
    }

    const existing = await getCustomExerciseById(pool, id);
    if (!existing) {
      res.status(404).json({ error: 'Exercise not found' });
      return;
    }

    await deleteCustomExercise(pool, id);
    res.status(200).json({ deleted: true, id });
  });

  app.get('/api/admin/meals', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;

    const meals = await listCustomMeals(pool);
    res.status(200).json({ meals });
  });

  app.post('/api/admin/meals', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;
    if (!(await parseJsonMutation(req, res))) return;

    const validated = validateCustomMealInput(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const meal = await createCustomMeal(pool, validated.data, {
      createdBy: session.user.id,
      source: 'app'
    });

    res.status(201).json({ meal });
  });

  app.patch('/api/admin/meals/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;

    const id = extractParamId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid meal id' });
      return;
    }
    if (!(await parseJsonMutation(req, res))) return;

    const validated = validateCustomMealPatch(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const meal = await updateCustomMeal(pool, id, validated.data);
    if (!meal) {
      res.status(404).json({ error: 'Meal not found' });
      return;
    }

    res.status(200).json({ meal });
  });

  app.delete('/api/admin/meals/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = await requireAdminSession(req, res);
    if (!session) return;
    if (!enforceSameOrigin(req, res)) return;

    const id = extractParamId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid meal id' });
      return;
    }

    const existing = await getCustomMealById(pool, id);
    if (!existing) {
      res.status(404).json({ error: 'Meal not found' });
      return;
    }

    await deleteCustomMeal(pool, id);
    res.status(200).json({ deleted: true, id });
  });

  app.get('/api/export/excel', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    const session = await requireSession(req, res);
    if (!session) return;
    const userId = session.user.id;

    const lang = normalizeLang(req.query.lang);
    const [savedProgress, customExercises, customMeals] = await Promise.all([
      getUserProgress(pool, userId),
      listCustomExercises(pool, { activeOnly: true }),
      listCustomMeals(pool, { activeOnly: true })
    ]);
    const buffer = await buildProgressWorkbookBuffer({
      user: {
        name: session.user.name,
        email: session.user.email
      },
      savedProgress,
      lang,
      customExercises,
      customMeals
    });

    const today = new Date().toISOString().slice(0, 10);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="muscle-house-pro-${lang}-${today}.xlsx"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(buffer);
  });

  app.all('/api', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ error: 'Not found' });
  });

  app.all('/api/*splat', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ error: 'Not found' });
  });

  if (distDir && existsSync(join(distDir, 'index.html'))) {
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          const normalized = filePath.replace(/\\/g, '/');
          if (normalized.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        }
      })
    );

    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(join(distDir, 'index.html'));
    });
  }

  const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    console.error('[server] Unhandled request error:', error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({ error: 'Internal server error' });
  };
  app.use(errorHandler);

  return app;
}
