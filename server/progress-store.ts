import type { Pool } from 'pg';
import {
  emptyProgress,
  initialProgress,
  isProgress,
  isSavedProgress,
  type Progress,
  type SavedProgress
} from '../progress.js';

export type ProgressColumnsRow = {
  revision: number | null;
  profile: unknown;
  completed_workouts: unknown;
  set_logs: unknown;
  exercise_overrides: unknown;
  logged_meals: unknown;
  meal_selections: unknown;
  protein_goal: unknown;
  wellness: unknown;
  fasting_active: boolean | null;
  fasting_hours: number | null;
  weight_logs: unknown;
  measurements: unknown;
  measurement_logs?: unknown;
  rewards: unknown;
};

type ProgressRow = {
  revision: number;
  profile: unknown;
  completed_workouts: unknown;
  set_logs: unknown;
  exercise_overrides: unknown;
  logged_meals: unknown;
  meal_selections: unknown;
  protein_goal: unknown;
  wellness: unknown;
  fasting_active: boolean;
  fasting_hours: number;
  weight_logs: unknown;
  measurements: unknown;
  measurement_logs?: unknown;
  rewards: unknown;
};

const INSERT_INITIAL_PROGRESS_SQL = `
  INSERT INTO user_progress (
    user_id,
    revision,
    profile,
    completed_workouts,
    set_logs,
    exercise_overrides,
    logged_meals,
    meal_selections,
    protein_goal,
    wellness,
    fasting_active,
    fasting_hours,
    weight_logs,
    measurements,
    measurement_logs,
    rewards,
    preferred_lang,
    updated_at
  )
  VALUES (
    $1,
    1,
    $2::jsonb,
    $3::jsonb,
    $4::jsonb,
    $5::jsonb,
    $6::jsonb,
    $7::jsonb,
    $8,
    $9::jsonb,
    $10,
    $11,
    $12::jsonb,
    $13::jsonb,
    $14::jsonb,
    $15::jsonb,
    $16,
    NOW()
  )
  ON CONFLICT (user_id) DO NOTHING
  RETURNING revision
`;

function serializeProgressParams(progress: Progress) {
  return [
    JSON.stringify(progress.profile),
    JSON.stringify(progress.completedWorkouts),
    JSON.stringify(progress.setLogs),
    JSON.stringify(progress.exerciseOverrides),
    JSON.stringify(progress.loggedMeals),
    JSON.stringify(progress.mealSelections),
    progress.proteinGoal,
    JSON.stringify(progress.wellness),
    progress.fastingActive,
    progress.fastingHours,
    JSON.stringify(progress.weightLogs),
    JSON.stringify(progress.measurements),
    JSON.stringify(progress.measurementLogs),
    JSON.stringify(progress.rewards)
  ] as const;
}

function normalizeProfileColumn(profile: unknown): unknown {
  if (
    profile !== null &&
    typeof profile === 'object' &&
    !Array.isArray(profile) &&
    !('sex' in profile)
  ) {
    return { sex: null, ...(profile as Record<string, unknown>) };
  }
  return profile;
}

function buildProgressCandidate(row: ProgressColumnsRow): unknown {
  return {
    profile: normalizeProfileColumn(row.profile),
    completedWorkouts: row.completed_workouts,
    setLogs: row.set_logs,
    exerciseOverrides: row.exercise_overrides,
    loggedMeals: row.logged_meals,
    mealSelections: row.meal_selections,
    proteinGoal: row.protein_goal,
    wellness: row.wellness,
    fastingActive: row.fasting_active,
    fastingHours: row.fasting_hours,
    weightLogs: row.weight_logs,
    measurements: row.measurements,
    measurementLogs: row.measurement_logs ?? [],
    rewards: row.rewards
  };
}

/**
 * Extracts a validated `Progress` from a joined `user_progress` row, falling back to `emptyProgress()` when absent or invalid.
 */
export function extractProgressFromRow(row: ProgressColumnsRow): Progress {
  if (row.revision === null) {
    return emptyProgress();
  }
  const candidate = buildProgressCandidate(row);
  return isProgress(candidate) ? candidate : emptyProgress();
}

