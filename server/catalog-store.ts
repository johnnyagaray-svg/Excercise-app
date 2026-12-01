import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import {
  isValidCatalogMonth,
  isValidDayOfWeek,
  isValidExerciseCategory,
  isValidExerciseEquipment,
  isValidMealSlot,
  isValidMealTag,
  type CatalogMonth,
  type CatalogSource,
  type CustomExercise,
  type CustomExerciseInput,
  type CustomExercisePatch,
  type CustomMeal,
  type CustomMealInput,
  type CustomMealPatch,
  type DayOfWeek,
  type ExerciseEquipment
} from '../catalog.js';
import type { ExerciseCategory, MealId, MealTag } from '../plan-data.js';

type CustomExerciseRow = {
  id: string;
  category: string;
  name_en: string;
  name_es: string;
  equipment: string;
  note_en: string;
  note_es: string;
  is_active: boolean;
  source: string;
  created_by: string | null;
  created_at: Date | string;
  updated_at: Date | string;
};

type CustomMealRow = {
  id: string;
  month: number | null;
  day_of_week: string | null;
  meal_slot: string;
  title_en: string;
  title_es: string;
  food_en: string;
  food_es: string;
  p: number;
  c: number;
  f: number;
  kcal: number;
  tags: unknown;
  is_cheat: boolean;
  is_active: boolean;
  source: string;
  created_by: string | null;
  created_at: Date | string;
  updated_at: Date | string;
};

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function normalizeSource(_source: string): CatalogSource {
  return 'app';
}

function rowToCustomExercise(row: CustomExerciseRow): CustomExercise {
  const category: ExerciseCategory = isValidExerciseCategory(row.category)
    ? row.category
    : 'cardioCalisthenics';
  const equipment: ExerciseEquipment = isValidExerciseEquipment(row.equipment)
    ? row.equipment
    : 'Exercise';

  return {
    id: row.id,
    category,
    nameEn: row.name_en,
    nameEs: row.name_es,
    equipment,
    noteEn: row.note_en,
    noteEs: row.note_es,
    isActive: row.is_active,
    source: normalizeSource(row.source),
    createdBy: row.created_by,
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at)
  };
}

function normalizeMealTags(raw: unknown): MealTag[] {
  if (!Array.isArray(raw)) return [];
  const tags: MealTag[] = [];
  const seen = new Set<MealTag>();
  for (const item of raw) {
    if (isValidMealTag(item) && !seen.has(item)) {
      seen.add(item);
      tags.push(item);
    }
  }
  return tags;
}

function rowToCustomMeal(row: CustomMealRow): CustomMeal {
  const month: CatalogMonth | null = isValidCatalogMonth(row.month) ? row.month : null;
  const dayOfWeek: DayOfWeek | null = isValidDayOfWeek(row.day_of_week) ? row.day_of_week : null;
  const mealSlot: MealId = isValidMealSlot(row.meal_slot) ? row.meal_slot : 'm1';

  return {
    id: row.id,
    month,
    dayOfWeek,
    mealSlot,
    titleEn: row.title_en,
    titleEs: row.title_es,
    foodEn: row.food_en,
    foodEs: row.food_es,
    p: Number(row.p),
    c: Number(row.c),
    f: Number(row.f),
    kcal: Number(row.kcal),
    tags: normalizeMealTags(row.tags),
    isCheat: Boolean(row.is_cheat),
    isActive: Boolean(row.is_active),
    source: normalizeSource(row.source),
    createdBy: row.created_by,
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at)
  };
}

const EXERCISE_SELECT_COLUMNS = `
  id,
  category,
  name_en,
  name_es,
  equipment,
  note_en,
  note_es,
  is_active,
  source,
  created_by,
  created_at,
  updated_at
`;

const MEAL_SELECT_COLUMNS = `
  id,
  month,
  day_of_week,
  meal_slot,
  title_en,
  title_es,
  food_en,
  food_es,
  p,
  c,
  f,
  kcal,
  tags,
  is_cheat,
  is_active,
  source,
  created_by,
  created_at,
  updated_at
`;

/**
 * Lists custom exercises ordered by category and creation timestamp.
 */
