import ExcelJS from 'exceljs';
import type { CustomExercise, CustomMeal } from '../catalog.js';
import {
  EXCEL_TEXT,
  localizeCategory,
  localizeDay,
  localizeEquipment,
  localizeExercise,
  localizeMealChoice,
  localizeMealTag,
  localizeNutritionTheme,
  localizePhase,
  localizePrescription,
  localizeSplitType,
  localizeUnit,
  type Lang
} from '../i18n.js';
import {
  CATEGORIES,
  EXERCISE_BANK,
  EXERCISE_METADATA,
  NUTRITION_PLAN,
  REWARD_BADGE_META,
  TOTAL_WORKOUTS,
  WORKOUT_PLAN,
  calculateBmiAnalysis,
  calculateDailyDietTargets,
  calculateDailyHydration,
  exerciseTarget,
  getRewardLevel,
  getSelectedMealChoice,
  parsePrescription
} from '../plan-data.js';
import type { SavedProgress, SetLog } from '../progress.js';

export type ExportWorkbookUser = {
  name?: string | null;
  email: string;
};

export type BuildProgressWorkbookInput = {
  user: ExportWorkbookUser;
  savedProgress: SavedProgress;
  lang: Lang;
  customExercises?: readonly CustomExercise[];
  customMeals?: readonly CustomMeal[];
};

const FORMULA_INJECTION_RE = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection on string cells while leaving numeric values untouched.
 */
export function sanitizeCellText(value: string): string {
  if (value.length === 0) return value;
  const trimmedStart = value.trimStart();
  if (
    FORMULA_INJECTION_RE.test(value) ||
    (trimmedStart.length > 0 && FORMULA_INJECTION_RE.test(trimmedStart))
  ) {
    return `'${value}`;
  }
  return value;
}

export function safeCell(value: string | number | null | undefined): string | number {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : '';
  }
  return sanitizeCellText(value);
}

export function styleHeaderRow(row: ExcelJS.Row): void {
  row.height = 24;
  row.eachCell(cell => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' }
    };
    cell.font = {
      bold: true,
      color: { argb: 'FFFFFFFF' },
      size: 11
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'left',
      wrapText: true
    };
  });
}

