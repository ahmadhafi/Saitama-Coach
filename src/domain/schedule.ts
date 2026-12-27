import { EXERCISE_CATALOG } from './exercises';
import { computeFinisherTarget, isDeloadWeek, roundHalfKm, splitFinisherSets } from './progression';
import type {
  DayLog,
  DayType,
  FinisherExerciseId,
  PrescribedDay,
  PrescribedExercise,
  PrescribedFinisher,
  PrescribedRun,
  StrengthExerciseId,
  UserProfile,
  WeekReconcileState,
} from './types';

export const PROGRAM_START_ISO = '2027-01-04'; // Monday, 4 January 2027
export const PROGRAM_WEEKS = 52;

const MS_PER_DAY = 86_400_000;

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2027, (m ?? 1) - 1, d ?? 1));
}

export function formatISODate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayLocalISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const dt = parseISODate(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatISODate(dt);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  return Math.round((parseISODate(toISO).getTime() - parseISODate(fromISO).getTime()) / MS_PER_DAY);
}

export function getMondayOfWeekISO(iso: string): string {
  const dt = parseISODate(iso);
  const wd = dt.getUTCDay(); // 0=Sun..6=Sat
  const offset = wd === 0 ? -6 : 1 - wd;
  dt.setUTCDate(dt.getUTCDate() + offset);
  return formatISODate(dt);
}

export function getDayTypeForWeekday(weekdayIndex: number): DayType {
  switch (weekdayIndex) {
    case 1:
      return 'strength_a';
    case 2:
      return 'easy_run';
    case 3:
      return 'strength_b';
    case 4:
      return 'quality_run';
    case 6:
      return 'long_run';
    default:
      return 'rest'; // 0=Sun, 5=Fri
  }
}

export function isTrainingDayType(dayType: DayType): boolean {
  return dayType !== 'rest';
}

export function getPhaseName(planWeek: number): string {
  if (planWeek <= 0) return 'Pre-Start / Baseline';
  if (planWeek <= 13) return 'Q1 Base (Jan-Mar)';
  if (planWeek <= 26) return 'Q2 Build (Apr-Jun)';
  if (planWeek <= 39) return 'Q3 Threshold (Jul-Sep)';
  if (planWeek < 52) return 'Q4 Peak (Oct-Dec)';
  return 'December Goal Test';
}

function longRunDistanceKm(planWeek: number): number {
  const w = Math.max(1, Math.min(52, planWeek));
  if (w === 52) return 10.0;
  if (w <= 13) return roundHalfKm(3 + ((6 - 3) * (w - 1)) / 12);
  if (w <= 26) return roundHalfKm(6 + ((10 - 6) * (w - 14)) / 12);
  if (w <= 39) return roundHalfKm(8 + ((12 - 8) * (w - 27)) / 12);
  return roundHalfKm(10 + ((14 - 10) * (w - 40)) / 11);
}

