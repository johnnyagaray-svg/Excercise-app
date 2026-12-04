import type { ExerciseCategory, MealId, MealTag, RewardLevelKey } from './plan-data.js';
import type { BiologicalSex, Measurements, ProteinGoal } from './progress.js';

export const MAX_PEPTIDE_PROTOCOL_LENGTH = 12_000;
export const PEPTIDE_PROTOCOL_SECTIONS = ['dosing', 'phases', 'reconstitution'] as const;

export const PEPTIDE_PROTOCOL_LABELS = {
  dosing: { es: 'Dosis por indicación', en: 'Dosing by indication' },
  phases: { es: 'Fases del protocolo', en: 'Protocol phases' },
  reconstitution: { es: 'Reconstitución', en: 'Reconstitution' }
} as const;

export type ProtocolText = {
  es: string;
  en: string;
};

export type PeptideProtocolSections = Record<(typeof PEPTIDE_PROTOCOL_SECTIONS)[number], ProtocolText>;

export type PeptideProtocol = ProtocolText & {
  revision: number;
  sections: PeptideProtocolSections;
};

export const EMPTY_PEPTIDE_PROTOCOL_SECTIONS: PeptideProtocolSections = {
  dosing: { es: '', en: '' },
  phases: { es: '', en: '' },
  reconstitution: { es: '', en: '' }
};

export const CUSTOM_MEAL_SELECTION_PREFIX = 'custom:';
export const CUSTOM_MEAL_REF_RE = /^custom:[a-zA-Z0-9_-]{4,64}$/;

export const EXERCISE_CATEGORIES = [
  'chest',
  'biceps',
  'back',
  'triceps',
  'legs',
  'cardioCalisthenics'
] as const satisfies readonly ExerciseCategory[];

export const EXERCISE_EQUIPMENT_OPTIONS = [
  'Free Weights',
  'Machine',
  'Cables',
  'Calisthenics',
  'CrossFit Zone',
  'Exercise'
] as const;

export type ExerciseEquipment = (typeof EXERCISE_EQUIPMENT_OPTIONS)[number];

export const MEAL_SLOTS = ['m1', 'm2', 'm3', 'm4', 'm5'] as const satisfies readonly MealId[];

export const MEAL_TAGS = [
  'signature',
  'high-protein',
  'poultry',
  'beef',
  'seafood',
  'dairy-eggs',
  'plant-forward',
  'quick',
  'cheat'
] as const satisfies readonly MealTag[];

export const VALID_DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
] as const;

export type DayOfWeek = (typeof VALID_DAYS_OF_WEEK)[number];
export type CatalogMonth = 1 | 2 | 3 | 4 | 5 | 6;
export type CatalogSource = 'app';

export const MAX_CUSTOM_EXERCISE_NAME_LENGTH = 150;
export const MAX_CUSTOM_EXERCISE_NOTE_LENGTH = 500;
export const MAX_CUSTOM_MEAL_TITLE_LENGTH = 120;
export const MAX_CUSTOM_MEAL_FOOD_LENGTH = 600;
export const MAX_MEAL_PROTEIN_G = 300;
export const MAX_MEAL_CARBS_G = 500;
export const MAX_MEAL_FATS_G = 250;
export const MAX_MEAL_KCAL = 4000;

