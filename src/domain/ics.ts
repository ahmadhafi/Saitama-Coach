import { addDaysISO, getPrescribedDay, PROGRAM_START_ISO, PROGRAM_WEEKS } from './schedule';
import type { UserProfile } from './types';

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toIcsDateTime(dateISO: string, hhmm: string, addMinutes = 0): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  const dt = new Date(Date.UTC(y ?? 2027, (m ?? 1) - 1, d ?? 1, hh ?? 6, (mm ?? 30) + addMinutes));
  const yy = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const da = String(dt.getUTCDate()).padStart(2, '0');
  const hr = String(dt.getUTCHours()).padStart(2, '0');
  const mi = String(dt.getUTCMinutes()).padStart(2, '0');
  return `${yy}${mo}${da}T${hr}${mi}00`;
}

/**
 * Generates a portable RFC 5545 .ics calendar file for the 2027 Saitama schedule
 * using floating local time so reminders fire at the user's configured morning/evening hour.
 */
export function generateIcsSchedule(profile: UserProfile, weeks = PROGRAM_WEEKS): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Saitama Project//Home Coach PWA//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Saitama Project 2027',
  ];

  const hhmm = /^\d{2}:\d{2}$/.test(profile.reminderTimeHHMM)
    ? profile.reminderTimeHHMM
    : '06:30';
  const triggerMin = Math.max(5, Math.min(180, Math.round(profile.reminderMinutesBefore || 30)));
  const emptyStates = new Map();
  const totalDays = Math.max(1, Math.min(PROGRAM_WEEKS, weeks)) * 7;

  for (let i = 0; i < totalDays; i += 1) {
    const dateISO = addDaysISO(PROGRAM_START_ISO, i);
    const day = getPrescribedDay(dateISO, profile, emptyStates);
    if (day.dayType === 'rest' && day.weekdayIndex !== 0) continue;

    const uid = `saitama-${dateISO}-${day.dayType}@saitama-project.local`;
    const durationMin =
      day.dayType === 'rest'
        ? 15
        : day.dayType === 'long_run'
          ? 75
          : day.dayType === 'strength_a' || day.dayType === 'strength_b'
            ? 60
            : 45;

    let description = day.summary;
    if (day.strength.length > 0) {
      const sList = day.strength
        .map((s) => `${s.name} ${s.sets}x${s.minReps === s.maxReps ? s.maxReps : `${s.minReps}-${s.maxReps}`} ${s.unit}${s.targetWeightKg ? ` @ ${s.targetWeightKg}kg` : ''}`)
        .join(', ');
      const fList = day.finishers
        .map((f) => `${f.name} ${f.totalTargetReps} total`)
        .join(', ');
      description = `Strength: ${sList}. Finisher: ${fList}.`;
    } else if (day.run) {
      description = `${day.run.title} — ${day.run.distanceKm.toFixed(1)} km. ${day.run.effortNotes}`;
    } else if (day.weekdayIndex === 0) {
      description = 'Open Saitama Project Report tab to review and share your weekly adherence summary.';
    }

    const summaryText =
      day.dayType === 'rest'
        ? `Saitama W${day.planWeek}: Weekly Report`
        : `Saitama W${day.planWeek}: ${day.title}`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${toIcsDateTime('2026-12-27', '00:00')}Z`,
      `DTSTART:${toIcsDateTime(dateISO, hhmm, 0)}`,
      `DTEND:${toIcsDateTime(dateISO, hhmm, durationMin)}`,
      `SUMMARY:${escapeIcsText(summaryText)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(summaryText)}`,
      `TRIGGER:-PT${triggerMin}M`,
      'END:VALARM',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
