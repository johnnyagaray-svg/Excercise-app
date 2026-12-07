import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  BIOLOGICAL_SEXES, DAYS_OF_WEEK, emptyWellness, MAX_BODY_WEIGHT, MAX_HEIGHT_CM,
  MAX_MEASUREMENT_CM, MAX_MEASUREMENT_LOGS, MAX_SET_COUNT, MAX_SET_WEIGHT, MIN_HEIGHT_CM,
  PROTEIN_GOALS, TRAINING_WEEKS
} from './progress';
import type { BiologicalSex, MealSelectionValue, Measurements, ProteinGoal, RewardBadgeId, SetLog } from './progress';
import { toCustomMealSelectionRef } from './catalog';
import type { CustomExercise, CustomMeal, UserActivitySummary } from './catalog';
import {
  CATEGORIES, EXERCISE_BANK, EXERCISE_METADATA, NUTRITION_PLAN,
  TOTAL_WORKOUTS, WORKOUT_PLAN, calculateBmiAnalysis, calculateBodyProgressSummary,
  calculateDailyCompletion, calculateDailyDietTargets, calculateDailyHydration,
  claimDailyCompletionReward, exerciseTarget, getProteinGoalConfig,
  getSelectedMealChoice, parsePrescription
} from './plan-data';
import type { ExerciseCategory, MealTag, WeightBasis } from './plan-data';
import {
  APP_TEXT, formatOAuthUrlError, localizeCategory, localizeCustomExercise,
  localizeCustomMeal, localizeDay, localizeEquipment, localizeExercise,
  localizeMealChoice, localizeMealTag, localizeNutritionTheme, localizePhase,
  localizePrescription, localizeSplitType, localizeUnit, normalizeLang
} from './i18n';
import type { Lang } from './i18n';
import { useProgress } from './use-progress';
import { authClient } from './auth-client';
import type { AuthUser } from './auth-client';
import AuthScreen from './AuthScreen';
import AdminPanel from './AdminPanel';
import DashboardPage from './DashboardPage';
import type { DashboardTabTarget } from './DashboardPage';
import PeptideToolsPage, { DashboardPeptideSchedule } from './PeptideToolsPage';
import {
  Activity, Utensils, Dumbbell, Droplets, Moon, CheckCircle,
  HeartPulse, Flame, Pizza, Target, TrendingDown, Scale,
  LineChart as ChartIcon, Youtube, Timer, Play, Pause,
  Plus, Minus, Award, Zap, ChevronDown, ChevronUp,
  Trophy, Sparkles, Clock, Check, Ruler,
  BookOpen, RefreshCw, X, Search, LogOut, User,
  FileSpreadsheet, Download, ShieldCheck, LayoutDashboard, FlaskConical
} from 'lucide-react';

export { EXERCISE_BANK };

type Tab = 'dashboard' | 'today' | 'gymwp' | 'nutrition' | 'analytics' | 'peptides' | 'admin';
type ProfileField = 'startingWeight' | 'targetWeight' | 'heightCm';
type ProfileErrorState = { field: ProfileField; min: number; max: number } | null;

const LANG_STORAGE_KEY = 'muscle-house-lang';

function toggleItem(items: string[], key: string) {
  return items.includes(key) ? items.filter(item => item !== key) : [...items, key];
}

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function parseOptionalMetric(
  raw: string,
  min: number,
  max: number
): { ok: true; value: number | null } | { ok: false; min: number; max: number } {
  const trimmed = raw.trim();
  if (trimmed === '') return { ok: true, value: null };
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < min || value > max) {
    return { ok: false, min, max };
  }
  return { ok: true, value };
}

function mealTagBadgeClass(tag: MealTag): string {
  switch (tag) {
    case 'signature':
      return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
    case 'high-protein':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'poultry':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'beef':
      return 'bg-red-500/15 text-red-300 border-red-500/30';
    case 'seafood':
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    case 'dairy-eggs':
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    case 'plant-forward':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'quick':
      return 'bg-violet-500/15 text-violet-300 border-violet-500/30';
    case 'cheat':
      return 'bg-orange-500/20 text-orange-300 border-orange-500/40';
  }
}

