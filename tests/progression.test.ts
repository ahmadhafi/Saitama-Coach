import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../src/domain/exercises';
import { parseGpx } from '../src/domain/gpx';
import { generateIcsSchedule } from '../src/domain/ics';
import { computeFinisherTarget, evaluateNextWeight, isDeloadWeek } from '../src/domain/progression';
import { generateSundayReport } from '../src/domain/report';
import {
  addDaysISO,
  getPrescribedDay,
  PROGRAM_START_ISO,
  reconcileWeeksAndMisses,
} from '../src/domain/schedule';
import type { DayLog } from '../src/domain/types';

describe('Double progression & 20 kg DB cap rules', () => {
  it('raises weight by 1.25 kg only when all sets reach top reps with good form', () => {
    const res = evaluateNextWeight({
      exerciseName: 'Goblet Squat',
      currentWeightKg: 10,
      sets: [
        { actualReps: 12, goodForm: true },
        { actualReps: 12, goodForm: true },
        { actualReps: 12, goodForm: true },
      ],
      prescribedSets: 3,
      topReps: 12,
      incrementKg: 1.25,
      maxWeightKg: 20,
      isDeload: false,
      isReducedMode: false,
    });
    expect(res.increased).toBe(true);
    expect(res.nextWeightKg).toBe(11.25);
  });

  it('holds weight when one set misses top reps or has bad form', () => {
    const missRep = evaluateNextWeight({
      exerciseName: 'Goblet Squat',
      currentWeightKg: 10,
      sets: [
        { actualReps: 12, goodForm: true },
        { actualReps: 12, goodForm: true },
        { actualReps: 11, goodForm: true },
      ],
      prescribedSets: 3,
      topReps: 12,
      incrementKg: 1.25,
      maxWeightKg: 20,
      isDeload: false,
      isReducedMode: false,
    });
    expect(missRep.increased).toBe(false);
    expect(missRep.nextWeightKg).toBe(10);

    const badForm = evaluateNextWeight({
      exerciseName: 'Overhead Press',
      currentWeightKg: 7.5,
      sets: [
        { actualReps: 10, goodForm: true },
        { actualReps: 10, goodForm: false },
        { actualReps: 10, goodForm: true },
      ],
      prescribedSets: 3,
      topReps: 10,
      incrementKg: 1.25,
      maxWeightKg: 20,
      isDeload: false,
      isReducedMode: false,
    });
    expect(badForm.increased).toBe(false);
    expect(badForm.nextWeightKg).toBe(7.5);
  });

  it('caps dumbbell progression at 20 kg and pauses during deload/reduced mode', () => {
    const capped = evaluateNextWeight({
      exerciseName: 'RDL',
      currentWeightKg: 20,
      sets: [
        { actualReps: 12, goodForm: true },
        { actualReps: 12, goodForm: true },
        { actualReps: 12, goodForm: true },
      ],
      prescribedSets: 3,
      topReps: 12,
      incrementKg: 1.25,
      maxWeightKg: 20,
      isDeload: false,
      isReducedMode: false,
    });
    expect(capped.increased).toBe(false);
    expect(capped.atCap).toBe(true);
    expect(capped.nextWeightKg).toBe(20);

    const deload = evaluateNextWeight({
      exerciseName: 'Floor Press',
      currentWeightKg: 12.5,
      sets: [
        { actualReps: 10, goodForm: true },
        { actualReps: 10, goodForm: true },
      ],
      prescribedSets: 2,
      topReps: 10,
      incrementKg: 1.25,
      maxWeightKg: 20,
      isDeload: true,
      isReducedMode: false,
    });
    expect(deload.increased).toBe(false);
  });
});