function buildRunPrescription(
  dayType: DayType,
  planWeek: number,
  isDeload: boolean,
  isReducedMode: boolean,
): PrescribedRun | null {
  const factor = (isDeload ? 2 / 3 : 1) * (isReducedMode ? 0.6 : 1);

  if (dayType === 'easy_run') {
    const base = planWeek <= 13 ? 3.0 : planWeek <= 26 ? 4.0 : planWeek <= 39 ? 5.0 : 5.5;
    return {
      runType: 'easy',
      title: 'Easy Run',
      distanceKm: roundHalfKm(base * factor),
      effortNotes: isReducedMode
        ? 'Very easy conversational effort (reduced mode).'
        : 'Conversational pace (RPE 3-4/10). Focus on relaxed cadence.',
    };
  }

  if (dayType === 'quality_run') {
    const base = planWeek <= 13 ? 3.5 : planWeek <= 26 ? 5.0 : 6.0;
    const dist = roundHalfKm(base * factor);
    if (isReducedMode) {
      return {
        runType: 'easy',
        title: 'Easy Run (Reduced Mode)',
        distanceKm: dist,
        effortNotes: 'Converted from quality run to easy recovery effort due to reduced mode.',
      };
    }
    if (planWeek <= 13) {
      return {
        runType: 'easy_strides',
        title: 'Easy Run + Strides',
        distanceKm: dist,
        effortNotes: isDeload
          ? 'Easy jog with 2 relaxed 15-sec strides at the end.'
          : 'Easy run followed by 4 x 20-sec smooth strides (walk 60s between).',
      };
    }
    if (planWeek <= 26) {
      return {
        runType: 'intervals',
        title: 'Intervals',
        distanceKm: dist,
        effortNotes: isDeload
          ? '1 km warm-up, 3 x 400 m crisp (2 min jog recovery), cool down.'
          : '1 km warm-up, 5 x 400 m brisk (90s jog recovery), cool down.',
      };
    }
    return {
      runType: 'tempo',
      title: 'Tempo Run',
      distanceKm: dist,
      effortNotes: isDeload
        ? '1 km warm-up, 10 min comfortably hard, cool down.'
        : '1 km warm-up, 18-22 min steady tempo effort (RPE 7/10), cool down.',
    };
  }

  if (dayType === 'long_run') {
    if (planWeek === 52 && !isReducedMode) {
      return {
        runType: 'goal_test',
        title: '10 km Goal Test Run',
        distanceKm: 10.0,
        effortNotes: 'Paced steady 10 km benchmark test. Log time or import GPX after finishing.',
      };
    }
    const base = longRunDistanceKm(planWeek);
    return {
      runType: 'long',
      title: isDeload ? 'Long Run (Deload)' : 'Long Run',
      distanceKm: roundHalfKm(base * factor),
      effortNotes: 'Steady aerobic pace (RPE 4-5/10). Hydrate before heading out.',
    };
  }

  return null;
}

const STRENGTH_A_IDS: ReadonlyArray<StrengthExerciseId> = [
  'goblet_squat',
  'floor_press',
  'one_arm_row',
  'rdl',
  'plank',
];

const STRENGTH_B_IDS: ReadonlyArray<StrengthExerciseId> = [
  'reverse_lunge',
  'overhead_press',
  'one_arm_row',
  'glute_bridge',
  'dead_bug',
];

function buildStrengthList(
  dayType: 'strength_a' | 'strength_b',
  profile: UserProfile,
  isDeload: boolean,
  isReducedMode: boolean,
): PrescribedExercise[] {
  const ids = dayType === 'strength_a' ? STRENGTH_A_IDS : STRENGTH_B_IDS;
  let sets = 3;
  if (isDeload) sets = 2; // 1/3 reduction
  if (isReducedMode) sets = Math.max(1, Math.min(2, Math.floor(sets * 0.5) || 1));
  if (isReducedMode && !isDeload) sets = 2;

  return ids.map((id) => {
    const item = EXERCISE_CATALOG[id];
    const currentKg = item.weighted ? profile.workingWeightsKg[id] ?? 0 : null;
    const atCap = item.weighted && currentKg !== null && currentKg >= profile.maxDumbbellKg;
    return {
      exerciseId: id,
      name: item.name,
      sets,
      minReps: item.repRangeMin,
      maxReps: item.repRangeMax,
      unit: item.unit,
      targetWeightKg: currentKg,
      cameraSupported: item.cameraSupported,
      ...(item.cameraId ? { cameraId: item.cameraId } : {}),
      ...(item.manualReason ? { manualReason: item.manualReason } : {}),
      isAtWeightCap: Boolean(atCap),
      ...(atCap
        ? { tempoNote: 'At 20 kg cap: use 3s lowering tempo or 2s pause.' }
        : {}),
    };
  });
}

function buildFinisherList(
  profile: UserProfile,
  planWeek: number,
  isDeload: boolean,
  isReducedMode: boolean,
): PrescribedFinisher[] {
  const baseline = profile.baseline ?? {
    completedDateISO: '',
    maxPushups: 12,
    maxSquats: 24,
    maxSitups: 16,
  };
  const pairs: ReadonlyArray<{ id: FinisherExerciseId; max: number }> = [
    { id: 'pushup', max: baseline.maxPushups },
    { id: 'squat', max: baseline.maxSquats },
    { id: 'situp', max: baseline.maxSitups },
  ];

  return pairs.map(({ id, max }) => {
    const item = EXERCISE_CATALOG[id];
    const total = computeFinisherTarget(max, planWeek, isDeload, isReducedMode);
    return {
      exerciseId: id,
      name: item.name,
      totalTargetReps: total,
      suggestedSets: splitFinisherSets(total),
      cameraId: item.cameraId!,
    };
  });
}

