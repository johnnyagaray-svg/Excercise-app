import ExcelJS from 'exceljs';
import type { Pool } from 'pg';
import {
  isValidAdminReportType,
  type AdminDatabaseSummary,
  type AdminReportExportEntry,
  type AdminReportType,
  type CustomExercise,
  type CustomMeal
} from '../catalog.js';
import {
  DASHBOARD_TEXT,
  EXCEL_TEXT,
  localizeCategory,
  localizeDay,
  localizeEquipment,
  localizeExercise,
  localizeMealTag,
  localizeNutritionTheme,
  localizePhase,
  localizeUnit,
  type Lang
} from '../i18n.js';
import {
  CATEGORIES,
  EXERCISE_BANK,
  EXERCISE_METADATA,
  NUTRITION_PLAN,
  REWARD_BADGE_META,
  WORKOUT_PLAN,
  calculateDailyDietTargets,
  calculateDailyHydration
} from '../plan-data.js';
import type { BiologicalSex, SetLog } from '../progress.js';
import { listAdminUsersWithProgress, type AdminUserWithProgress } from './admin.js';
import { listCustomExercises, listCustomMeals } from './catalog-store.js';
import { checkDatabaseHealth } from './db.js';
import {
  parseSetKey,
  resolveSlotInfo,
  safeCell,
  sanitizeCellText,
  setupSheetHeader,
  styleHeaderRow
} from './excel-export.js';

type ReportExportRow = {
  id: number;
  admin_email: string | null;
  admin_name: string | null;
  report_type: string;
  lang: string;
  row_count: number;
  created_at: Date | string;
};

type ParsedSetEntry = {
  key: string;
  parsed: [number, number, number, number];
  log: SetLog;
};

type UserWorkoutStats = {
  sortedSetEntries: ParsedSetEntry[];
  totalLoggedSets: number;
  totalLiftedVolume: number;
};

const BUILTIN_EXERCISE_COUNT = CATEGORIES.reduce(
  (sum, category) => sum + EXERCISE_BANK[category].length,
  0
);

const DATABASE_SUMMARY_ROW_COUNT = 13;

