import type { ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CalendarClock,
  Check,
  CheckCircle,
  Clock,
  Droplets,
  Dumbbell,
  Flame,
  Gift,
  HeartPulse,
  Lock,
  LogIn,
  Play,
  RefreshCw,
  Ruler,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  Trophy,
  Utensils,
  Zap
} from 'lucide-react';
import type { UserActivitySummary } from './catalog';
import {
  DASHBOARD_TEXT,
  localizeDay,
  localizeSplitType,
  type Lang
} from './i18n';
import {
  REWARD_BADGE_META,
  TOTAL_WORKOUTS,
  getRewardLevel,
  type BmiAnalysisResult,
  type BodyProgressSummary,
  type DailyCompletionSummary,
  type DailyDietTargetsResult,
  type DailyHydrationResult,
  type DailyTaskPillarId
} from './plan-data';
import {
  emptyWellness,
  type Progress,
  type RewardBadgeId
} from './progress';

export type DashboardTabTarget = 'today' | 'gymwp' | 'nutrition' | 'analytics';

export type DashboardPageProps = {
  lang: Lang;
  userName: string;
  userEmail: string;
  selectedWeek: number;
  selectedDayName: string;
  splitType: string;
  progress: Progress;
  completion: DailyCompletionSummary;
  activity: UserActivitySummary | null;
  activityLoading: boolean;
  activityError: boolean;
  onRetryActivity: () => void;
  dailyProteinTargetG: number;
  consumedProteinG: number;
  proteinReferenceWeightKg: number | null;
  currentWeightKg: number | null;
  targetWeightKg: number | null;
  toTargetKg: number | null;
  currentBmi: string | null;
  bmiAnalysis: BmiAnalysisResult;
  bodyProgress: BodyProgressSummary;
  hydrationTarget: DailyHydrationResult;
  dietTargets: DailyDietTargetsResult;
  needsProfileSetup: boolean;
  todayDate: string;
  lastClaimCelebration: {
    pointsEarned: number;
    newlyUnlockedBadges: RewardBadgeId[];
  } | null;
  onClaimDailyReward: () => void;
  onNavigateTab: (tab: DashboardTabTarget) => void;
  peptideSchedule?: ReactNode;
};

