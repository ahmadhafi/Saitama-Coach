import { describe, expect, it } from 'vitest';
import { computeProgressInsights } from '../src/domain/analytics';
import { createDefaultProfile } from '../src/domain/exercises';
import type { DayLog, RunLog } from '../src/domain/types';
import { calculateBmi, WORKOUT_PROGRAMS } from '../src/domain/workouts';
import { mergeClientState } from '../src/storage/syncClient';

describe('Progress Insights & Analytics', () => {
  it('computes goal readiness, adherence %, camera form accuracy, and weekly trends', () => {
    const profile = createDefaultProfile();
    profile.baseline = {
      completedDateISO: '2027-01-01',
      maxPushups: 20,
      maxSquats: 40,
      maxSitups: 30,
    };
    profile.workingWeightsKg.goblet_squat = 12.5;

    const dayLogs: Record<string, DayLog> = {
      '2027-01-04': {
        dateISO: '2027-01-04',
        planWeek: 1,
        dayType: 'strength_a',
        status: 'completed',
        reducedModeUsed: false,
        minimumModeUsed: false,
        setLogs: [
          {
            exerciseId: 'pushup',
            setIndex: 1,
            weightKg: null,
            targetReps: 25,
            actualReps: 25,
            goodForm: true,
            rejectedReps: 2,
            loggedVia: 'camera',
            timestampISO: '2027-01-04T07:00:00Z',
          },
          {
            exerciseId: 'squat',
            setIndex: 1,
            weightKg: null,
            targetReps: 50,
            actualReps: 50,
            goodForm: true,
            rejectedReps: 3,
            loggedVia: 'camera',
            timestampISO: '2027-01-04T07:05:00Z',
          },
        ],
        progressionMessages: [],
        notes: '',
        updatedAtISO: '2027-01-04T07:30:00Z',
      },
      '2027-01-06': {
        dateISO: '2027-01-06',
        planWeek: 1,
        dayType: 'strength_b',
        status: 'missed',
        reducedModeUsed: false,
        minimumModeUsed: false,
        setLogs: [],
        progressionMessages: [],
        notes: '',
        updatedAtISO: '2027-01-07T00:00:00Z',
      },
      '2027-01-09': {
        dateISO: '2027-01-09',
        planWeek: 1,
        dayType: 'long_run',
        status: 'completed',
        reducedModeUsed: false,
        minimumModeUsed: false,
        setLogs: [],
        progressionMessages: [],
        notes: '',
        updatedAtISO: '2027-01-09T08:00:00Z',
      },
    };

    const runs: RunLog[] = [
      {
        id: 'r1',
        dateISO: '2027-01-09',
        runType: 'long',
        prescribedKm: 4.0,
        actualKm: 5.0,
        durationSec: 1800,
        paceSecPerKm: 360,
        elevationGainM: 25,
        source: 'manual',
        splits: [],
        notes: '',
        createdAtISO: '2027-01-09T08:00:00Z',
      },
    ];

    const ins = computeProgressInsights({
      profile,
      dayLogs,
      runs,
      todayISO: '2027-01-10',
    });

    expect(ins.bestPushupsSession).toBe(25);
    expect(ins.bestSquatsSession).toBe(50);
    expect(ins.bestSitupsSession).toBe(30); // baseline fallback
    expect(ins.longestRunKm).toBe(5.0);
    // Readiness: (0.25 + 0.50 + 0.30 + 0.50) / 4 = 38.75% -> 39%
    expect(ins.goalReadinessPct).toBe(39);
    // Adherence: 2 completed / (2 completed + 1 missed) = 67%
    expect(ins.adherencePct).toBe(67);
    expect(ins.currentStreakDays).toBe(1);
    // Camera form accuracy: 75 valid / (75 + 5 rejected) = 94%
    expect(ins.totalCameraValidReps).toBe(75);
    expect(ins.totalCameraRejectedReps).toBe(5);
    expect(ins.formAccuracyPct).toBe(94);
    expect(ins.weeklySeries).toHaveLength(8);
    expect(ins.coachingInsights.length).toBeGreaterThanOrEqual(3);
  });

  it('merges phone and laptop sync states by latest timestamp without losing records', () => {
    const profile = createDefaultProfile();
    const local = {
      profile,
      dayLogs: {
        '2027-01-04': {
          dateISO: '2027-01-04',
          planWeek: 1,
          dayType: 'strength_a' as const,
          status: 'completed' as const,
          reducedModeUsed: false,
          minimumModeUsed: false,
          setLogs: [],
          progressionMessages: [],
          notes: 'phone newer',
          updatedAtISO: '2027-01-04T09:00:00Z',
        },
      },
      runs: [],
    };
    const remote = {
      profile,
      dayLogs: {
        '2027-01-04': {
          dateISO: '2027-01-04',
          planWeek: 1,
          dayType: 'strength_a' as const,
          status: 'completed' as const,
          reducedModeUsed: false,
          minimumModeUsed: false,
          setLogs: [],
          progressionMessages: [],
          notes: 'older laptop',
          updatedAtISO: '2027-01-04T08:00:00Z',
        },
        '2027-01-05': {
          dateISO: '2027-01-05',
          planWeek: 1,
          dayType: 'easy_run' as const,
          status: 'completed' as const,
          reducedModeUsed: false,
          minimumModeUsed: false,
          setLogs: [],
          progressionMessages: [],
          notes: 'laptop run',
          updatedAtISO: '2027-01-05T07:00:00Z',
        },
      },
      runs: [
        {
          id: 'run_laptop',
          dateISO: '2027-01-05',
          runType: 'easy' as const,
          prescribedKm: 3,
          actualKm: 3.2,
          durationSec: 1200,
          paceSecPerKm: 375,
          elevationGainM: 10,
          source: 'manual' as const,
          splits: [],
          notes: '',
          createdAtISO: '2027-01-05T07:00:00Z',
        },
      ],
    };

    const merged = mergeClientState(local, remote);
    expect(merged.dayLogs['2027-01-04']?.notes).toBe('phone newer');
    expect(merged.dayLogs['2027-01-05']?.notes).toBe('laptop run');
    expect(merged.runs).toHaveLength(1);
    expect(merged.runs[0]?.id).toBe('run_laptop');
  });

  it('computes BMI accurately and includes challenges + body focus programs with AI camera steps', () => {
    expect(calculateBmi(68, 165)).toEqual({ bmi: 25, label: 'Overweight' });
    expect(calculateBmi(62, 165)).toEqual({ bmi: 22.8, label: 'Healthy weight' });
    expect(WORKOUT_PROGRAMS.filter((p) => p.isChallenge).length).toBeGreaterThanOrEqual(4);
    expect(WORKOUT_PROGRAMS.some((p) => p.exercises.some((e) => e.cameraId === 'squat'))).toBe(true);
  });
});