const REPORT_COPY = {
  en: {
    yes: 'Yes',
    no: 'No',
    notSet: 'Not set',
    allMonths: 'All Months (1–6)',
    allDays: 'All Days (Mon–Sun)',
    builtInSource: 'Built-In',
    customAppSource: 'Custom (App)',
    appSource: 'App',
    fastingActive: 'Fasting Mode',
    fastingInactive: 'Eating Window',
    noUsersInfo: 'No registered users found in the database.',
    noCustomExercisesInfo: 'No custom exercises stored in the database.',
    noCustomMealsInfo: 'No custom meals stored in the database.',
    noSetLogsInfo: 'No set logs recorded across users yet.',
    noWeighInsInfo: 'No weekly weigh-in logs recorded across users yet.',
    sheetNames: {
      databaseSummary: 'Database Summary',
      usersDirectory: 'Users Directory',
      workoutsAdherence: 'Workouts & Adherence',
      setLogs: 'Set-by-Set Logs',
      nutritionProtein: 'Nutrition & Protein',
      bodyMetrics: 'Body Metrics & Weight',
      weighInLogs: 'Weekly Weigh-In Logs',
      activityEngagement: 'Activity & Engagement',
      customExercises: 'Custom Exercises',
      customMeals: 'Custom Meals',
      exerciseCatalog: 'Exercise Catalog',
      mealsAndSchedule: 'Meals & Plan Overview'
    },
    summaryMetrics: {
      headers: ['Metric', 'Value'] as const,
      engine: 'Database Engine',
      connected: 'Database Connected',
      generatedAt: 'Generated At (UTC)',
      totalUsers: 'Total Registered Users',
      usersWithProgress: 'Users With Saved Progress',
      completedWorkouts: 'Total Completed Workouts',
      completedSets: 'Total Completed Sets',
      mealsLogged: 'Total Logged Meals',
      weightEntries: 'Total Weigh-In Entries',
      activeCustomExercises: 'Active Custom Exercises',
      totalCustomExercises: 'Total Custom Exercises',
      activeCustomMeals: 'Active Custom Meals',
      totalCustomMeals: 'Total Custom Meals'
    },
    usersDirectoryHeaders: [
      'User ID',
      'Name',
      'Email',
      'Email Verified',
      'Auth Providers',
      'Language',
      'Joined At (UTC)',
      'Start Weight (kg)',
      'Current Weight (kg)',
      'Target Weight (kg)',
      'Height (cm)',
      'BMI',
      'Protein Goal',
      'Daily Protein Target (g)',
      'Workouts Completed',
      'Adherence (%)',
      'Meals Logged',
      'Progress Revision',
      'Progress Updated At (UTC)',
      'Reward Points (XP)',
      'Reward Level',
      'Login Count',
      'Days Without Login',
      'Sex',
      'Daily Calories (kcal)',
      'Hydration Target (Cups)'
    ] as const,
    workoutsHeaders: [
      'User ID',
      'Name',
      'Email',
      'Completed Workouts',
      'Total Planned Workouts',
      'Adherence (%)',
      'Completed Sets',
      'Total Logged Sets',
      'Total Lifted Volume (kg)',
      'Exercise Swaps',
      'Progress Updated At (UTC)'
    ] as const,
    setLogsHeaders: [
      'User ID',
      'Name',
      'Email',
      'Week',
      'Day',
      'Exercise',
      'Equipment',
      'Set #',
      'Weight / Load',
      'Reps / Target',
      'Unit',
      'Done',
      'Volume (kg)',
      'Est. 1RM (kg)'
    ] as const,
    nutritionHeaders: [
      'User ID',
      'Name',
      'Email',
      'Protein Goal',
      'Effective Body Weight (kg)',
      'Daily Protein Target (g)',
      'Protein Rate (g/kg/day)',
      'Per-Meal Target (g)',
      'Meals Logged',
      'Customized Meal Choices',
      'Hydration Glasses',
      'Hydration Date',
      'Fasting Active',
      'Fasting Hours',
      'Sex',
      'Daily Calories (kcal)',
      'Carbs Target (g)',
      'Fats Target (g)',
      'Hydration Target (Cups)',
      'Hydration Target (L)'
    ] as const,
    bodyHeaders: [
      'User ID',
      'Name',
      'Email',
      'Starting Weight (kg)',
      'Current Weight (kg)',
      'Target Weight (kg)',
      'Weight Change (kg)',
      'Remaining to Target (kg)',
      'Height (cm)',
      'BMI',
      'Waist (cm)',
      'Chest (cm)',
      'Arms (cm)',
      'Thighs (cm)',
      'Weigh-Ins Logged',
      'Sex',
      'Est. Body Fat (%)'
    ] as const,
    weighInHeaders: [
      'User ID',
      'Name',
      'Email',
      'Week #',
      'Label',
      'Weight (kg)',
      'Change vs Start (kg)',
      'Target Weight (kg)',
      'BMI'
    ] as const,
    activityHeaders: [
      'User ID',
      'Name',
      'Email',
      'Joined At (UTC)',
      'Last Progress Update (UTC)',
      'Days Since Last Activity',
      'Workouts Completed',
      'Meals Logged',
      'Daily Completion Est. (%)',
      'Last Login (UTC)',
      'Previous Login (UTC)',
      'Last Activity (UTC)',
      'Login Count',
      'Days Without Login',
      'Days Away Before Login',
      'Days Without Registering Info',
      'Reward Points (XP)',
      'Reward Level',
      'Current Streak (Days)',
      'Best Streak (Days)',
      'Badges Unlocked',
      'Daily Claimed Days'
    ] as const,
    customExercisesHeaders: [
      'ID',
      'Source',
      'Active',
      'Category',
      'Name (EN)',
      'Name (ES)',
      'Equipment',
      'Note (EN)',
      'Note (ES)',
      'Created At (UTC)',
      'Updated At (UTC)'
    ] as const,
    customMealsHeaders: [
      'ID',
      'Source',
      'Active',
      'Month',
      'Day of Week',
      'Meal Slot',
      'Title (EN)',
      'Title (ES)',
      'Dish (EN)',
      'Dish (ES)',
      'Protein (g)',
      'Carbs (g)',
      'Fats (g)',
      'Calories (kcal)',
      'Tags',
      'Cheat Meal',
      'Created At (UTC)',
      'Updated At (UTC)'
    ] as const,
    catalogExerciseHeaders: [
      'Source',
      'Active',
      'Category',
      'EN Name',
      'ES Name',
      'Equipment',
      'EN Note',
      'ES Note'
    ] as const,
    catalogMealsHeaders: [
      'Source',
      'Active',
      'Month',
      'Day of Week',
      'Meal Slot',
      'EN Title',
      'ES Title',
      'EN Dish',
      'ES Dish',
      'Protein (g)',
      'Carbs (g)',
      'Fats (g)',
      'Calories (kcal)',
      'Tags',
      'Cheat Meal'
    ] as const,
    scheduleSectionHeaders: [
      'Month',
      'Workout Phase',
      'Workout Focus',
      'Nutrition Theme',
      'Primary Carb',
      'Monthly Coaching Focus',
      'Weeks',
      'Meals / Day'
    ] as const
  },
  es: {
    yes: 'Sí',
    no: 'No',
    notSet: 'Sin definir',
    allMonths: 'Todos los Meses (1–6)',
    allDays: 'Todos los Días (Lun–Dom)',
    builtInSource: 'Integrado',
    customAppSource: 'Personalizado (App)',
    appSource: 'App',
    fastingActive: 'En Ayuno',
    fastingInactive: 'Ventana de Comidas',
    noUsersInfo: 'No hay usuarios registrados en la base de datos.',
    noCustomExercisesInfo: 'No hay ejercicios personalizados guardados en la base de datos.',
    noCustomMealsInfo: 'No hay comidas personalizadas guardadas en la base de datos.',
    noSetLogsInfo: 'Todavía no hay series registradas entre los usuarios.',
    noWeighInsInfo: 'Todavía no hay pesajes semanales registrados entre los usuarios.',
    sheetNames: {
      databaseSummary: 'Resumen Base de Datos',
      usersDirectory: 'Directorio de Usuarios',
      workoutsAdherence: 'Entrenos y Adherencia',
      setLogs: 'Detalle de Series',
      nutritionProtein: 'Nutrición y Proteína',
      bodyMetrics: 'Métricas Corporales y Peso',
      weighInLogs: 'Registro Semanal de Peso',
      activityEngagement: 'Actividad y Logros',
      customExercises: 'Ejercicios Personalizados',
      customMeals: 'Comidas Personalizadas',
      exerciseCatalog: 'Catálogo de Ejercicios',
      mealsAndSchedule: 'Comidas y Plan 6 Meses'
    },
    summaryMetrics: {
      headers: ['Métrica', 'Valor'] as const,
      engine: 'Motor de Base de Datos',
      connected: 'Base de Datos Conectada',
      generatedAt: 'Fecha de Generación (UTC)',
      totalUsers: 'Total de Usuarios Registrados',
      usersWithProgress: 'Usuarios con Progreso Guardado',
      completedWorkouts: 'Total de Entrenos Completados',
      completedSets: 'Total de Series Completadas',
      mealsLogged: 'Total de Comidas Registradas',
      weightEntries: 'Total de Pesajes Registrados',
      activeCustomExercises: 'Ejercicios Propios Activos',
      totalCustomExercises: 'Total de Ejercicios Propios',
      activeCustomMeals: 'Comidas Propias Activas',
      totalCustomMeals: 'Total de Comidas Propias'
    },
    usersDirectoryHeaders: [
      'ID de Usuario',
      'Nombre',
      'Correo Electrónico',
      'Correo Verificado',
      'Proveedores de Acceso',
      'Idioma',
      'Fecha de Registro (UTC)',
      'Peso Inicial (kg)',
      'Peso Actual (kg)',
      'Peso Meta (kg)',
      'Estatura (cm)',
      'IMC',
      'Meta de Proteína',
      'Meta Diaria Proteína (g)',
      'Entrenos Completados',
      'Adherencia (%)',
      'Comidas Registradas',
      'Revisión de Progreso',
      'Última Actualización (UTC)',
      'Puntos de Recompensa (XP)',
      'Nivel de Recompensa',
      'Cantidad de Inicios',
      'Días Sin Iniciar Sesión',
      'Sexo',
      'Calorías Diarias (kcal)',
      'Meta Hidratación (Vasos)'
    ] as const,
    workoutsHeaders: [
      'ID de Usuario',
      'Nombre',
      'Correo Electrónico',
      'Entrenos Completados',
      'Entrenos Planificados',
      'Adherencia (%)',
      'Series Completadas',
      'Series Registradas',
      'Volumen Total Levantado (kg)',
      'Cambios de Ejercicio',
      'Última Actualización (UTC)'
    ] as const,
    setLogsHeaders: [
      'ID de Usuario',
      'Nombre',
      'Correo Electrónico',
      'Semana',
      'Día',
      'Ejercicio',
      'Equipo',
      'Serie #',
      'Peso / Carga',
      'Reps / Meta',
      'Unidad',
      'Completada',
      'Volumen (kg)',
      '1RM Est. (kg)'
    ] as const,
    nutritionHeaders: [
      'ID de Usuario',
      'Nombre',
      'Correo Electrónico',
      'Meta de Proteína',
      'Peso de Referencia (kg)',
      'Meta Diaria Proteína (g)',
      'Tasa Proteína (g/kg/día)',
      'Meta por Comida (g)',
      'Comidas Registradas',
      'Opciones Personalizadas',
      'Vasos de Agua',
      'Fecha de Hidratación',
      'Ayuno Activo',
      'Horas de Ayuno',
      'Sexo',
      'Calorías Diarias (kcal)',
      'Meta Carbohidratos (g)',
      'Meta Grasas (g)',
      'Meta Vasos',
      'Meta Hidratación (L)'
    ] as const,
    bodyHeaders: [
      'ID de Usuario',
      'Nombre',
      'Correo Electrónico',
      'Peso Inicial (kg)',
      'Peso Actual (kg)',
      'Peso Meta (kg)',
      'Cambio de Peso (kg)',
      'Restante a Meta (kg)',
      'Estatura (cm)',
      'IMC',
      'Cintura (cm)',
      'Pecho (cm)',
      'Brazos (cm)',
      'Muslos (cm)',
      'Pesajes Registrados',
      'Sexo',
      'Grasa Est. (%)'
    ] as const,
    weighInHeaders: [
      'ID de Usuario',
      'Nombre',
      'Correo Electrónico',
      'Semana #',
      'Etiqueta',
      'Peso (kg)',
      'Cambio vs Inicio (kg)',
      'Peso Meta (kg)',
      'IMC'
    ] as const,
    activityHeaders: [
      'ID de Usuario',
      'Nombre',
      'Correo Electrónico',
      'Fecha de Registro (UTC)',
      'Última Actualización (UTC)',
      'Días Sin Actividad',
      'Entrenos Completados',
      'Comidas Registradas',
      'Completado Diario Est. (%)',
      'Último Inicio de Sesión (UTC)',
      'Inicio de Sesión Anterior (UTC)',
      'Última Actividad (UTC)',
      'Cantidad de Inicios',
      'Días Sin Iniciar Sesión',
      'Días Ausente Antes de Entrar',
      'Días Sin Registrar Info',
      'Puntos de Recompensa (XP)',
      'Nivel de Recompensa',
      'Racha Actual (Días)',
      'Mejor Racha (Días)',
      'Insignias Desbloqueadas',
      'Días Reclamados'
    ] as const,
    customExercisesHeaders: [
      'ID',
      'Origen',
      'Activo',
      'Categoría',
      'Nombre (EN)',
      'Nombre (ES)',
      'Equipo',
      'Nota (EN)',
      'Nota (ES)',
      'Creado (UTC)',
      'Actualizado (UTC)'
    ] as const,
    customMealsHeaders: [
      'ID',
      'Origen',
      'Activo',
      'Mes',
      'Día de la Semana',
      'Turno de Comida',
      'Título (EN)',
      'Título (ES)',
      'Plato (EN)',
      'Plato (ES)',
      'Proteína (g)',
      'Carbohidratos (g)',
      'Grasas (g)',
      'Calorías (kcal)',
      'Etiquetas',
      'Comida Libre',
      'Creado (UTC)',
      'Actualizado (UTC)'
    ] as const,
    catalogExerciseHeaders: [
      'Origen',
      'Activo',
      'Categoría',
      'Nombre (EN)',
      'Nombre (ES)',
      'Equipo',
      'Nota (EN)',
      'Nota (ES)'
    ] as const,
    catalogMealsHeaders: [
      'Origen',
      'Activo',
      'Mes',
      'Día de la Semana',
      'Turno de Comida',
      'Título (EN)',
      'Título (ES)',
      'Plato (EN)',
      'Plato (ES)',
      'Proteína (g)',
      'Carbohidratos (g)',
      'Grasas (g)',
      'Calorías (kcal)',
      'Etiquetas',
      'Comida Libre'
    ] as const,
    scheduleSectionHeaders: [
      'Mes',
      'Fase de Entreno',
      'Enfoque de Entreno',
      'Enfoque Nutricional',
      'Carbohidrato Base',
      'Indicación Mensual',
      'Semanas',
      'Comidas / Día'
    ] as const
  }
} as const;

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function rowToExportEntry(row: ReportExportRow): AdminReportExportEntry {
  return {
    id: Number(row.id),
    adminEmail: row.admin_email ?? null,
    adminName: row.admin_name ?? null,
    reportType: isValidAdminReportType(row.report_type) ? row.report_type : 'full-database',
    lang: row.lang === 'es' ? 'es' : 'en',
    rowCount: Number(row.row_count),
    createdAt: toIsoString(row.created_at)
  };
}