export function setupSheetHeader(
  sheet: ExcelJS.Worksheet,
  headers: readonly string[],
  widths: readonly number[],
  wrapColumns: readonly number[] = []
): void {
  const headerRow = sheet.addRow(headers.map(h => sanitizeCellText(h)));
  styleHeaderRow(headerRow);
  widths.forEach((width, index) => {
    const col = sheet.getColumn(index + 1);
    col.width = width;
    if (wrapColumns.includes(index + 1)) {
      col.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
    }
  });
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

export function resolveSlotInfo(
  week: number,
  day: number,
  slot: number,
  exerciseOverrides: Record<string, string>
) {
  const weekData = WORKOUT_PLAN.data[week - 1];
  const dayData = weekData?.days[day - 1];
  const rawSlot = dayData?.exercises[slot];
  if (!weekData || !dayData || !rawSlot) {
    return null;
  }
  const [plannedRawName, plannedTarget] = rawSlot.split('|').map(part => part.trim());
  const slotKey = `${week}-${day}-${slot}`;
  const override = exerciseOverrides[slotKey];
  const activeRawName = override ?? plannedRawName;
  const rawDetails =
    activeRawName === plannedRawName
      ? plannedTarget
      : exerciseTarget(activeRawName, plannedTarget);
  const prescription = parsePrescription(activeRawName, rawDetails, weekData.month);
  const metadata = EXERCISE_METADATA.get(activeRawName);
  return {
    weekData,
    dayData,
    slotKey,
    plannedRawName,
    activeRawName,
    swapped: activeRawName !== plannedRawName,
    rawDetails,
    metadata,
    prescription
  };
}

function formatSetDetails(
  logs: readonly { setNumber: number; log: SetLog }[],
  unit: 'Reps' | 'Minutes' | 'Seconds',
  lang: Lang
): string {
  if (logs.length === 0) return '—';
  const unitSuffix =
    unit === 'Minutes'
      ? lang === 'es'
        ? 'min'
        : 'min'
      : unit === 'Seconds'
        ? lang === 'es'
          ? 'seg'
          : 'sec'
        : 'reps';
  return logs
    .map(({ setNumber, log }) => {
      const mark = log.done ? '✓' : '·';
      const loadStr = unit === 'Reps' ? `${log.weight}kg` : String(log.weight);
      return `#${setNumber}: ${loadStr} x ${log.reps} ${unitSuffix} (${mark})`;
    })
    .join('; ');
}

export function parseSetKey(key: string): [number, number, number, number] | null {
  const parts = key.split('-').map(Number);
  if (parts.length !== 4 || parts.some(n => !Number.isInteger(n))) return null;
  return [parts[0], parts[1], parts[2], parts[3]];
}

/**
 * Generates a formatted 6-worksheet Excel (.xlsx) workbook containing the user's training plan,
 * logged sets, 6-month nutrition plan, weight/measurement history, and full exercise library.
 */
export async function buildProgressWorkbookBuffer({
  user,
  savedProgress,
  lang,
  customExercises = [],
  customMeals = []
}: BuildProgressWorkbookInput): Promise<Buffer> {
  const { progress } = savedProgress;
  const text = EXCEL_TEXT[lang];
  const yesNo = (flag: boolean) => (flag ? text.yes : text.no);
  const activeCustomExercises = customExercises.filter(ex => ex.isActive);
  const activeCustomMeals = customMeals.filter(meal => meal.isActive);
  const customExerciseByName = new Map(activeCustomExercises.map(ex => [ex.nameEn, ex]));
  const customMealById = new Map(activeCustomMeals.map(meal => [meal.id, meal]));

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Muscle House Pro';
  workbook.created = new Date();
  workbook.modified = new Date();

  const exportedAtIso = new Date().toISOString();
  const completedWorkoutSet = new Set(progress.completedWorkouts);
  const loggedMealSet = new Set(progress.loggedMeals);

  // Precompute global training aggregates from setLogs
  let totalCompletedSets = 0;
  let totalLiftedVolume = 0;
  const sortedSetEntries = Object.entries(progress.setLogs)
    .map(([key, log]) => ({ key, parsed: parseSetKey(key), log }))
    .filter(
      (item): item is { key: string; parsed: [number, number, number, number]; log: SetLog } =>
        item.parsed !== null
    )
    .sort((a, b) => {
      for (let i = 0; i < 4; i++) {
        if (a.parsed[i] !== b.parsed[i]) return a.parsed[i] - b.parsed[i];
      }
      return 0;
    });

  for (const entry of sortedSetEntries) {
    if (!entry.log.done) continue;
    totalCompletedSets += 1;
    const [week, day, slot] = entry.parsed;
    const slotInfo = resolveSlotInfo(week, day, slot, progress.exerciseOverrides);
    if (!slotInfo || slotInfo.prescription.unit === 'Reps') {
      totalLiftedVolume += entry.log.weight * entry.log.reps;
    }
  }

  const startWeight =
    progress.profile.startingWeight ??
    progress.weightLogs.find(w => w.week === 0)?.weight ??
    progress.weightLogs[0]?.weight ??
    null;
  const currentWeight =
    progress.weightLogs.at(-1)?.weight ?? progress.profile.startingWeight ?? null;
  const weightChange =
    currentWeight !== null && startWeight !== null
      ? Number((currentWeight - startWeight).toFixed(1))
      : null;
  const remainingToTarget =
    currentWeight !== null && progress.profile.targetWeight !== null
      ? Number(Math.abs(currentWeight - progress.profile.targetWeight).toFixed(1))
      : null;
  const bmiCalc = calculateBmiAnalysis({ progress });
  const currentBmi = bmiCalc.bmi;
  const adherencePercent = Math.round(
    (progress.completedWorkouts.length / TOTAL_WORKOUTS) * 100
  );
  const hydrationCalc = calculateDailyHydration({ progress });
  const dietCalc = calculateDailyDietTargets({ progress });
  const proteinCalc = dietCalc.protein;
  const sexLabel =
    progress.profile.sex === 'male'
      ? text.overview.sexMale
      : progress.profile.sex === 'female'
        ? text.overview.sexFemale
        : text.overview.sexUnset;
  const customizedMealChoicesCount = Object.values(progress.mealSelections).filter(
    choiceIdx => choiceIdx !== 0
  ).length;

  // =========================================================
  // SHEET 1: OVERVIEW / RESUMEN
  // =========================================================
  const overviewSheet = workbook.addWorksheet(text.sheetNames.overview);
  setupSheetHeader(overviewSheet, text.overview.headers, [38, 44], [2]);

  const hydrationLiters = (progress.wellness.waterGlasses * 0.375).toFixed(2);
  const cupsUnit = lang === 'es' ? 'vasos' : 'cups';
  const hydrationDateSuffix = progress.wellness.date ? ` (${progress.wellness.date})` : '';
  const hydrationDisplay = `${progress.wellness.waterGlasses} / ${hydrationCalc.glasses} ${cupsUnit} (${hydrationLiters} L / ${hydrationCalc.targetLiters.toFixed(2)} L)${hydrationDateSuffix}`;
  const rewardLevelInfo = getRewardLevel(progress.rewards.points);

  const overviewRows: Array<[string, string | number]> = [
    [text.overview.userName, user.name?.trim() ? user.name.trim() : text.notSet],
    [text.overview.email, user.email],
    [text.overview.exportedAt, exportedAtIso],
    [text.overview.language, text.overview.languageValue],
    [text.overview.sex, sexLabel],
    [text.overview.startingWeight, startWeight ?? text.notSet],
    [text.overview.currentWeight, currentWeight ?? text.notSet],
    [text.overview.targetWeight, progress.profile.targetWeight ?? text.notSet],
    [text.overview.weightChange, weightChange ?? text.notSet],
    [text.overview.remainingToTarget, remainingToTarget ?? text.notSet],
    [text.overview.height, progress.profile.heightCm ?? text.notSet],
    [text.overview.bmi, currentBmi ?? text.notSet],
    [text.overview.estimatedBodyFat, bmiCalc.estimatedBodyFatPct ?? text.notSet],
    [text.overview.workoutsCompleted, `${progress.completedWorkouts.length} / ${TOTAL_WORKOUTS}`],
    [text.overview.adherence, `${adherencePercent}%`],
    [text.overview.totalCompletedSets, totalCompletedSets],
    [text.overview.totalLiftedVolume, Math.round(totalLiftedVolume)],
    [text.overview.exerciseSwapsCount, Object.keys(progress.exerciseOverrides).length],
    [text.overview.mealsLoggedCount, progress.loggedMeals.length],
    [text.overview.proteinGoal, text.overview.proteinGoalLabels[proteinCalc.goal]],
    [text.overview.dailyCalorieTarget, dietCalc.kcal],
    [text.overview.dailyProteinTarget, proteinCalc.dailyProteinG],
    [text.overview.dailyCarbsTarget, dietCalc.carbsG],
    [text.overview.dailyFatsTarget, dietCalc.fatsG],
    [text.overview.proteinRate, proteinCalc.multiplierUsed],
    [text.overview.perMealProteinTarget, proteinCalc.perMealProteinG],
    [text.overview.effectiveBodyWeight, proteinCalc.referenceWeightKg ?? text.notSet],
    [text.overview.customizedMealChoicesCount, customizedMealChoicesCount],
    [
      text.overview.dailyHydrationTarget,
      `${hydrationCalc.glasses} ${cupsUnit} (${hydrationCalc.targetLiters.toFixed(2)} L)`
    ],
    [text.overview.latestHydration, hydrationDisplay],
    [
      text.overview.fastingStatus,
      progress.fastingActive ? text.overview.fastingActive : text.overview.fastingInactive
    ],
    [text.overview.fastingHours, progress.fastingHours],
    [text.overview.habitSleep, yesNo(progress.wellness.habits.sleep)],
    [text.overview.habitMobility, yesNo(progress.wellness.habits.mobility)],
    [text.overview.habitCreatine, yesNo(progress.wellness.habits.creatine)],
    [text.overview.habitSteps, yesNo(progress.wellness.habits.steps)],
    [text.overview.waist, progress.measurements.waist ?? text.notSet],
    [text.overview.chest, progress.measurements.chest ?? text.notSet],
    [text.overview.arms, progress.measurements.arms ?? text.notSet],
    [text.overview.thighs, progress.measurements.thighs ?? text.notSet],
    [text.overview.rewardPoints, progress.rewards.points],
    [text.overview.rewardLevel, text.overview.rewardLevelLabels[rewardLevelInfo.key]],
    [text.overview.currentStreak, progress.rewards.currentStreak],
    [text.overview.bestStreak, progress.rewards.bestStreak],
    [
      text.overview.badgesUnlocked,
      `${progress.rewards.unlockedBadges.length} / ${REWARD_BADGE_META.length}`
    ],
    [text.overview.dailyClaimedDays, progress.rewards.claimedDates.length]
  ];

  for (const [metric, val] of overviewRows) {
    overviewSheet.addRow([safeCell(metric), safeCell(val)]);
  }
  overviewSheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: overviewRows.length + 1, column: 2 }
  };

  // =========================================================
  // SHEET 2: WORKOUT PLAN & LOGS / PLAN Y ENTRENO
  // =========================================================
  const workoutsSheet = workbook.addWorksheet(text.sheetNames.workouts);
  setupSheetHeader(
    workoutsSheet,
    text.workouts.headers,
    [8, 34, 9, 8, 34, 18, 11, 36, 36, 11, 22, 16, 22, 16, 16, 42, 20, 14],
    [2, 5, 8, 9, 16]
  );

  let workoutRowCount = 0;
  for (const weekData of WORKOUT_PLAN.data) {
    const phaseRaw = WORKOUT_PLAN.phases[weekData.month - 1];
    const phase = localizePhase(weekData.month, phaseRaw.title, phaseRaw.focus, lang);

    for (const dayData of weekData.days) {
      const workoutCompleted = completedWorkoutSet.has(`${weekData.week}-${dayData.day}`);
      const splitLabel = localizeSplitType(dayData.type, lang);

      dayData.exercises.forEach((_, slotIdx) => {
        const slotInfo = resolveSlotInfo(
          weekData.week,
          dayData.day,
          slotIdx,
          progress.exerciseOverrides
        );
        if (!slotInfo) return;

        const plannedMeta = EXERCISE_METADATA.get(slotInfo.plannedRawName);
        const customActiveEx = !slotInfo.metadata
          ? customExerciseByName.get(slotInfo.activeRawName)
          : undefined;
        const plannedLocalized = localizeExercise(
          slotInfo.plannedRawName,
          plannedMeta?.note ?? '',
          lang
        );
        const activeLocalized = customActiveEx
          ? {
              name:
                lang === 'es'
                  ? customActiveEx.nameEs.trim() || customActiveEx.nameEn
                  : customActiveEx.nameEn,
              note:
                lang === 'es'
                  ? customActiveEx.noteEs.trim() || customActiveEx.noteEn
                  : customActiveEx.noteEn
            }
          : localizeExercise(slotInfo.activeRawName, slotInfo.metadata?.note ?? '', lang);

        const categoryLabel = slotInfo.metadata?.category
          ? localizeCategory(slotInfo.metadata.category, lang)
          : customActiveEx
            ? localizeCategory(customActiveEx.category, lang)
            : plannedMeta?.category
              ? localizeCategory(plannedMeta.category, lang)
              : text.customCategory;
        const equipmentLabel = slotInfo.metadata?.equipment
          ? localizeEquipment(slotInfo.metadata.equipment, lang)
          : customActiveEx
            ? localizeEquipment(customActiveEx.equipment, lang)
            : plannedMeta?.equipment
              ? localizeEquipment(plannedMeta.equipment, lang)
              : localizeEquipment('Exercise', lang);

        const slotLogs: Array<{ setNumber: number; log: SetLog }> = [];
        for (let setIdx = 0; setIdx < 4; setIdx++) {
          const entry = progress.setLogs[`${slotInfo.slotKey}-${setIdx}`];
          if (entry) {
            slotLogs.push({ setNumber: setIdx + 1, log: entry });
          }
        }
        const doneLogs = slotLogs.filter(item => item.log.done);
        const setsCompleted = doneLogs.length;
        const exerciseVolume =
          slotInfo.prescription.unit === 'Reps'
            ? Math.round(
                doneLogs.reduce((acc, item) => acc + item.log.weight * item.log.reps, 0)
              )
            : 0;
        const best1RM =
          slotInfo.prescription.unit === 'Reps' && doneLogs.some(l => l.log.weight > 0 && l.log.reps > 0)
            ? Math.round(
                Math.max(
                  0,
                  ...doneLogs
                    .filter(l => l.log.weight > 0 && l.log.reps > 0)
                    .map(l => l.log.weight * (1 + l.log.reps / 30))
                )
              )
            : '';

        workoutsSheet.addRow([
          weekData.month,
          safeCell(phase.title),
          weekData.week,
          dayData.day,
          safeCell(splitLabel),
          safeCell(yesNo(workoutCompleted)),
          slotIdx + 1,
          safeCell(plannedLocalized.name),
          safeCell(activeLocalized.name),
          safeCell(yesNo(slotInfo.swapped)),
          safeCell(categoryLabel),
          safeCell(equipmentLabel),
          safeCell(localizePrescription(slotInfo.rawDetails, lang)),
          setsCompleted,
          slotInfo.prescription.setsCount,
          safeCell(formatSetDetails(slotLogs, slotInfo.prescription.unit, lang)),
          exerciseVolume,
          best1RM
        ]);
        workoutRowCount += 1;
      });
    }
  }
  workoutsSheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: workoutRowCount + 1, column: text.workouts.headers.length }
  };

  // =========================================================
  // SHEET 3: SET-BY-SET LOGS / DETALLE DE SERIES
  // =========================================================
  const setsSheet = workbook.addWorksheet(text.sheetNames.sets);
  setupSheetHeader(
    setsSheet,
    text.sets.headers,
    [10, 8, 36, 16, 10, 15, 15, 13, 12, 15, 14],
    [3]
  );

  if (sortedSetEntries.length === 0) {
    setsSheet.addRow([safeCell(text.sets.emptyInfo)]);
    setsSheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: text.sets.headers.length }
    };
  } else {
    for (const entry of sortedSetEntries) {
      const [week, day, slot, setIdx] = entry.parsed;
      const slotInfo = resolveSlotInfo(week, day, slot, progress.exerciseOverrides);
      const plannedMeta = slotInfo ? EXERCISE_METADATA.get(slotInfo.plannedRawName) : undefined;
      const rawName = slotInfo?.activeRawName;
      const customActiveEx =
        rawName && !slotInfo?.metadata ? customExerciseByName.get(rawName) : undefined;
      const localizedEx = customActiveEx
        ? {
            name:
              lang === 'es'
                ? customActiveEx.nameEs.trim() || customActiveEx.nameEn
                : customActiveEx.nameEn,
            note:
              lang === 'es'
                ? customActiveEx.noteEs.trim() || customActiveEx.noteEn
                : customActiveEx.noteEn
          }
        : rawName
          ? localizeExercise(rawName, slotInfo?.metadata?.note ?? '', lang)
          : { name: text.sets.slotFallback(slot + 1), note: '' };
      const equipment = slotInfo?.metadata?.equipment
        ? localizeEquipment(slotInfo.metadata.equipment, lang)
        : customActiveEx
          ? localizeEquipment(customActiveEx.equipment, lang)
          : plannedMeta?.equipment
            ? localizeEquipment(plannedMeta.equipment, lang)
            : localizeEquipment('Exercise', lang);
      const unit = slotInfo?.prescription.unit ?? 'Reps';
      const volume =
        entry.log.done && unit === 'Reps'
          ? Math.round(entry.log.weight * entry.log.reps)
          : 0;
      const est1RM =
        entry.log.done && unit === 'Reps' && entry.log.weight > 0 && entry.log.reps > 0
          ? Math.round(entry.log.weight * (1 + entry.log.reps / 30))
          : 0;

      setsSheet.addRow([
        week,
        day,
        safeCell(localizedEx.name),
        safeCell(equipment),
        setIdx + 1,
        entry.log.weight,
        entry.log.reps,
        safeCell(localizeUnit(unit, lang)),
        safeCell(yesNo(entry.log.done)),
        volume,
        est1RM
      ]);
    }
    setsSheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: sortedSetEntries.length + 1, column: text.sets.headers.length }
    };
  }

  // =========================================================
  // SHEET 4: 6-MONTH NUTRITION / NUTRICIÓN 6 MESES
  // =========================================================
  const nutritionSheet = workbook.addWorksheet(text.sheetNames.nutrition);
  setupSheetHeader(
    nutritionSheet,
    text.nutrition.headers,
    [8, 30, 42, 9, 13, 12, 34, 13, 15, 28, 56, 15, 13, 16, 13, 16, 52, 52, 52, 52],
    [3, 7, 10, 11, 17, 18, 19, 20]
  );

  let nutritionRowCount = 0;
  for (let week = 1; week <= 24; week++) {
    const monthIndex = Math.floor((week - 1) / 4);
    const monthData = NUTRITION_PLAN[monthIndex];
    const theme = localizeNutritionTheme(monthData.theme, lang);

    monthData.days.forEach((dayData, dayIdx) => {
      const dayLabel = localizeDay(dayData.dayName, lang);
      for (const meal of dayData.meals) {
        const key = `${week}-${dayData.dayName}-${meal.id}`;
        const activeChoice = getSelectedMealChoice(
          meal,
          key,
          progress.mealSelections,
          activeCustomMeals
        );
        const matchedCustomMeal =
          activeChoice.choiceIndex === -1 && activeChoice.customMealId
            ? customMealById.get(activeChoice.customMealId)
            : undefined;
        const localizedBuiltin = localizeMealChoice(
          meal,
          activeChoice.choiceIndex >= 0 ? activeChoice.choiceIndex : 0,
          monthData.month,
          dayIdx,
          lang
        );
        const customTitle = matchedCustomMeal
          ? lang === 'es'
            ? matchedCustomMeal.titleEs.trim() || matchedCustomMeal.titleEn
            : matchedCustomMeal.titleEn
          : '';
        const localizedActive = matchedCustomMeal
          ? {
              name: customTitle,
              time: meal.time,
              food:
                lang === 'es'
                  ? matchedCustomMeal.foodEs.trim() || matchedCustomMeal.foodEn
                  : matchedCustomMeal.foodEn,
              tags: matchedCustomMeal.tags
            }
          : localizedBuiltin;
        const selectedOptionCell: string | number = matchedCustomMeal
          ? safeCell(
              lang === 'es'
                ? `Personalizada (${customTitle})`
                : `Custom (${customTitle})`
            )
          : activeChoice.choiceIndex + 1;
        const tagsText = localizedActive.tags.map(tag => localizeMealTag(tag, lang)).join(', ');
        const opt1 = localizeMealChoice(meal, 0, monthData.month, dayIdx, lang).food;
        const opt2 = localizeMealChoice(meal, 1, monthData.month, dayIdx, lang).food;
        const opt3 = localizeMealChoice(meal, 2, monthData.month, dayIdx, lang).food;
        const opt4 = localizeMealChoice(meal, 3, monthData.month, dayIdx, lang).food;
        const mealLogged = loggedMealSet.has(key);

        nutritionSheet.addRow([
          monthData.month,
          safeCell(theme.name),
          safeCell(theme.mod),
          week,
          safeCell(dayLabel),
          safeCell(localizedActive.time),
          safeCell(localizedActive.name),
          safeCell(yesNo(Boolean(activeChoice.isCheat))),
          selectedOptionCell,
          safeCell(tagsText),
          safeCell(localizedActive.food),
          activeChoice.kcal,
          activeChoice.p,
          activeChoice.c,
          activeChoice.f,
          safeCell(yesNo(mealLogged)),
          safeCell(opt1),
          safeCell(opt2),
          safeCell(opt3),
          safeCell(opt4)
        ]);
        nutritionRowCount += 1;
      }
    });
  }
  nutritionSheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: nutritionRowCount + 1, column: text.nutrition.headers.length }
  };

  // =========================================================
  // SHEET 5: WEIGHT & MEASUREMENTS / PESO Y MEDIDAS
  // =========================================================
  const weightSheet = workbook.addWorksheet(text.sheetNames.weight);
  setupSheetHeader(
    weightSheet,
    text.weight.weighInHeaders,
    [12, 28, 16, 22, 18, 12],
    [2]
  );

  if (progress.weightLogs.length === 0) {
    weightSheet.addRow([safeCell(text.weight.noWeighInsInfo)]);
  } else {
    for (const log of progress.weightLogs) {
      const label = log.week === 0 ? text.weight.week0Label : text.weight.weekNLabel(log.week);
      const changeVsStart =
        startWeight !== null ? Number((log.weight - startWeight).toFixed(1)) : '';
      const targetWeight = progress.profile.targetWeight ?? '';
      const bmi =
        progress.profile.heightCm !== null
          ? Number((log.weight / Math.pow(progress.profile.heightCm / 100, 2)).toFixed(1))
          : '';
      weightSheet.addRow([
        log.week,
        safeCell(label),
        log.weight,
        changeVsStart,
        targetWeight,
        bmi
      ]);
    }
  }
  const weighInLastRow = Math.max(1, progress.weightLogs.length + 1);
  weightSheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: weighInLastRow, column: text.weight.weighInHeaders.length }
  };

  weightSheet.addRow([]);
  const measHeaderRow = weightSheet.addRow(
    text.weight.measurementsSectionHeader.map(h => sanitizeCellText(h))
  );
  styleHeaderRow(measHeaderRow);

  const measurementKeys = ['waist', 'chest', 'arms', 'thighs'] as const;
  for (const key of measurementKeys) {
    const val = progress.measurements[key];
    weightSheet.addRow([
      safeCell(text.weight.measurements[key]),
      val !== null ? val : safeCell(text.notSet),
      'cm'
    ]);
  }

  // =========================================================
  // SHEET 6: EXERCISE LIBRARY / BIBLIOTECA EJERCICIOS
  // =========================================================
  const librarySheet = workbook.addWorksheet(text.sheetNames.library);
  setupSheetHeader(
    librarySheet,
    text.library.headers,
    [24, 42, 18, 52, 62],
    [4]
  );

  let libraryRowCount = 0;
  for (const category of CATEGORIES) {
    const categoryLabel = localizeCategory(category, lang);
    for (const exercise of EXERCISE_BANK[category]) {
      const localized = localizeExercise(exercise.name, exercise.note, lang);
      const youtubeUrl = `https://www.youtube.com/results?search_query=How+to+do+${encodeURIComponent(exercise.name)}+exercise+tutorial`;
      librarySheet.addRow([
        safeCell(categoryLabel),
        safeCell(localized.name),
        safeCell(localizeEquipment(exercise.type, lang)),
        safeCell(localized.note),
        safeCell(youtubeUrl)
      ]);
      libraryRowCount += 1;
    }
  }
  for (const customEx of activeCustomExercises) {
    const categoryLabel = localizeCategory(customEx.category, lang);
    const customName =
      lang === 'es' ? customEx.nameEs.trim() || customEx.nameEn : customEx.nameEn;
    const customNote =
      lang === 'es' ? customEx.noteEs.trim() || customEx.noteEn : customEx.noteEn;
    const youtubeUrl = `https://www.youtube.com/results?search_query=How+to+do+${encodeURIComponent(customEx.nameEn)}+exercise+tutorial`;
    librarySheet.addRow([
      safeCell(categoryLabel),
      safeCell(customName),
      safeCell(localizeEquipment(customEx.equipment, lang)),
      safeCell(customNote),
      safeCell(youtubeUrl)
    ]);
    libraryRowCount += 1;
  }
  librarySheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: libraryRowCount + 1, column: text.library.headers.length }
  };

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(rawBuffer);
}