export async function listCustomExercises(
  pool: Pool,
  options?: { activeOnly?: boolean }
): Promise<CustomExercise[]> {
  const whereClause = options?.activeOnly ? 'WHERE is_active = TRUE' : '';
  const result = await pool.query<CustomExerciseRow>(
    `
      SELECT ${EXERCISE_SELECT_COLUMNS}
      FROM custom_exercises
      ${whereClause}
      ORDER BY category ASC, created_at ASC, id ASC
    `
  );
  return result.rows.map(rowToCustomExercise);
}

/**
 * Loads a single custom exercise by ID, or returns null when absent.
 */
export async function getCustomExerciseById(
  pool: Pool,
  id: string
): Promise<CustomExercise | null> {
  const result = await pool.query<CustomExerciseRow>(
    `SELECT ${EXERCISE_SELECT_COLUMNS} FROM custom_exercises WHERE id = $1`,
    [id]
  );
  return result.rows[0] ? rowToCustomExercise(result.rows[0]) : null;
}

/**
 * Creates a new custom exercise with a generated UUID.
 */
export async function createCustomExercise(
  pool: Pool,
  input: CustomExerciseInput,
  options?: { createdBy?: string | null; source?: CatalogSource }
): Promise<CustomExercise> {
  const id = randomUUID();
  const source: CatalogSource = options?.source ?? 'app';
  const result = await pool.query<CustomExerciseRow>(
    `
      INSERT INTO custom_exercises (
        id,
        category,
        name_en,
        name_es,
        equipment,
        note_en,
        note_es,
        is_active,
        source,
        created_by,
        created_at,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
      RETURNING ${EXERCISE_SELECT_COLUMNS}
    `,
    [
      id,
      input.category,
      input.nameEn,
      input.nameEs,
      input.equipment,
      input.noteEn,
      input.noteEs,
      input.isActive,
      source,
      options?.createdBy ?? null
    ]
  );
  return rowToCustomExercise(result.rows[0]);
}

const EXERCISE_PATCH_COLUMN_MAP: Record<keyof CustomExercisePatch, string> = {
  category: 'category',
  nameEn: 'name_en',
  nameEs: 'name_es',
  equipment: 'equipment',
  noteEn: 'note_en',
  noteEs: 'note_es',
  isActive: 'is_active'
};

/**
 * Applies a validated partial update to a custom exercise. Returns null when not found.
 */
export async function updateCustomExercise(
  pool: Pool,
  id: string,
  patch: CustomExercisePatch
): Promise<CustomExercise | null> {
  const assignments: string[] = [];
  const values: unknown[] = [id];

  for (const [key, column] of Object.entries(EXERCISE_PATCH_COLUMN_MAP) as Array<
    [keyof CustomExercisePatch, string]
  >) {
    if (patch[key] !== undefined) {
      values.push(patch[key]);
      assignments.push(`${column} = $${values.length}`);
    }
  }

  if (assignments.length === 0) {
    return getCustomExerciseById(pool, id);
  }

  assignments.push('updated_at = NOW()');
  const result = await pool.query<CustomExerciseRow>(
    `
      UPDATE custom_exercises
      SET ${assignments.join(', ')}
      WHERE id = $1
      RETURNING ${EXERCISE_SELECT_COLUMNS}
    `,
    values
  );

  return result.rows[0] ? rowToCustomExercise(result.rows[0]) : null;
}

/**
 * Deletes a custom exercise by ID. Returns true if a row was deleted.
 */
export async function deleteCustomExercise(pool: Pool, id: string): Promise<boolean> {
  const result = await pool.query<{ id: string }>(
    'DELETE FROM custom_exercises WHERE id = $1 RETURNING id',
    [id]
  );
  return result.rows.length > 0;
}

/**
 * Lists custom meals ordered by meal slot, month, day of week, and creation time.
 */
export async function listCustomMeals(
  pool: Pool,
  options?: { activeOnly?: boolean }
): Promise<CustomMeal[]> {
  const whereClause = options?.activeOnly ? 'WHERE is_active = TRUE' : '';
  const result = await pool.query<CustomMealRow>(
    `
      SELECT ${MEAL_SELECT_COLUMNS}
      FROM custom_meals
      ${whereClause}
      ORDER BY meal_slot ASC, month ASC NULLS FIRST, day_of_week ASC NULLS FIRST, created_at ASC, id ASC
    `
  );
  return result.rows.map(rowToCustomMeal);
}

