import type { Pool } from 'pg';
import type { UserActivitySummary } from '../catalog.js';
import type { Progress } from '../progress.js';
import { extractProgressFromRow, type ProgressColumnsRow } from './progress-store.js';

type ActivityJoinedRow = ProgressColumnsRow & {
  account_created_at: Date | string;
  last_login_at: Date | string | null;
  previous_login_at: Date | string | null;
  last_activity_at: Date | string | null;
  login_count: number | null;
  progress_updated_at: Date | string | null;
};

export type ComputeActivitySummaryInput = {
  accountCreatedAt: Date | string;
  lastLoginAt: Date | string | null;
  previousLoginAt: Date | string | null;
  lastActivityAt: Date | string | null;
  loginCount: number | null;
  progressUpdatedAt: Date | string | null;
  progress: Progress;
};

const MS_PER_DAY = 86_400_000;

function toValidDate(value: Date | string): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

export function toIsoString(value: Date | string): string {
  const date = toValidDate(value);
  return date ? date.toISOString() : new Date(0).toISOString();
}

export function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const date = toValidDate(value);
  return date ? date.toISOString() : null;
}

/**
 * Computes the non-negative whole UTC calendar-day difference between two timestamps.
 */
export function computeWholeUtcDays(
  fromDate: Date | string,
  toDate: Date | string = new Date()
): number {
  const from = toValidDate(fromDate);
  const to = toValidDate(toDate);
  if (!from || !to) return 0;

  const fromUtcMidnight = Date.UTC(
    from.getUTCFullYear(),
    from.getUTCMonth(),
    from.getUTCDate()
  );
  const toUtcMidnight = Date.UTC(
    to.getUTCFullYear(),
    to.getUTCMonth(),
    to.getUTCDate()
  );

  return Math.max(0, Math.floor((toUtcMidnight - fromUtcMidnight) / MS_PER_DAY));
}

/**
 * Returns true if the user has saved any meaningful profile, training, nutrition, wellness, measurement, or reward data.
 */
export function hasMeaningfulRegisteredData(progress: Progress): boolean {
  if (
    progress.profile.startingWeight !== null ||
    progress.profile.targetWeight !== null ||
    progress.profile.heightCm !== null
  ) {
    return true;
  }
  if (
    progress.completedWorkouts.length > 0 ||
    Object.keys(progress.setLogs).length > 0 ||
    Object.keys(progress.exerciseOverrides).length > 0 ||
    progress.loggedMeals.length > 0 ||
    Object.values(progress.mealSelections).some(choice => choice !== 0)
  ) {
    return true;
  }
  if (
    progress.wellness.waterGlasses > 0 ||
    Object.values(progress.wellness.habits).some(Boolean) ||
    progress.fastingActive ||
    progress.fastingHours > 0
  ) {
    return true;
  }
  if (
    progress.weightLogs.length > 0 ||
    Object.values(progress.measurements).some(value => value !== null)
  ) {
    return true;
  }
  if (
    progress.rewards.points > 0 ||
    progress.rewards.claimedDates.length > 0 ||
    progress.rewards.unlockedBadges.length > 0 ||
    progress.rewards.currentStreak > 0 ||
    progress.rewards.bestStreak > 0
  ) {
    return true;
  }
  return false;
}

/**
 * Records a user login / session creation atomically without shifting `previous_login_at`
 * within 5 seconds of the initial user-create/login burst.
 */
export async function recordUserLogin(
  pool: Pool,
  userId: string,
  now: Date = new Date()
): Promise<void> {
  await pool.query(
    `
      INSERT INTO user_activity (
        user_id,
        last_login_at,
        previous_login_at,
        last_activity_at,
        login_count,
        updated_at
      )
      VALUES ($1, $2::timestamptz, NULL, NULL, 1, $2::timestamptz)
      ON CONFLICT (user_id) DO UPDATE SET
        previous_login_at = CASE
          WHEN user_activity.last_login_at IS NULL THEN NULL
          WHEN EXTRACT(EPOCH FROM ($2::timestamptz - user_activity.last_login_at)) >= 5
            THEN user_activity.last_login_at
          ELSE user_activity.previous_login_at
        END,
        last_login_at = CASE
          WHEN user_activity.last_login_at IS NULL THEN $2::timestamptz
          WHEN EXTRACT(EPOCH FROM ($2::timestamptz - user_activity.last_login_at)) >= 5
            THEN $2::timestamptz
          ELSE user_activity.last_login_at
        END,
        login_count = CASE
          WHEN user_activity.last_login_at IS NULL THEN 1
          WHEN EXTRACT(EPOCH FROM ($2::timestamptz - user_activity.last_login_at)) >= 5
            THEN user_activity.login_count + 1
          ELSE GREATEST(user_activity.login_count, 1)
        END,
        updated_at = $2::timestamptz
    `,
    [userId, now.toISOString()]
  );
}

