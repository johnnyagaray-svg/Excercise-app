import { isCustomMealSelectionRef } from './catalog.js';

export const TRAINING_WEEKS = 24;
export const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const BIOLOGICAL_SEXES = ['male', 'female'] as const;
export type BiologicalSex = (typeof BIOLOGICAL_SEXES)[number];
export const PROTEIN_GOALS = ['fat-loss', 'recomp', 'muscle-gain', 'maintenance'] as const;
export type ProteinGoal = (typeof PROTEIN_GOALS)[number];
export type MealSelectionValue = number | string;
export const VALID_REWARD_BADGE_IDS = [
  'first-day-complete',
  'hydration-hero',
  'habit-master',
  'macro-pro',
  'iron-finisher',
  'streak-3',
  'streak-7',
  'points-500'
] as const;
export type RewardBadgeId = (typeof VALID_REWARD_BADGE_IDS)[number];

export type SetLog = { weight: number; reps: number; done: boolean };
export type WeightLog = { week: number; weight: number };
export type Habits = { sleep: boolean; mobility: boolean; creatine: boolean; steps: boolean };
export type Measurements = {
  waist: number | null;
  chest: number | null;
  arms: number | null;
  thighs: number | null;
};
export type MeasurementLog = {
  date: string;
  waist: number | null;
  chest: number | null;
  arms: number | null;
  thighs: number | null;
};
export type BodyProfile = {
  sex: BiologicalSex | null;
  startingWeight: number | null;
  targetWeight: number | null;
  heightCm: number | null;
};
export type Wellness = { date: string; waterGlasses: number; habits: Habits };
export type RewardState = {
  points: number;
  claimedDates: string[];
  unlockedBadges: RewardBadgeId[];
  currentStreak: number;
  bestStreak: number;
};

export type Progress = {
  profile: BodyProfile;
  completedWorkouts: string[];
  setLogs: Record<string, SetLog>;
  exerciseOverrides: Record<string, string>;
  loggedMeals: string[];
  mealSelections: Record<string, MealSelectionValue>;
  proteinGoal: ProteinGoal;
  wellness: Wellness;
  fastingActive: boolean;
  fastingHours: number;
  weightLogs: WeightLog[];
  measurements: Measurements;
  measurementLogs: MeasurementLog[];
  rewards: RewardState;
};

export type SavedProgress = { revision: number; progress: Progress };

export const MAX_BODY_WEIGHT = 700;
export const MIN_HEIGHT_CM = 50;
export const MAX_HEIGHT_CM = 300;
export const MAX_MEASUREMENT_CM = 1000;
export const MAX_MEASUREMENT_LOGS = 200;
export const MAX_WATER_GLASSES = 16;
export const MAX_SET_WEIGHT = 2000;
export const MAX_SET_COUNT = 10000;
export const MAX_REWARD_POINTS = 1_000_000;
export const MAX_REWARD_STREAK = 3650;

export function emptyRewards(): RewardState {
  return {
    points: 0,
    claimedDates: [],
    unlockedBadges: [],
    currentStreak: 0,
    bestStreak: 0
  };
}

export function emptyWellness(date = ''): Wellness {
  return {
    date,
    waterGlasses: 0,
    habits: { sleep: false, mobility: false, creatine: false, steps: false }
  };
}

export function emptyProfile(): BodyProfile {
  return {
    sex: null,
    startingWeight: null,
    targetWeight: null,
    heightCm: null
  };
}

export function emptyMeasurements(): Measurements {
  return {
    waist: null,
    chest: null,
    arms: null,
    thighs: null
  };
}

export function emptyProgress(): Progress {
  return {
    profile: emptyProfile(),
    completedWorkouts: [],
    setLogs: {},
    exerciseOverrides: {},
    loggedMeals: [],
    mealSelections: {},
    proteinGoal: 'recomp',
    wellness: emptyWellness(),
    fastingActive: false,
    fastingHours: 0,
    weightLogs: [],
    measurements: emptyMeasurements(),
    measurementLogs: [],
    rewards: emptyRewards()
  };
}