/**
 * Loads a single custom meal by ID, or returns null when absent.
 */
export async function getCustomMealById(pool: Pool, id: string): Promise<CustomMeal | null> {
  const result = await pool.query<CustomMealRow>(
    `SELECT ${MEAL_SELECT_COLUMNS} FROM custom_meals WHERE id = $1`,
    [id]
  );
  return result.rows[0] ? rowToCustomMeal(result.rows[0]) : null;
}

/**
 * Creates a new custom meal with a generated UUID.
 */
export async function createCustomMeal(
  pool: Pool,
  input: CustomMealInput,
  options?: { createdBy?: string | null; source?: CatalogSource }
): Promise<CustomMeal> {
  const id = randomUUID();
  const source: CatalogSource = options?.source ?? 'app';
  const result = await pool.query<CustomMealRow>(
    `
      INSERT INTO custom_meals (
        id,
        month,
        day_of_week,
        meal_slot,
        title_en,
        title_es,
        food_en,
        food_es,
        p,
        c,
        f,
        kcal,
        tags,
        is_cheat,
        is_active,
        source,
        created_by,
        created_at,
        updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
        $13::jsonb, $14, $15, $16, $17, NOW(), NOW()
      )
      RETURNING ${MEAL_SELECT_COLUMNS}
    `,
    [
      id,
      input.month,
      input.dayOfWeek,
      input.mealSlot,
      input.titleEn,
      input.titleEs,
      input.foodEn,
      input.foodEs,
      input.p,
      input.c,
      input.f,
      input.kcal,
      JSON.stringify(input.tags),
      input.isCheat,
      input.isActive,
      source,
      options?.createdBy ?? null
    ]
  );
  return rowToCustomMeal(result.rows[0]);
}

const MEAL_PATCH_COLUMN_MAP: Record<keyof CustomMealPatch, { column: string; isJsonb?: boolean }> = {
  month: { column: 'month' },
  dayOfWeek: { column: 'day_of_week' },
  mealSlot: { column: 'meal_slot' },
  titleEn: { column: 'title_en' },
  titleEs: { column: 'title_es' },
  foodEn: { column: 'food_en' },
  foodEs: { column: 'food_es' },
  p: { column: 'p' },
  c: { column: 'c' },
  f: { column: 'f' },
  kcal: { column: 'kcal' },
  tags: { column: 'tags', isJsonb: true },
  isCheat: { column: 'is_cheat' },
  isActive: { column: 'is_active' }
};

/**
 * Applies a validated partial update to a custom meal. Returns null when not found.
 */
export async function updateCustomMeal(
  pool: Pool,
  id: string,
  patch: CustomMealPatch
): Promise<CustomMeal | null> {
  const assignments: string[] = [];
  const values: unknown[] = [id];

  for (const [key, spec] of Object.entries(MEAL_PATCH_COLUMN_MAP) as Array<
    [keyof CustomMealPatch, { column: string; isJsonb?: boolean }]
  >) {
    if (patch[key] !== undefined) {
      values.push(spec.isJsonb ? JSON.stringify(patch[key]) : patch[key]);
      assignments.push(`${spec.column} = $${values.length}${spec.isJsonb ? '::jsonb' : ''}`);
    }
  }

  if (assignments.length === 0) {
    return getCustomMealById(pool, id);
  }

  assignments.push('updated_at = NOW()');
  const result = await pool.query<CustomMealRow>(
    `
      UPDATE custom_meals
      SET ${assignments.join(', ')}
      WHERE id = $1
      RETURNING ${MEAL_SELECT_COLUMNS}
    `,
    values
  );

  return result.rows[0] ? rowToCustomMeal(result.rows[0]) : null;
}

/**
 * Deletes a custom meal by ID. Returns true if a row was deleted.
 */
export async function deleteCustomMeal(pool: Pool, id: string): Promise<boolean> {
  const result = await pool.query<{ id: string }>(
    'DELETE FROM custom_meals WHERE id = $1 RETURNING id',
    [id]
  );
  return result.rows.length > 0;
}