export type CustomExercise = {
  id: string;
  category: ExerciseCategory;
  nameEn: string;
  nameEs: string;
  equipment: ExerciseEquipment;
  noteEn: string;
  noteEs: string;
  isActive: boolean;
  source: CatalogSource;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CustomExerciseInput = {
  category: ExerciseCategory;
  nameEn: string;
  nameEs: string;
  equipment: ExerciseEquipment;
  noteEn: string;
  noteEs: string;
  isActive: boolean;
};

export type CustomExercisePatch = Partial<CustomExerciseInput>;

export type CustomMeal = {
  id: string;
  month: CatalogMonth | null;
  dayOfWeek: DayOfWeek | null;
  mealSlot: MealId;
  titleEn: string;
  titleEs: string;
  foodEn: string;
  foodEs: string;
  p: number;
  c: number;
  f: number;
  kcal: number;
  tags: MealTag[];
  isCheat: boolean;
  isActive: boolean;
  source: CatalogSource;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CustomMealInput = {
  month: CatalogMonth | null;
  dayOfWeek: DayOfWeek | null;
  mealSlot: MealId;
  titleEn: string;
  titleEs: string;
  foodEn: string;
  foodEs: string;
  p: number;
  c: number;
  f: number;
  kcal: number;
  tags: MealTag[];
  isCheat: boolean;
  isActive: boolean;
};

export type CustomMealPatch = Partial<CustomMealInput>;

export type UserActivitySummary = {
  accountCreatedAt: string;
  lastLoginAt: string | null;
  previousLoginAt: string | null;
  lastActivityAt: string | null;
  loginCount: number;
  daysWithoutLogin: number;
  daysAwayBeforeThisLogin: number | null;
  daysWithoutRegisteringInfo: number | null;
  hasRegisteredInfo: boolean;
};

export type AdminUserSummary = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  providers: string[];
  preferredLang: 'en' | 'es';
  joinedAt: string;
  progressRevision: number;
  progressUpdatedAt: string | null;
  sex: BiologicalSex | null;
  startingWeightKg: number | null;
  currentWeightKg: number | null;
  targetWeightKg: number | null;
  heightCm: number | null;
  bmi: number | null;
  estimatedBodyFatPct: number | null;
  proteinGoal: ProteinGoal;
  dailyProteinTargetG: number;
  dailyCalorieTarget: number;
  dailyCarbsTargetG: number;
  dailyFatsTargetG: number;
  hydrationTargetGlasses: number;
  hydrationTargetLiters: number;
  completedWorkoutsCount: number;
  totalWorkouts: number;
  adherencePercent: number;
  completedSetsCount: number;
  exerciseOverridesCount: number;
  loggedMealsCount: number;
  customizedMealChoicesCount: number;
  waterGlasses: number;
  wellnessDate: string;
  fastingActive: boolean;
  fastingHours: number;
  measurements: Measurements;
  lastLoginAt: string | null;
  previousLoginAt: string | null;
  lastActivityAt: string | null;
  loginCount: number;
  daysWithoutLogin: number;
  daysAwayBeforeThisLogin: number | null;
  daysWithoutRegisteringInfo: number | null;
  hasRegisteredInfo: boolean;
  rewardPoints: number;
  rewardLevel: RewardLevelKey;
  currentStreak: number;
  bestStreak: number;
  unlockedBadgesCount: number;
};

export const ADMIN_REPORT_TYPES = [
  'full-database',
  'users-directory',
  'workouts-adherence',
  'nutrition-protein',
  'body-analytics',
  'activity-rewards',
  'catalog'
] as const;

export type AdminReportType = (typeof ADMIN_REPORT_TYPES)[number];

export function isValidAdminReportType(value: unknown): value is AdminReportType {
  return typeof value === 'string' && (ADMIN_REPORT_TYPES as readonly string[]).includes(value);
}

export type AdminDatabaseSummary = {
  engine: 'PostgreSQL';
  connected: boolean;
  generatedAt: string;
  totals: {
    users: number;
    usersWithProgress: number;
    totalCompletedWorkouts: number;
    totalCompletedSets: number;
    totalMealsLogged: number;
    totalWeightEntries: number;
    activeCustomExercises: number;
    totalCustomExercises: number;
    activeCustomMeals: number;
    totalCustomMeals: number;
  };
  availableReports: Array<{ id: AdminReportType; rowEstimate: number }>;
};

export type AdminReportExportEntry = {
  id: number;
  adminEmail: string | null;
  adminName: string | null;
  reportType: AdminReportType;
  lang: 'en' | 'es';
  rowCount: number;
  createdAt: string;
};

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function isCustomMealSelectionRef(value: unknown): value is string {
  return typeof value === 'string' && CUSTOM_MEAL_REF_RE.test(value);
}

export function parseCustomMealId(ref: unknown): string | null {
  if (!isCustomMealSelectionRef(ref)) return null;
  return ref.slice(CUSTOM_MEAL_SELECTION_PREFIX.length);
}

export function toCustomMealSelectionRef(id: string): string {
  return `${CUSTOM_MEAL_SELECTION_PREFIX}${id}`;
}

export function isValidExerciseCategory(value: unknown): value is ExerciseCategory {
  return typeof value === 'string' && (EXERCISE_CATEGORIES as readonly string[]).includes(value);
}

export function isValidExerciseEquipment(value: unknown): value is ExerciseEquipment {
  return typeof value === 'string' && (EXERCISE_EQUIPMENT_OPTIONS as readonly string[]).includes(value);
}

export function isValidMealSlot(value: unknown): value is MealId {
  return typeof value === 'string' && (MEAL_SLOTS as readonly string[]).includes(value);
}

export function isValidMealTag(value: unknown): value is MealTag {
  return typeof value === 'string' && (MEAL_TAGS as readonly string[]).includes(value);
}

export function isValidDayOfWeek(value: unknown): value is DayOfWeek {
  return typeof value === 'string' && (VALID_DAYS_OF_WEEK as readonly string[]).includes(value);
}

export function isValidCatalogMonth(value: unknown): value is CatalogMonth {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasOnlyAllowedKeys(record: Record<string, unknown>, allowed: readonly string[]): boolean {
  const allowedSet = new Set(allowed);
  return Object.keys(record).every(key => allowedSet.has(key));
}

function validateText(
  value: unknown,
  field: string,
  options: { required: boolean; maxLength: number; disallowPipe?: boolean }
): ValidationResult<string> {
  if (typeof value !== 'string') {
    return { ok: false, error: `${field} must be a string` };
  }
  const trimmed = value.trim();
  if (options.required && trimmed.length === 0) {
    return { ok: false, error: `${field} is required` };
  }
  if (trimmed.length > options.maxLength) {
    return { ok: false, error: `${field} must be at most ${options.maxLength} characters` };
  }
  if (options.disallowPipe && trimmed.includes('|')) {
    return { ok: false, error: `${field} must not contain "|"` };
  }
  return { ok: true, data: trimmed };
}

function validateMacroNumber(
  value: unknown,
  field: string,
  max: number
): ValidationResult<number> {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > max) {
    return { ok: false, error: `${field} must be a number between 0 and ${max}` };
  }
  return { ok: true, data: Math.round(value * 10) / 10 };
}

function validateMealTags(value: unknown): ValidationResult<MealTag[]> {
  if (!Array.isArray(value)) {
    return { ok: false, error: 'tags must be an array' };
  }
  if (value.length > MEAL_TAGS.length) {
    return { ok: false, error: `tags cannot exceed ${MEAL_TAGS.length} entries` };
  }
  const unique: MealTag[] = [];
  const seen = new Set<MealTag>();
  for (const entry of value) {
    if (!isValidMealTag(entry)) {
      return { ok: false, error: `Invalid meal tag: ${String(entry)}` };
    }
    if (!seen.has(entry)) {
      seen.add(entry);
      unique.push(entry);
    }
  }
  return { ok: true, data: unique };
}

const EXERCISE_INPUT_KEYS = [
  'category',
  'nameEn',
  'nameEs',
  'equipment',
  'noteEn',
  'noteEs',
  'isActive'
] as const;

export function validateCustomExerciseInput(raw: unknown): ValidationResult<CustomExerciseInput> {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: 'Exercise payload must be an object' };
  }
  if (!hasOnlyAllowedKeys(raw, EXERCISE_INPUT_KEYS)) {
    return { ok: false, error: 'Exercise payload contains unexpected fields' };
  }
  if (!isValidExerciseCategory(raw.category)) {
    return { ok: false, error: 'Invalid exercise category' };
  }
  if (!isValidExerciseEquipment(raw.equipment)) {
    return { ok: false, error: 'Invalid exercise equipment' };
  }

  const nameEn = validateText(raw.nameEn, 'nameEn', {
    required: true,
    maxLength: MAX_CUSTOM_EXERCISE_NAME_LENGTH,
    disallowPipe: true
  });
  if (!nameEn.ok) return nameEn;

  const nameEs =
    raw.nameEs === undefined
      ? ({ ok: true, data: '' } as const)
      : validateText(raw.nameEs, 'nameEs', {
          required: false,
          maxLength: MAX_CUSTOM_EXERCISE_NAME_LENGTH,
          disallowPipe: true
        });
  if (!nameEs.ok) return nameEs;

  const noteEn =
    raw.noteEn === undefined
      ? ({ ok: true, data: '' } as const)
      : validateText(raw.noteEn, 'noteEn', {
          required: false,
          maxLength: MAX_CUSTOM_EXERCISE_NOTE_LENGTH
        });
  if (!noteEn.ok) return noteEn;

  const noteEs =
    raw.noteEs === undefined
      ? ({ ok: true, data: '' } as const)
      : validateText(raw.noteEs, 'noteEs', {
          required: false,
          maxLength: MAX_CUSTOM_EXERCISE_NOTE_LENGTH
        });
  if (!noteEs.ok) return noteEs;

  let isActive = true;
  if (raw.isActive !== undefined) {
    if (typeof raw.isActive !== 'boolean') {
      return { ok: false, error: 'isActive must be a boolean' };
    }
    isActive = raw.isActive;
  }

  return {
    ok: true,
    data: {
      category: raw.category,
      nameEn: nameEn.data,
      nameEs: nameEs.data,
      equipment: raw.equipment,
      noteEn: noteEn.data,
      noteEs: noteEs.data,
      isActive
    }
  };
}