/**
 * Reconciles weekly plan progression starting from 2027-01-04.
 * Rule:
 * - Unlogged past training days become 'missed' (never stacked).
 * - If a week finishes with >= 2 missed training days, the NEXT week repeats the same planWeek.
 * - 'completed_minimum' counts as attended so it prevents a miss.
 */
export function reconcileWeeksAndMisses(
  todayISO: string,
  dayLogs: Record<string, DayLog>,
): {
  weekStates: Map<string, WeekReconcileState>;
  autoMissedDates: string[];
} {
  const weekStates = new Map<string, WeekReconcileState>();
  const autoMissedDates: string[] = [];

  if (todayISO < PROGRAM_START_ISO) {
    return { weekStates, autoMissedDates };
  }

  const startMonday = PROGRAM_START_ISO;
  const currentMonday = getMondayOfWeekISO(todayISO);
  const totalWeeksToWalk = Math.min(
    PROGRAM_WEEKS + 20,
    Math.max(0, Math.floor(diffDaysISO(startMonday, currentMonday) / 7)),
  );

  let currentPlanWeek = 1;
  for (let w = 0; w <= totalWeeksToWalk; w += 1) {
    const mondayISO = addDaysISO(startMonday, w * 7);
    let missedTrainingDays = 0;
    let completedTrainingDays = 0;
    let minimumDays = 0;

    for (let d = 0; d < 7; d += 1) {
      const dateISO = addDaysISO(mondayISO, d);
      const wd = parseISODate(dateISO).getUTCDay();
      const dayType = getDayTypeForWeekday(wd);
      if (!isTrainingDayType(dayType)) continue;

      const existing = dayLogs[dateISO];
      if (existing) {
        if (existing.status === 'missed') missedTrainingDays += 1;
        else if (existing.status === 'completed') completedTrainingDays += 1;
        else if (existing.status === 'completed_minimum') {
          completedTrainingDays += 1;
          minimumDays += 1;
        }
      } else if (dateISO < todayISO) {
        autoMissedDates.push(dateISO);
        missedTrainingDays += 1;
      }
    }

    const weekEnded = addDaysISO(mondayISO, 6) < todayISO;
    const repeatedNextWeek = weekEnded && missedTrainingDays >= 2;

    weekStates.set(mondayISO, {
      mondayISO,
      planWeek: Math.min(PROGRAM_WEEKS, currentPlanWeek),
      missedTrainingDays,
      completedTrainingDays,
      minimumDays,
      repeatedNextWeek,
    });

    if (weekEnded && !repeatedNextWeek && currentPlanWeek < PROGRAM_WEEKS) {
      currentPlanWeek += 1;
    }
  }

  return { weekStates, autoMissedDates };
}

