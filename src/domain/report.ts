import { formatDuration, formatPace } from './gpx';
import { addDaysISO, getDayTypeForWeekday, getMondayOfWeekISO, isTrainingDayType, parseISODate, PROGRAM_START_ISO } from './schedule';
import type { DayLog, RunLog, UserProfile, WeekReconcileState } from './types';

export interface SundayReportData {
  weekStartISO: string;
  weekEndISO: string;
  planWeek: number;
  completedCount: number;
  minimumCount: number;
  missedCount: number;
  plannedTrainingDays: number;
  repeatedNextWeek: boolean;
  totalRunKm: number;
  totalPushups: number;
  totalSquats: number;
  totalSitups: number;
  rejectedCameraReps: number;
  text: string;
}

/**
 * Generates a concise plain-text Sunday adherence report (strictly zero emoji).
 */
export function generateSundayReport(params: {
  referenceDateISO: string;
  profile: UserProfile;
  dayLogs: Record<string, DayLog>;
  runs: RunLog[];
  weekStates: Map<string, WeekReconcileState>;
}): SundayReportData {
  const { referenceDateISO, profile, dayLogs, runs, weekStates } = params;
  const mondayISO =
    referenceDateISO < PROGRAM_START_ISO
      ? getMondayOfWeekISO(referenceDateISO)
      : getMondayOfWeekISO(referenceDateISO);
  const sundayISO = addDaysISO(mondayISO, 6);
  const state = weekStates.get(mondayISO);

  let completedCount = 0;
  let minimumCount = 0;
  let missedCount = 0;
  let plannedTrainingDays = 0;
  let totalPushups = 0;
  let totalSquats = 0;
  let totalSitups = 0;
  let rejectedCameraReps = 0;

  const dayLines: string[] = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 0; i < 7; i += 1) {
    const dateISO = addDaysISO(mondayISO, i);
    const wd = parseISODate(dateISO).getUTCDay();
    const dayType = getDayTypeForWeekday(wd);
    const label = `${dayNames[wd]} ${dateISO.slice(5)}`;
    const log = dayLogs[dateISO];

    if (isTrainingDayType(dayType)) plannedTrainingDays += 1;

    if (!isTrainingDayType(dayType)) {
      dayLines.push(`- ${label}: Rest`);
      continue;
    }

    if (!log) {
      dayLines.push(`- ${label}: ${dateISO < referenceDateISO ? 'Missed' : 'Pending'}`);
      if (dateISO < referenceDateISO && dateISO >= PROGRAM_START_ISO) missedCount += 1;
      continue;
    }

    if (log.status === 'missed') {
      missedCount += 1;
      dayLines.push(`- ${label}: Missed`);
    } else if (log.status === 'completed_minimum') {
      completedCount += 1;
      minimumCount += 1;
      dayLines.push(`- ${label}: Completed (10-min minimum)`);
    } else if (log.status === 'completed') {
      completedCount += 1;
      const suffix = log.reducedModeUsed ? ' [Reduced Mode]' : '';
      dayLines.push(`- ${label}: Completed${suffix}`);
    } else {
      dayLines.push(`- ${label}: Rest`);
    }

    for (const set of log.setLogs) {
      if (set.exerciseId === 'pushup') totalPushups += set.actualReps;
      if (set.exerciseId === 'squat') totalSquats += set.actualReps;
      if (set.exerciseId === 'situp') totalSitups += set.actualReps;
      rejectedCameraReps += set.rejectedReps;
    }
  }

  const weekRuns = runs.filter((r) => r.dateISO >= mondayISO && r.dateISO <= sundayISO);
  const totalRunKm = Math.round(weekRuns.reduce((sum, r) => sum + r.actualKm, 0) * 100) / 100;
  const totalRunSec = weekRuns.reduce((sum, r) => sum + r.durationSec, 0);
  const avgPace = totalRunKm > 0 && totalRunSec > 0 ? totalRunSec / totalRunKm : 0;

  const planWeek = state?.planWeek ?? 0;
  const repeatedNextWeek = Boolean(state?.repeatedNextWeek || missedCount >= 2);

  const lines = [
    `SAITAMA PROJECT — WEEKLY REPORT`,
    `Week: ${mondayISO} to ${sundayISO}${planWeek > 0 ? ` (Plan Week ${planWeek}/52)` : ' (Pre-Start)'}`,
    `Adherence: ${completedCount}/${plannedTrainingDays} sessions completed${minimumCount > 0 ? ` (${minimumCount} min-mode)` : ''}, ${missedCount} missed`,
    `Next Week Rule: ${repeatedNextWeek ? 'REPEAT current week (>= 2 misses)' : 'Advance to next week'}`,
    '',
    'Sessions:',
    ...dayLines,
    '',
    `Running: ${totalRunKm.toFixed(2)} km across ${weekRuns.length} run(s)${totalRunSec > 0 ? ` | ${formatDuration(totalRunSec)} @ ${formatPace(avgPace)}` : ''}`,
    `Bodyweight Totals: ${totalPushups} push-ups | ${totalSquats} squats | ${totalSitups} sit-ups`,
    `Form Coach Rejections (uncounted faults): ${rejectedCameraReps}`,
    `Current Dumbbell Cap/Step: max ${profile.maxDumbbellKg} kg, step ${profile.dumbbellIncrementKg} kg`,
  ];

  return {
    weekStartISO: mondayISO,
    weekEndISO: sundayISO,
    planWeek,
    completedCount,
    minimumCount,
    missedCount,
    plannedTrainingDays,
    repeatedNextWeek,
    totalRunKm,
    totalPushups,
    totalSquats,
    totalSitups,
    rejectedCameraReps,
    text: lines.join('\n'),
  };
}