export function validateCustomExercisePatch(raw: unknown): ValidationResult<CustomExercisePatch> {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: 'Exercise patch must be an object' };
  }
  if (!hasOnlyAllowedKeys(raw, EXERCISE_INPUT_KEYS)) {
    return { ok: false, error: 'Exercise patch contains unexpected fields' };
  }
  if (Object.keys(raw).length === 0) {
    return { ok: false, error: 'Exercise patch must include at least one field' };
  }

  const patch: CustomExercisePatch = {};

  if ('category' in raw) {
    if (!isValidExerciseCategory(raw.category)) {
      return { ok: false, error: 'Invalid exercise category' };
    }
    patch.category = raw.category;
  }

  if ('equipment' in raw) {
    if (!isValidExerciseEquipment(raw.equipment)) {
      return { ok: false, error: 'Invalid exercise equipment' };
    }
    patch.equipment = raw.equipment;
  }

  if ('nameEn' in raw) {
    const nameEn = validateText(raw.nameEn, 'nameEn', {
      required: true,
      maxLength: MAX_CUSTOM_EXERCISE_NAME_LENGTH,
      disallowPipe: true
    });
    if (!nameEn.ok) return nameEn;
    patch.nameEn = nameEn.data;
  }

  if ('nameEs' in raw) {
    const nameEs = validateText(raw.nameEs, 'nameEs', {
      required: false,
      maxLength: MAX_CUSTOM_EXERCISE_NAME_LENGTH,
      disallowPipe: true
    });
    if (!nameEs.ok) return nameEs;
    patch.nameEs = nameEs.data;
  }

  if ('noteEn' in raw) {
    const noteEn = validateText(raw.noteEn, 'noteEn', {
      required: false,
      maxLength: MAX_CUSTOM_EXERCISE_NOTE_LENGTH
    });
    if (!noteEn.ok) return noteEn;
    patch.noteEn = noteEn.data;
  }

  if ('noteEs' in raw) {
    const noteEs = validateText(raw.noteEs, 'noteEs', {
      required: false,
      maxLength: MAX_CUSTOM_EXERCISE_NOTE_LENGTH
    });
    if (!noteEs.ok) return noteEs;
    patch.noteEs = noteEs.data;
  }

  if ('isActive' in raw) {
    if (typeof raw.isActive !== 'boolean') {
      return { ok: false, error: 'isActive must be a boolean' };
    }
    patch.isActive = raw.isActive;
  }

  return { ok: true, data: patch };
}