function applyAutoFilter(sheet: ExcelJS.Worksheet, dataRows: number, colCount: number): void {
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: dataRows > 0 ? dataRows + 1 : 1, column: colCount }
  };
}

function computeUserWorkoutStats(entry: AdminUserWithProgress): UserWorkoutStats {
  const sortedSetEntries = Object.entries(entry.progress.setLogs)
    .map(([key, log]) => ({ key, parsed: parseSetKey(key), log }))
    .filter((item): item is ParsedSetEntry => item.parsed !== null)
    .sort((a, b) => {
      for (let i = 0; i < 4; i += 1) {
        if (a.parsed[i] !== b.parsed[i]) return a.parsed[i] - b.parsed[i];
      }
      return 0;
    });

  let totalLiftedVolume = 0;
  for (const item of sortedSetEntries) {
    if (!item.log.done) continue;
    const [week, day, slot] = item.parsed;
    const slotInfo = resolveSlotInfo(week, day, slot, entry.progress.exerciseOverrides);
    if (!slotInfo || slotInfo.prescription.unit === 'Reps') {
      totalLiftedVolume += item.log.weight * item.log.reps;
    }
  }

  return {
    sortedSetEntries,
    totalLoggedSets: sortedSetEntries.length,
    totalLiftedVolume: Math.round(totalLiftedVolume)
  };
}

function formatReportSex(sex: BiologicalSex | null, lang: Lang): string {
  const overview = EXCEL_TEXT[lang].overview;
  if (sex === 'male') return overview.sexMale;
  if (sex === 'female') return overview.sexFemale;
  return overview.sexUnset;
}

