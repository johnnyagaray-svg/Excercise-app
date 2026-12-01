import type { Pool } from 'pg';
import type { AdminUserSummary } from '../catalog.js';
import {
  TOTAL_WORKOUTS,
  calculateBmiAnalysis,
  calculateDailyDietTargets,
  calculateDailyHydration,
  getEffectiveBodyWeightKg,
  getRewardLevel
} from '../plan-data.js';
import type { Progress } from '../progress.js';
import { computeUserActivitySummary, toIsoOrNull, toIsoString } from './activity-store.js';
import { extractProgressFromRow, type ProgressColumnsRow } from './progress-store.js';

type AdminUserRow = ProgressColumnsRow & {
  id: string;
  name: string;
  email: string;
  email_verified: boolean;
  created_at: Date | string;
  providers: string[] | null;
  preferred_lang: string | null;
  progress_updated_at: Date | string | null;
  last_login_at: Date | string | null;
  previous_login_at: Date | string | null;
  last_activity_at: Date | string | null;
  login_count: number | null;
};

export type AdminUserWithProgress = {
  summary: AdminUserSummary;
  progress: Progress;
};

const ADMIN_USER_JOIN_SQL = `
  SELECT
    u.id,
    u.name,
    u.email,
    u."emailVerified" AS email_verified,
    u."createdAt" AS created_at,
    COALESCE(a.providers, ARRAY[]::text[]) AS providers,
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
    up.measurement_logs,
    up.rewards,
    up.preferred_lang,
    up.updated_at AS progress_updated_at,
    ua.last_login_at,
    ua.previous_login_at,
    ua.last_activity_at,
    COALESCE(ua.login_count, 0) AS login_count
  FROM "user" u
  LEFT JOIN (
    SELECT
      "userId",
      ARRAY_AGG(DISTINCT "providerId" ORDER BY "providerId") AS providers
    FROM "account"
    GROUP BY "userId"
  ) a ON a."userId" = u.id
  LEFT JOIN user_progress up ON up.user_id = u.id
  LEFT JOIN user_activity ua ON ua.user_id = u.id
`;

function rowToAdminUserWithProgress(row: AdminUserRow): AdminUserWithProgress {
  const progress = extractProgressFromRow(row);
  const startingWeightKg =
    progress.profile.startingWeight ??
    progress.weightLogs.find(entry => entry.week === 0)?.weight ??
    progress.weightLogs[0]?.weight ??
    null;
  const currentWeightKg = getEffectiveBodyWeightKg(progress);
  const targetWeightKg = progress.profile.targetWeight;
  const heightCm = progress.profile.heightCm;
  const bmiCalc = calculateBmiAnalysis({ progress });
  const hydrationCalc = calculateDailyHydration({ progress });
  const dietCalc = calculateDailyDietTargets({ progress });
  const proteinCalc = dietCalc.protein;
  const completedWorkoutsCount = progress.completedWorkouts.length;
  const adherencePercent = Math.round((completedWorkoutsCount / TOTAL_WORKOUTS) * 100);
  const completedSetsCount = Object.values(progress.setLogs).filter(log => log.done).length;
  const exerciseOverridesCount = Object.keys(progress.exerciseOverrides).length;
  const loggedMealsCount = progress.loggedMeals.length;
  const customizedMealChoicesCount = Object.values(progress.mealSelections).filter(
    choice => choice !== 0
  ).length;
  const activity = computeUserActivitySummary({
    accountCreatedAt: row.created_at,
    lastLoginAt: row.last_login_at,
    previousLoginAt: row.previous_login_at,
    lastActivityAt: row.last_activity_at,
    loginCount: row.login_count,
    progressUpdatedAt: row.progress_updated_at,
    progress
  });
  const rewardLevel = getRewardLevel(progress.rewards.points);

  return {
    progress,
    summary: {
      id: row.id,
      name: row.name,
      email: row.email,
      emailVerified: Boolean(row.email_verified),
      providers: Array.isArray(row.providers) ? row.providers : [],
      preferredLang: row.preferred_lang === 'es' ? 'es' : 'en',
      joinedAt: toIsoString(row.created_at),
      progressRevision: row.revision ?? 0,
      progressUpdatedAt: toIsoOrNull(row.progress_updated_at),
      sex: progress.profile.sex,
      startingWeightKg,
      currentWeightKg,
      targetWeightKg,
      heightCm,
      bmi: bmiCalc.bmi,
      estimatedBodyFatPct: bmiCalc.estimatedBodyFatPct,
      proteinGoal: proteinCalc.goal,
      dailyProteinTargetG: proteinCalc.dailyProteinG,
      dailyCalorieTarget: dietCalc.kcal,
      dailyCarbsTargetG: dietCalc.carbsG,
      dailyFatsTargetG: dietCalc.fatsG,
      hydrationTargetGlasses: hydrationCalc.glasses,
      hydrationTargetLiters: hydrationCalc.targetLiters,
      completedWorkoutsCount,
      totalWorkouts: TOTAL_WORKOUTS,
      adherencePercent,
      completedSetsCount,
      exerciseOverridesCount,
      loggedMealsCount,
      customizedMealChoicesCount,
      waterGlasses: progress.wellness.waterGlasses,
      wellnessDate: progress.wellness.date,
      fastingActive: progress.fastingActive,
      fastingHours: progress.fastingHours,
      measurements: progress.measurements,
      lastLoginAt: activity.lastLoginAt,
      previousLoginAt: activity.previousLoginAt,
      lastActivityAt: activity.lastActivityAt,
      loginCount: activity.loginCount,
      daysWithoutLogin: activity.daysWithoutLogin,
      daysAwayBeforeThisLogin: activity.daysAwayBeforeThisLogin,
      daysWithoutRegisteringInfo: activity.daysWithoutRegisteringInfo,
      hasRegisteredInfo: activity.hasRegisteredInfo,
      rewardPoints: progress.rewards.points,
      rewardLevel: rewardLevel.key,
      currentStreak: progress.rewards.currentStreak,
      bestStreak: progress.rewards.bestStreak,
      unlockedBadgesCount: progress.rewards.unlockedBadges.length
    }
  };
}

