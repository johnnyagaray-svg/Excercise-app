import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  Activity,
  AlertCircle,
  Award,
  BookOpen,
  Check,
  Database,
  Download,
  Dumbbell,
  FileSpreadsheet,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Utensils,
  X
} from 'lucide-react';
import {
  ADMIN_REPORT_TYPES,
  EXERCISE_CATEGORIES,
  EXERCISE_EQUIPMENT_OPTIONS,
  MAX_CUSTOM_EXERCISE_NAME_LENGTH,
  MAX_CUSTOM_EXERCISE_NOTE_LENGTH,
  MAX_CUSTOM_MEAL_FOOD_LENGTH,
  MAX_CUSTOM_MEAL_TITLE_LENGTH,
  MAX_MEAL_CARBS_G,
  MAX_MEAL_FATS_G,
  MAX_MEAL_KCAL,
  MAX_MEAL_PROTEIN_G,
  MEAL_SLOTS,
  MEAL_TAGS,
  VALID_DAYS_OF_WEEK
} from './catalog';
import type {
  AdminDatabaseSummary,
  AdminReportExportEntry,
  AdminReportType,
  AdminUserSummary,
  CatalogMonth,
  CustomExercise,
  CustomExerciseInput,
  CustomMeal,
  CustomMealInput,
  DayOfWeek,
  ExerciseEquipment
} from './catalog';
import {
  ADMIN_TEXT,
  APP_TEXT,
  DASHBOARD_TEXT,
  localizeCategory,
  localizeCustomExercise,
  localizeCustomMeal,
  localizeDay,
  localizeEquipment,
  localizeMealTag
} from './i18n';
import type { Lang } from './i18n';
import { PeptideProtocolEditor } from './PeptideProtocolEditor';
import { REWARD_BADGE_META, type ExerciseCategory, type MealId, type MealTag } from './plan-data';

type AdminSubTab = 'users' | 'exercises' | 'meals' | 'protocols';

type ExerciseFormState = {
  category: ExerciseCategory;
  equipment: ExerciseEquipment;
  nameEn: string;
  nameEs: string;
  noteEn: string;
  noteEs: string;
  isActive: boolean;
};

type MealFormState = {
  month: string;
  dayOfWeek: string;
  mealSlot: MealId;
  titleEn: string;
  titleEs: string;
  foodEn: string;
  foodEs: string;
  p: string;
  c: string;
  f: string;
  kcal: string;
  tags: MealTag[];
  isCheat: boolean;
  isActive: boolean;
};

export type AdminPanelProps = {
  lang: Lang;
  onCatalogChanged: () => Promise<void> | void;
  onSessionExpired: () => void;
};

function emptyExerciseForm(): ExerciseFormState {
  return {
    category: 'chest',
    equipment: 'Free Weights',
    nameEn: '',
    nameEs: '',
    noteEn: '',
    noteEs: '',
    isActive: true
  };
}

function emptyMealForm(): MealFormState {
  return {
    month: '',
    dayOfWeek: '',
    mealSlot: 'm1',
    titleEn: '',
    titleEs: '',
    foodEn: '',
    foodEs: '',
    p: '35',
    c: '40',
    f: '12',
    kcal: String(Math.round(4 * 35 + 4 * 40 + 9 * 12)),
    tags: ['high-protein'],
    isCheat: false,
    isActive: true
  };
}

function computeAutoKcal(pRaw: string, cRaw: string, fRaw: string): string {
  const p = Number(pRaw);
  const c = Number(cRaw);
  const f = Number(fRaw);
  const safeP = Number.isFinite(p) && p >= 0 ? p : 0;
  const safeC = Number.isFinite(c) && c >= 0 ? c : 0;
  const safeF = Number.isFinite(f) && f >= 0 ? f : 0;
  return String(Math.round(4 * safeP + 4 * safeC + 9 * safeF));
}

function formatDateDisplay(iso: string | null, lang: Lang): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString(lang === 'es' ? 'es-419' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function formatDateTimeDisplay(iso: string, lang: Lang): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(lang === 'es' ? 'es-419' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatMetric(value: number | null, suffix = ''): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return `${value}${suffix}`;
}

function reportIcon(reportType: AdminReportType): ReactNode {
  switch (reportType) {
    case 'full-database':
      return <Database size={17} className="text-emerald-400 shrink-0" />;
    case 'users-directory':
      return <Users size={17} className="text-blue-400 shrink-0" />;
    case 'workouts-adherence':
      return <Dumbbell size={17} className="text-purple-400 shrink-0" />;
    case 'nutrition-protein':
      return <Utensils size={17} className="text-rose-400 shrink-0" />;
    case 'body-analytics':
      return <Scale size={17} className="text-cyan-400 shrink-0" />;
    case 'activity-rewards':
      return <Award size={17} className="text-amber-400 shrink-0" />;
    case 'catalog':
      return <BookOpen size={17} className="text-indigo-400 shrink-0" />;
  }
}

function mealTagPillClass(tag: MealTag, active: boolean): string {
  if (!active) {
    return 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-200';
  }
  switch (tag) {
    case 'signature':
      return 'border-blue-500/50 bg-blue-500/20 text-blue-200';
    case 'high-protein':
      return 'border-rose-500/50 bg-rose-500/20 text-rose-200';
    case 'poultry':
      return 'border-amber-500/50 bg-amber-500/20 text-amber-200';
    case 'beef':
      return 'border-red-500/50 bg-red-500/20 text-red-200';
    case 'seafood':
      return 'border-cyan-500/50 bg-cyan-500/20 text-cyan-200';
    case 'dairy-eggs':
      return 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200';
    case 'plant-forward':
      return 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200';
    case 'quick':
      return 'border-violet-500/50 bg-violet-500/20 text-violet-200';
    case 'cheat':
      return 'border-orange-500/50 bg-orange-500/20 text-orange-200';
  }
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body?.error === 'string' && body.error.trim().length > 0) {
      return body.error;
    }
  } catch {
    // Ignore non-JSON error responses.
  }
  return fallback;
}