function rowToProgress(userId: string, row: ProgressRow): SavedProgress {
  const candidate: unknown = {
    revision: row.revision,
    progress: buildProgressCandidate(row)
  };

  if (!isSavedProgress(candidate)) {
    throw new Error(`Stored progress for user ${userId} failed schema validation.`);
  }

  return candidate;
}

async function insertInitialProgress(
  pool: Pool,
  userId: string,
  progress: Progress,
  preferredLang: 'en' | 'es' = 'en'
): Promise<number | null> {
  const result = await pool.query<{ revision: number }>(INSERT_INITIAL_PROGRESS_SQL, [
    userId,
    ...serializeProgressParams(progress),
    preferredLang
  ]);
  return result.rows[0]?.revision ?? null;
}

/**
 * Loads and validates a user's saved progress, returning revision 0 defaults when none exists yet.
 */
export async function getUserProgress(pool: Pool, userId: string): Promise<SavedProgress> {
  const result = await pool.query<ProgressRow>(
    `
      SELECT
        revision,
        profile,
        completed_workouts,
        set_logs,
        exercise_overrides,
        logged_meals,
        meal_selections,
        protein_goal,
        wellness,
        fasting_active,
        fasting_hours,
        weight_logs,
        measurements,
        measurement_logs,
        rewards
      FROM user_progress
      WHERE user_id = $1
    `,
    [userId]
  );

  const row = result.rows[0];
  if (!row) {
    return { revision: 0, progress: initialProgress() };
  }

  return rowToProgress(userId, row);
}

/**
 * Persists user progress using optimistic concurrency on `revision`.
 * Returns the new revision number, or `null` on revision conflict.
 */
export async function saveUserProgress(
  pool: Pool,
  userId: string,
  next: SavedProgress,
  preferredLang?: 'en' | 'es'
): Promise<number | null> {
  if (next.revision === 0) {
    return insertInitialProgress(pool, userId, next.progress, preferredLang ?? 'en');
  }

  const result = await pool.query<{ revision: number }>(
    `
      UPDATE user_progress
      SET
        profile = $3::jsonb,
        completed_workouts = $4::jsonb,
        set_logs = $5::jsonb,
        exercise_overrides = $6::jsonb,
        logged_meals = $7::jsonb,
        meal_selections = $8::jsonb,
        protein_goal = $9,
        wellness = $10::jsonb,
        fasting_active = $11,
        fasting_hours = $12,
        weight_logs = $13::jsonb,
        measurements = $14::jsonb,
        measurement_logs = $15::jsonb,
        rewards = $16::jsonb,
        preferred_lang = COALESCE($17::text, preferred_lang),
        revision = revision + 1,
        updated_at = NOW()
      WHERE user_id = $1 AND revision = $2
      RETURNING revision
    `,
    [userId, next.revision, ...serializeProgressParams(next.progress), preferredLang ?? null]
  );

  return result.rows[0]?.revision ?? null;
}

/**
 * Updates a user's stored UI language preference when a progress row already exists.
 */
export async function setUserPreferredLang(
  pool: Pool,
  userId: string,
  lang: 'en' | 'es'
): Promise<void> {
  await pool.query(
    `
      UPDATE user_progress
      SET preferred_lang = $2, updated_at = NOW()
      WHERE user_id = $1
    `,
    [userId, lang]
  );
}

/**
 * Inserts progress once at revision 1 if the user has no existing row; never overwrites existing data.
 */
export async function importProgressOnce(
  pool: Pool,
  userId: string,
  progress: Progress
): Promise<{ imported: true; revision: number } | { imported: false; reason: 'already-exists' }> {
  if (!isProgress(progress)) {
    throw new Error('Cannot import invalid progress payload.');
  }

  const revision = await insertInitialProgress(pool, userId, progress);
  if (revision === null) {
    return { imported: false, reason: 'already-exists' };
  }
  return { imported: true, revision };
}