function LanguageToggle({
  lang,
  onChangeLang,
  label
}: {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-2xl border border-slate-800 bg-slate-900 p-0.5 text-xs font-bold shrink-0"
    >
      {(['en', 'es'] as const).map(code => (
        <button
          key={code}
          type="button"
          aria-pressed={lang === code}
          onClick={() => onChangeLang(code)}
          className={`whitespace-nowrap rounded-xl px-2.5 py-1 uppercase transition-colors ${
            lang === code
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

type MuscleHouseTrackerProps = {
  user: AuthUser;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onSignOut: () => Promise<void>;
  onSessionExpired: () => void;
};

const MuscleHouseTracker = ({
  user,
  lang,
  onChangeLang,
  onSignOut,
  onSessionExpired
}: MuscleHouseTrackerProps) => {
  const t = APP_TEXT[lang];
  const { progress, status, updateProgress, retry } = useProgress(true, onSessionExpired, lang);
  const {
    profile,
    completedWorkouts,
    setLogs,
    exerciseOverrides,
    loggedMeals,
    mealSelections,
    proteinGoal,
    fastingActive,
    fastingHours,
    weightLogs,
    measurements
  } = progress;
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [customExercises, setCustomExercises] = useState<CustomExercise[]>([]);
  const [customMeals, setCustomMeals] = useState<CustomMeal[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userActivity, setUserActivity] = useState<UserActivitySummary | null>(null);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState(false);
  const [lastClaimCelebration, setLastClaimCelebration] = useState<{
    pointsEarned: number;
    newlyUnlockedBadges: RewardBadgeId[];
  } | null>(null);
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportError, setExportError] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [selectedDay, setSelectedDay] = useState(1);
  const [expandedExercise, setExpandedExercise] = useState(0);
  const [libraryModal, setLibraryModal] = useState<{ category: ExerciseCategory; targetExIdx: number | null; search: string } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<{ startedAt: number | null; elapsed: number }>({ startedAt: null, elapsed: 0 });
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  const [today, setToday] = useState(() => new Date());
  const [nutritionWeek, setNutritionWeek] = useState(1);
  const [selectedNutriDay, setSelectedNutriDay] = useState(() => DAYS_OF_WEEK[(new Date().getDay() + 6) % 7]);
  const [weightBasis, setWeightBasis] = useState<WeightBasis>('auto');
  const [customMultiplier, setCustomMultiplier] = useState<number | null>(null);
  const [quickWeightInput, setQuickWeightInput] = useState('');
  const [quickWeightError, setQuickWeightError] = useState(false);
  const [quickWeightSaved, setQuickWeightSaved] = useState(false);
  const [logWeekInput, setLogWeekInput] = useState<number | null>(null);
  const [logWeightInput, setLogWeightInput] = useState('');
  const [setDrafts, setSetDrafts] = useState<Record<string, string>>({});
  const [profileDraft, setProfileDraft] = useState({ startingWeight: '', targetWeight: '', heightCm: '' });
  const [profileError, setProfileError] = useState<ProfileErrorState>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const syncedProfileRef = useRef<string | null>(null);
  const [measurementDrafts, setMeasurementDrafts] = useState<Partial<Record<keyof Measurements, string>>>({});
  const [showMeasurementRecord, setShowMeasurementRecord] = useState(false);
  const [measurementSaved, setMeasurementSaved] = useState(false);
  const [measurementSaveError, setMeasurementSaveError] = useState(false);

  const todayKey = dateKey(today);
  const wellness = progress.wellness.date === todayKey ? progress.wellness : emptyWellness(todayKey);
  const { waterGlasses, habits } = wellness;
  const workoutTimerRunning = session.startedAt !== null;
  const workoutSeconds = Math.floor((session.elapsed + (session.startedAt === null ? 0 : Math.max(0, now - session.startedAt))) / 1_000);
  const restSeconds = restUntil === null ? 0 : Math.max(0, Math.ceil((restUntil - now) / 1_000));

  useEffect(() => {
    function refreshDate() {
      const date = new Date();
      setToday(previous => dateKey(previous) === dateKey(date) ? previous : date);
    }
    const interval = window.setInterval(refreshDate, 30_000);
    window.addEventListener('focus', refreshDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshDate);
    };
  }, []);

  const refreshCatalog = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch('/api/catalog', {
        credentials: 'same-origin',
        signal
      });
      if (signal?.aborted) return;
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) return;
      const data = (await response.json()) as {
        exercises?: CustomExercise[];
        meals?: CustomMeal[];
      };
      if (signal?.aborted) return;
      setCustomExercises(
        Array.isArray(data.exercises) ? data.exercises.filter(ex => ex.isActive) : []
      );
      setCustomMeals(
        Array.isArray(data.meals) ? data.meals.filter(meal => meal.isActive) : []
      );
    } catch {
      // Built-in catalog remains available if custom catalog fetch fails.
    }
  }, []);

  const refreshActivity = useCallback(async (signal?: AbortSignal) => {
    setActivityLoading(true);
    setActivityError(false);
    try {
      const response = await fetch('/api/user/activity', {
        credentials: 'same-origin',
        signal
      });
      if (signal?.aborted) return;
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) {
        setActivityError(true);
        return;
      }
      const data = (await response.json()) as UserActivitySummary;
      if (!signal?.aborted) {
        setUserActivity(data);
      }
    } catch (error) {
      if (signal?.aborted) return;
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setActivityError(true);
    } finally {
      if (!signal?.aborted) {
        setActivityLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refreshCatalog(controller.signal);
    void refreshActivity(controller.signal);

    async function loadAdminStatus() {
      try {
        const response = await fetch('/api/admin/me', {
          credentials: 'same-origin',
          signal: controller.signal
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          onSessionExpiredRef.current();
          return;
        }
        if (!response.ok) return;
        const data = (await response.json()) as { isAdmin?: unknown };
        if (!controller.signal.aborted) {
          setIsAdmin(data.isAdmin === true);
        }
      } catch {
        // Treat user as non-admin when /api/admin/me cannot be reached.
      }
    }

    void loadAdminStatus();
    return () => controller.abort();
  }, [refreshCatalog, refreshActivity]);

  const prevProgressStatusRef = useRef(status);
  useEffect(() => {
    const previousStatus = prevProgressStatusRef.current;
    prevProgressStatusRef.current = status;
    if (previousStatus === 'saving' && status === 'ready') {
      void refreshActivity();
    }
  }, [status, refreshActivity]);

  useEffect(() => {
    if (!isAdmin && activeTab === 'admin') {
      setActiveTab('dashboard');
    }
  }, [isAdmin, activeTab]);

  useEffect(() => {
    if (!workoutTimerRunning && restUntil === null) return;
    function tick() {
      const currentTime = Date.now();
      setNow(currentTime);
      if (restUntil !== null && currentTime >= restUntil) setRestUntil(null);
    }
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [workoutTimerRunning, restUntil]);

  const libraryOpen = libraryModal !== null && status !== 'loading' && status !== 'load-error' && status !== 'conflict';
  useEffect(() => {
    if (!libraryOpen) return;
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog?.showModal();
    searchRef.current?.focus();
    return () => {
      dialog?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [libraryOpen]);

  function selectWorkout(week: number, day: number) {
    if (week === selectedWeek && day === selectedDay) return;
    setSelectedWeek(week);
    setSelectedDay(day);
    setExpandedExercise(0);
    setSession({ startedAt: null, elapsed: 0 });
    setRestUntil(null);
    setSetDrafts({});
  }

  function toggleSessionTimer() {
    const currentTime = Date.now();
    setNow(currentTime);
    setSession(previous => previous.startedAt === null
      ? { ...previous, startedAt: currentTime }
      : { startedAt: null, elapsed: previous.elapsed + currentTime - previous.startedAt });
  }

  function adjustRest(delta: number) {
    const currentTime = Date.now();
    setNow(currentTime);
    setRestUntil(end => end !== null && end + delta > currentTime ? end + delta : null);
  }

  const workoutKey = `${selectedWeek}-${selectedDay}`;
  const currentWorkoutData = WORKOUT_PLAN.data[selectedWeek - 1];
  const baseWorkoutDay = currentWorkoutData.days[selectedDay - 1];
  const rawWorkoutPhase = WORKOUT_PLAN.phases[currentWorkoutData.month - 1];
  const currentWorkoutPhase = localizePhase(
    currentWorkoutData.month,
    rawWorkoutPhase.title,
    rawWorkoutPhase.focus,
    lang
  );
  const localizedSplitType = localizeSplitType(baseWorkoutDay.type, lang);
  const workoutLogged = completedWorkouts.includes(workoutKey);

  const exercises = useMemo(() => baseWorkoutDay.exercises.map((text, index) => {
    const [originalName, originalTarget] = text.split('|').map(part => part.trim());
    const key = `${workoutKey}-${index}`;
    const name = exerciseOverrides[key] ?? originalName;
    const details = name === originalName ? originalTarget : exerciseTarget(name, originalTarget);
    return { key, name, details, ...parsePrescription(name, details, currentWorkoutData.month) };
  }), [baseWorkoutDay, currentWorkoutData.month, exerciseOverrides, workoutKey]);

  function logFor(exercise: typeof exercises[number], setIdx: number): SetLog {
    return setLogs[`${exercise.key}-${setIdx}`] ??
      { weight: exercise.defaultWeight, reps: exercise.targetReps, done: false };
  }

  function setInput(key: string, field: 'weight' | 'reps', raw: string, existing: SetLog) {
    const draftKey = `${key}-${field}`;
    setSetDrafts(previous => ({ ...previous, [draftKey]: raw }));
    const value = Number(raw);
    const valid = raw !== '' && Number.isFinite(value) && value >= 0 &&
      (field === 'weight' ? value <= MAX_SET_WEIGHT : Number.isInteger(value) && value <= MAX_SET_COUNT);
    if (!valid || existing[field] === value) return;
    updateProgress(previous => ({
      ...previous,
      setLogs: { ...previous.setLogs, [key]: { ...(previous.setLogs[key] ?? existing), [field]: value } }
    }));
  }

  function clearDraft(key: string) {
    setSetDrafts(previous => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function toggleSetComplete(exercise: typeof exercises[number], setIdx: number) {
    const key = `${exercise.key}-${setIdx}`;
    const existing = logFor(exercise, setIdx);
    const done = !existing.done;
    updateProgress(previous => ({
      ...previous,
      setLogs: { ...previous.setLogs, [key]: { ...(previous.setLogs[key] ?? existing), done } }
    }));
    if (done && !workoutLogged) {
      const currentTime = Date.now();
      setNow(currentTime);
      setSession(previous => previous.startedAt === null ? { ...previous, startedAt: currentTime } : previous);
      setRestUntil(currentTime + baseWorkoutDay.restSec * 1_000);
    }
  }

  const sessionStats = exercises.reduce((stats, exercise) => {
    stats.totalSets += exercise.setsCount;
    for (let setIdx = 0; setIdx < exercise.setsCount; setIdx++) {
      const log = logFor(exercise, setIdx);
      if (!log.done) continue;
      stats.completedSets++;
      if (exercise.unit === 'Reps') stats.totalVolume += log.weight * log.reps;
    }
    return stats;
  }, { totalVolume: 0, completedSets: 0, totalSets: 0 });

  function toggleWorkoutComplete() {
    updateProgress(previous => ({
      ...previous, completedWorkouts: toggleItem(previous.completedWorkouts, workoutKey)
    }));
    if (!workoutLogged) {
      if (workoutTimerRunning) toggleSessionTimer();
      setRestUntil(null);
    }
  }

  function swapExercise(name: string) {
    const slot = libraryModal?.targetExIdx;
    if (slot === undefined || slot === null) return;
    const exercise = exercises[slot];
    if (exercise.name !== name) {
      const ownsKey = (key: string) => key.startsWith(`${exercise.key}-`);
      updateProgress(previous => {
        if (Object.entries(previous.setLogs).some(([key, log]) => ownsKey(key) && log.done)) return previous;
        const setLogs = Object.fromEntries(Object.entries(previous.setLogs).filter(([key]) => !ownsKey(key)));
        return { ...previous, setLogs, exerciseOverrides: { ...previous.exerciseOverrides, [exercise.key]: name } };
      });
      setSetDrafts(previous => Object.fromEntries(Object.entries(previous).filter(([key]) => !ownsKey(key))));
    }
    setLibraryModal(null);
  }

  const customExerciseByName = useMemo(() => {
    const map = new Map<string, CustomExercise>();
    for (const ex of customExercises) {
      if (ex.isActive && !map.has(ex.nameEn)) {
        map.set(ex.nameEn, ex);
      }
    }
    return map;
  }, [customExercises]);

  const customMealById = useMemo(() => {
    const map = new Map<string, CustomMeal>();
    for (const meal of customMeals) {
      if (meal.isActive) {
        map.set(meal.id, meal);
      }
    }
    return map;
  }, [customMeals]);

  const exercisesByCategory = useMemo(() => {
    const grouped = {} as Record<
      ExerciseCategory,
      Array<{ id: string; name: string; type: string; note: string; custom?: CustomExercise }>
    >;
    for (const cat of CATEGORIES) {
      const builtIn = EXERCISE_BANK[cat].map(exercise => ({
        id: `builtin-${cat}-${exercise.name}`,
        name: exercise.name,
        type: exercise.type,
        note: exercise.note
      }));
      const customs = customExercises
        .filter(ex => ex.isActive && ex.category === cat)
        .map(ex => ({
          id: `custom-${ex.id}`,
          name: ex.nameEn,
          type: ex.equipment,
          note: ex.noteEn,
          custom: ex
        }));
      grouped[cat] = [...builtIn, ...customs];
    }
    return grouped;
  }, [customExercises]);

  const exerciseQuery = libraryModal?.search.trim().toLowerCase() ?? '';
  const libraryResults = libraryModal
    ? exercisesByCategory[libraryModal.category].filter(exercise => {
        if (!exerciseQuery) return true;
        const enEx = exercise.custom
          ? localizeCustomExercise(exercise.custom, 'en')
          : { name: exercise.name, note: exercise.note };
        const esEx = exercise.custom
          ? localizeCustomExercise(exercise.custom, 'es')
          : localizeExercise(exercise.name, exercise.note, 'es');
        const esType = localizeEquipment(exercise.type, 'es');
        return [
          enEx.name,
          exercise.type,
          enEx.note,
          esEx.name,
          esType,
          esEx.note
        ].some(value => value.toLowerCase().includes(exerciseQuery));
      })
    : [];

  const currentNutritionMonth = NUTRITION_PLAN[Math.floor((nutritionWeek - 1) / 4)];
  const currentNutriDayIndex = DAYS_OF_WEEK.indexOf(selectedNutriDay);
  const currentNutritionDay = currentNutritionMonth.days[currentNutriDayIndex];
  const localizedNutritionTheme = localizeNutritionTheme(currentNutritionMonth.theme, lang);

  const activeDayChoices = useMemo(
    () =>
      currentNutritionDay.meals.map(meal => {
        const key = `${nutritionWeek}-${selectedNutriDay}-${meal.id}`;
        return {
          meal,
          key,
          choice: getSelectedMealChoice(meal, key, mealSelections, customMeals)
        };
      }),
    [currentNutritionDay, nutritionWeek, selectedNutriDay, mealSelections, customMeals]
  );

  const plannedMacros = activeDayChoices.reduce(
    (total, { choice }) => {
      total.kcal += choice.kcal;
      total.p += choice.p;
      total.c += choice.c;
      total.f += choice.f;
      return total;
    },
    { kcal: 0, p: 0, c: 0, f: 0 }
  );

  const consumedMacros = activeDayChoices.reduce(
    (total, { key, choice }) => {
      if (loggedMeals.includes(key)) {
        total.kcal += choice.kcal;
        total.p += choice.p;
        total.c += choice.c;
        total.f += choice.f;
      }
      return total;
    },
    { kcal: 0, p: 0, c: 0, f: 0 }
  );

  const customizedChoicesCount = useMemo(
    () => Object.values(mealSelections).filter(choiceIdx => choiceIdx !== 0).length,
    [mealSelections]
  );

  const bmiAnalysis = useMemo(
    () => calculateBmiAnalysis({ progress }),
    [progress]
  );

  const bodyProgress = useMemo(
    () => calculateBodyProgressSummary(progress),
    [progress]
  );

  const hydrationTarget = useMemo(
    () => calculateDailyHydration({ progress }),
    [progress]
  );

  const dietTargets = useMemo(
    () =>
      calculateDailyDietTargets({
        progress,
        goal: proteinGoal,
        weightBasis,
        customMultiplier
      }),
    [progress, proteinGoal, weightBasis, customMultiplier]
  );

  const proteinTarget = dietTargets.protein;

  const proteinGoalConfig = useMemo(
    () => getProteinGoalConfig(profile.sex),
    [profile.sex]
  );

  const dashboardNutritionMonth = NUTRITION_PLAN[Math.floor((selectedWeek - 1) / 4)];
  const dashboardNutritionDay = dashboardNutritionMonth.days[currentNutriDayIndex];
  const dashboardConsumedProteinG = useMemo(
    () =>
      dashboardNutritionDay.meals.reduce((total, meal) => {
        const key = `${selectedWeek}-${selectedNutriDay}-${meal.id}`;
        if (!loggedMeals.includes(key)) return total;
        const choice = getSelectedMealChoice(meal, key, mealSelections, customMeals);
        return total + choice.p;
      }, 0),
    [dashboardNutritionDay, selectedWeek, selectedNutriDay, loggedMeals, mealSelections, customMeals]
  );

  const dailyCompletion = useMemo(
    () =>
      calculateDailyCompletion({
        progress,
        selectedWeek,
        selectedDay: selectedNutriDay,
        workoutDayIndex: selectedDay,
        totalWorkoutSets: sessionStats.totalSets,
        completedWorkoutSets: sessionStats.completedSets,
        todayDate: todayKey
      }),
    [
      progress,
      selectedWeek,
      selectedNutriDay,
      selectedDay,
      sessionStats.totalSets,
      sessionStats.completedSets,
      todayKey
    ]
  );

  function handleClaimDailyReward() {
    const previewOutcome = claimDailyCompletionReward(
      progress.rewards,
      dailyCompletion,
      todayKey
    );
    if (previewOutcome.alreadyClaimed || previewOutcome.pointsEarned <= 0) return;

    updateProgress(previous => {
      const currentCompletion = calculateDailyCompletion({
        progress: previous,
        selectedWeek,
        selectedDay: selectedNutriDay,
        workoutDayIndex: selectedDay,
        totalWorkoutSets: sessionStats.totalSets,
        completedWorkoutSets: sessionStats.completedSets,
        todayDate: todayKey
      });
      const outcome = claimDailyCompletionReward(
        previous.rewards,
        currentCompletion,
        todayKey
      );
      if (outcome.alreadyClaimed || outcome.pointsEarned <= 0) return previous;
      return { ...previous, rewards: outcome.nextRewards };
    });

    setLastClaimCelebration({
      pointsEarned: previewOutcome.pointsEarned,
      newlyUnlockedBadges: previewOutcome.newlyUnlockedBadges
    });
  }

  function handleDashboardNavigate(tab: DashboardTabTarget) {
    if (tab === 'nutrition') {
      setNutritionWeek(selectedWeek);
    }
    setActiveTab(tab);
  }

  const quickWeightWeek = Math.max(selectedWeek, weightLogs.at(-1)?.week ?? 0);

  function selectMealChoice(key: string, choiceValue: MealSelectionValue) {
    updateProgress(previous => {
      const nextSelections = { ...previous.mealSelections };
      if (choiceValue === 0) {
        delete nextSelections[key];
      } else {
        nextSelections[key] = choiceValue;
      }
      return { ...previous, mealSelections: nextSelections };
    });
  }

  function handleSelectProteinGoal(goal: ProteinGoal) {
    setCustomMultiplier(null);
    updateProgress(previous => ({ ...previous, proteinGoal: goal }));
  }

  function handleQuickWeightUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuickWeightError(false);
    setQuickWeightSaved(false);
    const trimmed = quickWeightInput.trim();
    const weight = Number(trimmed);
    if (trimmed === '' || !Number.isFinite(weight) || weight < 0.1 || weight > MAX_BODY_WEIGHT) {
      setQuickWeightError(true);
      return;
    }
    const targetWeek = Math.max(selectedWeek, weightLogs.at(-1)?.week ?? 0);
    updateProgress(previous => ({
      ...previous,
      profile: {
        ...previous.profile,
        startingWeight: previous.profile.startingWeight ?? weight
      },
      weightLogs: [
        ...previous.weightLogs.filter(log => log.week !== targetWeek),
        { week: targetWeek, weight }
      ].sort((a, b) => a.week - b.week)
    }));
    setQuickWeightInput('');
    setQuickWeightSaved(true);
  }

  useEffect(() => {
    if (status === 'loading' || status === 'load-error') return;
    const key = `${profile.startingWeight}|${profile.targetWeight}|${profile.heightCm}`;
    if (syncedProfileRef.current === key) return;
    syncedProfileRef.current = key;
    setProfileDraft({
      startingWeight: profile.startingWeight !== null ? String(profile.startingWeight) : '',
      targetWeight: profile.targetWeight !== null ? String(profile.targetWeight) : '',
      heightCm: profile.heightCm !== null ? String(profile.heightCm) : ''
    });
  }, [status, profile.startingWeight, profile.targetWeight, profile.heightCm]);

  useEffect(() => {
    if (!profileSaved) return;
    const timer = window.setTimeout(() => setProfileSaved(false), 3000);
    return () => window.clearTimeout(timer);
  }, [profileSaved]);

  useEffect(() => {
    if (!quickWeightSaved) return;
    const timer = window.setTimeout(() => setQuickWeightSaved(false), 3000);
    return () => window.clearTimeout(timer);
  }, [quickWeightSaved]);

  useEffect(() => {
    if (!measurementSaved) return;
    const timer = window.setTimeout(() => setMeasurementSaved(false), 3000);
    return () => window.clearTimeout(timer);
  }, [measurementSaved]);

  const startWeight = profile.startingWeight ?? weightLogs.find(w => w.week === 0)?.weight ?? weightLogs[0]?.weight ?? null;
  const currentWeight = weightLogs.at(-1)?.weight ?? profile.startingWeight ?? null;
  const weightChange = currentWeight !== null && startWeight !== null ? currentWeight - startWeight : null;
  const toGoal = currentWeight !== null && profile.targetWeight !== null ? Math.abs(currentWeight - profile.targetWeight) : null;
  const currentBMI = bmiAnalysis.bmi !== null ? bmiAnalysis.bmi.toFixed(1) : null;
  const workoutProgressPercent = Math.round((completedWorkouts.length / TOTAL_WORKOUTS) * 100);
  const defaultLogWeek = weightLogs.length === 0 && profile.startingWeight === null
    ? 0
    : Math.min(TRAINING_WEEKS, (weightLogs.at(-1)?.week ?? 0) + 1);
  const needsProfileSetup = profile.startingWeight === null && profile.targetWeight === null && profile.heightCm === null;

  async function handleSignOutClick() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(false);
    try {
      await onSignOut();
    } catch {
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  }

  async function handleDownloadExcel() {
    if (exportingExcel) return;
    setExportingExcel(true);
    setExportError(false);
    try {
      const response = await fetch(`/api/export/excel?lang=${lang}`, {
        credentials: 'same-origin'
      });
      if (response.status === 401) {
        onSessionExpired();
        return;
      }
      if (!response.ok) {
        throw new Error('Excel export failed');
      }
      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition');
      const match = disposition?.match(/filename="([^"]+)"/i);
      const filename = match?.[1] || `muscle-house-pro-${lang}-${todayKey}.xlsx`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      setExportError(true);
    } finally {
      setExportingExcel(false);
    }
  }

  function handleSelectSex(sex: BiologicalSex) {
    setProfileError(null);
    updateProgress(previous => ({
      ...previous,
      profile: {
        ...previous.profile,
        sex
      }
    }));
    setProfileSaved(true);
  }

  function updateProfileDraftField(field: ProfileField, value: string) {
    setProfileError(null);
    setProfileSaved(false);
    setProfileDraft(previous => ({ ...previous, [field]: value }));
  }

  function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileSaved(false);

    const parsedStart = parseOptionalMetric(
      profileDraft.startingWeight,
      0.1,
      MAX_BODY_WEIGHT
    );
    if (!parsedStart.ok) {
      setProfileError({ field: 'startingWeight', min: parsedStart.min, max: parsedStart.max });
      return;
    }
    const parsedTarget = parseOptionalMetric(
      profileDraft.targetWeight,
      0.1,
      MAX_BODY_WEIGHT
    );
    if (!parsedTarget.ok) {
      setProfileError({ field: 'targetWeight', min: parsedTarget.min, max: parsedTarget.max });
      return;
    }
    const parsedHeight = parseOptionalMetric(
      profileDraft.heightCm,
      MIN_HEIGHT_CM,
      MAX_HEIGHT_CM
    );
    if (!parsedHeight.ok) {
      setProfileError({ field: 'heightCm', min: parsedHeight.min, max: parsedHeight.max });
      return;
    }

    const startingWeight = parsedStart.value;
    const targetWeight = parsedTarget.value;
    const heightCm = parsedHeight.value;

    updateProgress(previous => {
      const withoutStart = previous.weightLogs.filter(log => log.week !== 0);
      const nextWeightLogs = startingWeight === null
        ? withoutStart
        : [...withoutStart, { week: 0, weight: startingWeight }].sort((a, b) => a.week - b.week);
      return {
        ...previous,
        profile: { sex: previous.profile.sex, startingWeight, targetWeight, heightCm },
        weightLogs: nextWeightLogs
      };
    });
    setProfileSaved(true);
  }

  function clearMeasurementDraft(key: keyof Measurements) {
    setMeasurementDrafts(previous => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function stepMeasurement(key: keyof Measurements, delta: number) {
    clearMeasurementDraft(key);
    updateProgress(previous => {
      const current = previous.measurements[key] ?? 0;
      const nextValue = Math.min(MAX_MEASUREMENT_CM, Math.max(0, Math.round((current + delta) * 10) / 10));
      return {
        ...previous,
        measurements: { ...previous.measurements, [key]: nextValue }
      };
    });
  }

  function handleMeasurementInput(key: keyof Measurements, raw: string) {
    setMeasurementSaveError(false);
    setMeasurementSaved(false);
    const trimmed = raw.trim();
    if (trimmed === '') {
      clearMeasurementDraft(key);
      updateProgress(previous => ({
        ...previous,
        measurements: { ...previous.measurements, [key]: null }
      }));
      return;
    }
    setMeasurementDrafts(previous => ({ ...previous, [key]: raw }));
    const value = Number(trimmed);
    if (!Number.isFinite(value) || value < 0 || value > MAX_MEASUREMENT_CM) return;
    updateProgress(previous => ({
      ...previous,
      measurements: { ...previous.measurements, [key]: value }
    }));
  }

  function handleSaveMeasurementsRecord() {
    setMeasurementSaveError(false);
    setMeasurementSaved(false);
    const resolved: Measurements = {
      waist: measurements.waist,
      chest: measurements.chest,
      arms: measurements.arms,
      thighs: measurements.thighs
    };
    for (const key of ['waist', 'chest', 'arms', 'thighs'] as const) {
      const draft = measurementDrafts[key];
      if (draft !== undefined) {
        const trimmed = draft.trim();
        if (trimmed === '') {
          resolved[key] = null;
        } else {
          const parsed = Number(trimmed);
          if (Number.isFinite(parsed) && parsed >= 0 && parsed <= MAX_MEASUREMENT_CM) {
            resolved[key] = Math.round(parsed * 10) / 10;
          }
        }
      }
    }
    if (
      resolved.waist === null &&
      resolved.chest === null &&
      resolved.arms === null &&
      resolved.thighs === null
    ) {
      setMeasurementSaveError(true);
      return;
    }
    setMeasurementDrafts({});
    updateProgress(previous => {
      const withoutToday = (previous.measurementLogs ?? []).filter(entry => entry.date !== todayKey);
      const nextLogs = [
        ...withoutToday,
        {
          date: todayKey,
          waist: resolved.waist,
          chest: resolved.chest,
          arms: resolved.arms,
          thighs: resolved.thighs
        }
      ]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-MAX_MEASUREMENT_LOGS);
      return {
        ...previous,
        measurements: resolved,
        measurementLogs: nextLogs
      };
    });
    setMeasurementSaved(true);
  }

  function handleDeleteMeasurementRecord(date: string) {
    updateProgress(previous => ({
      ...previous,
      measurementLogs: (previous.measurementLogs ?? []).filter(entry => entry.date !== date)
    }));
  }

  function handleLogWeight(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const weight = Number(logWeightInput);
    if (!Number.isFinite(weight) || weight < 0.1 || weight > MAX_BODY_WEIGHT) return;
    const week = logWeekInput ?? defaultLogWeek;
    updateProgress(previous => ({
      ...previous,
      profile: week === 0 ? { ...previous.profile, startingWeight: weight } : previous.profile,
      weightLogs: [...previous.weightLogs.filter(log => log.week !== week), { week, weight }].sort((a, b) => a.week - b.week)
    }));
    setLogWeightInput('');
    setLogWeekInput(Math.min(TRAINING_WEEKS, week + 1));
  }

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
    return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
  }

  const chartValues = [
    ...weightLogs.map(log => log.weight),
    ...(profile.targetWeight !== null ? [profile.targetWeight] : [])
  ];
  const minWeightChart = chartValues.length > 0 ? Math.max(0, Math.floor(Math.min(...chartValues)) - 2) : 0;
  const maxWeightChart = chartValues.length > 0 ? Math.max(minWeightChart + 2, Math.ceil(Math.max(...chartValues)) + 2) : 100;
  const chartY = (weight: number) => 100 - ((weight - minWeightChart) / Math.max(2, maxWeightChart - minWeightChart)) * 100;
  const chartData = weightLogs.map(log => ({
    ...log,
    x: (log.week / TRAINING_WEEKS) * 100,
    y: chartY(log.weight)
  }));

  if (status === 'loading' || status === 'load-error' || status === 'conflict') {
    return (
      <main className="min-h-screen grid place-items-center p-4 text-slate-100">
        <section className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-black">Muscle House Pro</h1>
            <LanguageToggle lang={lang} onChangeLang={onChangeLang} label={t.languageLabel} />
          </div>
          <p className="mt-2 text-sm text-slate-300">
            {status === 'loading'
              ? t.loadingProgress
              : status === 'conflict'
                ? t.conflictMessage
                : t.loadErrorMessage}
          </p>
          {signOutError && (
            <p role="alert" className="mt-3 text-xs font-medium text-rose-300">{t.signOutError}</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {status !== 'loading' && (
              <button onClick={retry} className="rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-bold text-white">
                {status === 'conflict' ? t.reloadSavedProgress : t.tryAgain}
              </button>
            )}
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOutClick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm font-bold text-slate-300 hover:text-white disabled:opacity-50"
            >
              <LogOut size={15} />
              <span>{signingOut ? t.signingOut : t.signOut}</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-500 selection:text-white overflow-x-hidden ${restSeconds > 0 ? 'pb-28' : 'pb-8'}`}>
      {/* TOP APP BAR */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-4 py-3.5">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Activity className="text-white" size={22} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="text-lg font-black tracking-tight text-white">MUSCLE HOUSE PRO</h1>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  {t.headerBadge}
                </span>
              </div>
              <p className="text-xs text-slate-400">{t.headerSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Live Status Pill */}
            <div className="flex items-center gap-2 sm:gap-3 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-2xl text-xs">
              <div className="flex items-center gap-1.5 text-orange-400 font-bold whitespace-nowrap">
                <Flame size={15} className="fill-orange-400/20" />
                <span>{t.workoutsCount(completedWorkouts.length, TOTAL_WORKOUTS)}</span>
              </div>
              <div className="w-px h-4 bg-slate-800"></div>
              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className="text-right hover:text-white transition-colors whitespace-nowrap"
                title={t.openBodyAnalytics}
              >
                {currentWeight !== null ? (
                  <>
                    <span className="text-slate-400 hidden sm:inline">{t.weightLabel}: </span>
                    <span className="font-black text-emerald-400">{currentWeight}kg</span>
                  </>
                ) : (
                  <span className="font-bold text-slate-300">{t.weightLabel}: —</span>
                )}
              </button>
            </div>

            {/* Language Switcher */}
            <LanguageToggle lang={lang} onChangeLang={onChangeLang} label={t.languageLabel} />

            {/* Excel Export */}
            <button
              type="button"
              disabled={exportingExcel}
              onClick={() => void handleDownloadExcel()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
            >
              <FileSpreadsheet size={14} />
              <span>{exportingExcel ? t.exportingExcel : t.downloadExcel}</span>
            </button>

            {/* Signed-in User Badge & Sign Out */}
            <div className="flex items-center gap-2">
              <span
                title={user.name ? `${user.name} (${user.email})` : user.email}
                className="inline-flex max-w-[140px] sm:max-w-[180px] items-center gap-1.5 rounded-2xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200"
              >
                <User size={13} className="text-blue-400 shrink-0" />
                <span className="truncate">{user.name || user.email}</span>
              </span>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOutClick}
                aria-label={t.signOutAria}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-300 hover:border-slate-700 hover:text-white transition-colors disabled:opacity-50"
              >
                <LogOut size={14} />
                <span>{signingOut ? t.signingOut : t.signOut}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-4xl mx-auto px-4 pt-5">
        {signOutError && (
          <div role="alert" className="mb-4 rounded-2xl border border-rose-500/40 bg-slate-900 px-4 py-3 text-sm text-rose-300">
            {t.signOutError}
          </div>
        )}
        {exportError && (
          <div role="alert" className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-slate-900 px-4 py-3 text-sm text-rose-300">
            <span>{t.exportExcelError}</span>
            <button
              type="button"
              onClick={() => setExportError(false)}
              className="rounded-lg p-1 text-rose-300 hover:text-white"
              aria-label={t.closeExportErrorAria}
            >
              <X size={15} />
            </button>
          </div>
        )}
        {status === 'save-error' && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/40 bg-slate-900 px-4 py-3 text-sm text-amber-300">
            <span>{t.saveErrorMessage}</span>
            <button onClick={retry} className="rounded-lg bg-slate-800 px-3 py-1.5 font-bold">{t.retrySave}</button>
          </div>
        )}
        <nav
          aria-label={t.navAria}
          className={`mb-6 grid grid-cols-2 gap-1 rounded-2xl border border-slate-800/90 bg-slate-900/90 p-1.5 shadow-inner ${
            isAdmin ? 'sm:grid-cols-4 md:grid-cols-7' : 'sm:grid-cols-3 md:grid-cols-6'
          }`}
        >
          {(
            [
              { id: 'dashboard', icon: <LayoutDashboard size={17} />, label: t.tabs.dashboard },
              { id: 'today', icon: <Sparkles size={17} />, label: t.tabs.today },
              { id: 'gymwp', icon: <Dumbbell size={17} />, label: t.tabs.gymwp },
              { id: 'nutrition', icon: <Utensils size={17} />, label: t.tabs.nutrition },
              { id: 'analytics', icon: <ChartIcon size={17} />, label: t.tabs.analytics },
              { id: 'peptides', icon: <FlaskConical size={17} />, label: t.tabs.peptides },
              ...(isAdmin
                ? [{ id: 'admin' as const, icon: <ShieldCheck size={17} />, label: t.tabs.admin }]
                : [])
            ] satisfies Array<{ id: Tab; icon: ReactNode; label: string }>
          ).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 py-2.5 text-xs font-bold transition-all sm:gap-2 sm:px-2.5 sm:text-xs ${
                isAdmin ? 'last:col-span-2 sm:last:col-span-1' : ''
              } ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <span className="shrink-0">{tab.icon}</span>
              <span className="text-center">{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* =========================================================
            TAB 0: FRONT PAGE DASHBOARD & DAILY REWARDS
           ========================================================= */}
        {activeTab === 'dashboard' && (
          <DashboardPage
            lang={lang}
            userName={user.name}
            userEmail={user.email}
            selectedWeek={selectedWeek}
            selectedDayName={selectedNutriDay}
            splitType={baseWorkoutDay.type}
            progress={progress}
            completion={dailyCompletion}
            activity={userActivity}
            activityLoading={activityLoading}
            activityError={activityError}
            onRetryActivity={() => void refreshActivity()}
            dailyProteinTargetG={proteinTarget.dailyProteinG}
            consumedProteinG={dashboardConsumedProteinG}
            proteinReferenceWeightKg={proteinTarget.referenceWeightKg}
            currentWeightKg={currentWeight}
            targetWeightKg={profile.targetWeight}
            toTargetKg={toGoal}
            currentBmi={currentBMI}
            bmiAnalysis={bmiAnalysis}
            bodyProgress={bodyProgress}
            hydrationTarget={hydrationTarget}
            dietTargets={dietTargets}
            needsProfileSetup={needsProfileSetup}
            todayDate={todayKey}
            lastClaimCelebration={lastClaimCelebration}
            onClaimDailyReward={handleClaimDailyReward}
            onNavigateTab={handleDashboardNavigate}
            peptideSchedule={<DashboardPeptideSchedule key={user.id} lang={lang} userId={user.id} />}
          />
        )}

        {/* =========================================================
            TAB 1: BETTERME DAILY COACHING & WELLNESS HUB
           ========================================================= */}
        {activeTab === 'today' && (
          <div className="space-y-6">
            {needsProfileSetup && (
              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-left text-xs sm:text-sm font-bold text-blue-200 hover:bg-blue-500/15 transition-colors"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Scale size={17} className="text-blue-400 shrink-0" />
                  <span>{t.setupCallout}</span>
                </span>
              </button>
            )}
            {/* Hero Daily Coaching Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/60 border border-slate-800 p-6 shadow-xl">
              <div className="absolute -right-10 -top-10 w-44 h-44 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
              <div className="flex flex-col md:flex-row justify-between md:items-center gap-6 relative z-10">
                <div className="space-y-2 max-w-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                    <HeartPulse size={14} /> {t.heroBadge}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white">
                    {t.weekLabel(selectedWeek)} · {localizedSplitType}
                  </h2>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {currentWorkoutPhase.title} — {currentWorkoutPhase.focus}
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row md:flex-col md:shrink-0">
                  <button
                    onClick={() => setActiveTab('gymwp')}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-3.5 rounded-2xl shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all"
                  >
                    <Play size={18} className="fill-white" /> {t.startWorkout}
                  </button>
                  <button
                    onClick={() => setActiveTab('nutrition')}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-5 py-3 rounded-2xl border border-slate-700 flex items-center justify-center gap-2 transition-all text-sm"
                  >
                    <Utensils size={16} /> {consumedMacros.kcal.toLocaleString(lang === 'es' ? 'es-419' : 'en-US')} / {dietTargets.kcal.toLocaleString(lang === 'es' ? 'es-419' : 'en-US')} kcal
                  </button>
                </div>
              </div>

              {/* Quick Daily Progress Strip */}
              <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-slate-800/80 text-center">
                <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/60">
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">{t.selectedWorkoutSets}</span>
                  <span className="text-lg font-black text-blue-400">
                    {sessionStats.completedSets} / {sessionStats.totalSets}
                  </span>
                </div>
                <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/60">
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">{t.proteinTarget}</span>
                  <span className="text-lg font-black text-rose-400">
                    {consumedMacros.p}g / {proteinTarget.dailyProteinG}g
                  </span>
                </div>
                <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/60">
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">{t.hydrationLabel}</span>
                  <span className="text-lg font-black text-cyan-400">
                    {(waterGlasses * 0.375).toFixed(2)} / {hydrationTarget.targetLiters.toFixed(2)}L
                  </span>
                </div>
              </div>
            </div>

            {/* BETTERME INTERACTIVE HYDRATION & INTERMITTENT FASTING */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Interactive Sex & Weight-Scaled Water Tracker */}
              <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-md">
                <div className="flex justify-between items-start gap-2 mb-4">
                  <div>
                    <h3 className="font-bold text-white flex items-center gap-2">
                      <Droplets className="text-cyan-400" size={20} /> {t.hydrationTitle}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {t.hydrationSubtitleTarget(
                        hydrationTarget.glasses,
                        hydrationTarget.targetLiters,
                        hydrationTarget.namTotalWaterLiters
                      )}
                    </p>
                  </div>
                  <span className="text-sm font-black text-cyan-400 bg-cyan-950/50 border border-cyan-800/50 px-3 py-1 rounded-xl shrink-0">
                    {t.cupsCount(waterGlasses, hydrationTarget.glasses)}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-3 my-4">
                  {Array.from({ length: hydrationTarget.glasses }, (_, idx) => {
                    const isFilled = idx < waterGlasses;
                    return (
                      <button
                        key={idx}
                        aria-label={t.waterGlassAria(idx + 1)}
                        aria-pressed={isFilled}
                        onClick={() => updateProgress(previous => ({ ...previous, wellness: { ...wellness, waterGlasses: idx + 1 === waterGlasses ? idx : idx + 1 } }))}
                        className={`group relative h-20 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all overflow-hidden ${
                          isFilled
                            ? 'bg-gradient-to-t from-cyan-600/40 to-blue-500/20 border-cyan-500/50 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                            : 'bg-slate-950 border-slate-800 text-slate-600 hover:border-slate-700'
                        }`}
                      >
                        <Droplets size={22} className={`transition-transform group-hover:scale-110 ${isFilled ? 'fill-cyan-400 text-cyan-300' : ''}`} />
                        <span className="text-[11px] font-bold">375ml</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* BetterMe 14:10 Metabolic Fasting & Recovery Window */}
              <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-md flex flex-col justify-between">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-bold text-white flex items-center gap-2">
                      <Clock className="text-purple-400" size={20} /> {t.fastingTitle}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {t.fastingSubtitle}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                    fastingActive
                      ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  }`}>
                    {fastingActive ? t.fastingMode : t.eatingWindow}
                  </span>
                </div>

                <div className="my-5 flex items-center gap-5 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                  <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-slate-800"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="text-purple-500"
                        strokeDasharray={`${Math.min(100, (fastingHours / 14) * 100)}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <Flame className="text-purple-400 absolute" size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-bold uppercase text-slate-400">{t.fastingHoursLogged}</div>
                    <div className="text-2xl font-black text-white">
                      {fastingHours} {t.fastingHoursUnit} <span className="text-xs font-normal text-slate-500">{t.fastingGoalSuffix}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => updateProgress(previous => ({ ...previous, fastingActive: !previous.fastingActive, fastingHours: previous.fastingActive ? previous.fastingHours : 0 }))}
                    className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                  >
                    {fastingActive ? t.switchToEating : t.startNightlyFast}
                  </button>
                  <button
                    disabled={!fastingActive || fastingHours >= 24}
                    onClick={() => updateProgress(previous => ({ ...previous, fastingHours: Math.min(24, previous.fastingHours + 0.5) }))}
                    className="py-2.5 px-3 rounded-xl font-bold text-xs bg-purple-600/20 text-purple-300 border border-purple-500/30 hover:bg-purple-600/30 disabled:opacity-40"
                  >
                    +0.5h
                  </button>
                </div>
              </div>
            </div>

            {/* DAILY BIO-HABITS CHECKLIST */}
            <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-md">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <CheckCircle className="text-emerald-400" size={20} /> {t.bioHabitsTitle}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([
                  { key: 'sleep', icon: <Moon size={18} />, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
                  { key: 'mobility', icon: <Activity size={18} />, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
                  { key: 'creatine', icon: <Zap size={18} />, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
                  { key: 'steps', icon: <Award size={18} />, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' }
                ] as const).map(item => (
                  <button
                    key={item.key}
                    aria-pressed={habits[item.key]}
                    onClick={() => updateProgress(previous => {
                      const daily = previous.wellness.date === todayKey ? previous.wellness : emptyWellness(todayKey);
                      return { ...previous, wellness: { ...daily, habits: { ...daily.habits, [item.key]: !daily.habits[item.key] } } };
                    })}
                    className={`flex items-center gap-4 p-4 rounded-2xl border text-left transition-all ${
                      habits[item.key]
                        ? 'bg-slate-800/90 border-emerald-500/40 shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className={`p-3 rounded-xl border ${item.color}`}>
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-bold text-sm truncate ${habits[item.key] ? 'text-white' : 'text-slate-300'}`}>
                        {t.habits[item.key].title}
                      </p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{t.habits[item.key].desc}</p>
                    </div>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${
                      habits[item.key] ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'border-slate-700'
                    }`}>
                      {habits[item.key] && <Check size={14} strokeWidth={3} />}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 2: GYM WP WORKOUT LOGGER (SET-BY-SET, 1RM, REST TIMER)
           ========================================================= */}
        {activeTab === 'gymwp' && (
          <div className="space-y-6">
            {/* Gym WP Top Session Control Bar */}
            <div className="bg-slate-900 rounded-3xl p-5 border border-slate-800 shadow-lg">
              <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Week Selector */}
                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                  <label htmlFor="training-week" className="mb-1 block text-[10px] font-bold uppercase text-slate-400">{t.trainingWeek}</label>
                  <select
                    id="training-week"
                    className="w-full bg-transparent text-sm font-bold text-white"
                    value={selectedWeek}
                    onChange={e => selectWorkout(Number(e.target.value), 1)}
                  >
                    {Array.from({ length: TRAINING_WEEKS }, (_, i) => {
                      const m = Math.ceil((i + 1) / 4);
                      return (
                        <option key={i + 1} value={i + 1} className="bg-slate-900">
                          {t.weekOption(i + 1, m)}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Day Selector */}
                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                  <p id="workout-split" className="mb-1 block text-[10px] font-bold uppercase text-slate-400">{t.workoutSplit}</p>
                  <div role="group" aria-labelledby="workout-split" className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map(d => (
                      <button
                        key={d}
                        aria-pressed={selectedDay === d}
                        onClick={() => selectWorkout(selectedWeek, d)}
                        className={`py-1.5 rounded-lg text-xs font-black transition-all ${
                          selectedDay === d
                            ? 'bg-blue-600 text-white shadow'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.dayShort(d)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Active Session Telemetry Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800">
                <div>
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                    {currentWorkoutPhase.title}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                    {localizedSplitType}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {currentWorkoutPhase.focus}
                  </p>
                </div>

                {/* Active Workout Stopwatch & Finish Button */}
                <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                  <button
                    aria-label={workoutTimerRunning ? t.pauseWorkoutTimerAria : t.startWorkoutTimerAria}
                    disabled={workoutLogged}
                    onClick={toggleSessionTimer}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition-all sm:px-3.5 ${
                      workoutTimerRunning
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {workoutTimerRunning ? <Pause size={14} /> : <Play size={14} />}
                    <span className="font-mono text-sm">{formatTime(workoutSeconds)}</span>
                  </button>

                  <button
                    aria-pressed={workoutLogged}
                    onClick={toggleWorkoutComplete}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-bold transition-all sm:px-5 sm:text-sm ${
                      workoutLogged
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25'
                    }`}
                  >
                    <CheckCircle size={16} />
                    {workoutLogged ? t.reopenWorkout : t.finishWorkout}
                  </button>
                </div>
              </div>

              {/* QUICK ACCESS TO EXERCISE BANK FOR CURRENT DAY */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <BookOpen size={15} className="text-blue-400" />
                  {t.browseOptions}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDay === 1 && (
                    <>
                      <button
                        onClick={() => setLibraryModal({ category: 'chest', targetExIdx: null, search: '' })}
                        className="px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 text-xs font-bold hover:bg-blue-500/25 transition-all"
                      >
                        {t.bankButtons.chest(exercisesByCategory.chest.length)}
                      </button>
                      <button
                        onClick={() => setLibraryModal({ category: 'biceps', targetExIdx: null, search: '' })}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold hover:bg-indigo-500/25 transition-all"
                      >
                        {t.bankButtons.biceps(exercisesByCategory.biceps.length)}
                      </button>
                    </>
                  )}
                  {selectedDay === 2 && (
                    <>
                      <button
                        onClick={() => setLibraryModal({ category: 'back', targetExIdx: null, search: '' })}
                        className="px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 text-xs font-bold hover:bg-blue-500/25 transition-all"
                      >
                        {t.bankButtons.back(exercisesByCategory.back.length)}
                      </button>
                      <button
                        onClick={() => setLibraryModal({ category: 'triceps', targetExIdx: null, search: '' })}
                        className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-bold hover:bg-purple-500/25 transition-all"
                      >
                        {t.bankButtons.triceps(exercisesByCategory.triceps.length)}
                      </button>
                    </>
                  )}
                  {selectedDay === 3 && (
                    <button
                      onClick={() => setLibraryModal({ category: 'legs', targetExIdx: null, search: '' })}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold hover:bg-emerald-500/25 transition-all"
                    >
                      {t.bankButtons.legs(exercisesByCategory.legs.length)}
                    </button>
                  )}
                  {selectedDay === 4 && (
                    <button
                      onClick={() => setLibraryModal({ category: 'cardioCalisthenics', targetExIdx: null, search: '' })}
                      className="px-2.5 py-1 rounded-lg bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs font-bold hover:bg-orange-500/25 transition-all"
                    >
                      {t.bankButtons.cardioCalisthenics(exercisesByCategory.cardioCalisthenics.length)}
                    </button>
                  )}
                </div>
              </div>

              {/* Live Gym WP Volume & Sets Bar */}
              <div className="mt-4 grid grid-cols-2 divide-x divide-slate-800 rounded-2xl border border-slate-800/80 bg-slate-950 p-3.5 text-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">{t.liftedVolume}</span>
                  <span className="text-base sm:text-lg font-black text-white">
                    {Math.round(sessionStats.totalVolume).toLocaleString(lang === 'es' ? 'es-419' : 'en-US')}{' '}
                    <span className="text-xs text-slate-400 font-normal">kg</span>
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">{t.completedSets}</span>
                  <span className="text-base sm:text-lg font-black text-blue-400">{sessionStats.completedSets} <span className="text-xs text-slate-500">/ {sessionStats.totalSets}</span></span>
                </div>
              </div>
            </div>

            {/* EXERCISE CARDS WITH SET-BY-SET LOGGING */}
            <div className="space-y-4">
              {exercises.map((exercise, exIdx) => {
                const { key, name, details, setsCount, unit } = exercise;
                const metadata = EXERCISE_METADATA.get(name);
                const customMatch = !metadata ? customExerciseByName.get(name) : undefined;
                const targetCategory = metadata?.category ?? customMatch?.category ?? 'cardioCalisthenics';
                const localizedEx = customMatch
                  ? localizeCustomExercise(customMatch, lang)
                  : localizeExercise(name, metadata?.note ?? '', lang);
                const localizedDetails = localizePrescription(details, lang);
                const localizedUnit = localizeUnit(unit, lang);
                const localizedEquipment = localizeEquipment(
                  metadata?.equipment ?? customMatch?.equipment ?? 'Exercise',
                  lang
                );
                const youtubeSearchUrl = `https://www.youtube.com/results?search_query=How+to+do+${encodeURIComponent(name)}+exercise+tutorial`;
                const isExpanded = expandedExercise === exIdx;
                const logs = Array.from({ length: setsCount }, (_, index) => logFor(exercise, index));
                const completedSets = logs.filter(log => log.done);
                const exDoneSets = completedSets.length;
                const best1RM = unit === 'Reps' ? Math.round(Math.max(0, ...completedSets
                  .filter(log => log.weight > 0 && log.reps > 0)
                  .map(log => log.weight * (1 + log.reps / 30)))) : 0;

                return (
                  <div
                    key={key}
                    className={`bg-slate-900 rounded-3xl border transition-all overflow-hidden ${
                      exDoneSets === setsCount
                        ? 'border-emerald-500/40 bg-emerald-950/5'
                        : 'border-slate-800'
                    }`}
                  >
                    {/* Exercise Header */}
                    <div
                      className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 mt-0.5 border ${
                          exDoneSets === setsCount
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-950 text-blue-400 border-slate-800'
                        }`}>
                          {exDoneSets === setsCount ? <Check size={18} strokeWidth={3} /> : exIdx + 1}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-white text-base sm:text-lg">{localizedEx.name}</h3>
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/20">
                              {localizeCategory(targetCategory, lang)}
                            </span>
                            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                              {localizedEquipment}
                            </span>
                            {customMatch && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/35">
                                {t.customBadge}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-4 mt-2">
                            <span className="text-xs font-bold text-slate-400">
                              {t.targetLabel} <strong className="text-slate-200">{localizedDetails}</strong>
                            </span>
                            {best1RM > 0 && (
                              <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                                <Trophy size={12} /> {t.est1RM} {best1RM}kg
                              </span>
                            )}
                            <button
                              disabled={exDoneSets > 0}
                              title={exDoneSets > 0 ? t.uncheckBeforeSwap : undefined}
                              onClick={() => setLibraryModal({ category: targetCategory, targetExIdx: exIdx, search: '' })}
                              aria-label={t.swapAria(localizedEx.name)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-blue-400 hover:text-blue-300 disabled:opacity-50"
                            >
                              <RefreshCw size={13} /> {t.swapExercise}
                            </button>
                            <a
                              href={youtubeSearchUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-bold text-rose-400 hover:text-rose-300 transition-colors"
                            >
                              <Youtube size={14} /> {t.formVideo}
                            </a>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-800/80">
                        <span className="text-xs font-bold text-slate-400">
                          {t.setsRatio(exDoneSets, setsCount)}
                        </span>
                        <button
                          type="button"
                          aria-label={t.setsForAria(localizedEx.name)}
                          aria-expanded={isExpanded}
                          aria-controls={isExpanded ? `sets-${key}` : undefined}
                          onClick={() => setExpandedExercise(isExpanded ? -1 : exIdx)}
                          className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 p-2 text-xs font-bold text-slate-300 hover:text-white whitespace-nowrap"
                        >
                          {isExpanded ? t.hideSets : t.logSets} {t.setsWord}
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* Gym WP Set-by-Set Logger Table */}
                    {isExpanded && (
                      <div id={`sets-${key}`} className="border-t border-slate-800/80 bg-slate-950/50 px-3 pb-4 pt-2 sm:px-5">
                        <div className="grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_2.25rem] gap-2 px-2 pb-2 text-[10px] font-bold uppercase text-slate-400 sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.25rem]">
                          <div>{t.tableSet}</div>
                          <div className="hidden sm:block">{t.tableTarget}</div>
                          <div>{unit === 'Reps' ? t.tableWeightKg : t.tableLoadLevel}</div>
                          <div>{localizedUnit}</div>
                          <div className="text-right">{t.tableLog}</div>
                        </div>

                        <div className="space-y-2">
                          {logs.map((setData, setIdx) => {
                            const setKey = `${key}-${setIdx}`;
                            const weightDraftKey = `${setKey}-weight`;
                            const repsDraftKey = `${setKey}-reps`;
                            return (
                              <div
                                key={setIdx}
                                className={`grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_2.25rem] items-center gap-2 rounded-xl border p-2 sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.25rem] ${
                                  setData.done
                                    ? 'bg-emerald-950/25 border-emerald-500/30'
                                    : 'bg-slate-900 border-slate-800'
                                }`}
                              >
                                <div className="pl-1 text-xs font-black text-slate-300">
                                  #{setIdx + 1}
                                </div>
                                <div className="hidden truncate text-xs font-medium text-slate-400 sm:block">
                                  {localizedDetails}
                                </div>
                                <div className="min-w-0">
                                  <input
                                    type="number"
                                    min={0}
                                    max={MAX_SET_WEIGHT}
                                    step="any"
                                    aria-label={t.weightAria(unit === 'Reps', setIdx + 1)}
                                    value={setDrafts[weightDraftKey] ?? setData.weight}
                                    onChange={e => setInput(setKey, 'weight', e.target.value, setData)}
                                    onBlur={() => clearDraft(weightDraftKey)}
                                    className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <input
                                    type="number"
                                    min={0}
                                    max={MAX_SET_COUNT}
                                    step={1}
                                    aria-label={t.unitAria(localizedUnit, setIdx + 1)}
                                    value={setDrafts[repsDraftKey] ?? setData.reps}
                                    onChange={e => setInput(setKey, 'reps', e.target.value, setData)}
                                    onBlur={() => clearDraft(repsDraftKey)}
                                    className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2 py-1.5 text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                                  />
                                </div>
                                <div className="flex justify-end">
                                  <button
                                    aria-label={t.logSetAria(setIdx + 1, localizedEx.name)}
                                    aria-pressed={setData.done}
                                    onClick={() => toggleSetComplete(exercise, setIdx)}
                                    className={`w-9 h-8 rounded-lg flex items-center justify-center transition-all ${
                                      setData.done
                                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                                        : 'bg-slate-800 text-slate-400 hover:bg-blue-600 hover:text-white'
                                    }`}
                                  >
                                    <Check size={16} strokeWidth={3} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 3: BETTERME NUTRITION & INTERACTIVE MACRO RINGS
           ========================================================= */}
        {activeTab === 'nutrition' && (
          <div className="space-y-6">
            {/* Evidence-Based Daily Protein Intake Calculator */}
            <section className="bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-800 shadow-lg space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Target size={20} className="text-rose-400 shrink-0" />
                    <span>{t.proteinCalcTitle}</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    {t.proteinCalcSubtitle}
                  </p>
                </div>

                {proteinTarget.hasWeightProfile ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                      <CheckCircle size={13} />
                      <span>{t.proteinSyncedBadge}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('analytics')}
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-200 hover:bg-indigo-500/25 transition-colors"
                    >
                      <User size={12} className="shrink-0" />
                      <span>{t.proteinSexBadge(profile.sex)}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('analytics')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-200 hover:bg-amber-500/25 transition-colors text-left"
                  >
                    <Scale size={13} className="shrink-0" />
                    <span>{t.proteinBaselineBadgeForSex(proteinTarget.dailyProteinG, profile.sex)}</span>
                  </button>
                )}
              </div>

              {/* Daily & Per-Meal Protein KPI Readout */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-rose-500/30 bg-slate-950/80 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                    {t.dailyProteinTargetLabel}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-white">{proteinTarget.dailyProteinG}g</span>
                    <span className="text-xs font-bold text-rose-400">
                      {proteinTarget.multiplierUsed.toFixed(1)} g/kg
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {t.proteinFormulaLine(
                      proteinTarget.referenceWeightKg,
                      proteinTarget.multiplierUsed,
                      proteinTarget.referenceWeightKind,
                      proteinTarget.dailyProteinG
                    )}
                  </p>
                </div>

                <div className="rounded-2xl border border-blue-500/30 bg-slate-950/80 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                    {t.perMealTargetLabel}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-white">{proteinTarget.perMealProteinG}g</span>
                    {proteinTarget.gPerKgPerMeal !== null && (
                      <span className="text-xs font-bold text-blue-400">
                        ~{proteinTarget.gPerKgPerMeal.toFixed(2)} g/kg
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {t.perMealFormulaLine(proteinTarget.perMealProteinG, proteinTarget.gPerKgPerMeal)}
                  </p>
                </div>
              </div>

              {/* Goal Switcher (Persisted to PostgreSQL) */}
              <div className="space-y-2">
                <p id="protein-goal-label" className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t.proteinGoalLabel}
                </p>
                <div role="group" aria-labelledby="protein-goal-label" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PROTEIN_GOALS.map(goalId => {
                    const active = proteinGoal === goalId;
                    const cfg = proteinGoalConfig[goalId];
                    return (
                      <button
                        key={goalId}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectProteinGoal(goalId)}
                        className={`rounded-2xl border p-3 text-left transition-all ${
                          active
                            ? 'border-rose-500/60 bg-rose-500/15 text-white shadow-sm'
                            : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-bold leading-snug">{t.proteinGoals[goalId].label}</div>
                        <div className={`mt-1 text-[11px] font-black ${active ? 'text-rose-300' : 'text-slate-400'}`}>
                          {cfg.defaultMultiplier.toFixed(1)} g/kg
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="rounded-2xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs text-slate-300 leading-relaxed">
                  {t.proteinGoals[proteinGoal].rationale}
                </p>
              </div>

              {proteinTarget.isAutoTargetAdjusted && proteinTarget.currentWeightKg !== null && proteinTarget.targetWeightKg !== null && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 leading-relaxed">
                  {t.autoTargetAdjustedNotice(
                    proteinTarget.currentWeightKg,
                    proteinTarget.targetWeightKg,
                    proteinTarget.bmi
                  )}
                </div>
              )}

              {/* Weight Basis + Rate Slider & Inline Weight Update Form */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-4">
                  <div className="space-y-1.5">
                    <p id="weight-basis-label" className="text-[11px] font-bold uppercase text-slate-400">
                      {t.weightBasisLabel}
                    </p>
                    <div role="group" aria-labelledby="weight-basis-label" className="grid grid-cols-3 gap-1.5">
                      {(['auto', 'current', 'target'] as const).map(basis => (
                        <button
                          key={basis}
                          type="button"
                          aria-pressed={weightBasis === basis}
                          onClick={() => setWeightBasis(basis)}
                          className={`rounded-xl px-2 py-2 text-[11px] font-bold transition-colors ${
                            weightBasis === basis
                              ? 'bg-blue-600 text-white shadow'
                              : 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                          }`}
                        >
                          {t.weightBasisOptions[basis]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor="protein-rate-slider" className="font-bold text-slate-300">
                        {t.proteinRateLabel}: <span className="text-rose-400 font-black">{proteinTarget.multiplierUsed.toFixed(1)} g/kg</span>
                      </label>
                      {customMultiplier !== null && (
                        <button
                          type="button"
                          onClick={() => setCustomMultiplier(null)}
                          className="text-[11px] font-bold text-blue-400 hover:text-blue-300"
                        >
                          {t.resetRateDefault}
                        </button>
                      )}
                    </div>
                    <input
                      id="protein-rate-slider"
                      type="range"
                      min={proteinTarget.minMultiplier}
                      max={proteinTarget.maxMultiplier}
                      step={0.1}
                      value={proteinTarget.multiplierUsed}
                      onChange={e => setCustomMultiplier(Number(e.target.value))}
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] font-bold text-slate-500">
                      <span>{proteinTarget.minMultiplier.toFixed(1)} g/kg</span>
                      <span>{proteinTarget.maxMultiplier.toFixed(1)} g/kg</span>
                    </div>
                  </div>
                </div>

                {/* Inline Weight Update Form (Syncs directly with Body Analytics) */}
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Scale size={15} className="text-emerald-400" />
                      {t.updateWeightTitle}
                    </span>
                    {quickWeightSaved && (
                      <span role="status" className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        <Check size={12} strokeWidth={3} /> {t.weightUpdatedBadge}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>
                      {t.currentWeightSummary(
                        proteinTarget.currentWeightKg,
                        proteinTarget.targetWeightKg,
                        proteinTarget.bmi
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('analytics')}
                      className="font-bold text-blue-400 hover:text-blue-300 whitespace-nowrap"
                    >
                      {t.openAnalyticsShort} →
                    </button>
                  </div>

                  {quickWeightError && (
                    <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-200">
                      {t.weightRangeError(0.1, MAX_BODY_WEIGHT)}
                    </div>
                  )}

                  <form noValidate onSubmit={handleQuickWeightUpdate} className="flex flex-col sm:flex-row gap-2 sm:items-end">
                    <div className="flex-1 min-w-0">
                      <label htmlFor="nutrition-quick-weight" className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
                        {t.updateWeightLabel(quickWeightWeek)}
                      </label>
                      <input
                        id="nutrition-quick-weight"
                        type="number"
                        step="0.1"
                        min={0.1}
                        max={MAX_BODY_WEIGHT}
                        placeholder={t.updateWeightPlaceholder}
                        value={quickWeightInput}
                        onChange={e => {
                          setQuickWeightError(false);
                          setQuickWeightSaved(false);
                          setQuickWeightInput(e.target.value);
                        }}
                        className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-bold text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-bold text-white whitespace-nowrap shadow-sm transition-colors"
                    >
                      {t.updateWeightButton}
                    </button>
                  </form>
                </div>
              </div>

              {/* Scientific Citations & Safety Note */}
              <details className="rounded-2xl border border-slate-800/80 bg-slate-950/50 px-4 py-2.5 text-xs text-slate-300">
                <summary className="cursor-pointer font-bold text-slate-200">
                  {t.scienceSourcesToggle}
                </summary>
                <ul className="mt-2 space-y-1.5 text-slate-400 list-disc pl-4">
                  {t.scienceCitations.map((citation, idx) => (
                    <li key={idx}>{citation}</li>
                  ))}
                </ul>
                <p className="mt-2 text-slate-300 font-medium">{t.renalSafetyNote}</p>
              </details>
            </section>

            {/* Interactive Macro Rings Dashboard */}
            <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-lg">
              <div className="flex flex-col md:flex-row items-center gap-6">
                {/* Circular Calorie Ring */}
                <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-800"
                      strokeWidth="3.2"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-orange-500 transition-all duration-700"
                      strokeDasharray={`${Math.min(100, (consumedMacros.kcal / Math.max(1, dietTargets.kcal)) * 100)}, 100`}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <span className="text-2xl font-black text-white block">{consumedMacros.kcal}</span>
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      / {dietTargets.kcal.toLocaleString(lang === 'es' ? 'es-419' : 'en-US')} kcal
                    </span>
                  </div>
                </div>

                {/* Macro Progress Bars */}
                <div className="flex-1 w-full space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-black text-white">{t.macroTrackerTitle}</h2>
                      <p className="text-xs text-slate-400">
                        {t.macroTrackerSubtitle}
                      </p>
                    </div>
                    {customizedChoicesCount > 0 && (
                      <span className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-200">
                        {t.customizedChoicesLabel(customizedChoicesCount)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-bold text-slate-300 bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-2">
                    {t.plannedTodayLabel(plannedMacros.kcal, plannedMacros.p, plannedMacros.c, plannedMacros.f)}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Protein */}
                    <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                      <div className="flex justify-between text-xs font-bold mb-1.5">
                        <span className="text-rose-400">{t.protein}</span>
                        <span className="text-slate-300">{consumedMacros.p}g / {dietTargets.proteinG}g</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-rose-500 h-full rounded-full transition-all" style={{ width: `${Math.min(100, (consumedMacros.p / Math.max(1, dietTargets.proteinG)) * 100)}%` }}></div>
                      </div>
                    </div>

                    {/* Carbs */}
                    <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                      <div className="flex justify-between text-xs font-bold mb-1.5">
                        <span className="text-amber-400">{t.netCarbs}</span>
                        <span className="text-slate-300">{consumedMacros.c}g / {dietTargets.carbsG}g</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full rounded-full transition-all" style={{ width: `${Math.min(100, (consumedMacros.c / Math.max(1, dietTargets.carbsG)) * 100)}%` }}></div>
                      </div>
                    </div>

                    {/* Fats */}
                    <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                      <div className="flex justify-between text-xs font-bold mb-1.5">
                        <span className="text-yellow-400">{t.healthyFats}</span>
                        <span className="text-slate-300">{consumedMacros.f}g / {dietTargets.fatsG}g</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-yellow-500 h-full rounded-full transition-all" style={{ width: `${Math.min(100, (consumedMacros.f / Math.max(1, dietTargets.fatsG)) * 100)}%` }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Month & Day Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
                <label htmlFor="nutrition-week" className="mb-1.5 block text-[10px] font-bold uppercase text-slate-400">{t.nutritionWeek}</label>
                <select
                  id="nutrition-week"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-sm font-bold text-white"
                  value={nutritionWeek}
                  onChange={e => setNutritionWeek(Number(e.target.value))}
                >
                  {NUTRITION_PLAN.map(({ month, theme }) => (
                    <optgroup key={month} label={localizeNutritionTheme(theme, lang).name}>
                      {Array.from({ length: 4 }, (_, index) => (month - 1) * 4 + index + 1).map(week => (
                        <option key={week} value={week}>{t.weekMonthOption(week, month)}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
                <label htmlFor="nutrition-day" className="mb-1.5 block text-[10px] font-bold uppercase text-slate-400">{t.dayOfWeek}</label>
                <select
                  id="nutrition-day"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 font-bold text-sm text-white focus:outline-none"
                  value={selectedNutriDay}
                  onChange={(e) => setSelectedNutriDay(e.target.value)}
                >
                  {DAYS_OF_WEEK.map(day => (
                    <option key={day} value={day}>
                      {localizeDay(day, lang)} {(day === 'Wednesday' || day === 'Saturday') ? t.cheatDinnerTag : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Monthly Coaching Focus Note */}
            <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  {t.monthlyFocusTitle(currentNutritionMonth.month, localizedNutritionTheme.name)}
                </p>
                <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
                  {localizedNutritionTheme.mod}
                </p>
              </div>
              <span className="rounded-xl border border-indigo-500/30 bg-slate-950/70 px-3 py-1 text-xs font-bold text-indigo-200 shrink-0">
                {t.carbSourceLabel} {localizedNutritionTheme.carb}
              </span>
            </div>

            {/* 5 Daily Meals List with 4-Option + Custom Selection & Independent Log Toggle */}
            <div className="space-y-4">
              {activeDayChoices.map(({ meal, key, choice: activeChoice }) => {
                const isEaten = loggedMeals.includes(key);
                const selectedIdx = activeChoice.choiceIndex;
                const matchedCustomMeal =
                  selectedIdx === -1 && activeChoice.customMealId
                    ? customMealById.get(activeChoice.customMealId)
                    : undefined;
                const localizedSlot = localizeMealChoice(
                  meal,
                  selectedIdx >= 0 ? selectedIdx : 0,
                  currentNutritionMonth.month,
                  currentNutriDayIndex,
                  lang
                );
                const localizedCustomActive = matchedCustomMeal
                  ? localizeCustomMeal(matchedCustomMeal, lang)
                  : null;
                const localizedActive =
                  matchedCustomMeal && localizedCustomActive
                    ? {
                        name: localizedSlot.name,
                        time: localizedSlot.time,
                        food: localizedCustomActive.food,
                        tags: matchedCustomMeal.tags
                      }
                    : localizedSlot;
                const slotCustomMeals = customMeals.filter(
                  cm =>
                    cm.isActive &&
                    (cm.month === null || cm.month === currentNutritionMonth.month) &&
                    (cm.dayOfWeek === null || cm.dayOfWeek === selectedNutriDay) &&
                    cm.mealSlot === meal.id
                );
                const isCheatMeal = Boolean(meal.isCheat || activeChoice.isCheat);

                return (
                  <div
                    key={meal.id}
                    className={`w-full rounded-3xl border p-4 transition-all sm:p-5 ${
                      isCheatMeal
                        ? `bg-gradient-to-r from-orange-950/40 to-rose-950/30 ${isEaten ? 'border-emerald-500/40' : 'border-orange-500/50'}`
                        : isEaten
                        ? 'bg-slate-900/90 border-emerald-500/40'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                      <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                        <div className={`mt-0.5 rounded-2xl p-2 sm:p-3 shrink-0 ${isEaten
                          ? 'bg-emerald-500 text-slate-950'
                          : isCheatMeal
                            ? 'bg-orange-500/20 text-orange-400'
                            : 'bg-slate-950 text-blue-400 border border-slate-800'
                        }`}>
                          {isEaten ? <Check size={20} strokeWidth={3} /> : isCheatMeal ? <Pizza size={20} /> : <Utensils size={20} />}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className={`font-bold text-base ${isCheatMeal ? 'text-orange-400' : 'text-white'}`}>
                                {localizedActive.name}
                              </h3>
                              {localizedCustomActive && (
                                <span className="rounded-full border border-indigo-500/35 bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-bold text-indigo-200">
                                  {t.customMealActivePill(localizedCustomActive.title)}
                                </span>
                              )}
                            </div>
                            <span className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs font-bold text-slate-300 whitespace-nowrap">
                              {localizedActive.time} · {activeChoice.kcal} kcal
                            </span>
                          </div>

                          <p className="mb-2.5 text-sm leading-relaxed text-slate-200">{localizedActive.food}</p>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                            <span className="px-2.5 py-0.5 rounded-md bg-rose-500/15 text-rose-300">{t.mealMacroP}: {activeChoice.p}g</span>
                            <span className="px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300">{t.mealMacroC}: {activeChoice.c}g</span>
                            <span className="px-2.5 py-0.5 rounded-md bg-yellow-500/15 text-yellow-300">{t.mealMacroF}: {activeChoice.f}g</span>
                            <span className="px-2.5 py-0.5 rounded-md border border-slate-700 bg-slate-950 text-slate-300">
                              {t.slotProteinLabel(proteinTarget.slotProteinG[meal.id])}
                            </span>
                            {localizedActive.tags.map(tag => (
                              <span
                                key={tag}
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${mealTagBadgeClass(tag)}`}
                              >
                                {localizeMealTag(tag, lang)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-pressed={isEaten}
                        aria-label={`${localizedActive.name} — ${isEaten ? t.mealLogged : t.logMeal}`}
                        onClick={() => updateProgress(previous => ({ ...previous, loggedMeals: toggleItem(previous.loggedMeals, key) }))}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all shrink-0 whitespace-nowrap ${
                          isEaten
                            ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                            : 'border border-slate-700 bg-slate-950 text-slate-200 hover:border-blue-500 hover:text-white'
                        }`}
                      >
                        {isEaten ? <Check size={14} strokeWidth={3} /> : <CheckCircle size={14} />}
                        <span>{isEaten ? t.mealLogged : t.logMeal}</span>
                      </button>
                    </div>

                    {/* 4-Choice + Custom Meal Selector Buttons */}
                    <div
                      role="group"
                      aria-label={t.chooseMealOptionAria(localizedActive.name)}
                      className="mt-4 pt-3.5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    >
                      {meal.choices.map(choice => {
                        const isSelected = selectedIdx === choice.choiceIndex;
                        const optionLocalized = localizeMealChoice(
                          meal,
                          choice.choiceIndex,
                          currentNutritionMonth.month,
                          currentNutriDayIndex,
                          lang
                        );
                        return (
                          <button
                            key={choice.choiceIndex}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => selectMealChoice(key, choice.choiceIndex)}
                            className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 text-left transition-all ${
                              isSelected
                                ? 'border-blue-500/70 bg-blue-500/15 shadow-sm'
                                : 'border-slate-800 bg-slate-950/70 hover:border-slate-700 hover:bg-slate-950'
                            }`}
                          >
                            <div className="space-y-1.5 w-full">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className={`text-[11px] font-black uppercase tracking-wide ${isSelected ? 'text-blue-300' : 'text-slate-300'}`}>
                                    {t.mealOptionLabel(choice.choiceIndex + 1)}
                                  </span>
                                  {choice.tags.slice(0, 2).map(tag => (
                                    <span
                                      key={tag}
                                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${mealTagBadgeClass(tag)}`}
                                    >
                                      {localizeMealTag(tag, lang)}
                                    </span>
                                  ))}
                                </div>
                                {isSelected && (
                                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 text-slate-950 shrink-0">
                                    <Check size={12} strokeWidth={3} />
                                  </span>
                                )}
                              </div>
                              <p className="text-xs leading-snug text-slate-300 line-clamp-3">
                                {optionLocalized.food}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/70 text-[11px] font-bold w-full">
                              <span className="text-white">{choice.kcal} kcal</span>
                              <span className="text-slate-400">
                                {t.mealMacroP}:{choice.p}g · {t.mealMacroC}:{choice.c}g · {t.mealMacroF}:{choice.f}g
                              </span>
                            </div>
                          </button>
                        );
                      })}

                      {slotCustomMeals.map((customMeal, cmIdx) => {
                        const customRef = toCustomMealSelectionRef(customMeal.id);
                        const isSelected =
                          selectedIdx === -1 && activeChoice.customMealId === customMeal.id;
                        const customLoc = localizeCustomMeal(customMeal, lang);
                        return (
                          <button
                            key={customRef}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => selectMealChoice(key, customRef)}
                            className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 text-left transition-all ${
                              isSelected
                                ? 'border-indigo-500/80 bg-indigo-500/15 shadow-sm'
                                : 'border-slate-800 bg-slate-950/70 hover:border-indigo-500/40 hover:bg-slate-950'
                            }`}
                          >
                            <div className="space-y-1.5 w-full">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className={`text-[11px] font-black uppercase tracking-wide ${isSelected ? 'text-indigo-200' : 'text-indigo-300'}`}>
                                    {t.customOptionLabel(5 + cmIdx, customLoc.title)}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full border border-indigo-500/35 bg-indigo-500/15 text-[10px] font-bold text-indigo-200">
                                    {t.customMealOptionBadge}
                                  </span>
                                  {customMeal.tags.slice(0, 2).map(tag => (
                                    <span
                                      key={tag}
                                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${mealTagBadgeClass(tag)}`}
                                    >
                                      {localizeMealTag(tag, lang)}
                                    </span>
                                  ))}
                                </div>
                                {isSelected && (
                                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-white shrink-0">
                                    <Check size={12} strokeWidth={3} />
                                  </span>
                                )}
                              </div>
                              <p className="text-xs leading-snug text-slate-300 line-clamp-3">
                                {customLoc.food}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/70 text-[11px] font-bold w-full">
                              <span className="text-white">{customMeal.kcal} kcal</span>
                              <span className="text-slate-400">
                                {t.mealMacroP}:{customMeal.p}g · {t.mealMacroC}:{customMeal.c}g · {t.mealMacroF}:{customMeal.f}g
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 4: BODY ANALYTICS, WEIGHT CURVE & TAPE MEASUREMENTS
           ========================================================= */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Body Profile & Targets */}
            <section className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Target size={20} className="text-blue-400" /> {t.profileTitle}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {t.profileSubtitle}
                  </p>
                </div>
                {profileSaved && (
                  <span role="status" className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                    <Check size={13} strokeWidth={3} /> {t.savedBadge}
                  </span>
                )}
              </div>

              {profileError && (
                <div role="alert" className="rounded-2xl border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs font-medium text-rose-200">
                  {t.metricRangeError(t.profileFieldLabels[profileError.field], profileError.min, profileError.max)}
                </div>
              )}

              <div className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span id="profile-sex-label" className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    {t.sexLabel}
                  </span>
                  <span className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-200">
                    {t.sexShortLabel(profile.sex)}
                  </span>
                </div>
                <div role="group" aria-labelledby="profile-sex-label" className="grid grid-cols-2 gap-2.5">
                  {BIOLOGICAL_SEXES.map(sexOption => {
                    const active = profile.sex === sexOption;
                    return (
                      <button
                        key={sexOption}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectSex(sexOption)}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-bold transition-all ${
                          active
                            ? 'border-blue-500/70 bg-blue-500/20 text-white shadow-sm'
                            : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-white'
                        }`}
                      >
                        <User size={15} className={active ? 'text-blue-300' : 'text-slate-500'} />
                        <span>{t.sexOptions[sexOption]}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{t.sexToggleHelp}</p>
              </div>

              <form noValidate onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label htmlFor="profile-starting-weight" className="mb-1 block text-[11px] font-bold uppercase text-slate-400">
                    {t.startingWeightLabel}
                  </label>
                  <input
                    id="profile-starting-weight"
                    type="number"
                    step="0.1"
                    min={0.1}
                    max={MAX_BODY_WEIGHT}
                    placeholder={t.exampleStartWeight}
                    value={profileDraft.startingWeight}
                    onChange={e => updateProfileDraftField('startingWeight', e.target.value)}
                    className="w-full min-w-0 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-bold text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="profile-target-weight" className="mb-1 block text-[11px] font-bold uppercase text-slate-400">
                    {t.targetWeightLabel}
                  </label>
                  <input
                    id="profile-target-weight"
                    type="number"
                    step="0.1"
                    min={0.1}
                    max={MAX_BODY_WEIGHT}
                    placeholder={t.exampleTargetWeight}
                    value={profileDraft.targetWeight}
                    onChange={e => updateProfileDraftField('targetWeight', e.target.value)}
                    className="w-full min-w-0 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-bold text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="profile-height-cm" className="mb-1 block text-[11px] font-bold uppercase text-slate-400">
                    {t.heightLabel}
                  </label>
                  <input
                    id="profile-height-cm"
                    type="number"
                    step="0.5"
                    min={MIN_HEIGHT_CM}
                    max={MAX_HEIGHT_CM}
                    placeholder={t.exampleHeight}
                    value={profileDraft.heightCm}
                    onChange={e => updateProfileDraftField('heightCm', e.target.value)}
                    className="w-full min-w-0 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-bold text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-colors"
                >
                  {t.saveProfile}
                </button>
              </form>
            </section>

            {/* Top 4 KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-slate-900 p-5 rounded-3xl border border-slate-800">
                <div className="text-slate-400 text-xs font-bold flex items-center gap-1.5 mb-1">
                  <TrendingDown size={15} className="text-emerald-400" /> {t.weightChangeTitle}
                </div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-400">
                  {weightChange !== null ? (
                    <>
                      {weightChange > 0 ? '+' : ''}{weightChange.toFixed(1)} <span className="text-xs text-slate-500">kg</span>
                    </>
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>

              <div className="bg-slate-900 p-5 rounded-3xl border border-slate-800">
                <div className="text-slate-400 text-xs font-bold flex items-center gap-1.5 mb-1">
                  <Target size={15} className="text-orange-400" />{' '}
                  {profile.targetWeight !== null ? `${t.targetCardPrefix} ${profile.targetWeight}kg` : t.toTargetTitle}
                </div>
                <div className="text-2xl sm:text-3xl font-black text-orange-400">
                  {toGoal === null ? (
                    <>
                      — <span className="text-xs text-slate-500">{profile.targetWeight === null ? t.setTarget : t.logWeightHint}</span>
                    </>
                  ) : toGoal < 0.05 ? (
                    <span className="text-lg sm:text-xl text-emerald-400">{t.goalReached}</span>
                  ) : (
                    <>
                      {toGoal.toFixed(1)} <span className="text-xs text-slate-500">kg</span>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-slate-900 p-5 rounded-3xl border border-slate-800 space-y-1.5">
                <div className="text-slate-400 text-xs font-bold flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5">
                    <Activity size={15} className="text-blue-400" /> {t.currentBmiTitle}
                  </span>
                  <span className="rounded-md bg-slate-950 border border-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                    {t.sexShortLabel(profile.sex)}
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-blue-400">
                  {currentBMI !== null ? (
                    <>
                      {currentBMI}
                      {bmiAnalysis.category && (
                        <span className="ml-1.5 text-xs font-bold text-emerald-300">
                          {t.bmiCategories[bmiAnalysis.category]}
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      — <span className="text-xs text-slate-500">{profile.heightCm !== null ? `${profile.heightCm} cm` : t.setHeightAndWeight}</span>
                    </>
                  )}
                </div>
                <div className="space-y-0.5 text-[11px] text-slate-400 leading-snug">
                  <div>{t.optimalBmiZoneLabel(bmiAnalysis.optimalBmiRange[0], bmiAnalysis.optimalBmiRange[1])}</div>
                  <div>{t.estBodyFatLabel(bmiAnalysis.estimatedBodyFatPct, bmiAnalysis.healthyBodyFatRange)}</div>
                  {bmiAnalysis.healthyWeightMinKg !== null && bmiAnalysis.healthyWeightMaxKg !== null && (
                    <div>
                      {t.healthyWeightRangeLabel(
                        bmiAnalysis.healthyWeightMinKg,
                        bmiAnalysis.healthyWeightMaxKg,
                        bmiAnalysis.idealWeightKg
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-900 p-5 rounded-3xl border border-slate-800">
                <div className="text-slate-400 text-xs font-bold flex items-center gap-1.5 mb-1">
                  <Dumbbell size={15} className="text-purple-400" /> {t.planAdherenceTitle}
                </div>
                <div className="text-2xl sm:text-3xl font-black text-purple-400">
                  {workoutProgressPercent}%
                </div>
              </div>
            </div>

            {/* Sex-Aware Personalized Daily Diet & Hydration Targets */}
            <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-md space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Flame size={17} className="text-orange-400" />
                    <span>{t.dailyDietTargetsTitle}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{t.dailyDietTargetsSubtitle}</p>
                </div>
                <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-200">
                  {t.sexShortLabel(profile.sex)} · {t.proteinGoals[proteinGoal].label}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="rounded-2xl border border-orange-500/30 bg-slate-950/80 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-orange-300">{t.dailyCaloriesLabel}</div>
                  <div className="mt-1 text-xl sm:text-2xl font-black text-white">
                    {dietTargets.kcal.toLocaleString(lang === 'es' ? 'es-419' : 'en-US')}{' '}
                    <span className="text-xs font-bold text-slate-400">kcal</span>
                  </div>
                </div>
                <div className="rounded-2xl border border-rose-500/30 bg-slate-950/80 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-rose-300">{t.protein}</div>
                  <div className="mt-1 text-xl sm:text-2xl font-black text-white">
                    {dietTargets.proteinG}g{' '}
                    <span className="text-xs font-bold text-rose-400">
                      ({dietTargets.protein.multiplierUsed.toFixed(1)} g/kg)
                    </span>
                  </div>
                </div>
                <div className="rounded-2xl border border-amber-500/30 bg-slate-950/80 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-amber-300">{t.netCarbs}</div>
                  <div className="mt-1 text-xl sm:text-2xl font-black text-white">{dietTargets.carbsG}g</div>
                </div>
                <div className="rounded-2xl border border-yellow-500/30 bg-slate-950/80 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-yellow-300">{t.healthyFats}</div>
                  <div className="mt-1 text-xl sm:text-2xl font-black text-white">{dietTargets.fatsG}g</div>
                </div>
                <div className="rounded-2xl border border-cyan-500/30 bg-slate-950/80 p-3.5 col-span-2 sm:col-span-1">
                  <div className="text-[11px] font-bold uppercase text-cyan-300">{t.dailyHydrationLabel}</div>
                  <div className="mt-1 text-xl sm:text-2xl font-black text-white">
                    {hydrationTarget.targetLiters.toFixed(2)} L{' '}
                    <span className="text-xs font-bold text-cyan-400">({hydrationTarget.glasses})</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 border-t border-slate-800/80 pt-3">
                <span>{t.bmrTdeeLine(dietTargets.bmr, dietTargets.tdee)}</span>
                <span>{t.hydrationSubtitleTarget(hydrationTarget.glasses, hydrationTarget.targetLiters, hydrationTarget.namTotalWaterLiters)}</span>
              </div>
            </section>

            {/* Weight Loss Curve + Logger */}
            <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <Scale size={20} className="text-blue-400" /> {t.weeklyWeightTitle}
                  </h3>
                  <p className="text-xs text-slate-400">{t.weeklyWeightSubtitle}</p>
                </div>

                <form onSubmit={handleLogWeight} className="flex flex-wrap items-center gap-2">
                  <select
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white"
                    aria-label={t.weighInWeekAria}
                    value={logWeekInput ?? defaultLogWeek}
                    onChange={e => setLogWeekInput(Number(e.target.value))}
                  >
                    {Array.from({ length: TRAINING_WEEKS + 1 }, (_, i) => (
                      <option key={i} value={i}>
                        {i === 0 ? t.wk0Start : t.wkShort(i)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    max={MAX_BODY_WEIGHT}
                    required
                    aria-label={t.bodyWeightKgAria}
                    placeholder={t.weightPlaceholder}
                    value={logWeightInput}
                    onChange={(e) => setLogWeightInput(e.target.value)}
                    className="w-32 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  />
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors"
                  >
                    {t.logButton}
                  </button>
                </form>
              </div>

              {weightLogs.length === 0 ? (
                <div className="flex h-48 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-950 p-6 text-center">
                  <Scale size={28} className="text-slate-600 mb-2" />
                  <p className="text-sm font-bold text-slate-300">{t.noWeighInsTitle}</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    {t.noWeighInsSubtitle}
                  </p>
                </div>
              ) : (
                <div className="relative h-48 w-full rounded-2xl border border-slate-800 bg-slate-950 pb-5 pl-14 pr-5 pt-5">
                  <span className="absolute left-2 top-3 text-[10px] font-bold text-slate-400">{maxWeightChart} kg</span>
                  <span className="absolute bottom-3 left-2 text-[10px] font-bold text-slate-400">{minWeightChart} kg</span>
                  <div className="relative h-full">
                    {profile.targetWeight !== null && (
                      <div
                        className="absolute inset-x-0 border-b border-dashed border-emerald-500/40"
                        style={{ top: `${chartY(profile.targetWeight)}%` }}
                      >
                        <span className="absolute -top-4 right-0 text-[10px] font-bold text-emerald-400">{t.goalPrefix} · {profile.targetWeight} kg</span>
                      </div>
                    )}
                    <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
                      <polyline fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"
                        className="text-blue-500" points={chartData.map(({ x, y }) => `${x},${y}`).join(' ')} />
                    </svg>
                    {chartData.map(({ week, weight, x, y }) => (
                      <span key={week} title={`${week === 0 ? t.startTooltip : t.weekTooltip(week)}: ${weight} kg`}
                        className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-300 bg-blue-500"
                        style={{ left: `${x}%`, top: `${y}%` }} />
                    ))}
                  </div>
                </div>
              )}
              <details className="text-xs text-slate-300">
                <summary className="cursor-pointer font-bold">{t.viewWeighIns}</summary>
                {weightLogs.length === 0 ? (
                  <p className="mt-2 text-slate-400">{t.noWeighInsRecorded}</p>
                ) : (
                  <ul className="mt-2 grid gap-1">
                    {weightLogs.map(({ week, weight }) => (
                      <li key={week}>{week === 0 ? t.startingWeightRow : t.weekTooltip(week)} · {weight} kg</li>
                    ))}
                  </ul>
                )}
              </details>
            </div>

            {/* Body Tape Measurements (BetterMe Body Composition) */}
            <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-white mb-1 flex items-center gap-2">
                    <Ruler size={20} className="text-emerald-400" /> {t.measurementsTitle}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {t.measurementsSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {measurementSaved && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                      <Check size={13} /> {t.measurementsSavedBadge}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveMeasurementsRecord}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-colors"
                  >
                    <CheckCircle size={15} />
                    <span>{t.saveMeasurementsBtn}</span>
                  </button>
                  <button
                    type="button"
                    aria-expanded={showMeasurementRecord}
                    onClick={() => setShowMeasurementRecord(previous => !previous)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                      showMeasurementRecord
                        ? 'border-blue-500/60 bg-blue-500/20 text-white'
                        : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-blue-500/40 hover:text-white'
                    }`}
                  >
                    <Clock size={15} className="text-blue-400" />
                    <span>{t.recordMeasurementsBtn(progress.measurementLogs.length)}</span>
                    {showMeasurementRecord ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>
                </div>
              </div>

              {measurementSaveError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs font-bold text-rose-200"
                >
                  {t.measurementsNeedValueError}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {(['waist', 'chest', 'arms', 'thighs'] as const).map(key => {
                  const label = t.measurements[key];
                  const value = measurements[key];
                  const inputValue = measurementDrafts[key] ?? (value === null ? '' : String(value));
                  return (
                    <div key={key} className="rounded-2xl border border-slate-800 bg-slate-950 p-2.5 sm:p-4">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-400 truncate">{label}</span>
                        <span className="text-[10px] font-bold text-slate-500 shrink-0">cm</span>
                      </div>
                      <div className="flex items-center justify-between gap-1.5 mt-2">
                        <button
                          type="button"
                          aria-label={t.decreaseAria(label)}
                          disabled={value === null || value <= 0}
                          onClick={() => stepMeasurement(key, -0.5)}
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white shrink-0 disabled:opacity-40"
                        >
                          <Minus size={14} />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={MAX_MEASUREMENT_CM}
                          step="0.5"
                          placeholder="cm"
                          aria-label={`${label} (cm)`}
                          value={inputValue}
                          onChange={e => handleMeasurementInput(key, e.target.value)}
                          onBlur={() => clearMeasurementDraft(key)}
                          className="min-w-0 flex-1 w-full bg-slate-900 border border-slate-800 rounded-lg px-1.5 py-1.5 text-center text-sm font-black text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          aria-label={t.increaseAria(label)}
                          disabled={value !== null && value >= MAX_MEASUREMENT_CM}
                          onClick={() => stepMeasurement(key, 0.5)}
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white shrink-0 disabled:opacity-40"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Past Measurements Record Drawer */}
              {showMeasurementRecord && (
                <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-black text-white flex items-center gap-2">
                      <Clock size={15} className="text-blue-400" />
                      <span>{t.measurementRecordTitle}</span>
                    </h4>
                    {bodyProgress.totalCmReduced !== null &&
                      bodyProgress.measurementReductionPct !== null && (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                            bodyProgress.totalCmReduced >= 0
                              ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                              : 'border-amber-500/35 bg-amber-500/15 text-amber-200'
                          }`}
                        >
                          {t.measurementSummaryBadge(
                            bodyProgress.totalCmReduced,
                            bodyProgress.measurementReductionPct
                          )}
                        </span>
                      )}
                  </div>

                  {progress.measurementLogs.length === 0 ? (
                    <p className="text-xs text-slate-400">{t.measurementRecordEmpty}</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                            <th className="py-2 pr-3 font-bold">{t.measurementRecordDateCol}</th>
                            <th className="py-2 px-2 font-bold">{t.measurements.waist}</th>
                            <th className="py-2 px-2 font-bold">{t.measurements.chest}</th>
                            <th className="py-2 px-2 font-bold">{t.measurements.arms}</th>
                            <th className="py-2 px-2 font-bold">{t.measurements.thighs}</th>
                            <th className="py-2 px-2 font-bold">{t.measurementRecordChangeCol}</th>
                            <th className="py-2 pl-2 text-right font-bold" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {(() => {
                            const baseline = progress.measurementLogs[0];
                            return [...progress.measurementLogs].reverse().map(entry => {
                              const isBaseline = entry.date === baseline.date;
                              let deltaSum = 0;
                              let compared = 0;
                              if (!isBaseline) {
                                for (const k of ['waist', 'chest', 'arms', 'thighs'] as const) {
                                  if (baseline[k] !== null && entry[k] !== null) {
                                    deltaSum += entry[k]! - baseline[k]!;
                                    compared += 1;
                                  }
                                }
                              }
                              return (
                                <tr key={entry.date} className="text-slate-200">
                                  <td className="py-2 pr-3 font-mono font-bold whitespace-nowrap text-slate-300">
                                    {entry.date}
                                  </td>
                                  <td className="py-2 px-2 whitespace-nowrap">
                                    {entry.waist !== null ? `${entry.waist} cm` : '—'}
                                  </td>
                                  <td className="py-2 px-2 whitespace-nowrap">
                                    {entry.chest !== null ? `${entry.chest} cm` : '—'}
                                  </td>
                                  <td className="py-2 px-2 whitespace-nowrap">
                                    {entry.arms !== null ? `${entry.arms} cm` : '—'}
                                  </td>
                                  <td className="py-2 px-2 whitespace-nowrap">
                                    {entry.thighs !== null ? `${entry.thighs} cm` : '—'}
                                  </td>
                                  <td className="py-2 px-2 whitespace-nowrap font-bold">
                                    {isBaseline ? (
                                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                                        {t.measurementRecordBaselineTag}
                                      </span>
                                    ) : compared > 0 ? (
                                      <span
                                        className={
                                          deltaSum <= 0 ? 'text-emerald-300' : 'text-amber-300'
                                        }
                                      >
                                        {deltaSum > 0 ? '+' : ''}
                                        {deltaSum.toFixed(1)} cm
                                      </span>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                  <td className="py-2 pl-2 text-right">
                                    <button
                                      type="button"
                                      aria-label={t.measurementRecordDeleteAria(entry.date)}
                                      onClick={() => handleDeleteMeasurementRecord(entry.date)}
                                      className="rounded-lg p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-300 transition-colors"
                                    >
                                      <X size={13} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            });
                          })()}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Excel Export Card */}
            <section className="bg-slate-900 p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <FileSpreadsheet size={20} className="text-emerald-400" /> {t.excelSectionTitle}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                  {t.excelSectionSubtitle}
                </p>
              </div>
              <button
                type="button"
                disabled={exportingExcel}
                onClick={() => void handleDownloadExcel()}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-emerald-600 hover:bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-colors disabled:opacity-50 shrink-0"
              >
                <Download size={16} />
                <span>{exportingExcel ? t.exportingExcel : t.downloadExcel}</span>
              </button>
            </section>
          </div>
        )}

        {/* =========================================================
            TAB 5: PEPTIDE REFERENCE LIBRARY
           ========================================================= */}
        {activeTab === 'peptides' && <PeptideToolsPage key={user.id} lang={lang} userId={user.id} />}

        {/* =========================================================
            TAB 6: ADMIN CONSOLE & INTERNAL DATABASE REPORTS (ADMIN ONLY)
           ========================================================= */}
        {activeTab === 'admin' && isAdmin && (
          <AdminPanel
            lang={lang}
            onCatalogChanged={() => refreshCatalog()}
            onSessionExpired={onSessionExpired}
          />
        )}
      </main>

      {/* =========================================================
          EXERCISE BANK & MACHINE SWAP MODAL
         ========================================================= */}
      {libraryModal && (
        <dialog
          ref={dialogRef}
          aria-labelledby="exercise-bank-heading"
          onCancel={event => { event.preventDefault(); setLibraryModal(null); }}
          className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm"
        >
          <div className="flex max-h-[85dvh] flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/60">
              <div>
                <div className="flex items-center gap-2">
                  <h3 id="exercise-bank-heading" className="text-lg font-black text-white">
                    {t.bankModalHeading(localizeCategory(libraryModal.category, lang))}
                  </h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    {t.shownCount(libraryResults.length)}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {libraryModal.targetExIdx !== null
                    ? t.bankModalReplaceHint(libraryModal.targetExIdx)
                    : t.bankModalBrowseHint}
                </p>
              </div>
              <button
                aria-label={t.closeBankAria}
                onClick={() => setLibraryModal(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Category Filter Pills & Search */}
            <div className="p-4 border-b border-slate-800/80 bg-slate-900/50 space-y-3">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchAria}
                  ref={searchRef}
                  value={libraryModal.search}
                  onChange={e => setLibraryModal({ ...libraryModal, search: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-1">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    aria-pressed={libraryModal.category === cat}
                    onClick={() => setLibraryModal({ ...libraryModal, category: cat })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      libraryModal.category === cat
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {localizeCategory(cat, lang)} ({exercisesByCategory[cat].length})
                  </button>
                ))}
              </div>
            </div>

            {/* Exercise List */}
            <div className="p-4 overflow-y-auto space-y-2.5 flex-1 divide-y divide-slate-800/40">
              {libraryResults.length === 0 && <p className="p-3 text-sm text-slate-300">{t.emptySearch}</p>}
              {libraryResults.map(ex => {
                const localizedEx = ex.custom
                  ? localizeCustomExercise(ex.custom, lang)
                  : localizeExercise(ex.name, ex.note, lang);
                const ytUrl = `https://www.youtube.com/results?search_query=How+to+do+${encodeURIComponent(ex.name)}+exercise+tutorial`;
                return (
                  <div key={ex.id} className="pt-2.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl hover:bg-slate-950/40 transition-colors">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white text-sm">{localizedEx.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                          {localizeEquipment(ex.type, lang)}
                        </span>
                        {ex.custom && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/35">
                            {t.customBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">{localizedEx.note}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={ytUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-bold hover:bg-rose-500/20 flex items-center gap-1.5"
                      >
                        <Youtube size={14} /> {t.formShort}
                      </a>

                      {libraryModal.targetExIdx !== null && (
                        <button
                          aria-label={t.selectAria(localizedEx.name)}
                          onClick={() => swapExercise(ex.name)}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
                        >
                          <Check size={14} /> {t.selectButton}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </dialog>
      )}

      {/* =========================================================
          GYM WP FLOATING AUTO REST TIMER DOCK
         ========================================================= */}
      {restSeconds > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-50 max-w-md mx-auto bg-slate-900/95 backdrop-blur-xl border border-blue-500/40 rounded-2xl p-4 shadow-2xl shadow-blue-950/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 animate-pulse">
              <Timer size={22} />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 block">
                {t.restTimer}
              </span>
              <span className="text-2xl font-black font-mono text-white">
                {formatTime(restSeconds)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              aria-label={t.sub15sAria}
              onClick={() => adjustRest(-15_000)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-slate-300 hover:text-white"
            >
              -15s
            </button>
            <button
              aria-label={t.add15sAria}
              onClick={() => adjustRest(15_000)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-slate-300 hover:text-white"
            >
              +15s
            </button>
            <button
              aria-label={t.skipRestAria}
              onClick={() => setRestUntil(null)}
              className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 hover:bg-rose-500/30"
            >
              {t.skip}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

type ResetRouteState = {
  active: boolean;
  token: string | null;
  error: string | null;
};

type SessionNoticeState =
  | { kind: 'expired' }
  | { kind: 'oauth'; errorCode: string | null; authErrorProvider: string | null }
  | null;

function readResetRoute(): ResetRouteState {
  if (typeof window === 'undefined') {
    return { active: false, token: null, error: null };
  }
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  const error = params.get('error');
  const active = window.location.pathname === '/reset-password' || token !== null;
  return { active, token, error: active ? error : null };
}

function readOAuthUrlNoticeState(): SessionNoticeState {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (window.location.pathname === '/reset-password' || params.get('token') !== null) {
    return null;
  }
  const errorCode = params.get('error');
  const authErrorProvider = params.get('authError');
  if (!errorCode && !authErrorProvider) return null;
  return { kind: 'oauth', errorCode, authErrorProvider };
}

function readStoredLang(): Lang {
  if (typeof window === 'undefined') return 'en';
  try {
    return normalizeLang(window.localStorage.getItem(LANG_STORAGE_KEY));
  } catch {
    return 'en';
  }
}

const App = () => {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [lang, setLang] = useState<Lang>(() => readStoredLang());
  const [sessionNoticeState, setSessionNoticeState] = useState<SessionNoticeState>(() =>
    readOAuthUrlNoticeState()
  );
  const [resetRoute, setResetRoute] = useState<ResetRouteState>(() => readResetRoute());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'es' ? 'es-419' : 'en';
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, lang);
      } catch {
        // Ignore storage errors (e.g. private browsing restrictions).
      }
    }
  }, [lang]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (window.location.pathname !== '/reset-password' && params.get('token') === null && (params.has('error') || params.has('authError'))) {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  useEffect(() => {
    function handlePopState() {
      setResetRoute(readResetRoute());
      const oauthNotice = readOAuthUrlNoticeState();
      if (oauthNotice) setSessionNoticeState(oauthNotice);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  async function handleAuthenticated() {
    setSessionNoticeState(null);
    setResetRoute({ active: false, token: null, error: null });
    await refetch({ query: { disableCookieCache: true } });
  }

  async function handleSignOut() {
    const result = await authClient.signOut();
    if (result.error) {
      throw new Error(result.error.message || 'Sign out failed');
    }
    setSessionNoticeState(null);
    await refetch({ query: { disableCookieCache: true } });
  }

  function handleSessionExpired() {
    setSessionNoticeState({ kind: 'expired' });
    void refetch({ query: { disableCookieCache: true } });
  }

  const sessionNotice =
    sessionNoticeState === null
      ? null
      : sessionNoticeState.kind === 'expired'
        ? APP_TEXT[lang].sessionExpired
        : formatOAuthUrlError(
            sessionNoticeState.errorCode,
            sessionNoticeState.authErrorProvider,
            lang
          );

  if (resetRoute.active) {
    return (
      <AuthScreen
        lang={lang}
        onChangeLang={setLang}
        initialMode="reset-password"
        initialResetToken={resetRoute.token}
        initialResetError={resetRoute.error}
        sessionNotice={sessionNotice}
        onDismissSessionNotice={() => setSessionNoticeState(null)}
        onAuthenticated={handleAuthenticated}
        onResetComplete={() => setResetRoute({ active: false, token: null, error: null })}
      />
    );
  }

  if (isPending) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 grid place-items-center p-4">
        <section
          aria-live="polite"
          className="w-full max-w-sm rounded-3xl border border-slate-800 bg-slate-900 p-6 text-center shadow-2xl"
        >
          <div className="mx-auto mb-3 w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Activity className="text-white animate-pulse" size={22} />
          </div>
          <h1 className="text-lg font-black text-white">Muscle House Pro</h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-400">{APP_TEXT[lang].checkingSession}</p>
        </section>
      </main>
    );
  }

  if (!session?.user) {
    return (
      <AuthScreen
        lang={lang}
        onChangeLang={setLang}
        initialMode="sign-in"
        sessionNotice={sessionNotice}
        onDismissSessionNotice={() => setSessionNoticeState(null)}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <MuscleHouseTracker
      key={session.user.id}
      user={session.user}
      lang={lang}
      onChangeLang={setLang}
      onSignOut={handleSignOut}
      onSessionExpired={handleSessionExpired}
    />
  );
};

export default App;
