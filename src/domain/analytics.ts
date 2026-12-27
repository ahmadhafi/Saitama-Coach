import { EXERCISE_CATALOG } from './exercises';
import { formatPace } from './gpx';
import { addDaysISO, getMondayOfWeekISO } from './schedule';
import type {
  DayLog,
  RunLog,
  StrengthExerciseId,
  UserProfile,
} from './types';

export interface WeeklyBarPoint {
  weekStartISO: string;
  label: string;
  completedSessions: number;
  missedSessions: number;
  runKm: number;
}

export interface StrengthProgressRow {
  exerciseId: StrengthExerciseId;
  name: string;
  currentKg: number;
  maxKg: number;
  pctOfCap: number;
  nextKg: number;
  atCap: boolean;
}

export interface ProgressInsights {
  // Goal Test Readiness (Dec 2027: 100 push-ups, 100 squats, 100 sit-ups, 10 km run)
  bestPushupsSession: number;
  bestSquatsSession: number;
  bestSitupsSession: number;
  longestRunKm: number;
  goalReadinessPct: number;

  // Adherence
  totalCompleted: number;
  totalMinimum: number;
  totalMissed: number;
  adherencePct: number;
  currentStreakDays: number;

  // Camera Form Quality
  totalCameraValidReps: number;
  totalCameraRejectedReps: number;
  formAccuracyPct: number | null;
  totalLoggedSets: number;

  // Running
  totalRuns: number;
  totalRunKm: number;
  avgPaceSecPerKm: number;
  avgPaceLabel: string;

  // Trends & Breakdowns
  strengthRows: StrengthProgressRow[];
  weeklySeries: WeeklyBarPoint[];
  coachingInsights: string[];
}

const WEIGHTED_STRENGTH_IDS: ReadonlyArray<StrengthExerciseId> = [
  'goblet_squat',
  'floor_press',
  'one_arm_row',
  'rdl',
  'reverse_lunge',
  'overhead_press',
  'glute_bridge',
];