/**
 * Parses a comma/semicolon/newline-separated `ADMIN_EMAILS` string into normalized lowercase emails.
 */
export function parseAdminEmails(raw?: string | null): string[] {
  if (!raw) return [];
  const emails = raw
    .split(/[,;\n]+/)
    .map(item => item.trim().toLowerCase())
    .filter(item => item.length > 0);
  return Array.from(new Set(emails));
}

/**
 * Determines whether a signed-in user has admin privileges.
 * In production, only emails listed in `adminEmails` qualify.
 * In non-production when `adminEmails` is empty, the earliest registered user is admin.
 */
export async function isUserAdmin(
  pool: Pool,
  user: { id: string; email: string },
  options: { isProd: boolean; adminEmails: readonly string[] | ReadonlySet<string> }
): Promise<boolean> {
  const normalizedSet = new Set(
    Array.from(options.adminEmails, item => item.trim().toLowerCase()).filter(Boolean)
  );
  if (normalizedSet.size > 0) {
    return normalizedSet.has(user.email.trim().toLowerCase());
  }
  if (options.isProd) {
    return false;
  }
  const earliest = await pool.query<{ id: string }>(
    'SELECT id FROM "user" ORDER BY "createdAt" ASC, id ASC LIMIT 1'
  );
  return earliest.rows[0]?.id === user.id;
}

/**
 * Loads a single user's admin summary snapshot (without any credentials or session tokens).
 */
export async function getAdminUserSnapshot(
  pool: Pool,
  userId: string
): Promise<AdminUserSummary | null> {
  const result = await pool.query<AdminUserRow>(`${ADMIN_USER_JOIN_SQL} WHERE u.id = $1`, [userId]);
  const row = result.rows[0];
  return row ? rowToAdminUserWithProgress(row).summary : null;
}

/**
 * Lists all users with their validated progress payloads for internal database analytics and Excel reports.
 */
export async function listAdminUsersWithProgress(pool: Pool): Promise<AdminUserWithProgress[]> {
  const result = await pool.query<AdminUserRow>(
    `${ADMIN_USER_JOIN_SQL} ORDER BY u."createdAt" ASC, u.id ASC`
  );
  return result.rows.map(rowToAdminUserWithProgress);
}

/**
 * Lists all users with their auth provider IDs and internal fitness/progress metrics.
 */
export async function listAdminUsers(pool: Pool): Promise<AdminUserSummary[]> {
  const entries = await listAdminUsersWithProgress(pool);
  return entries.map(entry => entry.summary);
}