const MEAL_INPUT_KEYS = [
  'month',
  'dayOfWeek',
  'mealSlot',
  'titleEn',
  'titleEs',
  'foodEn',
  'foodEs',
  'p',
  'c',
  'f',
  'kcal',
  'tags',
  'isCheat',
  'isActive'
] as const;

export function validateCustomMealInput(raw: unknown): ValidationResult<CustomMealInput> {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: 'Meal payload must be an object' };
  }
  if (!hasOnlyAllowedKeys(raw, MEAL_INPUT_KEYS)) {
    return { ok: false, error: 'Meal payload contains unexpected fields' };
  }

  let month: CatalogMonth | null = null;
  if (raw.month !== undefined && raw.month !== null) {
    if (!isValidCatalogMonth(raw.month)) {
      return { ok: false, error: 'month must be an integer between 1 and 6, or null' };
    }
    month = raw.month;
  }

  let dayOfWeek: DayOfWeek | null = null;
  if (raw.dayOfWeek !== undefined && raw.dayOfWeek !== null) {
    if (!isValidDayOfWeek(raw.dayOfWeek)) {
      return { ok: false, error: 'Invalid dayOfWeek' };
    }
    dayOfWeek = raw.dayOfWeek;
  }

  if (!isValidMealSlot(raw.mealSlot)) {
    return { ok: false, error: 'Invalid mealSlot' };
  }

  const titleEn = validateText(raw.titleEn, 'titleEn', {
    required: true,
    maxLength: MAX_CUSTOM_MEAL_TITLE_LENGTH
  });
  if (!titleEn.ok) return titleEn;

  const titleEs =
    raw.titleEs === undefined
      ? ({ ok: true, data: '' } as const)
      : validateText(raw.titleEs, 'titleEs', {
          required: false,
          maxLength: MAX_CUSTOM_MEAL_TITLE_LENGTH
        });
  if (!titleEs.ok) return titleEs;

  const foodEn = validateText(raw.foodEn, 'foodEn', {
    required: true,
    maxLength: MAX_CUSTOM_MEAL_FOOD_LENGTH
  });
  if (!foodEn.ok) return foodEn;

  const foodEs =
    raw.foodEs === undefined
      ? ({ ok: true, data: '' } as const)
      : validateText(raw.foodEs, 'foodEs', {
          required: false,
          maxLength: MAX_CUSTOM_MEAL_FOOD_LENGTH
        });
  if (!foodEs.ok) return foodEs;

  const p = validateMacroNumber(raw.p, 'p', MAX_MEAL_PROTEIN_G);
  if (!p.ok) return p;

  const c = validateMacroNumber(raw.c, 'c', MAX_MEAL_CARBS_G);
  if (!c.ok) return c;

  const f = validateMacroNumber(raw.f, 'f', MAX_MEAL_FATS_G);
  if (!f.ok) return f;

  const kcalRaw =
    raw.kcal === undefined ? Math.round(4 * p.data + 4 * c.data + 9 * f.data) : raw.kcal;
  const kcal = validateMacroNumber(kcalRaw, 'kcal', MAX_MEAL_KCAL);
  if (!kcal.ok) return kcal;

  const tags =
    raw.tags === undefined ? ({ ok: true, data: [] as MealTag[] } as const) : validateMealTags(raw.tags);
  if (!tags.ok) return tags;

  let isCheat = false;
  if (raw.isCheat !== undefined) {
    if (typeof raw.isCheat !== 'boolean') {
      return { ok: false, error: 'isCheat must be a boolean' };
    }
    isCheat = raw.isCheat;
  }

  let isActive = true;
  if (raw.isActive !== undefined) {
    if (typeof raw.isActive !== 'boolean') {
      return { ok: false, error: 'isActive must be a boolean' };
    }
    isActive = raw.isActive;
  }

  return {
    ok: true,
    data: {
      month,
      dayOfWeek,
      mealSlot: raw.mealSlot,
      titleEn: titleEn.data,
      titleEs: titleEs.data,
      foodEn: foodEn.data,
      foodEs: foodEs.data,
      p: p.data,
      c: c.data,
      f: f.data,
      kcal: Math.round(kcal.data),
      tags: tags.data,
      isCheat,
      isActive
    }
  };
}