function computeDailyCompletionEstimate(entry: AdminUserWithProgress): number {
  const habitsScore = Object.values(entry.progress.wellness.habits).filter(Boolean).length / 4;
  const targetGlasses = calculateDailyHydration({ progress: entry.progress }).glasses;
  const waterScore = Math.min(
    1,
    entry.progress.wellness.waterGlasses / Math.max(1, targetGlasses)
  );
  const planScore =
    entry.summary.completedWorkoutsCount + entry.summary.loggedMealsCount > 0
      ? Math.max(
          entry.summary.adherencePercent / 100,
          Math.min(1, entry.summary.loggedMealsCount / 5)
        )
      : 0;
  return Math.round(((habitsScore + waterScore + planScore) / 3) * 100);
}

function computeDaysSinceLastActivity(entry: AdminUserWithProgress, nowMs: number): number {
  const refIso = entry.summary.progressUpdatedAt ?? entry.summary.joinedAt;
  const refMs = Date.parse(refIso);
  if (!Number.isFinite(refMs)) return 0;
  return Math.max(0, Math.floor((nowMs - refMs) / 86_400_000));
}

function computeDatabaseTotals(
  usersData: readonly AdminUserWithProgress[],
  customExercises: readonly CustomExercise[],
  customMeals: readonly CustomMeal[]
) {
  let usersWithProgress = 0;
  let totalCompletedWorkouts = 0;
  let totalCompletedSets = 0;
  let totalMealsLogged = 0;
  let totalWeightEntries = 0;
  let totalLoggedSetEntries = 0;

  for (const entry of usersData) {
    if (entry.summary.progressRevision > 0) {
      usersWithProgress += 1;
    }
    totalCompletedWorkouts += entry.summary.completedWorkoutsCount;
    totalCompletedSets += entry.summary.completedSetsCount;
    totalMealsLogged += entry.summary.loggedMealsCount;
    totalWeightEntries += entry.progress.weightLogs.length;
    totalLoggedSetEntries += Object.keys(entry.progress.setLogs).length;
  }

  return {
    totals: {
      users: usersData.length,
      usersWithProgress,
      totalCompletedWorkouts,
      totalCompletedSets,
      totalMealsLogged,
      totalWeightEntries,
      activeCustomExercises: customExercises.filter(ex => ex.isActive).length,
      totalCustomExercises: customExercises.length,
      activeCustomMeals: customMeals.filter(meal => meal.isActive).length,
      totalCustomMeals: customMeals.length
    },
    totalLoggedSetEntries
  };
}

/**
 * Computes live PostgreSQL summary metrics and row estimates for the 7 admin Excel reports.
 */
export async function getAdminDatabaseSummary(pool: Pool): Promise<AdminDatabaseSummary> {
  const [connected, usersData, customExercises, customMeals] = await Promise.all([
    checkDatabaseHealth(pool),
    listAdminUsersWithProgress(pool),
    listCustomExercises(pool),
    listCustomMeals(pool)
  ]);

  const { totals, totalLoggedSetEntries } = computeDatabaseTotals(
    usersData,
    customExercises,
    customMeals
  );

  const availableReports: Array<{ id: AdminReportType; rowEstimate: number }> = [
    {
      id: 'full-database',
      rowEstimate:
        DATABASE_SUMMARY_ROW_COUNT +
        totals.users * 5 +
        totals.totalCustomExercises +
        totals.totalCustomMeals
    },
    { id: 'users-directory', rowEstimate: totals.users },
    { id: 'workouts-adherence', rowEstimate: totals.users + totalLoggedSetEntries },
    { id: 'nutrition-protein', rowEstimate: totals.users },
    { id: 'body-analytics', rowEstimate: totals.users + totals.totalWeightEntries },
    { id: 'activity-rewards', rowEstimate: totals.users },
    {
      id: 'catalog',
      rowEstimate:
        BUILTIN_EXERCISE_COUNT +
        totals.totalCustomExercises +
        totals.totalCustomMeals +
        NUTRITION_PLAN.length
    }
  ];

  return {
    engine: 'PostgreSQL',
    connected,
    generatedAt: new Date().toISOString(),
    totals,
    availableReports
  };
}

/**
 * Lists recent admin Excel report exports from PostgreSQL, newest first.
 */
export async function listRecentReportExports(
  pool: Pool,
  limit = 15
): Promise<AdminReportExportEntry[]> {
  const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
  const result = await pool.query<ReportExportRow>(
    `
      SELECT
        e.id,
        u.email AS admin_email,
        u.name AS admin_name,
        e.report_type,
        e.lang,
        e.row_count,
        e.created_at
      FROM admin_report_exports e
      LEFT JOIN "user" u ON u.id = e.admin_user_id
      ORDER BY e.created_at DESC, e.id DESC
      LIMIT $1
    `,
    [safeLimit]
  );
  return result.rows.map(rowToExportEntry);
}

/**
 * Persists an audit row in `admin_report_exports` whenever an admin downloads an Excel report.
 */
export async function recordAdminReportExport(
  pool: Pool,
  input: {
    adminUserId: string | null;
    reportType: AdminReportType;
    lang: Lang;
    rowCount: number;
  }
): Promise<AdminReportExportEntry> {
  const safeRowCount = Math.max(0, Math.round(input.rowCount));
  const insertResult = await pool.query<{ id: number }>(
    `
      INSERT INTO admin_report_exports (admin_user_id, report_type, lang, row_count, created_at)
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING id
    `,
    [input.adminUserId, input.reportType, input.lang, safeRowCount]
  );

  const createdId = insertResult.rows[0].id;
  const rowResult = await pool.query<ReportExportRow>(
    `
      SELECT
        e.id,
        u.email AS admin_email,
        u.name AS admin_name,
        e.report_type,
        e.lang,
        e.row_count,
        e.created_at
      FROM admin_report_exports e
      LEFT JOIN "user" u ON u.id = e.admin_user_id
      WHERE e.id = $1
    `,
    [createdId]
  );

  return rowToExportEntry(rowResult.rows[0]);
}

function addDatabaseSummarySheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  summary: AdminDatabaseSummary
): number {
  const r = REPORT_COPY[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.databaseSummary);
  setupSheetHeader(sheet, r.summaryMetrics.headers, [38, 36], [2]);

  const rows: Array<[string, string | number]> = [
    [r.summaryMetrics.engine, summary.engine],
    [r.summaryMetrics.connected, summary.connected ? r.yes : r.no],
    [r.summaryMetrics.generatedAt, summary.generatedAt],
    [r.summaryMetrics.totalUsers, summary.totals.users],
    [r.summaryMetrics.usersWithProgress, summary.totals.usersWithProgress],
    [r.summaryMetrics.completedWorkouts, summary.totals.totalCompletedWorkouts],
    [r.summaryMetrics.completedSets, summary.totals.totalCompletedSets],
    [r.summaryMetrics.mealsLogged, summary.totals.totalMealsLogged],
    [r.summaryMetrics.weightEntries, summary.totals.totalWeightEntries],
    [r.summaryMetrics.activeCustomExercises, summary.totals.activeCustomExercises],
    [r.summaryMetrics.totalCustomExercises, summary.totals.totalCustomExercises],
    [r.summaryMetrics.activeCustomMeals, summary.totals.activeCustomMeals],
    [r.summaryMetrics.totalCustomMeals, summary.totals.totalCustomMeals]
  ];

  for (const [metric, value] of rows) {
    sheet.addRow([safeCell(metric), safeCell(value)]);
  }
  applyAutoFilter(sheet, rows.length, r.summaryMetrics.headers.length);
  return rows.length;
}

function addUsersDirectorySheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  usersData: readonly AdminUserWithProgress[]
): number {
  const r = REPORT_COPY[lang];
  const excelText = EXCEL_TEXT[lang];
  const dashText = DASHBOARD_TEXT[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.usersDirectory);
  setupSheetHeader(
    sheet,
    r.usersDirectoryHeaders,
    [28, 24, 30, 14, 22, 12, 24, 16, 16, 16, 14, 10, 24, 22, 18, 15, 16, 16, 24, 18, 18, 14, 18, 12, 20, 20],
    [2, 3, 5]
  );

  if (usersData.length === 0) {
    sheet.addRow([safeCell(r.noUsersInfo)]);
    applyAutoFilter(sheet, 0, r.usersDirectoryHeaders.length);
    return 0;
  }

  for (const { summary: u } of usersData) {
    sheet.addRow([
      safeCell(u.id),
      safeCell(u.name || r.notSet),
      safeCell(u.email),
      safeCell(u.emailVerified ? r.yes : r.no),
      safeCell(u.providers.length > 0 ? u.providers.join(', ') : 'credential'),
      safeCell(u.preferredLang.toUpperCase()),
      safeCell(u.joinedAt),
      u.startingWeightKg ?? safeCell(r.notSet),
      u.currentWeightKg ?? safeCell(r.notSet),
      u.targetWeightKg ?? safeCell(r.notSet),
      u.heightCm ?? safeCell(r.notSet),
      u.bmi ?? safeCell(r.notSet),
      safeCell(excelText.overview.proteinGoalLabels[u.proteinGoal]),
      u.dailyProteinTargetG,
      u.completedWorkoutsCount,
      u.adherencePercent,
      u.loggedMealsCount,
      u.progressRevision,
      safeCell(u.progressUpdatedAt ?? r.notSet),
      u.rewardPoints,
      safeCell(dashText.levels[u.rewardLevel]),
      u.loginCount,
      u.daysWithoutLogin,
      safeCell(formatReportSex(u.sex, lang)),
      u.dailyCalorieTarget,
      u.hydrationTargetGlasses
    ]);
  }
  applyAutoFilter(sheet, usersData.length, r.usersDirectoryHeaders.length);
  return usersData.length;
}

function addWorkoutsAdherenceSheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  usersData: readonly AdminUserWithProgress[],
  statsByUser: ReadonlyMap<string, UserWorkoutStats>
): number {
  const r = REPORT_COPY[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.workoutsAdherence);
  setupSheetHeader(
    sheet,
    r.workoutsHeaders,
    [28, 24, 30, 18, 18, 15, 16, 16, 22, 16, 24],
    [2, 3]
  );

  if (usersData.length === 0) {
    sheet.addRow([safeCell(r.noUsersInfo)]);
    applyAutoFilter(sheet, 0, r.workoutsHeaders.length);
    return 0;
  }

  for (const entry of usersData) {
    const u = entry.summary;
    const stats = statsByUser.get(u.id);
    sheet.addRow([
      safeCell(u.id),
      safeCell(u.name || r.notSet),
      safeCell(u.email),
      u.completedWorkoutsCount,
      u.totalWorkouts,
      u.adherencePercent,
      u.completedSetsCount,
      stats?.totalLoggedSets ?? 0,
      stats?.totalLiftedVolume ?? 0,
      u.exerciseOverridesCount,
      safeCell(u.progressUpdatedAt ?? r.notSet)
    ]);
  }
  applyAutoFilter(sheet, usersData.length, r.workoutsHeaders.length);
  return usersData.length;
}

function addWorkoutsSetLogsSheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  usersData: readonly AdminUserWithProgress[],
  statsByUser: ReadonlyMap<string, UserWorkoutStats>,
  customExerciseByName: ReadonlyMap<string, CustomExercise>
): number {
  const r = REPORT_COPY[lang];
  const excelText = EXCEL_TEXT[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.setLogs);
  setupSheetHeader(
    sheet,
    r.setLogsHeaders,
    [28, 24, 30, 10, 8, 36, 16, 10, 15, 15, 13, 12, 15, 14],
    [2, 3, 6]
  );

  let rowCount = 0;
  for (const entry of usersData) {
    const stats = statsByUser.get(entry.summary.id);
    if (!stats) continue;

    for (const setEntry of stats.sortedSetEntries) {
      const [week, day, slot, setIdx] = setEntry.parsed;
      const slotInfo = resolveSlotInfo(week, day, slot, entry.progress.exerciseOverrides);
      const plannedMeta = slotInfo ? EXERCISE_METADATA.get(slotInfo.plannedRawName) : undefined;
      const rawName = slotInfo?.activeRawName;
      const customActiveEx =
        rawName && !slotInfo?.metadata ? customExerciseByName.get(rawName) : undefined;
      const localizedEx = customActiveEx
        ? {
            name:
              lang === 'es'
                ? customActiveEx.nameEs.trim() || customActiveEx.nameEn
                : customActiveEx.nameEn
          }
        : rawName
          ? localizeExercise(rawName, slotInfo?.metadata?.note ?? '', lang)
          : { name: excelText.sets.slotFallback(slot + 1) };
      const equipment = slotInfo?.metadata?.equipment
        ? localizeEquipment(slotInfo.metadata.equipment, lang)
        : customActiveEx
          ? localizeEquipment(customActiveEx.equipment, lang)
          : plannedMeta?.equipment
            ? localizeEquipment(plannedMeta.equipment, lang)
            : localizeEquipment('Exercise', lang);
      const unit = slotInfo?.prescription.unit ?? 'Reps';
      const volume =
        setEntry.log.done && unit === 'Reps'
          ? Math.round(setEntry.log.weight * setEntry.log.reps)
          : 0;
      const est1RM =
        setEntry.log.done &&
        unit === 'Reps' &&
        setEntry.log.weight > 0 &&
        setEntry.log.reps > 0
          ? Math.round(setEntry.log.weight * (1 + setEntry.log.reps / 30))
          : 0;

      sheet.addRow([
        safeCell(entry.summary.id),
        safeCell(entry.summary.name || r.notSet),
        safeCell(entry.summary.email),
        week,
        day,
        safeCell(localizedEx.name),
        safeCell(equipment),
        setIdx + 1,
        setEntry.log.weight,
        setEntry.log.reps,
        safeCell(localizeUnit(unit, lang)),
        safeCell(setEntry.log.done ? r.yes : r.no),
        volume,
        est1RM
      ]);
      rowCount += 1;
    }
  }

  if (rowCount === 0) {
    sheet.addRow([safeCell(r.noSetLogsInfo)]);
  }
  applyAutoFilter(sheet, rowCount, r.setLogsHeaders.length);
  return rowCount;
}

function addNutritionProteinSheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  usersData: readonly AdminUserWithProgress[]
): number {
  const r = REPORT_COPY[lang];
  const excelText = EXCEL_TEXT[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.nutritionProtein);
  setupSheetHeader(
    sheet,
    r.nutritionHeaders,
    [28, 24, 30, 24, 22, 22, 20, 20, 16, 22, 20, 16, 16, 16, 12, 20, 18, 18, 20, 18],
    [2, 3, 4]
  );

  if (usersData.length === 0) {
    sheet.addRow([safeCell(r.noUsersInfo)]);
    applyAutoFilter(sheet, 0, r.nutritionHeaders.length);
    return 0;
  }

  for (const entry of usersData) {
    const u = entry.summary;
    const dietCalc = calculateDailyDietTargets({ progress: entry.progress });
    const proteinCalc = dietCalc.protein;
    sheet.addRow([
      safeCell(u.id),
      safeCell(u.name || r.notSet),
      safeCell(u.email),
      safeCell(excelText.overview.proteinGoalLabels[proteinCalc.goal]),
      proteinCalc.referenceWeightKg ?? safeCell(r.notSet),
      proteinCalc.dailyProteinG,
      proteinCalc.multiplierUsed,
      proteinCalc.perMealProteinG,
      u.loggedMealsCount,
      u.customizedMealChoicesCount,
      u.waterGlasses,
      safeCell(u.wellnessDate || r.notSet),
      safeCell(u.fastingActive ? r.fastingActive : r.fastingInactive),
      u.fastingHours,
      safeCell(formatReportSex(u.sex, lang)),
      dietCalc.kcal,
      dietCalc.carbsG,
      dietCalc.fatsG,
      u.hydrationTargetGlasses,
      u.hydrationTargetLiters
    ]);
  }
  applyAutoFilter(sheet, usersData.length, r.nutritionHeaders.length);
  return usersData.length;
}

function addBodyMetricsSheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  usersData: readonly AdminUserWithProgress[]
): number {
  const r = REPORT_COPY[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.bodyMetrics);
  setupSheetHeader(
    sheet,
    r.bodyHeaders,
    [28, 24, 30, 18, 18, 18, 18, 20, 14, 10, 14, 14, 14, 14, 16, 12, 16],
    [2, 3]
  );

  if (usersData.length === 0) {
    sheet.addRow([safeCell(r.noUsersInfo)]);
    applyAutoFilter(sheet, 0, r.bodyHeaders.length);
    return 0;
  }

  for (const entry of usersData) {
    const u = entry.summary;
    const weightChange =
      u.currentWeightKg !== null && u.startingWeightKg !== null
        ? Number((u.currentWeightKg - u.startingWeightKg).toFixed(1))
        : null;
    const remainingToTarget =
      u.currentWeightKg !== null && u.targetWeightKg !== null
        ? Number(Math.abs(u.currentWeightKg - u.targetWeightKg).toFixed(1))
        : null;

    sheet.addRow([
      safeCell(u.id),
      safeCell(u.name || r.notSet),
      safeCell(u.email),
      u.startingWeightKg ?? safeCell(r.notSet),
      u.currentWeightKg ?? safeCell(r.notSet),
      u.targetWeightKg ?? safeCell(r.notSet),
      weightChange ?? safeCell(r.notSet),
      remainingToTarget ?? safeCell(r.notSet),
      u.heightCm ?? safeCell(r.notSet),
      u.bmi ?? safeCell(r.notSet),
      u.measurements.waist ?? safeCell(r.notSet),
      u.measurements.chest ?? safeCell(r.notSet),
      u.measurements.arms ?? safeCell(r.notSet),
      u.measurements.thighs ?? safeCell(r.notSet),
      entry.progress.weightLogs.length,
      safeCell(formatReportSex(u.sex, lang)),
      u.estimatedBodyFatPct ?? safeCell(r.notSet)
    ]);
  }
  applyAutoFilter(sheet, usersData.length, r.bodyHeaders.length);
  return usersData.length;
}

function addWeeklyWeighInLogsSheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  usersData: readonly AdminUserWithProgress[]
): number {
  const r = REPORT_COPY[lang];
  const excelText = EXCEL_TEXT[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.weighInLogs);
  setupSheetHeader(
    sheet,
    r.weighInHeaders,
    [28, 24, 30, 12, 26, 15, 20, 18, 12],
    [2, 3, 5]
  );

  let rowCount = 0;
  for (const entry of usersData) {
    const u = entry.summary;
    const sortedLogs = [...entry.progress.weightLogs].sort((a, b) => a.week - b.week);
    for (const log of sortedLogs) {
      const label =
        log.week === 0 ? excelText.weight.week0Label : excelText.weight.weekNLabel(log.week);
      const changeVsStart =
        u.startingWeightKg !== null
          ? Number((log.weight - u.startingWeightKg).toFixed(1))
          : '';
      const bmi =
        u.heightCm !== null
          ? Number((log.weight / Math.pow(u.heightCm / 100, 2)).toFixed(1))
          : '';

      sheet.addRow([
        safeCell(u.id),
        safeCell(u.name || r.notSet),
        safeCell(u.email),
        log.week,
        safeCell(label),
        log.weight,
        changeVsStart,
        u.targetWeightKg ?? '',
        bmi
      ]);
      rowCount += 1;
    }
  }

  if (rowCount === 0) {
    sheet.addRow([safeCell(r.noWeighInsInfo)]);
  }
  applyAutoFilter(sheet, rowCount, r.weighInHeaders.length);
  return rowCount;
}

function addActivityRewardsSheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  usersData: readonly AdminUserWithProgress[],
  nowMs: number
): number {
  const r = REPORT_COPY[lang];
  const dashText = DASHBOARD_TEXT[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.activityEngagement);
  setupSheetHeader(
    sheet,
    r.activityHeaders,
    [28, 24, 30, 24, 24, 22, 20, 18, 22, 24, 24, 24, 14, 18, 20, 24, 18, 18, 18, 18, 20, 18],
    [2, 3]
  );

  if (usersData.length === 0) {
    sheet.addRow([safeCell(r.noUsersInfo)]);
    applyAutoFilter(sheet, 0, r.activityHeaders.length);
    return 0;
  }

  for (const entry of usersData) {
    const u = entry.summary;
    const daysSinceLastActivity =
      u.daysWithoutRegisteringInfo ?? computeDaysSinceLastActivity(entry, nowMs);
    sheet.addRow([
      safeCell(u.id),
      safeCell(u.name || r.notSet),
      safeCell(u.email),
      safeCell(u.joinedAt),
      safeCell(u.progressUpdatedAt ?? r.notSet),
      daysSinceLastActivity,
      u.completedWorkoutsCount,
      u.loggedMealsCount,
      computeDailyCompletionEstimate(entry),
      safeCell(u.lastLoginAt ?? r.notSet),
      safeCell(u.previousLoginAt ?? r.notSet),
      safeCell(u.lastActivityAt ?? r.notSet),
      u.loginCount,
      u.daysWithoutLogin,
      u.daysAwayBeforeThisLogin ?? safeCell(r.notSet),
      u.daysWithoutRegisteringInfo ?? safeCell(r.notSet),
      u.rewardPoints,
      safeCell(dashText.levels[u.rewardLevel]),
      u.currentStreak,
      u.bestStreak,
      safeCell(`${u.unlockedBadgesCount} / ${REWARD_BADGE_META.length}`),
      entry.progress.rewards.claimedDates.length
    ]);
  }
  applyAutoFilter(sheet, usersData.length, r.activityHeaders.length);
  return usersData.length;
}

function addCustomExercisesSheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  customExercises: readonly CustomExercise[]
): number {
  const r = REPORT_COPY[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.customExercises);
  setupSheetHeader(
    sheet,
    r.customExercisesHeaders,
    [36, 12, 10, 22, 32, 32, 18, 42, 42, 24, 24],
    [8, 9]
  );

  if (customExercises.length === 0) {
    sheet.addRow([safeCell(r.noCustomExercisesInfo)]);
    applyAutoFilter(sheet, 0, r.customExercisesHeaders.length);
    return 0;
  }

  for (const ex of customExercises) {
    sheet.addRow([
      safeCell(ex.id),
      safeCell(r.appSource),
      safeCell(ex.isActive ? r.yes : r.no),
      safeCell(localizeCategory(ex.category, lang)),
      safeCell(ex.nameEn),
      safeCell(ex.nameEs),
      safeCell(localizeEquipment(ex.equipment, lang)),
      safeCell(ex.noteEn),
      safeCell(ex.noteEs),
      safeCell(ex.createdAt),
      safeCell(ex.updatedAt)
    ]);
  }
  applyAutoFilter(sheet, customExercises.length, r.customExercisesHeaders.length);
  return customExercises.length;
}

function addCustomMealsSheet(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  customMeals: readonly CustomMeal[]
): number {
  const r = REPORT_COPY[lang];
  const sheet = workbook.addWorksheet(r.sheetNames.customMeals);
  setupSheetHeader(
    sheet,
    r.customMealsHeaders,
    [36, 12, 10, 14, 18, 12, 28, 28, 44, 44, 12, 12, 12, 14, 26, 12, 24, 24],
    [7, 8, 9, 10, 15]
  );

  if (customMeals.length === 0) {
    sheet.addRow([safeCell(r.noCustomMealsInfo)]);
    applyAutoFilter(sheet, 0, r.customMealsHeaders.length);
    return 0;
  }

  for (const meal of customMeals) {
    const tagsText = meal.tags.map(tag => localizeMealTag(tag, lang)).join(', ');
    sheet.addRow([
      safeCell(meal.id),
      safeCell(r.appSource),
      safeCell(meal.isActive ? r.yes : r.no),
      meal.month ?? safeCell(r.allMonths),
      safeCell(meal.dayOfWeek ? localizeDay(meal.dayOfWeek, lang) : r.allDays),
      safeCell(meal.mealSlot.toUpperCase()),
      safeCell(meal.titleEn),
      safeCell(meal.titleEs),
      safeCell(meal.foodEn),
      safeCell(meal.foodEs),
      meal.p,
      meal.c,
      meal.f,
      meal.kcal,
      safeCell(tagsText),
      safeCell(meal.isCheat ? r.yes : r.no),
      safeCell(meal.createdAt),
      safeCell(meal.updatedAt)
    ]);
  }
  applyAutoFilter(sheet, customMeals.length, r.customMealsHeaders.length);
  return customMeals.length;
}