function formatDateTime(iso: string | null, lang: Lang): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString(lang === 'es' ? 'es-419' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function pillarMeta(id: DailyTaskPillarId): {
  tab: DashboardTabTarget;
  icon: ReactNode;
  accentBar: string;
  accentBadge: string;
} {
  switch (id) {
    case 'hydration':
      return {
        tab: 'today',
        icon: <Droplets size={18} className="text-cyan-400" />,
        accentBar: 'bg-cyan-400',
        accentBadge: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
      };
    case 'habits':
      return {
        tab: 'today',
        icon: <CheckCircle size={18} className="text-emerald-400" />,
        accentBar: 'bg-emerald-400',
        accentBadge: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      };
    case 'meals':
      return {
        tab: 'nutrition',
        icon: <Utensils size={18} className="text-rose-400" />,
        accentBar: 'bg-rose-400',
        accentBadge: 'border-rose-500/30 bg-rose-500/10 text-rose-300'
      };
    case 'workout':
      return {
        tab: 'gymwp',
        icon: <Dumbbell size={18} className="text-blue-400" />,
        accentBar: 'bg-blue-400',
        accentBadge: 'border-blue-500/30 bg-blue-500/10 text-blue-300'
      };
  }
}

function badgeIcon(id: RewardBadgeId, unlocked: boolean): ReactNode {
  if (!unlocked) {
    return <Lock size={17} className="text-slate-500 shrink-0" />;
  }
  switch (id) {
    case 'first-day-complete':
      return <Sparkles size={17} className="text-amber-300 shrink-0" />;
    case 'hydration-hero':
      return <Droplets size={17} className="text-cyan-300 shrink-0" />;
    case 'habit-master':
      return <HeartPulse size={17} className="text-emerald-300 shrink-0" />;
    case 'macro-pro':
      return <Utensils size={17} className="text-rose-300 shrink-0" />;
    case 'iron-finisher':
      return <Dumbbell size={17} className="text-blue-300 shrink-0" />;
    case 'streak-3':
      return <Flame size={17} className="text-orange-300 shrink-0" />;
    case 'streak-7':
      return <Zap size={17} className="text-yellow-300 shrink-0" />;
    case 'points-500':
      return <Trophy size={17} className="text-amber-300 shrink-0" />;
  }
}

export function DashboardPage({
  lang,
  userName,
  userEmail,
  selectedWeek,
  selectedDayName,
  splitType,
  progress,
  completion,
  activity,
  activityLoading,
  activityError,
  onRetryActivity,
  dailyProteinTargetG,
  consumedProteinG,
  proteinReferenceWeightKg,
  currentWeightKg,
  targetWeightKg,
  toTargetKg,
  currentBmi,
  bmiAnalysis,
  bodyProgress,
  hydrationTarget,
  dietTargets,
  needsProfileSetup,
  todayDate,
  lastClaimCelebration,
  onClaimDailyReward,
  onNavigateTab,
  peptideSchedule
}: DashboardPageProps) {
  const t = DASHBOARD_TEXT[lang];
  const month = Math.ceil(selectedWeek / 4);
  const localizedSplitType = localizeSplitType(splitType, lang);
  const localizedDayName = localizeDay(selectedDayName, lang);

  const activeWellness =
    progress.wellness.date === '' || progress.wellness.date === todayDate
      ? progress.wellness
      : emptyWellness(todayDate);
  const waterGlasses = activeWellness.waterGlasses;
  const adherencePercent = Math.round(
    (progress.completedWorkouts.length / TOTAL_WORKOUTS) * 100
  );
  const proteinPercent = Math.min(
    100,
    Math.round((consumedProteinG / Math.max(1, dailyProteinTargetG)) * 100)
  );

  const { rewards } = progress;
  const levelInfo = getRewardLevel(rewards.points);
  const unlockedBadgeSet = new Set<RewardBadgeId>(rewards.unlockedBadges);

  const formatDaysLabel = (days: number): string =>
    days === 1 ? t.daySingular : t.daysPlural(days);

  return (
    <div className="space-y-6">
      {needsProfileSetup && (
        <button
          type="button"
          onClick={() => onNavigateTab('analytics')}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-left text-xs sm:text-sm font-bold text-blue-200 hover:bg-blue-500/15 transition-colors"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Scale size={17} className="text-blue-400 shrink-0" />
            <span>{t.setupProfileBanner}</span>
          </span>
          <ArrowRight size={16} className="text-blue-300 shrink-0" />
        </button>
      )}

      {/* WELCOME HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/60 p-5 sm:p-6 shadow-xl">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
                <Sparkles size={13} />
                <span>{t.heroBadge}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-[11px] font-bold text-blue-300">
                <CalendarClock size={13} />
                <span>{t.currentPlanBadge(selectedWeek, month)}</span>
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white break-words">
              {t.welcomeTitle(userName || userEmail)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {t.welcomeSubtitle(selectedWeek, localizedSplitType)}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row md:flex-col md:shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('gymwp')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-500 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-colors whitespace-nowrap"
            >
              <Play size={16} className="fill-white" />
              <span>{t.quickStartWorkout}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('nutrition')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/90 hover:bg-slate-700 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-200 transition-colors whitespace-nowrap"
            >
              <Utensils size={15} />
              <span>{t.quickOpenNutrition}</span>
            </button>
          </div>
        </div>
      </section>

      {peptideSchedule}

      {/* WELCOME & INACTIVITY TRACKING CARDS */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* Days Without Logging In */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-md flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <LogIn size={14} className="text-blue-400 shrink-0" />
                <span>{t.loginActivityTitle}</span>
              </span>
              <h3 className="mt-1 text-sm font-bold text-slate-200">{t.daysWithoutLoginLabel}</h3>
            </div>
            {activity && activity.daysWithoutLogin === 0 && (
              <span className="shrink-0 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                {t.activeTodayBadge}
              </span>
            )}
          </div>

          {activityLoading && !activity ? (
            <p className="text-xs font-medium text-slate-400">{t.loadingActivity}</p>
          ) : activityError && !activity ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-rose-300">{t.activityUnavailable}</span>
              <button
                type="button"
                onClick={onRetryActivity}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-200 hover:text-white"
              >
                <RefreshCw size={13} />
                <span>{t.retryActivity}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-3xl font-black text-white">
                  {formatDaysLabel(activity?.daysWithoutLogin ?? 0)}
                </span>
                {activity &&
                  activity.daysAwayBeforeThisLogin !== null &&
                  activity.daysAwayBeforeThisLogin >= 1 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-200">
                      <Sparkles size={12} />
                      <span>{t.awayBeforeLoginBadge(activity.daysAwayBeforeThisLogin)}</span>
                    </span>
                  )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/90 bg-slate-950/70 px-3.5 py-2.5 text-xs">
                <span className="font-bold text-blue-300">
                  {t.totalLoginsLabel(activity?.loginCount ?? 0)}
                </span>
                <span className="text-slate-400">
                  {t.lastLoginLabel}:{' '}
                  <strong className="text-slate-200">
                    {activity?.lastLoginAt
                      ? formatDateTime(activity.lastLoginAt, lang)
                      : t.neverLoggedLabel}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Days Without Registering Info */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-md flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                <span>{t.infoTrackingTitle}</span>
              </span>
              <h3 className="mt-1 text-sm font-bold text-slate-200">{t.daysWithoutInfoLabel}</h3>
            </div>
            {activity &&
              activity.hasRegisteredInfo &&
              activity.daysWithoutRegisteringInfo === 0 && (
                <span className="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                  {t.loggedTodayBadge}
                </span>
              )}
          </div>

          {activityLoading && !activity ? (
            <p className="text-xs font-medium text-slate-400">{t.loadingActivity}</p>
          ) : activityError && !activity ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-rose-300">{t.activityUnavailable}</span>
              <button
                type="button"
                onClick={onRetryActivity}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-200 hover:text-white"
              >
                <RefreshCw size={13} />
                <span>{t.retryActivity}</span>
              </button>
            </div>
          ) : !activity || !activity.hasRegisteredInfo || activity.daysWithoutRegisteringInfo === null ? (
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-bold text-slate-300">
                {t.noDataRegisteredBadge}
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-400">{t.lastRegisteredLabel}: —</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('today')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors"
                >
                  <span>{t.startLoggingCta}</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`text-3xl font-black ${
                    activity.daysWithoutRegisteringInfo === 0
                      ? 'text-emerald-400'
                      : activity.daysWithoutRegisteringInfo >= 2
                        ? 'text-amber-300'
                        : 'text-white'
                  }`}
                >
                  {formatDaysLabel(activity.daysWithoutRegisteringInfo)}
                </span>
                {activity.daysWithoutRegisteringInfo >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                    <AlertTriangle size={12} />
                    <span>{t.inactivityWarningBadge(activity.daysWithoutRegisteringInfo)}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/90 bg-slate-950/70 px-3.5 py-2.5 text-xs">
                <span className="text-slate-400">
                  {t.lastRegisteredLabel}:{' '}
                  <strong className="text-slate-200">
                    {formatDateTime(activity.lastActivityAt, lang)}
                  </strong>
                </span>
                {activity.daysWithoutRegisteringInfo > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('today')}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 border border-amber-500/40 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/30 transition-colors"
                  >
                    <span>{t.logTodayCta}</span>
                    <ArrowRight size={12} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* DAILY COMPLETION METER & REWARD CARD */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-lg space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Target size={20} className="text-blue-400 shrink-0" />
              <span>{t.completionTitle}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.completionSubtitle(selectedWeek, localizedDayName, localizedSplitType)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl border border-blue-500/35 bg-blue-500/15 px-3 py-1.5 text-xs font-black text-blue-300">
              {t.percentCompletedLabel(completion.percent)}
            </span>
            <span className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-300">
              {t.percentLeftLabel(completion.remainingPercent)}
            </span>
          </div>
        </div>

        {/* Gradient Meter Bar */}
        <div className="space-y-2">
          <div
            role="progressbar"
            aria-label={t.completionTitle}
            aria-valuenow={completion.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-4 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-950 p-0.5"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-500"
              style={{ width: `${completion.percent}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className={completion.isComplete ? 'text-emerald-300' : 'text-slate-300'}>
              {completion.remainingPillars === 0
                ? t.allTasksDoneSummary
                : t.tasksLeftSummary(completion.remainingPillars, completion.totalPillars)}
            </span>
            <span className="text-slate-400">
              {completion.completedPillars}/{completion.totalPillars}
            </span>
          </div>
        </div>

        {/* 4 Equal Clickable Pillar Cards (25% weight each) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {completion.pillars.map(pillar => {
            const meta = pillarMeta(pillar.id);
            const fillPercent = Math.min(100, Math.round((pillar.percentContribution / 25) * 100));

            let title = '';
            let progressLabel = '';
            let remainingLabel = '';

            switch (pillar.id) {
              case 'hydration':
                title = t.pillars.hydration.title;
                progressLabel = t.pillars.hydration.progressText(pillar.completed, pillar.target);
                remainingLabel = t.pillars.hydration.remainingText(pillar.remaining, pillar.target);
                break;
              case 'habits':
                title = t.pillars.habits.title;
                progressLabel = t.pillars.habits.progressText(pillar.completed, pillar.target);
                remainingLabel = t.pillars.habits.remainingText(pillar.remaining);
                break;
              case 'meals':
                title = t.pillars.meals.title;
                progressLabel = t.pillars.meals.progressText(pillar.completed, pillar.target);
                remainingLabel = t.pillars.meals.remainingText(pillar.remaining);
                break;
              case 'workout':
                title = t.pillars.workout.title;
                progressLabel = pillar.workoutDone
                  ? t.pillars.workout.doneText
                  : t.pillars.workout.setsText(pillar.completed, pillar.target);
                remainingLabel = t.pillars.workout.remainingText(
                  Boolean(pillar.workoutDone),
                  pillar.remaining
                );
                break;
            }

            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => onNavigateTab(meta.tab)}
                className={`group flex flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
                  pillar.isComplete
                    ? 'border-emerald-500/40 bg-emerald-950/15 hover:border-emerald-400/60'
                    : 'border-slate-800 bg-slate-950/75 hover:border-slate-700 hover:bg-slate-950'
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0">{meta.icon}</span>
                    <span className="font-bold text-sm text-white truncate">{title}</span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      pillar.isComplete
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : meta.accentBadge
                    }`}
                  >
                    {pillar.isComplete ? t.pillarComplete : t.weightBadge}
                  </span>
                </div>

                <div className="space-y-2 w-full">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-black text-white">{progressLabel}</span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {Math.round(pillar.percentContribution)}/25%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pillar.isComplete ? 'bg-emerald-400' : meta.accentBar
                      }`}
                      style={{ width: `${fillPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[11px] font-medium">
                    <span className={pillar.isComplete ? 'text-emerald-300' : 'text-slate-400'}>
                      {remainingLabel}
                    </span>
                    <ArrowRight
                      size={13}
                      className="text-slate-500 group-hover:text-slate-200 transition-colors shrink-0"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Interactive Daily Reward Claim Bar */}
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            completion.alreadyClaimedToday
              ? 'border-emerald-500/40 bg-emerald-950/20'
              : completion.canClaimDailyReward
                ? 'border-amber-500/50 bg-gradient-to-r from-amber-950/30 via-slate-950 to-emerald-950/25'
                : 'border-slate-800 bg-slate-950/80'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`rounded-xl border p-2.5 shrink-0 ${
                completion.alreadyClaimedToday
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : completion.canClaimDailyReward
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {completion.alreadyClaimedToday ? (
                <Check size={18} strokeWidth={3} />
              ) : (
                <Gift size={18} />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-white">{t.dailyRewardTitle}</div>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                {completion.alreadyClaimedToday
                  ? t.rewardClaimedButton
                  : completion.canClaimDailyReward
                    ? t.claimRewardButton
                    : t.rewardLockedHint(completion.remainingPercent, completion.remainingPillars)}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!completion.canClaimDailyReward}
            onClick={onClaimDailyReward}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all shrink-0 whitespace-nowrap ${
              completion.alreadyClaimedToday
                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 cursor-default'
                : completion.canClaimDailyReward
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-lg shadow-amber-500/20'
                  : 'border border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
            }`}
          >
            {completion.alreadyClaimedToday ? <Check size={15} strokeWidth={3} /> : <Trophy size={15} />}
            <span>
              {completion.alreadyClaimedToday ? t.rewardClaimedButton : t.claimRewardButton}
            </span>
          </button>
        </div>

        {lastClaimCelebration && (
          <div
            role="status"
            className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm font-bold text-amber-200 flex items-center gap-2"
          >
            <Sparkles size={16} className="text-amber-300 shrink-0" />
            <span>
              {t.rewardCelebration(
                lastClaimCelebration.pointsEarned,
                lastClaimCelebration.newlyUnlockedBadges.length
              )}
            </span>
          </div>
        )}
      </section>

      {/* SUMMARY KPI GRID */}
      <section className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
          {t.kpiSectionTitle}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {/* 6-Month Adherence % */}
          <button
            type="button"
            onClick={() => onNavigateTab('gymwp')}
            className="rounded-3xl border border-slate-800 bg-slate-900 p-5 text-left hover:border-purple-500/40 transition-colors space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5 min-w-0">
                <Dumbbell size={15} className="text-purple-400 shrink-0" />
                <span className="truncate">{t.kpiAdherenceTitle}</span>
              </span>
              <ArrowRight size={13} className="text-slate-600 shrink-0" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-purple-300">
              {adherencePercent}%
            </div>
            <p className="text-xs text-slate-400">
              {t.kpiAdherenceSub(progress.completedWorkouts.length, TOTAL_WORKOUTS)}
            </p>
          </button>

          {/* Weight-Synced Daily Protein Progress */}
          <button
            type="button"
            onClick={() => onNavigateTab('nutrition')}
            className="rounded-3xl border border-slate-800 bg-slate-900 p-5 text-left hover:border-rose-500/40 transition-colors space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5 min-w-0">
                <Utensils size={15} className="text-rose-400 shrink-0" />
                <span className="truncate">{t.kpiProteinTitle}</span>
              </span>
              <ArrowRight size={13} className="text-slate-600 shrink-0" />
            </div>
            <div className="text-2xl font-black text-rose-300">
              {consumedProteinG}g{' '}
              <span className="text-xs font-bold text-slate-400">/ {dailyProteinTargetG}g</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-rose-500 transition-all"
                style={{ width: `${proteinPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              {t.kpiProteinSub(dailyProteinTargetG, proteinReferenceWeightKg)} · {t.kpiCaloriesTarget(dietTargets.kcal)}
            </p>
          </button>

          {/* Current Weight, Target Distance & BMI */}
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="rounded-3xl border border-slate-800 bg-slate-900 p-5 text-left hover:border-emerald-500/40 transition-colors space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5 min-w-0">
                <Scale size={15} className="text-emerald-400 shrink-0" />
                <span className="truncate">{t.kpiBodyTitle}</span>
              </span>
              <ArrowRight size={13} className="text-slate-600 shrink-0" />
            </div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-emerald-400">
                {currentWeightKg !== null ? `${currentWeightKg} kg` : '—'}
              </span>
              <span className="rounded-md bg-slate-950 border border-slate-800 px-2 py-0.5 text-[11px] font-bold text-blue-300">
                {t.kpiBmiPrefix}: {currentBmi ?? '—'}
                {bmiAnalysis.category ? ` · ${t.bmiCategories[bmiAnalysis.category]}` : ''}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span>
                {toTargetKg !== null && targetWeightKg !== null
                  ? toTargetKg < 0.05
                    ? t.kpiGoalReached
                    : t.kpiToTarget(toTargetKg)
                  : t.kpiSetBodyProfile}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300 font-semibold">
                {t.kpiSexPrefix}: {t.kpiSexLabels[progress.profile.sex ?? 'unset']}
              </span>
              {bmiAnalysis.estimatedBodyFatPct !== null && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="text-indigo-300 font-semibold">
                    {t.kpiEstBfPrefix}: {bmiAnalysis.estimatedBodyFatPct.toFixed(1)}%
                  </span>
                </>
              )}
            </div>
          </button>

          {/* Hydration & Fasting Status */}
          <button
            type="button"
            onClick={() => onNavigateTab('today')}
            className="rounded-3xl border border-slate-800 bg-slate-900 p-5 text-left hover:border-cyan-500/40 transition-colors space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5 min-w-0">
                <Clock size={15} className="text-cyan-400 shrink-0" />
                <span className="truncate">{t.kpiWellnessTitle}</span>
              </span>
              <ArrowRight size={13} className="text-slate-600 shrink-0" />
            </div>
            <div className="text-2xl font-black text-cyan-300">
              {(waterGlasses * 0.375).toFixed(2)} L{' '}
              <span className="text-xs font-bold text-slate-400">
                ({waterGlasses}/{hydrationTarget.glasses} · {hydrationTarget.targetLiters.toFixed(2)} L)
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {t.kpiFastingLine(progress.fastingActive, progress.fastingHours)}
            </p>
          </button>
        </div>
      </section>

      {/* WEIGHT & TAPE MEASUREMENTS REDUCTION PROGRESS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <TrendingDown size={15} className="text-emerald-400" />
            <span>{t.bodyProgressSectionTitle}</span>
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
          >
            {t.viewRecordCta}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Weight Goal Reduction Progress % */}
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="rounded-3xl border border-slate-800 bg-slate-900 p-5 text-left hover:border-emerald-500/40 transition-colors space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-300">
                <Scale size={16} className="text-emerald-400 shrink-0" />
                <span>{t.weightProgressCardTitle}</span>
              </span>
              <span className="text-2xl font-black text-emerald-400">
                {bodyProgress.weightGoalProgressPct !== null
                  ? `${bodyProgress.weightGoalProgressPct}%`
                  : '—'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${bodyProgress.weightGoalProgressPct ?? 0}%` }}
              />
            </div>
            {bodyProgress.startWeightKg !== null &&
            bodyProgress.currentWeightKg !== null &&
            bodyProgress.targetWeightKg !== null ? (
              <div className="space-y-0.5 text-xs">
                <div className="font-bold text-slate-200">
                  {t.weightProgressSubtitle(
                    bodyProgress.startWeightKg,
                    bodyProgress.currentWeightKg,
                    bodyProgress.targetWeightKg
                  )}
                </div>
                {bodyProgress.weightChangeKg !== null && (
                  <div className="text-slate-400">
                    {t.weightChangeLine(
                      bodyProgress.weightChangeKg,
                      bodyProgress.weightReductionPct
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">{t.weightProgressEmpty}</p>
            )}
          </button>

          {/* Tape Measurements Reduction Progress % */}
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="rounded-3xl border border-slate-800 bg-slate-900 p-5 text-left hover:border-blue-500/40 transition-colors space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-300">
                <Ruler size={16} className="text-blue-400 shrink-0" />
                <span>{t.measurementsProgressCardTitle}</span>
              </span>
              <span
                className={`text-2xl font-black ${
                  bodyProgress.measurementReductionPct !== null &&
                  bodyProgress.measurementReductionPct < 0
                    ? 'text-amber-300'
                    : 'text-blue-400'
                }`}
              >
                {bodyProgress.measurementReductionPct !== null
                  ? `${bodyProgress.measurementReductionPct > 0 ? '-' : bodyProgress.measurementReductionPct < 0 ? '+' : ''}${Math.abs(bodyProgress.measurementReductionPct).toFixed(1)}%`
                  : '—'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-400 transition-all duration-500"
                style={{
                  width: `${
                    bodyProgress.measurementReductionPct !== null &&
                    bodyProgress.measurementReductionPct > 0
                      ? Math.min(100, Math.round(bodyProgress.measurementReductionPct * 5))
                      : 0
                  }%`
                }}
              />
            </div>
            {bodyProgress.measurementReductionPct !== null &&
            bodyProgress.totalCmReduced !== null ? (
              <p className="text-xs text-slate-300 font-medium">
                {t.measurementsProgressDetail(
                  bodyProgress.totalCmReduced,
                  bodyProgress.measurementEntriesCount,
                  bodyProgress.waistChangeCm
                )}
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                {t.measurementsProgressNeedMore(bodyProgress.measurementEntriesCount)}
              </p>
            )}
          </button>
        </div>
      </section>

      {/* REWARD LEVEL, STREAKS & 8 BADGES SHOWCASE */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-md space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <Award size={20} className="text-amber-400 shrink-0" />
            <span>{t.rewardsShowcaseTitle}</span>
          </h3>
          <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-200">
            {t.badgesUnlockedSummary(rewards.unlockedBadges.length, REWARD_BADGE_META.length)}
          </span>
        </div>

        {/* Level Progress + Streaks */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
                  <Trophy size={20} />
                </span>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {t.totalXpLabel}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-white">{t.levels[levelInfo.key]}</span>
                    <span className="text-sm font-black text-amber-300">
                      {rewards.points} {t.xpUnit}
                    </span>
                  </div>
                </div>
              </div>

              <span className="text-xs font-bold text-slate-300">
                {levelInfo.nextKey
                  ? t.pointsToNextLabel(levelInfo.pointsToNext, t.levels[levelInfo.nextKey])
                  : t.maxRankReached}
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-400 to-yellow-300 transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3 text-center flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                {t.currentStreakLabel}
              </span>
              <span className="mt-1 text-base sm:text-lg font-black text-orange-400">
                {t.streakDaysValue(rewards.currentStreak)}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3 text-center flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                {t.bestStreakLabel}
              </span>
              <span className="mt-1 text-base sm:text-lg font-black text-amber-300">
                {t.streakDaysValue(rewards.bestStreak)}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3 text-center flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                {t.claimedDaysLabel}
              </span>
              <span className="mt-1 text-base sm:text-lg font-black text-emerald-300">
                {rewards.claimedDates.length}
              </span>
            </div>
          </div>
        </div>

        {/* 8 Achievement Badges Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {REWARD_BADGE_META.map(badge => {
            const unlocked = unlockedBadgeSet.has(badge.id);
            const copy = t.badges[badge.id];
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                  unlocked
                    ? 'border-amber-500/40 bg-gradient-to-br from-amber-950/25 via-slate-950 to-slate-950 shadow-sm'
                    : 'border-slate-800/80 bg-slate-950/50 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border shrink-0 ${
                        unlocked
                          ? 'border-amber-500/40 bg-amber-500/15'
                          : 'border-slate-800 bg-slate-900'
                      }`}
                    >
                      {badgeIcon(badge.id, unlocked)}
                    </span>
                    <span
                      className={`text-xs font-black leading-snug ${
                        unlocked ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      {copy.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      unlocked
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {unlocked ? t.unlockedTag : t.lockedTag}
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">{copy.desc}</p>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/70 text-[10px] font-bold">
                  <span className={unlocked ? 'text-amber-300' : 'text-slate-500'}>
                    +{badge.xpBonus} {t.xpUnit}
                  </span>
                  {unlocked && <Check size={12} className="text-emerald-400" strokeWidth={3} />}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;