describe('2027 Saitama schedule, deloads, running & adherence', () => {
  it('starts Saitama finisher at half of baseline max and hits 40/60/80/100 checkpoints', () => {
    expect(computeFinisherTarget(20, 1, false, false)).toBe(10);
    expect(computeFinisherTarget(20, 13, false, false)).toBe(40);
    expect(computeFinisherTarget(20, 26, false, false)).toBe(60);
    expect(computeFinisherTarget(20, 39, false, false)).toBe(80);
    expect(computeFinisherTarget(20, 50, false, false)).toBe(100);
    expect(computeFinisherTarget(20, 52, false, false)).toBe(100);
  });

  it('applies 1/3 volume deload on every 4th week', () => {
    expect(isDeloadWeek(4)).toBe(true);
    expect(isDeloadWeek(8)).toBe(true);
    expect(isDeloadWeek(5)).toBe(false);
    expect(computeFinisherTarget(20, 12, true, false)).toBeLessThan(
      computeFinisherTarget(20, 12, false, false),
    );

    const profile = createDefaultProfile();
    const monW4 = addDaysISO(PROGRAM_START_ISO, 3 * 7);
    const dayW4 = getPrescribedDay(monW4, profile, new Map());
    expect(dayW4.isDeload).toBe(true);
    expect(dayW4.strength[0]?.sets).toBe(2);
  });

  it('progresses Thursday quality run and Saturday long run distance across quarters', () => {
    const profile = createDefaultProfile();
    const q1Thu = getPrescribedDay(addDaysISO(PROGRAM_START_ISO, 3), profile, new Map());
    const q2Thu = getPrescribedDay(addDaysISO(PROGRAM_START_ISO, 14 * 7 + 3), profile, new Map());
    const q3Thu = getPrescribedDay(addDaysISO(PROGRAM_START_ISO, 28 * 7 + 3), profile, new Map());
    expect(q1Thu.run?.runType).toBe('easy_strides');
    expect(q2Thu.run?.runType).toBe('intervals');
    expect(q3Thu.run?.runType).toBe('tempo');

    const satW1 = getPrescribedDay(addDaysISO(PROGRAM_START_ISO, 5), profile, new Map());
    const satW13 = getPrescribedDay(addDaysISO(PROGRAM_START_ISO, 12 * 7 + 5), profile, new Map());
    const satW52 = getPrescribedDay(addDaysISO(PROGRAM_START_ISO, 51 * 7 + 5), profile, new Map());
    expect(satW1.run?.distanceKm).toBe(3.0);
    expect(satW13.run?.distanceKm).toBe(6.0);
    expect(satW52.run?.distanceKm).toBe(10.0);
    expect(satW52.run?.runType).toBe('goal_test');
  });

  it('repeats the training week after 2 misses while treating 10-min minimum as attended', () => {
    const logs: Record<string, DayLog> = {
      // Week 1 (2027-01-04): Mon done, Tue min done, Wed missed, Thu missed, Sat done => 2 misses!
      '2027-01-04': { dateISO: '2027-01-04', planWeek: 1, dayType: 'strength_a', status: 'completed', reducedModeUsed: false, minimumModeUsed: false, setLogs: [], progressionMessages: [], notes: '', updatedAtISO: '' },
      '2027-01-05': { dateISO: '2027-01-05', planWeek: 1, dayType: 'easy_run', status: 'completed_minimum', reducedModeUsed: false, minimumModeUsed: true, setLogs: [], progressionMessages: [], notes: '', updatedAtISO: '' },
      '2027-01-09': { dateISO: '2027-01-09', planWeek: 1, dayType: 'long_run', status: 'completed', reducedModeUsed: false, minimumModeUsed: false, setLogs: [], progressionMessages: [], notes: '', updatedAtISO: '' },
    };

    const { weekStates, autoMissedDates } = reconcileWeeksAndMisses('2027-01-12', logs);
    expect(autoMissedDates).toContain('2027-01-06');
    expect(autoMissedDates).toContain('2027-01-07');
    expect(weekStates.get('2027-01-04')?.repeatedNextWeek).toBe(true);
    // Next Monday (2027-01-11) repeats Plan Week 1 instead of advancing to Week 2!
    expect(weekStates.get('2027-01-11')?.planWeek).toBe(1);

    const report = generateSundayReport({
      referenceDateISO: '2027-01-10',
      profile: createDefaultProfile(),
      dayLogs: logs,
      runs: [],
      weekStates,
    });
    expect(report.completedCount).toBe(3);
    expect(report.minimumCount).toBe(1);
    expect(report.missedCount).toBe(2);
    expect(report.repeatedNextWeek).toBe(true);
    expect(report.text).toContain('REPEAT current week');
  });

  it('parses GPX track points into distance, duration, pace, elevation, and km splits', () => {
    // Straight north walk/run ~1.11 km over 400 seconds (~6:00/km)
    const sampleGpx = `<?xml version="1.0" encoding="UTF-8"?>
    <gpx version="1.1">
      <trk><trkseg>
        <trkpt lat="-6.2000" lon="106.8000"><ele>10</ele><time>2027-01-05T06:00:00Z</time></trkpt>
        <trkpt lat="-6.1950" lon="106.8000"><ele>14</ele><time>2027-01-05T06:03:20Z</time></trkpt>
        <trkpt lat="-6.1900" lon="106.8000"><ele>18</ele><time>2027-01-05T06:06:40Z</time></trkpt>
      </trkseg></trk>
    </gpx>`;
    const res = parseGpx(sampleGpx);
    expect(res.distanceKm).toBeGreaterThan(1.05);
    expect(res.distanceKm).toBeLessThan(1.15);
    expect(res.durationSec).toBe(400);
    expect(res.elevationGainM).toBe(8);
    expect(res.splits.length).toBeGreaterThanOrEqual(1);
    expect(res.dateISO).toBe('2027-01-05');
  });

  it('exports valid RFC 5545 .ics calendar file with VALARM reminders', () => {
    const profile = createDefaultProfile();
    profile.reminderTimeHHMM = '06:45';
    profile.reminderMinutesBefore = 25;
    const ics = generateIcsSchedule(profile, 2);
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('DTSTART:20270104T064500\r\n');
    expect(ics).toContain('TRIGGER:-PT25M\r\n');
    expect(ics).toContain('END:VCALENDAR\r\n');
  });
});