function addFullCatalogSheets(
  workbook: ExcelJS.Workbook,
  lang: Lang,
  customExercises: readonly CustomExercise[],
  customMeals: readonly CustomMeal[]
): number {
  const r = REPORT_COPY[lang];
  let totalRows = 0;

  // Sheet 1: Built-In (136) + Custom Exercises
  const exSheet = workbook.addWorksheet(r.sheetNames.exerciseCatalog);
  setupSheetHeader(
    exSheet,
    r.catalogExerciseHeaders,
    [20, 10, 24, 38, 38, 20, 48, 48],
    [7, 8]
  );

  let exerciseRows = 0;
  for (const category of CATEGORIES) {
    const catLabel = localizeCategory(category, lang);
    for (const ex of EXERCISE_BANK[category]) {
      const esLocalized = localizeExercise(ex.name, ex.note, 'es');
      exSheet.addRow([
        safeCell(r.builtInSource),
        safeCell(r.yes),
        safeCell(catLabel),
        safeCell(ex.name),
        safeCell(esLocalized.name),
        safeCell(localizeEquipment(ex.type, lang)),
        safeCell(ex.note),
        safeCell(esLocalized.note)
      ]);
      exerciseRows += 1;
    }
  }

  for (const customEx of customExercises) {
    exSheet.addRow([
      safeCell(r.customAppSource),
      safeCell(customEx.isActive ? r.yes : r.no),
      safeCell(localizeCategory(customEx.category, lang)),
      safeCell(customEx.nameEn),
      safeCell(customEx.nameEs),
      safeCell(localizeEquipment(customEx.equipment, lang)),
      safeCell(customEx.noteEn),
      safeCell(customEx.noteEs)
    ]);
    exerciseRows += 1;
  }
  applyAutoFilter(exSheet, exerciseRows, r.catalogExerciseHeaders.length);
  totalRows += exerciseRows;

  // Sheet 2: Custom Meals + Built-In 6-Month Themes & Schedule Overview
  const mealSheet = workbook.addWorksheet(r.sheetNames.mealsAndSchedule);
  setupSheetHeader(
    mealSheet,
    r.catalogMealsHeaders,
    [20, 10, 16, 18, 14, 28, 28, 46, 46, 13, 13, 13, 14, 28, 14],
    [6, 7, 8, 9, 14]
  );

  let customMealRows = 0;
  if (customMeals.length === 0) {
    mealSheet.addRow([safeCell(r.noCustomMealsInfo)]);
  } else {
    for (const meal of customMeals) {
      const tagsText = meal.tags.map(tag => localizeMealTag(tag, lang)).join(', ');
      mealSheet.addRow([
        safeCell(r.customAppSource),
        safeCell(meal.isActive ? r.yes : r.no),
        meal.month ?? safeCell(r.allMonths),
        safeCell(meal.dayOfWeek ? localizeDay(meal.dayOfWeek, lang) : r.allDays),
        safeCell(meal.mealSlot.toUpperCase()),
        safeCell(meal.titleEn),
        safeCell(meal.titleEs),
        safeCell(meal.foodEn),
        safeCell(meal.foodEs),
        meal.p,
        meal.c,
        meal.f,
        meal.kcal,
        safeCell(tagsText),
        safeCell(meal.isCheat ? r.yes : r.no)
      ]);
      customMealRows += 1;
    }
  }
  applyAutoFilter(mealSheet, customMealRows, r.catalogMealsHeaders.length);
  totalRows += customMealRows;

  mealSheet.addRow([]);
  const scheduleHeader = mealSheet.addRow(
    r.scheduleSectionHeaders.map(header => sanitizeCellText(header))
  );
  styleHeaderRow(scheduleHeader);

  let scheduleRows = 0;
  for (const monthEntry of NUTRITION_PLAN) {
    const rawPhase = WORKOUT_PLAN.phases[monthEntry.month - 1];
    const phase = localizePhase(monthEntry.month, rawPhase.title, rawPhase.focus, lang);
    const theme = localizeNutritionTheme(monthEntry.theme, lang);
    const startWeek = (monthEntry.month - 1) * 4 + 1;
    const endWeek = monthEntry.month * 4;
    const weeksLabel =
      lang === 'es' ? `Semanas ${startWeek}–${endWeek}` : `Weeks ${startWeek}–${endWeek}`;
    const mealsPerDay = monthEntry.days[0]?.meals.length ?? 5;

    mealSheet.addRow([
      monthEntry.month,
      safeCell(phase.title),
      safeCell(phase.focus),
      safeCell(theme.name),
      safeCell(theme.carb),
      safeCell(theme.mod),
      safeCell(weeksLabel),
      mealsPerDay
    ]);
    scheduleRows += 1;
  }
  totalRows += scheduleRows;

  return totalRows;
}

/**
 * Generates one of the 7 bilingual (.xlsx) internal PostgreSQL admin reports.
 */
export async function buildAdminReportWorkbookBuffer({
  pool,
  reportType,
  lang
}: {
  pool: Pool;
  reportType: AdminReportType;
  lang: Lang;
}): Promise<{ buffer: Buffer; filename: string; rowCount: number }> {
  const [connected, usersData, customExercises, customMeals] = await Promise.all([
    checkDatabaseHealth(pool),
    listAdminUsersWithProgress(pool),
    listCustomExercises(pool),
    listCustomMeals(pool)
  ]);

  const now = new Date();
  const nowMs = now.getTime();
  const today = now.toISOString().slice(0, 10);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Muscle House Pro';
  workbook.created = now;
  workbook.modified = now;

  const customExerciseByName = new Map(
    customExercises.filter(ex => ex.isActive).map(ex => [ex.nameEn, ex])
  );
  const statsByUser = new Map<string, UserWorkoutStats>();
  if (reportType === 'full-database' || reportType === 'workouts-adherence') {
    for (const entry of usersData) {
      statsByUser.set(entry.summary.id, computeUserWorkoutStats(entry));
    }
  }

  let rowCount = 0;

  switch (reportType) {
    case 'full-database': {
      const { totals } = computeDatabaseTotals(usersData, customExercises, customMeals);
      const summarySnapshot: AdminDatabaseSummary = {
        engine: 'PostgreSQL',
        connected,
        generatedAt: now.toISOString(),
        totals,
        availableReports: []
      };
      rowCount += addDatabaseSummarySheet(workbook, lang, summarySnapshot);
      rowCount += addUsersDirectorySheet(workbook, lang, usersData);
      rowCount += addWorkoutsAdherenceSheet(workbook, lang, usersData, statsByUser);
      rowCount += addNutritionProteinSheet(workbook, lang, usersData);
      rowCount += addBodyMetricsSheet(workbook, lang, usersData);
      rowCount += addActivityRewardsSheet(workbook, lang, usersData, nowMs);
      rowCount += addCustomExercisesSheet(workbook, lang, customExercises);
      rowCount += addCustomMealsSheet(workbook, lang, customMeals);
      break;
    }
    case 'users-directory': {
      rowCount += addUsersDirectorySheet(workbook, lang, usersData);
      break;
    }
    case 'workouts-adherence': {
      rowCount += addWorkoutsAdherenceSheet(workbook, lang, usersData, statsByUser);
      rowCount += addWorkoutsSetLogsSheet(
        workbook,
        lang,
        usersData,
        statsByUser,
        customExerciseByName
      );
      break;
    }
    case 'nutrition-protein': {
      rowCount += addNutritionProteinSheet(workbook, lang, usersData);
      break;
    }
    case 'body-analytics': {
      rowCount += addBodyMetricsSheet(workbook, lang, usersData);
      rowCount += addWeeklyWeighInLogsSheet(workbook, lang, usersData);
      break;
    }
    case 'activity-rewards': {
      rowCount += addActivityRewardsSheet(workbook, lang, usersData, nowMs);
      break;
    }
    case 'catalog': {
      rowCount += addFullCatalogSheets(workbook, lang, customExercises, customMeals);
      break;
    }
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(rawBuffer),
    filename: `muscle-house-report-${reportType}-${lang}-${today}.xlsx`,
    rowCount
  };
}