export function validateCustomMealPatch(raw: unknown): ValidationResult<CustomMealPatch> {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: 'Meal patch must be an object' };
  }
  if (!hasOnlyAllowedKeys(raw, MEAL_INPUT_KEYS)) {
    return { ok: false, error: 'Meal patch contains unexpected fields' };
  }
  if (Object.keys(raw).length === 0) {
    return { ok: false, error: 'Meal patch must include at least one field' };
  }

  const patch: CustomMealPatch = {};

  if ('month' in raw) {
    if (raw.month === null) {
      patch.month = null;
    } else if (isValidCatalogMonth(raw.month)) {
      patch.month = raw.month;
    } else {
      return { ok: false, error: 'month must be an integer between 1 and 6, or null' };
    }
  }

  if ('dayOfWeek' in raw) {
    if (raw.dayOfWeek === null) {
      patch.dayOfWeek = null;
    } else if (isValidDayOfWeek(raw.dayOfWeek)) {
      patch.dayOfWeek = raw.dayOfWeek;
    } else {
      return { ok: false, error: 'Invalid dayOfWeek' };
    }
  }

  if ('mealSlot' in raw) {
    if (!isValidMealSlot(raw.mealSlot)) {
      return { ok: false, error: 'Invalid mealSlot' };
    }
    patch.mealSlot = raw.mealSlot;
  }

  if ('titleEn' in raw) {
    const titleEn = validateText(raw.titleEn, 'titleEn', {
      required: true,
      maxLength: MAX_CUSTOM_MEAL_TITLE_LENGTH
    });
    if (!titleEn.ok) return titleEn;
    patch.titleEn = titleEn.data;
  }

  if ('titleEs' in raw) {
    const titleEs = validateText(raw.titleEs, 'titleEs', {
      required: false,
      maxLength: MAX_CUSTOM_MEAL_TITLE_LENGTH
    });
    if (!titleEs.ok) return titleEs;
    patch.titleEs = titleEs.data;
  }

  if ('foodEn' in raw) {
    const foodEn = validateText(raw.foodEn, 'foodEn', {
      required: true,
      maxLength: MAX_CUSTOM_MEAL_FOOD_LENGTH
    });
    if (!foodEn.ok) return foodEn;
    patch.foodEn = foodEn.data;
  }

  if ('foodEs' in raw) {
    const foodEs = validateText(raw.foodEs, 'foodEs', {
      required: false,
      maxLength: MAX_CUSTOM_MEAL_FOOD_LENGTH
    });
    if (!foodEs.ok) return foodEs;
    patch.foodEs = foodEs.data;
  }

  if ('p' in raw) {
    const p = validateMacroNumber(raw.p, 'p', MAX_MEAL_PROTEIN_G);
    if (!p.ok) return p;
    patch.p = p.data;
  }

  if ('c' in raw) {
    const c = validateMacroNumber(raw.c, 'c', MAX_MEAL_CARBS_G);
    if (!c.ok) return c;
    patch.c = c.data;
  }

  if ('f' in raw) {
    const f = validateMacroNumber(raw.f, 'f', MAX_MEAL_FATS_G);
    if (!f.ok) return f;
    patch.f = f.data;
  }

  if ('kcal' in raw) {
    const kcal = validateMacroNumber(raw.kcal, 'kcal', MAX_MEAL_KCAL);
    if (!kcal.ok) return kcal;
    patch.kcal = Math.round(kcal.data);
  }

  if ('tags' in raw) {
    const tags = validateMealTags(raw.tags);
    if (!tags.ok) return tags;
    patch.tags = tags.data;
  }

  if ('isCheat' in raw) {
    if (typeof raw.isCheat !== 'boolean') {
      return { ok: false, error: 'isCheat must be a boolean' };
    }
    patch.isCheat = raw.isCheat;
  }

  if ('isActive' in raw) {
    if (typeof raw.isActive !== 'boolean') {
      return { ok: false, error: 'isActive must be a boolean' };
    }
    patch.isActive = raw.isActive;
  }

  return { ok: true, data: patch };
}