export function AdminPanel({ lang, onCatalogChanged, onSessionExpired }: AdminPanelProps) {
  const t = ADMIN_TEXT[lang];
  const appText = APP_TEXT[lang];
  const dashText = DASHBOARD_TEXT[lang];

  const [subTab, setSubTab] = useState<AdminSubTab>('users');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [exercises, setExercises] = useState<CustomExercise[]>([]);
  const [meals, setMeals] = useState<CustomMeal[]>([]);
  const [dbSummary, setDbSummary] = useState<AdminDatabaseSummary | null>(null);
  const [recentExports, setRecentExports] = useState<AdminReportExportEntry[]>([]);
  const [userSearch, setUserSearch] = useState('');

  // Excel report download states
  const [reportLang, setReportLang] = useState<Lang>(lang);
  const [downloadingReportType, setDownloadingReportType] = useState<AdminReportType | null>(null);
  const [reportNotice, setReportNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  // Exercises manager states
  const [exerciseForm, setExerciseForm] = useState<ExerciseFormState>(emptyExerciseForm);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [exerciseFormError, setExerciseFormError] = useState<string | null>(null);
  const [exerciseSaving, setExerciseSaving] = useState(false);
  const [exerciseActionBusyId, setExerciseActionBusyId] = useState<string | null>(null);
  const [confirmDeleteExerciseId, setConfirmDeleteExerciseId] = useState<string | null>(null);
  const [exerciseNotice, setExerciseNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  // Meals manager states
  const [mealForm, setMealForm] = useState<MealFormState>(emptyMealForm);
  const [kcalManual, setKcalManual] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [mealFormError, setMealFormError] = useState<string | null>(null);
  const [mealSaving, setMealSaving] = useState(false);
  const [mealActionBusyId, setMealActionBusyId] = useState<string | null>(null);
  const [confirmDeleteMealId, setConfirmDeleteMealId] = useState<string | null>(null);
  const [mealNotice, setMealNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;
  const handleProtocolSessionExpired = useCallback(() => onSessionExpiredRef.current(), []);

  const loadAllAdminData = useCallback(async (options?: { silent?: boolean; signal?: AbortSignal }) => {
    const isSilent = options?.silent ?? false;
    if (isSilent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setLoadError(null);

    try {
      const fetchOpts: RequestInit = {
        credentials: 'same-origin',
        signal: options?.signal
      };
      const [usersRes, exercisesRes, mealsRes, dbSummaryRes] = await Promise.all([
        fetch('/api/admin/users', fetchOpts),
        fetch('/api/admin/exercises', fetchOpts),
        fetch('/api/admin/meals', fetchOpts),
        fetch('/api/admin/database/summary', fetchOpts)
      ]);

      if (options?.signal?.aborted) return;

      if ([usersRes, exercisesRes, mealsRes, dbSummaryRes].some(res => res.status === 401)) {
        onSessionExpiredRef.current();
        return;
      }

      if (!usersRes.ok || !exercisesRes.ok || !mealsRes.ok || !dbSummaryRes.ok) {
        throw new Error('Failed to load admin workspace');
      }

      const [usersData, exercisesData, mealsData, summaryPayload] = (await Promise.all([
        usersRes.json(),
        exercisesRes.json(),
        mealsRes.json(),
        dbSummaryRes.json()
      ])) as [
        { users: AdminUserSummary[] },
        { exercises: CustomExercise[] },
        { meals: CustomMeal[] },
        { summary: AdminDatabaseSummary; recentExports: AdminReportExportEntry[] }
      ];

      if (options?.signal?.aborted) return;

      setUsers(Array.isArray(usersData.users) ? usersData.users : []);
      setExercises(Array.isArray(exercisesData.exercises) ? exercisesData.exercises : []);
      setMeals(Array.isArray(mealsData.meals) ? mealsData.meals : []);
      setDbSummary(summaryPayload.summary ?? null);
      setRecentExports(Array.isArray(summaryPayload.recentExports) ? summaryPayload.recentExports : []);
    } catch (error) {
      if (options?.signal?.aborted) return;
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setLoadError(ADMIN_TEXT[lang].loadError);
    } finally {
      if (!options?.signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [lang]);

  useEffect(() => {
    const controller = new AbortController();
    void loadAllAdminData({ signal: controller.signal });
    return () => controller.abort();
  }, [loadAllAdminData]);

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    if (!query) return users;
    return users.filter(user =>
      [user.name, user.email, ...user.providers, user.preferredLang]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [users, userSearch]);

  const activeCustomExerciseCount = useMemo(
    () => exercises.filter(ex => ex.isActive).length,
    [exercises]
  );
  const activeCustomMealCount = useMemo(
    () => meals.filter(meal => meal.isActive).length,
    [meals]
  );
  const rowEstimateByReport = useMemo(() => {
    const map = new Map<AdminReportType, number>();
    for (const item of dbSummary?.availableReports ?? []) {
      map.set(item.id, item.rowEstimate);
    }
    return map;
  }, [dbSummary]);

  async function refreshDatabaseSummary() {
    try {
      const response = await fetch('/api/admin/database/summary', {
        credentials: 'same-origin'
      });
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) return;
      const payload = (await response.json()) as {
        summary?: AdminDatabaseSummary;
        recentExports?: AdminReportExportEntry[];
      };
      if (payload.summary) setDbSummary(payload.summary);
      if (Array.isArray(payload.recentExports)) setRecentExports(payload.recentExports);
    } catch {
      // Summary refresh is best-effort after download.
    }
  }

  async function handleDownloadReport(reportType: AdminReportType) {
    if (downloadingReportType !== null) return;
    setDownloadingReportType(reportType);
    setReportNotice(null);

    try {
      const response = await fetch(
        `/api/admin/reports/excel?type=${encodeURIComponent(reportType)}&lang=${reportLang}`,
        { credentials: 'same-origin' }
      );
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) {
        const message = await readErrorMessage(response, t.actionErrorFallback);
        setReportNotice({ kind: 'error', message });
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition');
      const match = disposition?.match(/filename="([^"]+)"/i);
      const todayIso = new Date().toISOString().slice(0, 10);
      const filename =
        match?.[1] || `muscle-house-report-${reportType}-${reportLang}-${todayIso}.xlsx`;

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      await refreshDatabaseSummary();
      setReportNotice({
        kind: 'success',
        message: t.reportSuccessMsg(t.reports[reportType].title, reportLang)
      });
    } catch {
      setReportNotice({ kind: 'error', message: t.actionErrorFallback });
    } finally {
      setDownloadingReportType(null);
    }
  }

  function startEditExercise(ex: CustomExercise) {
    setEditingExerciseId(ex.id);
    setExerciseForm({
      category: ex.category,
      equipment: ex.equipment,
      nameEn: ex.nameEn,
      nameEs: ex.nameEs,
      noteEn: ex.noteEn,
      noteEs: ex.noteEs,
      isActive: ex.isActive
    });
    setExerciseFormError(null);
    setExerciseNotice(null);
  }

  function resetExerciseForm() {
    setEditingExerciseId(null);
    setExerciseForm(emptyExerciseForm());
    setExerciseFormError(null);
  }

  async function handleExerciseSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setExerciseFormError(null);
    setExerciseNotice(null);

    const nameEn = exerciseForm.nameEn.trim();
    const nameEs = exerciseForm.nameEs.trim();
    const noteEn = exerciseForm.noteEn.trim();
    const noteEs = exerciseForm.noteEs.trim();

    if (!nameEn) {
      setExerciseFormError(t.exerciseValidation.nameEnRequired);
      return;
    }
    if (nameEn.includes('|') || nameEs.includes('|')) {
      setExerciseFormError(t.exerciseValidation.nameNoPipe);
      return;
    }
    if (nameEn.length > MAX_CUSTOM_EXERCISE_NAME_LENGTH || nameEs.length > MAX_CUSTOM_EXERCISE_NAME_LENGTH) {
      setExerciseFormError(t.exerciseValidation.nameTooLong(MAX_CUSTOM_EXERCISE_NAME_LENGTH));
      return;
    }
    if (noteEn.length > MAX_CUSTOM_EXERCISE_NOTE_LENGTH || noteEs.length > MAX_CUSTOM_EXERCISE_NOTE_LENGTH) {
      setExerciseFormError(t.exerciseValidation.noteTooLong(MAX_CUSTOM_EXERCISE_NOTE_LENGTH));
      return;
    }

    const payload: CustomExerciseInput = {
      category: exerciseForm.category,
      equipment: exerciseForm.equipment,
      nameEn,
      nameEs,
      noteEn,
      noteEs,
      isActive: exerciseForm.isActive
    };

    setExerciseSaving(true);
    try {
      const url = editingExerciseId
        ? `/api/admin/exercises/${encodeURIComponent(editingExerciseId)}`
        : '/api/admin/exercises';
      const response = await fetch(url, {
        method: editingExerciseId ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) {
        const message = await readErrorMessage(response, t.actionErrorFallback);
        setExerciseFormError(message);
        return;
      }

      const wasEditing = editingExerciseId !== null;
      resetExerciseForm();
      await loadAllAdminData({ silent: true });
      await onCatalogChanged();
      setExerciseNotice({
        kind: 'success',
        message: wasEditing ? t.exerciseUpdatedMsg : t.exerciseCreatedMsg
      });
    } catch {
      setExerciseFormError(t.actionErrorFallback);
    } finally {
      setExerciseSaving(false);
    }
  }

  async function handleToggleExerciseActive(ex: CustomExercise) {
    if (exerciseActionBusyId) return;
    setExerciseActionBusyId(ex.id);
    setExerciseNotice(null);
    try {
      const response = await fetch(`/api/admin/exercises/${encodeURIComponent(ex.id)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !ex.isActive })
      });
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) {
        const message = await readErrorMessage(response, t.actionErrorFallback);
        setExerciseNotice({ kind: 'error', message });
        return;
      }
      await loadAllAdminData({ silent: true });
      await onCatalogChanged();
      setExerciseNotice({ kind: 'success', message: t.exerciseUpdatedMsg });
    } catch {
      setExerciseNotice({ kind: 'error', message: t.actionErrorFallback });
    } finally {
      setExerciseActionBusyId(null);
    }
  }

  async function handleDeleteExercise(id: string) {
    if (exerciseActionBusyId) return;
    setExerciseActionBusyId(id);
    setExerciseNotice(null);
    try {
      const response = await fetch(`/api/admin/exercises/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin'
      });
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) {
        const message = await readErrorMessage(response, t.actionErrorFallback);
        setExerciseNotice({ kind: 'error', message });
        return;
      }
      if (editingExerciseId === id) {
        resetExerciseForm();
      }
      setConfirmDeleteExerciseId(null);
      await loadAllAdminData({ silent: true });
      await onCatalogChanged();
      setExerciseNotice({ kind: 'success', message: t.exerciseDeletedMsg });
    } catch {
      setExerciseNotice({ kind: 'error', message: t.actionErrorFallback });
    } finally {
      setExerciseActionBusyId(null);
    }
  }

  function updateMealMacroField(field: 'p' | 'c' | 'f', value: string) {
    setMealFormError(null);
    setMealForm(prev => {
      const next = { ...prev, [field]: value };
      if (!kcalManual) {
        next.kcal = computeAutoKcal(next.p, next.c, next.f);
      }
      return next;
    });
  }

  function toggleMealTag(tag: MealTag) {
    setMealForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter(item => item !== tag) : [...prev.tags, tag]
    }));
  }

  function startEditMeal(meal: CustomMeal) {
    setEditingMealId(meal.id);
    setMealForm({
      month: meal.month === null ? '' : String(meal.month),
      dayOfWeek: meal.dayOfWeek ?? '',
      mealSlot: meal.mealSlot,
      titleEn: meal.titleEn,
      titleEs: meal.titleEs,
      foodEn: meal.foodEn,
      foodEs: meal.foodEs,
      p: String(meal.p),
      c: String(meal.c),
      f: String(meal.f),
      kcal: String(meal.kcal),
      tags: [...meal.tags],
      isCheat: meal.isCheat,
      isActive: meal.isActive
    });
    const autoKcal = Math.round(4 * meal.p + 4 * meal.c + 9 * meal.f);
    setKcalManual(meal.kcal !== autoKcal);
    setMealFormError(null);
    setMealNotice(null);
  }

  function resetMealForm() {
    setEditingMealId(null);
    setMealForm(emptyMealForm());
    setKcalManual(false);
    setMealFormError(null);
  }

  async function handleMealSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMealFormError(null);
    setMealNotice(null);

    const titleEn = mealForm.titleEn.trim();
    const titleEs = mealForm.titleEs.trim();
    const foodEn = mealForm.foodEn.trim();
    const foodEs = mealForm.foodEs.trim();

    if (!titleEn) {
      setMealFormError(t.mealValidation.titleEnRequired);
      return;
    }
    if (titleEn.length > MAX_CUSTOM_MEAL_TITLE_LENGTH || titleEs.length > MAX_CUSTOM_MEAL_TITLE_LENGTH) {
      setMealFormError(t.mealValidation.titleTooLong(MAX_CUSTOM_MEAL_TITLE_LENGTH));
      return;
    }
    if (!foodEn) {
      setMealFormError(t.mealValidation.foodEnRequired);
      return;
    }
    if (foodEn.length > MAX_CUSTOM_MEAL_FOOD_LENGTH || foodEs.length > MAX_CUSTOM_MEAL_FOOD_LENGTH) {
      setMealFormError(t.mealValidation.foodTooLong(MAX_CUSTOM_MEAL_FOOD_LENGTH));
      return;
    }

    const pNum = Number(mealForm.p);
    if (mealForm.p.trim() === '' || !Number.isFinite(pNum) || pNum < 0 || pNum > MAX_MEAL_PROTEIN_G) {
      setMealFormError(t.mealValidation.macroRange(t.mealFields.protein, MAX_MEAL_PROTEIN_G));
      return;
    }
    const cNum = Number(mealForm.c);
    if (mealForm.c.trim() === '' || !Number.isFinite(cNum) || cNum < 0 || cNum > MAX_MEAL_CARBS_G) {
      setMealFormError(t.mealValidation.macroRange(t.mealFields.carbs, MAX_MEAL_CARBS_G));
      return;
    }
    const fNum = Number(mealForm.f);
    if (mealForm.f.trim() === '' || !Number.isFinite(fNum) || fNum < 0 || fNum > MAX_MEAL_FATS_G) {
      setMealFormError(t.mealValidation.macroRange(t.mealFields.fats, MAX_MEAL_FATS_G));
      return;
    }
    const kcalNum = Number(mealForm.kcal);
    if (mealForm.kcal.trim() === '' || !Number.isFinite(kcalNum) || kcalNum < 0 || kcalNum > MAX_MEAL_KCAL) {
      setMealFormError(t.mealValidation.macroRange(t.mealFields.kcal, MAX_MEAL_KCAL));
      return;
    }

    const monthVal: CatalogMonth | null =
      mealForm.month === '' ? null : (Number(mealForm.month) as CatalogMonth);
    const dayVal: DayOfWeek | null =
      mealForm.dayOfWeek === '' ? null : (mealForm.dayOfWeek as DayOfWeek);

    const payload: CustomMealInput = {
      month: monthVal,
      dayOfWeek: dayVal,
      mealSlot: mealForm.mealSlot,
      titleEn,
      titleEs,
      foodEn,
      foodEs,
      p: Math.round(pNum * 10) / 10,
      c: Math.round(cNum * 10) / 10,
      f: Math.round(fNum * 10) / 10,
      kcal: Math.round(kcalNum),
      tags: mealForm.tags,
      isCheat: mealForm.isCheat,
      isActive: mealForm.isActive
    };

    setMealSaving(true);
    try {
      const url = editingMealId
        ? `/api/admin/meals/${encodeURIComponent(editingMealId)}`
        : '/api/admin/meals';
      const response = await fetch(url, {
        method: editingMealId ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) {
        const message = await readErrorMessage(response, t.actionErrorFallback);
        setMealFormError(message);
        return;
      }

      const wasEditing = editingMealId !== null;
      resetMealForm();
      await loadAllAdminData({ silent: true });
      await onCatalogChanged();
      setMealNotice({
        kind: 'success',
        message: wasEditing ? t.mealUpdatedMsg : t.mealCreatedMsg
      });
    } catch {
      setMealFormError(t.actionErrorFallback);
    } finally {
      setMealSaving(false);
    }
  }

  async function handleToggleMealActive(meal: CustomMeal) {
    if (mealActionBusyId) return;
    setMealActionBusyId(meal.id);
    setMealNotice(null);
    try {
      const response = await fetch(`/api/admin/meals/${encodeURIComponent(meal.id)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !meal.isActive })
      });
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) {
        const message = await readErrorMessage(response, t.actionErrorFallback);
        setMealNotice({ kind: 'error', message });
        return;
      }
      await loadAllAdminData({ silent: true });
      await onCatalogChanged();
      setMealNotice({ kind: 'success', message: t.mealUpdatedMsg });
    } catch {
      setMealNotice({ kind: 'error', message: t.actionErrorFallback });
    } finally {
      setMealActionBusyId(null);
    }
  }

  async function handleDeleteMeal(id: string) {
    if (mealActionBusyId) return;
    setMealActionBusyId(id);
    setMealNotice(null);
    try {
      const response = await fetch(`/api/admin/meals/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin'
      });
      if (response.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!response.ok) {
        const message = await readErrorMessage(response, t.actionErrorFallback);
        setMealNotice({ kind: 'error', message });
        return;
      }
      if (editingMealId === id) {
        resetMealForm();
      }
      setConfirmDeleteMealId(null);
      await loadAllAdminData({ silent: true });
      await onCatalogChanged();
      setMealNotice({ kind: 'success', message: t.mealDeletedMsg });
    } catch {
      setMealNotice({ kind: 'error', message: t.actionErrorFallback });
    } finally {
      setMealActionBusyId(null);
    }
  }

  if (loading) {
    return (
      <section className="rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center">
        <RefreshCw size={24} className="mx-auto mb-3 animate-spin text-blue-400" />
        <p className="text-sm font-bold text-slate-300">{t.loadingAdmin}</p>
      </section>
    );
  }

  if (loadError) {
    return (
      <section
        role="alert"
        className="rounded-3xl border border-rose-500/40 bg-slate-900 p-6 text-center space-y-4"
      >
        <AlertCircle size={26} className="mx-auto text-rose-400" />
        <p className="text-sm font-medium text-rose-200">{loadError}</p>
        <button
          type="button"
          onClick={() => void loadAllAdminData()}
          className="rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-bold text-white"
        >
          {t.retryLoad}
        </button>
      </section>
    );
  }

  const totals = dbSummary?.totals;
  const totalUsersCount = totals?.users ?? users.length;
  const usersWithProgressCount =
    totals?.usersWithProgress ?? users.filter(u => u.progressRevision > 0).length;
  const totalWorkoutsLogged =
    totals?.totalCompletedWorkouts ??
    users.reduce((sum, u) => sum + u.completedWorkoutsCount, 0);
  const totalCompletedSets =
    totals?.totalCompletedSets ?? users.reduce((sum, u) => sum + u.completedSetsCount, 0);
  const totalMealsLogged =
    totals?.totalMealsLogged ?? users.reduce((sum, u) => sum + u.loggedMealsCount, 0);
  const totalWeightEntries = totals?.totalWeightEntries ?? 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/35 p-5 sm:p-6 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <ShieldCheck size={13} />
              <span>{t.panelBadge}</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">{t.panelTitle}</h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{t.panelSubtitle}</p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadAllAdminData({ silent: true })}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-bold text-slate-200 hover:border-blue-500 hover:text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? t.refreshing : t.refreshAll}</span>
          </button>
        </div>

        {/* Sub-Tabs Navigation */}
        <div
          role="group"
          aria-label={t.subTabsAria}
          className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 rounded-2xl border border-slate-800 bg-slate-950/90 p-1.5"
        >
          {(
            [
              { id: 'users', icon: <Database size={16} />, label: t.subTabs.users },
              { id: 'exercises', icon: <Dumbbell size={16} />, label: t.subTabs.exercises },
              { id: 'meals', icon: <Utensils size={16} />, label: t.subTabs.meals },
              { id: 'protocols', icon: <BookOpen size={16} />, label: lang === 'es' ? 'Protocolos' : 'Protocols' }
            ] as const
          ).map(item => (
            <button
              key={item.id}
              type="button"
              aria-pressed={subTab === item.id}
              onClick={() => setSubTab(item.id)}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all ${
                subTab === item.id
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      {subTab === 'protocols' && <PeptideProtocolEditor lang={lang} onSessionExpired={handleProtocolSessionExpired} />}

      {/* =========================================================
          SUB-TAB 1: INTERNAL DATABASE, EXCEL REPORTS & USERS
         ========================================================= */}
      {subTab === 'users' && (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mb-1">
                <Database size={14} className="text-emerald-400 shrink-0" />
                <span className="truncate">{t.kpiEngine}</span>
              </div>
              <div className="text-lg sm:text-xl font-black text-white">
                {dbSummary?.engine ?? 'PostgreSQL'}
              </div>
              <span
                className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                  dbSummary?.connected !== false
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {dbSummary?.connected !== false ? t.kpiDbConnected : t.kpiDbOffline}
              </span>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mb-1">
                <Users size={14} className="text-blue-400 shrink-0" />
                <span className="truncate">{t.kpiTotalUsers}</span>
              </div>
              <div className="text-2xl font-black text-white">{totalUsersCount}</div>
              <p className="mt-1 text-[11px] font-medium text-slate-400">
                {t.kpiUsersWithProgress(usersWithProgressCount)}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mb-1">
                <Activity size={14} className="text-purple-400 shrink-0" />
                <span className="truncate">{t.kpiWorkoutsLogged}</span>
              </div>
              <div className="text-2xl font-black text-purple-300">{totalWorkoutsLogged}</div>
              <p className="mt-1 text-[11px] font-medium text-slate-400">
                {t.kpiSetsCompletedSub(totalCompletedSets)}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mb-1">
                <Utensils size={14} className="text-rose-400 shrink-0" />
                <span className="truncate">{t.kpiMealsLogged}</span>
              </div>
              <div className="text-2xl font-black text-rose-300">{totalMealsLogged}</div>
              <p className="mt-1 text-[11px] font-medium text-slate-400">
                {t.kpiWeightEntriesSub(totalWeightEntries)}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mb-1">
                <Dumbbell size={14} className="text-amber-400 shrink-0" />
                <span className="truncate">{t.kpiCustomExercises}</span>
              </div>
              <div className="text-2xl font-black text-amber-300">
                {totals?.activeCustomExercises ?? activeCustomExerciseCount}
              </div>
              <p className="mt-1 text-[11px] font-medium text-slate-400">
                {t.kpiActiveOfTotalSub(
                  totals?.activeCustomExercises ?? activeCustomExerciseCount,
                  totals?.totalCustomExercises ?? exercises.length
                )}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mb-1">
                <BookOpen size={14} className="text-indigo-400 shrink-0" />
                <span className="truncate">{t.kpiCustomMeals}</span>
              </div>
              <div className="text-2xl font-black text-indigo-300">
                {totals?.activeCustomMeals ?? activeCustomMealCount}
              </div>
              <p className="mt-1 text-[11px] font-medium text-slate-400">
                {t.kpiActiveOfTotalSub(
                  totals?.activeCustomMeals ?? activeCustomMealCount,
                  totals?.totalCustomMeals ?? meals.length
                )}
              </p>
            </div>
          </div>

          {/* Excel Reports Menu & Recent Downloads */}
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet size={20} className="text-emerald-400 shrink-0" />
                  <h3 className="text-base sm:text-lg font-black text-white">{t.reportsTitle}</h3>
                </div>
                <p className="text-xs text-slate-400">{t.reportsSubtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950 p-1">
                  <span className="pl-2 text-[11px] font-bold text-slate-400">
                    {t.reportLangLabel}:
                  </span>
                  <div role="group" aria-label={t.reportLangLabel} className="flex items-center gap-1">
                    {(['en', 'es'] as const).map(code => (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={reportLang === code}
                        onClick={() => setReportLang(code)}
                        className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          reportLang === code
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.reportLangOptions[code]}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={downloadingReportType !== null}
                  onClick={() => void handleDownloadReport('full-database')}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 transition-colors disabled:opacity-50"
                >
                  <Download size={14} />
                  <span>
                    {downloadingReportType === 'full-database'
                      ? t.downloadingReportBtn
                      : t.downloadFullDbBtn}
                  </span>
                </button>
              </div>
            </div>

            {reportNotice && (
              <div
                role={reportNotice.kind === 'error' ? 'alert' : 'status'}
                className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
                  reportNotice.kind === 'error'
                    ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                    : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                }`}
              >
                {reportNotice.message}
              </div>
            )}

            {/* 7-Report Menu Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {ADMIN_REPORT_TYPES.map(reportType => {
                const copy = t.reports[reportType];
                const estimate = rowEstimateByReport.get(reportType) ?? 0;
                const isDownloadingThis = downloadingReportType === reportType;
                return (
                  <div
                    key={reportType}
                    className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                      reportType === 'full-database'
                        ? 'border-emerald-500/35 bg-emerald-950/15'
                        : 'border-slate-800 bg-slate-950/70'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {reportIcon(reportType)}
                          <h4 className="text-sm font-black text-white leading-snug">
                            {copy.title}
                          </h4>
                        </div>
                        <span className="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                          {t.rowEstimateLabel(estimate)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{copy.description}</p>
                    </div>

                    <button
                      type="button"
                      disabled={downloadingReportType !== null}
                      onClick={() => void handleDownloadReport(reportType)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:border-emerald-500/60 hover:bg-emerald-500/15 px-3 py-2 text-xs font-bold text-slate-100 transition-colors disabled:opacity-50"
                    >
                      <Download size={13} />
                      <span>{isDownloadingThis ? t.downloadingReportBtn : t.downloadReportBtn}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Recent Report Downloads Audit Log */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {t.recentDownloadsTitle}
              </h4>
              {recentExports.length === 0 ? (
                <p className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
                  {t.noRecentDownloads}
                </p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
                  <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                    <thead className="bg-slate-950 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-3.5 py-2.5 whitespace-nowrap">{t.downloadCols.report}</th>
                        <th className="px-3.5 py-2.5 whitespace-nowrap">{t.downloadCols.lang}</th>
                        <th className="px-3.5 py-2.5 whitespace-nowrap">{t.downloadCols.rows}</th>
                        <th className="px-3.5 py-2.5 whitespace-nowrap">{t.downloadCols.admin}</th>
                        <th className="px-3.5 py-2.5 whitespace-nowrap">{t.downloadCols.downloadedAt}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {recentExports.map(entry => {
                        const reportTitle = t.reports[entry.reportType]?.title ?? entry.reportType;
                        return (
                          <tr key={entry.id} className="hover:bg-slate-900/60">
                            <td className="px-3.5 py-2.5 font-bold text-white whitespace-nowrap">
                              {reportTitle}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              <span className="rounded-md bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-300">
                                {entry.lang}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 font-mono text-slate-300 whitespace-nowrap">
                              {entry.rowCount.toLocaleString(lang === 'es' ? 'es-419' : 'en-US')}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-300 whitespace-nowrap">
                              {entry.adminName || entry.adminEmail || '—'}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-400 whitespace-nowrap">
                              {formatDateTimeDisplay(entry.createdAt, lang)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* Users Directory Table */}
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users size={20} className="text-blue-400" />
                <h3 className="text-base sm:text-lg font-black text-white">
                  {t.usersDirectoryTitle}
                </h3>
                <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[11px] font-bold text-slate-300">
                  {t.usersCountLabel(filteredUsers.length, users.length)}
                </span>
              </div>

              <div className="relative w-full sm:w-72">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  aria-label={t.usersSearchAria}
                  placeholder={t.usersSearchPlaceholder}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-9 pr-3 py-2 text-xs font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/60 p-6 text-center text-xs font-medium text-slate-400">
                {users.length === 0 ? t.noUsersYet : t.noUsersMatch}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70">
                <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                  <thead className="bg-slate-950 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.user}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.authLang}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.joined}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.weights}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.heightBmi}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.protein}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.measurements}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.workouts}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.meals}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.wellness}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.activity}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.rewards}</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">{t.userCols.lastUpdated}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredUsers.map(u => (
                      <tr key={u.id} className="hover:bg-slate-900/60 align-top">
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-bold text-white">{u.name || '—'}</div>
                          <div className="text-[11px] text-slate-400">{u.email}</div>
                          <span
                            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              u.emailVerified
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {u.emailVerified ? t.verifiedBadge : t.unverifiedBadge}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1">
                            {(u.providers.length > 0 ? u.providers : ['credential']).map(p => (
                              <span
                                key={p}
                                className="rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-slate-300"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                          <span className="mt-1 inline-block rounded-md bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-300">
                            {u.preferredLang}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap text-slate-300">
                          {formatDateDisplay(u.joinedAt, lang)}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap text-slate-200 font-medium">
                          {formatMetric(u.startingWeightKg, 'kg')} /{' '}
                          <span className="font-bold text-emerald-300">
                            {formatMetric(u.currentWeightKg, 'kg')}
                          </span>{' '}
                          / {formatMetric(u.targetWeightKg, 'kg')}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap text-slate-200">
                          <div className="flex items-center gap-1.5">
                            <span>{formatMetric(u.heightCm, ' cm')}</span>
                            <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 text-[10px] font-bold text-indigo-200">
                              {t.sexOptions[u.sex ?? 'unset']}
                            </span>
                          </div>
                          <div className="text-[11px] text-blue-300 font-bold">
                            BMI: {formatMetric(u.bmi)}
                            {u.estimatedBodyFatPct !== null ? ` · ${t.estBfShort(u.estimatedBodyFatPct)}` : ''}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-bold text-rose-300">
                            {u.dailyProteinTargetG}g{' '}
                            <span className="text-orange-300 font-semibold">· {t.kcalShort(u.dailyCalorieTarget)}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {appText.proteinGoals[u.proteinGoal].label}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap text-slate-300 font-mono text-[11px]">
                          {formatMetric(u.measurements.waist)} / {formatMetric(u.measurements.chest)} /{' '}
                          {formatMetric(u.measurements.arms)} / {formatMetric(u.measurements.thighs)}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-bold text-white">
                            {u.completedWorkoutsCount}/{u.totalWorkouts}{' '}
                            <span className="text-purple-300">({u.adherencePercent}%)</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {u.completedSetsCount} {t.setsShort} · {u.exerciseOverridesCount}{' '}
                            {t.swapsShort}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-bold text-white">{u.loggedMealsCount}</div>
                          <div className="text-[11px] text-slate-400">
                            {u.customizedMealChoicesCount} {t.customChoicesShort}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="text-cyan-300 font-bold">
                            {u.waterGlasses}/{u.hydrationTargetGlasses} {t.glassesUnit} ({u.hydrationTargetLiters.toFixed(2)}L)
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {u.fastingActive ? t.fastingLabel : t.eatingLabel} ({u.fastingHours}h)
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-bold text-slate-200">
                            {t.loginsCountLabel(u.loginCount)} ·{' '}
                            <span
                              className={
                                u.daysWithoutLogin === 0 ? 'text-emerald-300' : 'text-amber-300'
                              }
                            >
                              {t.daysWithoutLoginShort(u.daysWithoutLogin)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {t.daysWithoutInfoShort(u.daysWithoutRegisteringInfo)}
                            {u.daysAwayBeforeThisLogin !== null && u.daysAwayBeforeThisLogin >= 1
                              ? ` · ${t.daysAwayShort(u.daysAwayBeforeThisLogin)}`
                              : ''}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-bold text-amber-300">
                            {t.xpShort(u.rewardPoints)} ·{' '}
                            <span className="text-white">{dashText.levels[u.rewardLevel]}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {t.streakShort(u.currentStreak, u.bestStreak)} ·{' '}
                            {t.badgesShort(u.unlockedBadgesCount, REWARD_BADGE_META.length)}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-medium text-slate-200">
                            {u.progressUpdatedAt
                              ? formatDateTimeDisplay(u.progressUpdatedAt, lang)
                              : t.noProgressYet}
                          </div>
                          <span className="mt-1 inline-block rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                            {t.revisionBadge(u.progressRevision)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* =========================================================
          SUB-TAB 2: EXERCISES MANAGER
         ========================================================= */}
      {subTab === 'exercises' && (
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <Dumbbell size={19} className="text-blue-400" />
                  <span>{editingExerciseId ? t.editExerciseHeading : t.createExerciseHeading}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{t.exercisesSubtitle}</p>
              </div>
              {editingExerciseId && (
                <button
                  type="button"
                  onClick={resetExerciseForm}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
                >
                  <X size={14} />
                  <span>{t.cancelEditBtn}</span>
                </button>
              )}
            </div>

            {exerciseNotice && (
              <div
                role={exerciseNotice.kind === 'error' ? 'alert' : 'status'}
                className={`rounded-2xl border px-4 py-2.5 text-xs font-medium ${
                  exerciseNotice.kind === 'error'
                    ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                    : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                }`}
              >
                {exerciseNotice.message}
              </div>
            )}

            {exerciseFormError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs font-medium text-rose-200"
              >
                {exerciseFormError}
              </div>
            )}

            <form noValidate onSubmit={handleExerciseSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-ex-category"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.exerciseFields.category}
                  </label>
                  <select
                    id="admin-ex-category"
                    value={exerciseForm.category}
                    onChange={e =>
                      setExerciseForm(prev => ({
                        ...prev,
                        category: e.target.value as ExerciseCategory
                      }))
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
                  >
                    {EXERCISE_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>
                        {localizeCategory(cat, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-ex-equipment"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.exerciseFields.equipment}
                  </label>
                  <select
                    id="admin-ex-equipment"
                    value={exerciseForm.equipment}
                    onChange={e =>
                      setExerciseForm(prev => ({
                        ...prev,
                        equipment: e.target.value as ExerciseEquipment
                      }))
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
                  >
                    {EXERCISE_EQUIPMENT_OPTIONS.map(eq => (
                      <option key={eq} value={eq}>
                        {localizeEquipment(eq, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-ex-name-en"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.exerciseFields.nameEn}
                  </label>
                  <input
                    id="admin-ex-name-en"
                    type="text"
                    required
                    maxLength={MAX_CUSTOM_EXERCISE_NAME_LENGTH}
                    placeholder={t.exercisePlaceholders.nameEn}
                    value={exerciseForm.nameEn}
                    onChange={e => {
                      setExerciseFormError(null);
                      setExerciseForm(prev => ({ ...prev, nameEn: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-ex-name-es"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.exerciseFields.nameEs}
                  </label>
                  <input
                    id="admin-ex-name-es"
                    type="text"
                    maxLength={MAX_CUSTOM_EXERCISE_NAME_LENGTH}
                    placeholder={t.exercisePlaceholders.nameEs}
                    value={exerciseForm.nameEs}
                    onChange={e => {
                      setExerciseFormError(null);
                      setExerciseForm(prev => ({ ...prev, nameEs: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-ex-note-en"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.exerciseFields.noteEn}
                  </label>
                  <textarea
                    id="admin-ex-note-en"
                    rows={2}
                    maxLength={MAX_CUSTOM_EXERCISE_NOTE_LENGTH}
                    placeholder={t.exercisePlaceholders.noteEn}
                    value={exerciseForm.noteEn}
                    onChange={e => {
                      setExerciseFormError(null);
                      setExerciseForm(prev => ({ ...prev, noteEn: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-ex-note-es"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.exerciseFields.noteEs}
                  </label>
                  <textarea
                    id="admin-ex-note-es"
                    rows={2}
                    maxLength={MAX_CUSTOM_EXERCISE_NOTE_LENGTH}
                    placeholder={t.exercisePlaceholders.noteEs}
                    value={exerciseForm.noteEs}
                    onChange={e => {
                      setExerciseFormError(null);
                      setExerciseForm(prev => ({ ...prev, noteEs: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exerciseForm.isActive}
                    onChange={e =>
                      setExerciseForm(prev => ({ ...prev, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 accent-blue-600 rounded"
                  />
                  <span>{t.exerciseFields.isActive}</span>
                </label>

                <button
                  type="submit"
                  disabled={exerciseSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-colors disabled:opacity-50"
                >
                  {editingExerciseId ? <Check size={15} /> : <Plus size={15} />}
                  <span>
                    {exerciseSaving
                      ? t.savingBtn
                      : editingExerciseId
                        ? t.saveChangesBtn
                        : t.createExerciseBtn}
                  </span>
                </button>
              </div>
            </form>
          </section>

          {/* Custom Exercises List */}
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-white">{t.exercisesTitle}</h3>
              <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[11px] font-bold text-slate-300">
                {exercises.length}
              </span>
            </div>

            {exercises.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                {t.noExercises}
              </p>
            ) : (
              <div className="space-y-3">
                {exercises.map(ex => {
                  const localized = localizeCustomExercise(ex, lang);
                  const secondaryName = lang === 'es' ? ex.nameEn : ex.nameEs;
                  const isBusy = exerciseActionBusyId === ex.id;
                  const confirmingDelete = confirmDeleteExerciseId === ex.id;

                  return (
                    <div
                      key={ex.id}
                      className={`rounded-2xl border p-4 transition-colors ${
                        ex.isActive
                          ? 'border-slate-800 bg-slate-950/70'
                          : 'border-slate-800/60 bg-slate-950/30 opacity-75'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-white">{localized.name}</span>
                            <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-300">
                              {localizeCategory(ex.category, lang)}
                            </span>
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                              {localizeEquipment(ex.equipment, lang)}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                ex.isActive
                                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              {ex.isActive ? t.activeBadge : t.inactiveBadge}
                            </span>
                            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                              {t.sourceApp}
                            </span>
                          </div>
                          {secondaryName && secondaryName.trim() !== localized.name && (
                            <p className="text-[11px] font-medium text-slate-500">
                              {lang === 'es' ? 'EN:' : 'ES:'} {secondaryName}
                            </p>
                          )}
                          {localized.note && (
                            <p className="text-xs text-slate-300 leading-relaxed">{localized.note}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEditExercise(ex)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-blue-500 hover:text-white disabled:opacity-50"
                          >
                            <Pencil size={12} />
                            <span>{t.editBtn}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleExerciseActive(ex)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-500 hover:text-white disabled:opacity-50"
                          >
                            <Power size={12} />
                            <span>{ex.isActive ? t.deactivateBtn : t.activateBtn}</span>
                          </button>

                          {confirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteExercise(ex.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                              >
                                <Trash2 size={12} />
                                <span>{t.confirmDeleteBtn}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteExerciseId(null)}
                                className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
                              >
                                {t.cancelBtn}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteExerciseId(ex.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                            >
                              <Trash2 size={12} />
                              <span>{t.deleteBtn}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =========================================================
          SUB-TAB 3: MEALS MANAGER
         ========================================================= */}
      {subTab === 'meals' && (
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <Utensils size={19} className="text-emerald-400" />
                  <span>{editingMealId ? t.editMealHeading : t.createMealHeading}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{t.mealsSubtitle}</p>
              </div>
              {editingMealId && (
                <button
                  type="button"
                  onClick={resetMealForm}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
                >
                  <X size={14} />
                  <span>{t.cancelEditBtn}</span>
                </button>
              )}
            </div>

            {mealNotice && (
              <div
                role={mealNotice.kind === 'error' ? 'alert' : 'status'}
                className={`rounded-2xl border px-4 py-2.5 text-xs font-medium ${
                  mealNotice.kind === 'error'
                    ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                    : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                }`}
              >
                {mealNotice.message}
              </div>
            )}

            {mealFormError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs font-medium text-rose-200"
              >
                {mealFormError}
              </div>
            )}

            <form noValidate onSubmit={handleMealSubmit} className="space-y-4">
              {/* Scope & Slot */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="admin-meal-month"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.mealFields.month}
                  </label>
                  <select
                    id="admin-meal-month"
                    value={mealForm.month}
                    onChange={e => setMealForm(prev => ({ ...prev, month: e.target.value }))}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
                  >
                    <option value="">{t.allMonthsOption}</option>
                    {[1, 2, 3, 4, 5, 6].map(m => (
                      <option key={m} value={String(m)}>
                        {t.monthOptionLabel(m)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-meal-day"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.mealFields.dayOfWeek}
                  </label>
                  <select
                    id="admin-meal-day"
                    value={mealForm.dayOfWeek}
                    onChange={e => setMealForm(prev => ({ ...prev, dayOfWeek: e.target.value }))}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
                  >
                    <option value="">{t.allDaysOption}</option>
                    {VALID_DAYS_OF_WEEK.map(day => (
                      <option key={day} value={day}>
                        {localizeDay(day, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-meal-slot"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.mealFields.mealSlot}
                  </label>
                  <select
                    id="admin-meal-slot"
                    value={mealForm.mealSlot}
                    onChange={e =>
                      setMealForm(prev => ({ ...prev, mealSlot: e.target.value as MealId }))
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
                  >
                    {MEAL_SLOTS.map(slot => (
                      <option key={slot} value={slot}>
                        {t.mealSlotLabels[slot]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Titles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-meal-title-en"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.mealFields.titleEn}
                  </label>
                  <input
                    id="admin-meal-title-en"
                    type="text"
                    required
                    maxLength={MAX_CUSTOM_MEAL_TITLE_LENGTH}
                    placeholder={t.mealPlaceholders.titleEn}
                    value={mealForm.titleEn}
                    onChange={e => {
                      setMealFormError(null);
                      setMealForm(prev => ({ ...prev, titleEn: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-meal-title-es"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.mealFields.titleEs}
                  </label>
                  <input
                    id="admin-meal-title-es"
                    type="text"
                    maxLength={MAX_CUSTOM_MEAL_TITLE_LENGTH}
                    placeholder={t.mealPlaceholders.titleEs}
                    value={mealForm.titleEs}
                    onChange={e => {
                      setMealFormError(null);
                      setMealForm(prev => ({ ...prev, titleEs: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Dish Descriptions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-meal-food-en"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.mealFields.foodEn}
                  </label>
                  <textarea
                    id="admin-meal-food-en"
                    rows={2}
                    required
                    maxLength={MAX_CUSTOM_MEAL_FOOD_LENGTH}
                    placeholder={t.mealPlaceholders.foodEn}
                    value={mealForm.foodEn}
                    onChange={e => {
                      setMealFormError(null);
                      setMealForm(prev => ({ ...prev, foodEn: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-meal-food-es"
                    className="mb-1 block text-[11px] font-bold uppercase text-slate-400"
                  >
                    {t.mealFields.foodEs}
                  </label>
                  <textarea
                    id="admin-meal-food-es"
                    rows={2}
                    maxLength={MAX_CUSTOM_MEAL_FOOD_LENGTH}
                    placeholder={t.mealPlaceholders.foodEs}
                    value={mealForm.foodEs}
                    onChange={e => {
                      setMealFormError(null);
                      setMealForm(prev => ({ ...prev, foodEs: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Macros + Auto/Override Kcal */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label
                    htmlFor="admin-meal-p"
                    className="mb-1 block text-[11px] font-bold uppercase text-rose-300"
                  >
                    {t.mealFields.protein}
                  </label>
                  <input
                    id="admin-meal-p"
                    type="number"
                    min={0}
                    max={MAX_MEAL_PROTEIN_G}
                    step="0.5"
                    value={mealForm.p}
                    onChange={e => updateMealMacroField('p', e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-meal-c"
                    className="mb-1 block text-[11px] font-bold uppercase text-amber-300"
                  >
                    {t.mealFields.carbs}
                  </label>
                  <input
                    id="admin-meal-c"
                    type="number"
                    min={0}
                    max={MAX_MEAL_CARBS_G}
                    step="0.5"
                    value={mealForm.c}
                    onChange={e => updateMealMacroField('c', e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-meal-f"
                    className="mb-1 block text-[11px] font-bold uppercase text-yellow-300"
                  >
                    {t.mealFields.fats}
                  </label>
                  <input
                    id="admin-meal-f"
                    type="number"
                    min={0}
                    max={MAX_MEAL_FATS_G}
                    step="0.5"
                    value={mealForm.f}
                    onChange={e => updateMealMacroField('f', e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <label
                      htmlFor="admin-meal-kcal"
                      className="text-[11px] font-bold uppercase text-orange-300"
                    >
                      {t.mealFields.kcal}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setKcalManual(false);
                        setMealForm(prev => ({
                          ...prev,
                          kcal: computeAutoKcal(prev.p, prev.c, prev.f)
                        }));
                      }}
                      className="text-[10px] font-bold text-blue-400 hover:text-blue-300"
                    >
                      {t.mealFields.recalcKcal}
                    </button>
                  </div>
                  <input
                    id="admin-meal-kcal"
                    type="number"
                    min={0}
                    max={MAX_MEAL_KCAL}
                    step={1}
                    value={mealForm.kcal}
                    onChange={e => {
                      setMealFormError(null);
                      setKcalManual(true);
                      setMealForm(prev => ({ ...prev, kcal: e.target.value }));
                    }}
                    className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Tag Pills */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase text-slate-400">{t.mealFields.tags}</p>
                <div className="flex flex-wrap gap-1.5">
                  {MEAL_TAGS.map(tag => {
                    const active = mealForm.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleMealTag(tag)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${mealTagPillClass(tag, active)}`}
                      >
                        {localizeMealTag(tag, lang)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Checkboxes & Submit */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-orange-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mealForm.isCheat}
                      onChange={e =>
                        setMealForm(prev => ({ ...prev, isCheat: e.target.checked }))
                      }
                      className="h-4 w-4 accent-orange-500 rounded"
                    />
                    <span>{t.mealFields.isCheat}</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mealForm.isActive}
                      onChange={e =>
                        setMealForm(prev => ({ ...prev, isActive: e.target.checked }))
                      }
                      className="h-4 w-4 accent-blue-600 rounded"
                    />
                    <span>{t.mealFields.isActive}</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={mealSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-colors disabled:opacity-50"
                >
                  {editingMealId ? <Check size={15} /> : <Plus size={15} />}
                  <span>
                    {mealSaving ? t.savingBtn : editingMealId ? t.saveChangesBtn : t.createMealBtn}
                  </span>
                </button>
              </div>
            </form>
          </section>

          {/* Custom Meals List */}
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-white">{t.mealsTitle}</h3>
              <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[11px] font-bold text-slate-300">
                {meals.length}
              </span>
            </div>

            {meals.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                {t.noMeals}
              </p>
            ) : (
              <div className="space-y-3">
                {meals.map(meal => {
                  const localized = localizeCustomMeal(meal, lang);
                  const isBusy = mealActionBusyId === meal.id;
                  const confirmingDelete = confirmDeleteMealId === meal.id;

                  return (
                    <div
                      key={meal.id}
                      className={`rounded-2xl border p-4 transition-colors ${
                        meal.isActive
                          ? 'border-slate-800 bg-slate-950/70'
                          : 'border-slate-800/60 bg-slate-950/30 opacity-75'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-2 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-white">{localized.title}</span>
                            <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-300">
                              {t.mealSlotLabels[meal.mealSlot]}
                            </span>
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                              {meal.month === null
                                ? t.allMonthsOption
                                : t.monthOptionLabel(meal.month)}
                            </span>
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                              {meal.dayOfWeek === null
                                ? t.allDaysOption
                                : localizeDay(meal.dayOfWeek, lang)}
                            </span>
                            {meal.isCheat && (
                              <span className="rounded-full border border-orange-500/40 bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                                {t.cheatBadge}
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                meal.isActive
                                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}
                            >
                              {meal.isActive ? t.activeBadge : t.inactiveBadge}
                            </span>
                            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                              {t.sourceApp}
                            </span>
                          </div>

                          <p className="text-xs text-slate-200 leading-relaxed">{localized.food}</p>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                            <span className="rounded-md bg-slate-900 border border-slate-800 px-2 py-0.5 text-white">
                              {meal.kcal} kcal
                            </span>
                            <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-rose-300">
                              {appText.mealMacroP}: {meal.p}g
                            </span>
                            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-amber-300">
                              {appText.mealMacroC}: {meal.c}g
                            </span>
                            <span className="rounded-md bg-yellow-500/15 px-2 py-0.5 text-yellow-300">
                              {appText.mealMacroF}: {meal.f}g
                            </span>
                            {meal.tags.map(tag => (
                              <span
                                key={tag}
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${mealTagPillClass(tag, true)}`}
                              >
                                {localizeMealTag(tag, lang)}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEditMeal(meal)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-blue-500 hover:text-white disabled:opacity-50"
                          >
                            <Pencil size={12} />
                            <span>{t.editBtn}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleMealActive(meal)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-500 hover:text-white disabled:opacity-50"
                          >
                            <Power size={12} />
                            <span>{meal.isActive ? t.deactivateBtn : t.activateBtn}</span>
                          </button>

                          {confirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteMeal(meal.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                              >
                                <Trash2 size={12} />
                                <span>{t.confirmDeleteBtn}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteMealId(null)}
                                className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
                              >
                                {t.cancelBtn}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteMealId(meal.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                            >
                              <Trash2 size={12} />
                              <span>{t.deleteBtn}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default AdminPanel;