/**
 * Records meaningful registered data activity timestamp on `user_activity`.
 */
export async function recordUserActivity(
  pool: Pool,
  userId: string,
  now: Date = new Date()
): Promise<void> {
  await pool.query(
    `
      INSERT INTO user_activity (
        user_id,
        last_login_at,
        previous_login_at,
        last_activity_at,
        login_count,
        updated_at
      )
      VALUES ($1, NULL, NULL, $2::timestamptz, 0, $2::timestamptz)
      ON CONFLICT (user_id) DO UPDATE SET
        last_activity_at = $2::timestamptz,
        updated_at = $2::timestamptz
    `,
    [userId, now.toISOString()]
  );
}

/**
 * Computes normalized login and registration inactivity metrics from joined user/activity/progress data.
 */
export function computeUserActivitySummary(
  input: ComputeActivitySummaryInput,
  now: Date = new Date()
): UserActivitySummary {
  const accountCreatedAt = toIsoString(input.accountCreatedAt);
  const lastLoginAt = toIsoOrNull(input.lastLoginAt);
  const previousLoginAt = toIsoOrNull(input.previousLoginAt);
  const hasRegisteredInfo = hasMeaningfulRegisteredData(input.progress);
  const explicitActivityAt = toIsoOrNull(input.lastActivityAt);
  const progressUpdatedAt = toIsoOrNull(input.progressUpdatedAt);
  const lastActivityAt = explicitActivityAt ?? (hasRegisteredInfo ? progressUpdatedAt : null);
  const loginCount = Math.max(0, Math.floor(Number(input.loginCount ?? 0)));

  const daysWithoutLogin = computeWholeUtcDays(lastLoginAt ?? accountCreatedAt, now);
  const daysAwayBeforeThisLogin =
    lastLoginAt !== null && previousLoginAt !== null
      ? computeWholeUtcDays(previousLoginAt, lastLoginAt)
      : null;
  const daysWithoutRegisteringInfo =
    hasRegisteredInfo && lastActivityAt !== null
      ? computeWholeUtcDays(lastActivityAt, now)
      : null;

  return {
    accountCreatedAt,
    lastLoginAt,
    previousLoginAt,
    lastActivityAt,
    loginCount,
    daysWithoutLogin,
    daysAwayBeforeThisLogin,
    daysWithoutRegisteringInfo,
    hasRegisteredInfo
  };
}

/**
 * Loads a user's login and data-registration activity summary safely (handling absent `user_activity` or `user_progress` rows).
 */
export async function getUserActivitySummary(
  pool: Pool,
  userId: string,
  now: Date = new Date()
): Promise<UserActivitySummary | null> {
  const result = await pool.query<ActivityJoinedRow>(
    `
      SELECT
        u."createdAt" AS account_created_at,
        ua.last_login_at,
        ua.previous_login_at,
        ua.last_activity_at,
        COALESCE(ua.login_count, 0) AS login_count,
        up.revision,
        up.profile,
        up.completed_workouts,
        up.set_logs,
        up.exercise_overrides,
        up.logged_meals,
        up.meal_selections,
        up.protein_goal,
        up.wellness,
        up.fasting_active,
        up.fasting_hours,
        up.weight_logs,
        up.measurements,
        up.rewards,
        up.updated_at AS progress_updated_at
      FROM "user" u
      LEFT JOIN user_activity ua ON ua.user_id = u.id
      LEFT JOIN user_progress up ON up.user_id = u.id
      WHERE u.id = $1
    `,
    [userId]
  );

  const row = result.rows[0];
  if (!row) {
    return null;
  }

  const progress = extractProgressFromRow(row);
  return computeUserActivitySummary(
    {
      accountCreatedAt: row.account_created_at,
      lastLoginAt: row.last_login_at,
      previousLoginAt: row.previous_login_at,
      lastActivityAt: row.last_activity_at,
      loginCount: row.login_count,
      progressUpdatedAt: row.progress_updated_at,
      progress
    },
    now
  );
}