export function computeProgressInsights(params: {
  profile: UserProfile;
  dayLogs: Record<string, DayLog>;
  runs: RunLog[];
  todayISO: string;
}): ProgressInsights {
  const { profile, dayLogs, runs, todayISO } = params;
  const allLogs = Object.values(dayLogs).sort((a, b) => a.dateISO.localeCompare(b.dateISO));

  let totalCompleted = 0;
  let totalMinimum = 0;
  let totalMissed = 0;
  let totalCameraValidReps = 0;
  let totalCameraRejectedReps = 0;
  let totalLoggedSets = 0;

  let bestPushupsSession = profile.baseline?.maxPushups ?? 0;
  let bestSquatsSession = profile.baseline?.maxSquats ?? 0;
  let bestSitupsSession = profile.baseline?.maxSitups ?? 0;

  for (const log of allLogs) {
    if (log.status === 'completed') totalCompleted += 1;
    else if (log.status === 'completed_minimum') {
      totalCompleted += 1;
      totalMinimum += 1;
    } else if (log.status === 'missed') {
      totalMissed += 1;
    }

    let dayPush = 0;
    let daySquat = 0;
    let daySitup = 0;

    for (const s of log.setLogs) {
      totalLoggedSets += 1;
      if (s.loggedVia === 'camera') {
        totalCameraValidReps += s.actualReps;
        totalCameraRejectedReps += s.rejectedReps;
      }
      if (s.exerciseId === 'pushup') dayPush += s.actualReps;
      if (s.exerciseId === 'squat') daySquat += s.actualReps;
      if (s.exerciseId === 'situp') daySitup += s.actualReps;
    }

    if (dayPush > bestPushupsSession) bestPushupsSession = dayPush;
    if (daySquat > bestSquatsSession) bestSquatsSession = daySquat;
    if (daySitup > bestSitupsSession) bestSitupsSession = daySitup;
  }

  // Current consecutive completed training session streak (ignoring rest days)
  let currentStreakDays = 0;
  for (let i = allLogs.length - 1; i >= 0; i -= 1) {
    const log = allLogs[i]!;
    if (log.status === 'rest') continue;
    if (log.status === 'completed' || log.status === 'completed_minimum') {
      currentStreakDays += 1;
    } else if (log.status === 'missed') {
      break;
    }
  }

  const adherenceDenom = totalCompleted + totalMissed;
  const adherencePct = adherenceDenom > 0 ? Math.round((totalCompleted / adherenceDenom) * 100) : 100;

  const totalCameraAttempts = totalCameraValidReps + totalCameraRejectedReps;
  const formAccuracyPct =
    totalCameraAttempts > 0 ? Math.round((totalCameraValidReps / totalCameraAttempts) * 100) : null;

  // Running metrics
  const totalRuns = runs.length;
  const totalRunKm = Math.round(runs.reduce((sum, r) => sum + r.actualKm, 0) * 100) / 100;
  const totalRunSec = runs.reduce((sum, r) => sum + r.durationSec, 0);
  const longestRunKm =
    runs.length > 0 ? Math.round(Math.max(...runs.map((r) => r.actualKm)) * 100) / 100 : 0;
  const avgPaceSecPerKm =
    totalRunKm > 0 && totalRunSec > 0 ? Math.round(totalRunSec / totalRunKm) : 0;

  // Goal readiness average across the 4 Dec 2027 pillars (100 PU, 100 SQ, 100 SU, 10 km)
  const p1 = Math.min(1, bestPushupsSession / 100);
  const p2 = Math.min(1, bestSquatsSession / 100);
  const p3 = Math.min(1, bestSitupsSession / 100);
  const p4 = Math.min(1, longestRunKm / 10);
  const goalReadinessPct = Math.round(((p1 + p2 + p3 + p4) / 4) * 100);

  // Strength working weights vs 20 kg DB cap
  const strengthRows: StrengthProgressRow[] = WEIGHTED_STRENGTH_IDS.map((id) => {
    const currentKg = profile.workingWeightsKg[id] ?? 0;
    const maxKg = profile.maxDumbbellKg;
    const atCap = currentKg >= maxKg;
    const nextKg = atCap ? maxKg : Math.min(maxKg, Math.round((currentKg + profile.dumbbellIncrementKg) * 100) / 100);
    return {
      exerciseId: id,
      name: EXERCISE_CATALOG[id].name,
      currentKg,
      maxKg,
      pctOfCap: maxKg > 0 ? Math.min(100, Math.round((currentKg / maxKg) * 100)) : 0,
      nextKg,
      atCap,
    };
  });

  // Last 8 weeks weekly trend series ending at today's week
  const currentMonday = getMondayOfWeekISO(todayISO);
  const weeklySeries: WeeklyBarPoint[] = [];
  for (let w = 7; w >= 0; w -= 1) {
    const mon = addDaysISO(currentMonday, -w * 7);
    const sun = addDaysISO(mon, 6);
    let completedSessions = 0;
    let missedSessions = 0;
    for (let d = 0; d < 7; d += 1) {
      const iso = addDaysISO(mon, d);
      const log = dayLogs[iso];
      if (!log) continue;
      if (log.status === 'completed' || log.status === 'completed_minimum') completedSessions += 1;
      else if (log.status === 'missed') missedSessions += 1;
    }
    const weekKm =
      Math.round(
        runs
          .filter((r) => r.dateISO >= mon && r.dateISO <= sun)
          .reduce((s, r) => s + r.actualKm, 0) * 10,
      ) / 10;

    weeklySeries.push({
      weekStartISO: mon,
      label: mon.slice(5),
      completedSessions,
      missedSessions,
      runKm: weekKm,
    });
  }

  // Deterministic, plain-text actionable coaching insights
  const coachingInsights: string[] = [];
  if (totalCompleted === 0 && totalRuns === 0) {
    coachingInsights.push(
      'Log your first camera session or run to populate adherence streaks, form accuracy, and weekly volume charts.',
    );
  } else {
    coachingInsights.push(
      `Adherence is ${adherencePct}% (${totalCompleted} completed${totalMinimum > 0 ? `, ${totalMinimum} min-mode` : ''}, ${totalMissed} missed). Current streak: ${currentStreakDays} session(s).`,
    );
  }

  if (formAccuracyPct !== null) {
    if (formAccuracyPct >= 85) {
      coachingInsights.push(
        `Camera form accuracy is strong at ${formAccuracyPct}% (${totalCameraValidReps} clean reps, ${totalCameraRejectedReps} uncounted faults).`,
      );
    } else {
      coachingInsights.push(
        `Form focus needed: ${formAccuracyPct}% clean reps (${totalCameraRejectedReps} uncounted faults). Slow the lowering phase and match the Lead-by-Example target guide.`,
      );
    }
  }

  const remainingRun = Math.max(0, Math.round((10 - longestRunKm) * 10) / 10);
  if (longestRunKm >= 10) {
    coachingInsights.push(`10 km distance milestone achieved (longest logged run: ${longestRunKm.toFixed(1)} km).`);
  } else {
    coachingInsights.push(
      `Longest run is ${longestRunKm.toFixed(1)} km — ${remainingRun.toFixed(1)} km left to reach the 10 km December 2027 benchmark.`,
    );
  }

  const lowestBodyweight = Math.min(bestPushupsSession, bestSquatsSession, bestSitupsSession);
  const bottleneck =
    lowestBodyweight === bestPushupsSession
      ? 'Push-ups'
      : lowestBodyweight === bestSquatsSession
        ? 'Squats'
        : 'Sit-ups';
  coachingInsights.push(
    `Current bodyweight bottleneck: ${bottleneck} (best session/baseline: ${lowestBodyweight}/100 reps).`,
  );

  return {
    bestPushupsSession,
    bestSquatsSession,
    bestSitupsSession,
    longestRunKm,
    goalReadinessPct,
    totalCompleted,
    totalMinimum,
    totalMissed,
    adherencePct,
    currentStreakDays,
    totalCameraValidReps,
    totalCameraRejectedReps,
    formAccuracyPct,
    totalLoggedSets,
    totalRuns,
    totalRunKm,
    avgPaceSecPerKm,
    avgPaceLabel: formatPace(avgPaceSecPerKm),
    strengthRows,
    weeklySeries,
    coachingInsights,
  };
}