export function initialProgress(): Progress {
  return emptyProgress();
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasExactKeys(record: Record<string, unknown>, allowed: readonly string[]): boolean {
  const keys = Object.keys(record);
  if (keys.length !== allowed.length) return false;
  const set = new Set(allowed);
  return keys.every(key => set.has(key));
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function nullableInRange(value: unknown, min: number, max: number): value is number | null {
  return value === null || inRange(value, min, max);
}

function isInteger(value: unknown, min: number, max: number): value is number {
  return inRange(value, min, max) && Number.isInteger(value);
}

const weekPattern = '(?:[1-9]|1[0-9]|2[0-4])';
const workoutPattern = new RegExp(`^${weekPattern}-[1-4]$`);
const exercisePattern = new RegExp(`^${weekPattern}-[1-4]-[0-5]$`);
const setPattern = new RegExp(`^${weekPattern}-[1-4]-[0-5]-[0-3]$`);
const mealPattern = new RegExp(`^${weekPattern}-(?:${DAYS_OF_WEEK.join('|')})-m[1-5]$`);

const PROGRESS_KEYS = [
  'profile',
  'completedWorkouts',
  'setLogs',
  'exerciseOverrides',
  'loggedMeals',
  'mealSelections',
  'proteinGoal',
  'wellness',
  'fastingActive',
  'fastingHours',
  'weightLogs',
  'measurements',
  'measurementLogs',
  'rewards'
] as const;
const PROFILE_KEYS = ['sex', 'startingWeight', 'targetWeight', 'heightCm'] as const;
const WELLNESS_KEYS = ['date', 'waterGlasses', 'habits'] as const;
const HABIT_KEYS = ['sleep', 'mobility', 'creatine', 'steps'] as const;
const MEASUREMENT_KEYS = ['waist', 'chest', 'arms', 'thighs'] as const;
const MEASUREMENT_LOG_KEYS = ['date', 'waist', 'chest', 'arms', 'thighs'] as const;
const REWARD_KEYS = ['points', 'claimedDates', 'unlockedBadges', 'currentStreak', 'bestStreak'] as const;
const SET_LOG_KEYS = ['weight', 'reps', 'done'] as const;
const WEIGHT_LOG_KEYS = ['week', 'weight'] as const;
const SAVED_PROGRESS_KEYS = ['revision', 'progress'] as const;

function validKeys(value: unknown, pattern: RegExp): value is string[] {
  return Array.isArray(value) && value.every(key => typeof key === 'string' && pattern.test(key))
    && new Set(value).size === value.length;
}

export function isProgress(value: unknown): value is Progress {
  if (!isRecord(value) || !hasExactKeys(value, PROGRESS_KEYS)) return false;
  const { profile, setLogs, exerciseOverrides, wellness, weightLogs, measurements, measurementLogs, rewards } = value;

  if (!isRecord(profile) || !hasExactKeys(profile, PROFILE_KEYS)) return false;
  if (profile.sex !== null && (typeof profile.sex !== 'string' || !(BIOLOGICAL_SEXES as readonly string[]).includes(profile.sex))) return false;
  if (!nullableInRange(profile.startingWeight, 0.1, MAX_BODY_WEIGHT)) return false;
  if (!nullableInRange(profile.targetWeight, 0.1, MAX_BODY_WEIGHT)) return false;
  if (!nullableInRange(profile.heightCm, MIN_HEIGHT_CM, MAX_HEIGHT_CM)) return false;

  if (!validKeys(value.completedWorkouts, workoutPattern) || !validKeys(value.loggedMeals, mealPattern)) return false;

  if (!isRecord(value.mealSelections) || !Object.entries(value.mealSelections).every(([key, choice]) =>
    mealPattern.test(key) && (isInteger(choice, 0, 3) || isCustomMealSelectionRef(choice))
  )) return false;

  if (typeof value.proteinGoal !== 'string' || !(PROTEIN_GOALS as readonly string[]).includes(value.proteinGoal)) return false;

  if (!isRecord(setLogs) || !Object.entries(setLogs).every(([key, log]) =>
    setPattern.test(key) && isRecord(log) && hasExactKeys(log, SET_LOG_KEYS) &&
    inRange(log.weight, 0, MAX_SET_WEIGHT) &&
    isInteger(log.reps, 0, MAX_SET_COUNT) && typeof log.done === 'boolean'
  )) return false;

  if (!isRecord(exerciseOverrides) || !Object.entries(exerciseOverrides).every(([key, name]) =>
    exercisePattern.test(key) && typeof name === 'string' && name.length > 0 && name.length <= 150 && !name.includes('|')
  )) return false;

  if (!isRecord(wellness) || !hasExactKeys(wellness, WELLNESS_KEYS) ||
    typeof wellness.date !== 'string' ||
    !/^(?:\d{4}-\d{2}-\d{2})?$/.test(wellness.date) ||
    !isInteger(wellness.waterGlasses, 0, MAX_WATER_GLASSES) ||
    !isRecord(wellness.habits) || !hasExactKeys(wellness.habits, HABIT_KEYS)) return false;

  const habits = wellness.habits;
  if (!HABIT_KEYS.every(key => typeof habits[key] === 'boolean')) return false;

  if (typeof value.fastingActive !== 'boolean' || !inRange(value.fastingHours, 0, 24)) return false;

  if (!Array.isArray(weightLogs) || weightLogs.length > TRAINING_WEEKS + 1 ||
    !weightLogs.every(log =>
      isRecord(log) && hasExactKeys(log, WEIGHT_LOG_KEYS) &&
      isInteger(log.week, 0, TRAINING_WEEKS) && inRange(log.weight, 0.1, MAX_BODY_WEIGHT)
    ) ||
    weightLogs.some((log, index) => index > 0 && log.week <= weightLogs[index - 1].week)) return false;

  if (!isRecord(measurements) || !hasExactKeys(measurements, MEASUREMENT_KEYS) ||
    !MEASUREMENT_KEYS.every(key => nullableInRange(measurements[key], 0, MAX_MEASUREMENT_CM))) return false;

  if (!Array.isArray(measurementLogs) || measurementLogs.length > MAX_MEASUREMENT_LOGS ||
    !measurementLogs.every(log =>
      isRecord(log) &&
      hasExactKeys(log, MEASUREMENT_LOG_KEYS) &&
      isValidIsoDate(log.date) &&
      MEASUREMENT_KEYS.every(key => nullableInRange(log[key], 0, MAX_MEASUREMENT_CM)) &&
      MEASUREMENT_KEYS.some(key => log[key] !== null)
    ) ||
    measurementLogs.some((log, index) => index > 0 && log.date <= measurementLogs[index - 1].date)) return false;

  if (!isRecord(rewards) || !hasExactKeys(rewards, REWARD_KEYS)) return false;
  if (!isInteger(rewards.points, 0, MAX_REWARD_POINTS)) return false;
  if (!Array.isArray(rewards.claimedDates) ||
    rewards.claimedDates.length > MAX_REWARD_STREAK ||
    !rewards.claimedDates.every(isValidIsoDate) ||
    new Set(rewards.claimedDates).size !== rewards.claimedDates.length) return false;
  if (!Array.isArray(rewards.unlockedBadges) ||
    !rewards.unlockedBadges.every(id =>
      typeof id === 'string' && (VALID_REWARD_BADGE_IDS as readonly string[]).includes(id)
    ) ||
    new Set(rewards.unlockedBadges).size !== rewards.unlockedBadges.length) return false;

  return isInteger(rewards.currentStreak, 0, MAX_REWARD_STREAK) &&
    isInteger(rewards.bestStreak, 0, MAX_REWARD_STREAK);
}

export function isSavedProgress(value: unknown): value is SavedProgress {
  return isRecord(value) && hasExactKeys(value, SAVED_PROGRESS_KEYS) &&
    isInteger(value.revision, 0, Number.MAX_SAFE_INTEGER) && isProgress(value.progress);
}

/**
 * Converts a legacy local progress JSON file (which had no `profile` field)
 * or a current `SavedProgress` / `Progress` JSON object into a validated `Progress`.
 */
export function parseLegacyProgressFile(
  raw: unknown,
  options?: { sex?: BiologicalSex | null; targetWeight?: number | null; heightCm?: number | null }
): Progress | null {
  const candidate = isRecord(raw) && 'progress' in raw ? raw.progress : raw;
  if (!isRecord(candidate)) return null;

  const weightLogsRaw = candidate.weightLogs;
  const week0Entry = Array.isArray(weightLogsRaw)
    ? weightLogsRaw.find(item => isRecord(item) && item.week === 0 && inRange(item.weight, 0.1, MAX_BODY_WEIGHT))
    : undefined;
  const derivedStartWeight = week0Entry && isRecord(week0Entry) && typeof week0Entry.weight === 'number'
    ? week0Entry.weight
    : null;

  const rawProfile = isRecord(candidate.profile) ? candidate.profile : {};
  const sex = options?.sex !== undefined
    ? options.sex
    : ('sex' in rawProfile ? rawProfile.sex : null);
  const startingWeight = 'startingWeight' in rawProfile ? rawProfile.startingWeight : derivedStartWeight;
  const targetWeight = options?.targetWeight !== undefined
    ? options.targetWeight
    : ('targetWeight' in rawProfile ? rawProfile.targetWeight : null);
  const heightCm = options?.heightCm !== undefined
    ? options.heightCm
    : ('heightCm' in rawProfile ? rawProfile.heightCm : null);

  const normalized: unknown = {
    profile: {
      sex,
      startingWeight,
      targetWeight,
      heightCm
    },
    completedWorkouts: candidate.completedWorkouts ?? [],
    setLogs: candidate.setLogs ?? {},
    exerciseOverrides: candidate.exerciseOverrides ?? {},
    loggedMeals: candidate.loggedMeals ?? [],
    mealSelections: candidate.mealSelections ?? {},
    proteinGoal: candidate.proteinGoal ?? 'recomp',
    wellness: candidate.wellness ?? emptyWellness(),
    fastingActive: candidate.fastingActive ?? false,
    fastingHours: candidate.fastingHours ?? 0,
    weightLogs: weightLogsRaw ?? [],
    measurements: candidate.measurements ?? emptyMeasurements(),
    measurementLogs: candidate.measurementLogs ?? [],
    rewards: candidate.rewards ?? emptyRewards()
  };

  return isProgress(normalized) ? normalized : null;
}