export function getPrescribedDay(
  dateISO: string,
  profile: UserProfile,
  weekStates: Map<string, WeekReconcileState>,
): PrescribedDay {
  const dt = parseISODate(dateISO);
  const wd = dt.getUTCDay();
  const dayType = getDayTypeForWeekday(wd);
  const isReduced = profile.reducedMode.active;

  if (dateISO < PROGRAM_START_ISO) {
    const baselineDone = profile.baseline !== null;
    return {
      dateISO,
      weekdayIndex: wd,
      planWeek: 0,
      calendarWeekIndex: -1,
      phaseName: 'Pre-Start / Baseline',
      isPreStart: true,
      isDeload: false,
      isReducedMode: isReduced,
      ...(isReduced ? { reducedReason: profile.reducedMode.reason } : {}),
      isRepeatedWeek: false,
      dayType: 'strength_a',
      title: baselineDone ? 'Pre-Start Squat & Form Practice' : 'Baseline Test & Form Calibration',
      summary: baselineDone
        ? `Program starts Mon 4 Jan 2027. Practice strict camera form now (Baseline: ${profile.baseline!.maxPushups} push-ups, ${profile.baseline!.maxSquats} squats, ${profile.baseline!.maxSitups} sit-ups).`
        : 'Program starts Mon 4 Jan 2027. Record your baseline max push-ups, squats, and sit-ups, or jump into Squat form practice with the camera.',
      strength: buildStrengthList('strength_a', profile, false, isReduced),
      finishers: buildFinisherList(profile, 1, false, isReduced),
      run: null,
      minimumSessionNote: '10-min practice: 2 sets of bodyweight squats + 1 short push-up set with camera cues.',
    };
  }

  const mondayISO = getMondayOfWeekISO(dateISO);
  const prevMondayISO = addDaysISO(mondayISO, -7);
  const weekState = weekStates.get(mondayISO);
  const prevWeekState = weekStates.get(prevMondayISO);
  const planWeek =
    weekState?.planWeek ??
    Math.min(PROGRAM_WEEKS, Math.max(1, Math.floor(diffDaysISO(PROGRAM_START_ISO, mondayISO) / 7) + 1));
  const isRepeatedWeek = Boolean(prevWeekState?.repeatedNextWeek);
  const deload = isDeloadWeek(planWeek);
  const phaseName = getPhaseName(planWeek);

  if (dayType === 'rest') {
    return {
      dateISO,
      weekdayIndex: wd,
      planWeek,
      calendarWeekIndex: Math.floor(diffDaysISO(PROGRAM_START_ISO, mondayISO) / 7),
      phaseName,
      isPreStart: false,
      isDeload: deload,
      isReducedMode: isReduced,
      ...(isReduced ? { reducedReason: profile.reducedMode.reason } : {}),
      isRepeatedWeek,
      dayType: 'rest',
      title: wd === 0 ? 'Rest & Sunday Report' : 'Rest & Recovery',
      summary:
        wd === 0
          ? 'Recovery day. Review and share your weekly adherence report.'
          : 'Walk, hydrate, and recover for tomorrow.',
      strength: [],
      finishers: [],
      run: null,
      minimumSessionNote: 'Rest day — light walking or mobility only.',
    };
  }

  if (dayType === 'strength_a' || dayType === 'strength_b') {
    const label = dayType === 'strength_a' ? 'Strength A + Saitama Sets' : 'Strength B + Saitama Sets';
    return {
      dateISO,
      weekdayIndex: wd,
      planWeek,
      calendarWeekIndex: Math.floor(diffDaysISO(PROGRAM_START_ISO, mondayISO) / 7),
      phaseName,
      isPreStart: false,
      isDeload: deload,
      isReducedMode: isReduced,
      ...(isReduced ? { reducedReason: profile.reducedMode.reason } : {}),
      isRepeatedWeek,
      dayType,
      title: deload ? `${label} (Deload)` : label,
      summary: isReduced
        ? `Reduced mode (${profile.reducedMode.reason}): halved finisher volume, capped 2 strength sets.`
        : deload
          ? 'Every 4th week deload: 2 working sets (-33% volume) to lock in recovery.'
          : isRepeatedWeek
            ? 'Repeated week following >= 2 missed sessions last week.'
            : 'Complete strength lifts with strict form, then Saitama bodyweight finisher sets.',
      strength: buildStrengthList(dayType, profile, deload, isReduced),
      finishers: buildFinisherList(profile, planWeek, deload, isReduced),
      run: null,
      minimumSessionNote:
        '10-Min Minimum: 2 sets of primary lift + 1 short round of push-ups, squats, and sit-ups (counts for adherence).',
    };
  }

  const run = buildRunPrescription(dayType, planWeek, deload, isReduced)!;
  return {
    dateISO,
    weekdayIndex: wd,
    planWeek,
    calendarWeekIndex: Math.floor(diffDaysISO(PROGRAM_START_ISO, mondayISO) / 7),
    phaseName,
    isPreStart: false,
    isDeload: deload,
    isReducedMode: isReduced,
    ...(isReduced ? { reducedReason: profile.reducedMode.reason } : {}),
    isRepeatedWeek,
    dayType,
    title: run.title,
    summary: run.effortNotes,
    strength: [],
    finishers: [],
    run,
    minimumSessionNote: '10-Min Minimum: 10 minutes easy jog or brisk walk-jog (counts for adherence).',
  };
}
