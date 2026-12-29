import { describe, expect, it } from 'vitest';
import {
  calculateSpinlockPlates,
  computeAchievementBadges,
  computeDailyReadiness,
  computeMuscleRecoveryMap,
  estimate1RM,
  getProgressiveOverloadAdvice,
} from '../src/domain/gymScience';
import {
  computeNutritionTargets,
  computeUsNavyBodyFat,
  getFastingStatus,
  INDONESIAN_MEAL_PRESETS,
  summarizeDailyIntake,
} from '../src/domain/nutrition';
import { CoachStore } from '../src/storage/db';
import { mergeClientState } from '../src/storage/syncClient';

describe('Pro Fitness, Nutrition, Gym Science & Couple Engines', () => {
  it('computes accurate Mifflin-St Jeor BMR, TDEE, ISSN macros, and workout hydration bonus for male & female profiles', async () => {
    const base = await new CoachStore().getProfile();
    const maleCut = computeNutritionTargets(
      { ...base, sex: 'male', ageYears: 26, heightCm: 175, nutritionGoal: 'cut', activityLevel: 'moderate' },
      75,
      true,
    );
    expect(maleCut.bmr).toBeGreaterThan(1650);
    expect(maleCut.calories).toBe(maleCut.tdee - 400);
    expect(maleCut.proteinG).toBe(150); // 2.0 g/kg during cut
    expect(maleCut.workoutWaterBonusMl).toBe(500);

    const femaleMaintain = computeNutritionTargets(
      { ...base, sex: 'female', ageYears: 24, heightCm: 160, nutritionGoal: 'maintain', activityLevel: 'light' },
      54,
      false,
    );
    expect(femaleMaintain.bmr).toBeLessThan(maleCut.bmr);
    expect(femaleMaintain.calories).toBe(femaleMaintain.tdee);
    expect(femaleMaintain.workoutWaterBonusMl).toBe(0);
    expect(INDONESIAN_MEAL_PRESETS.length).toBeGreaterThanOrEqual(20);
  });

  it('calculates US Navy Body Fat % & Lean Mass for both men and women', () => {
    const bfMale = computeUsNavyBodyFat({
      sex: 'male',
      heightCm: 175,
      weightKg: 74,
      waistCm: 82,
      neckCm: 38,
    });
    expect(bfMale).not.toBeNull();
    expect(bfMale!.bodyFatPct).toBeGreaterThan(10);
    expect(bfMale!.bodyFatPct).toBeLessThan(22);
    expect(bfMale!.leanMassKg).toBeGreaterThan(55);

    const bfFemale = computeUsNavyBodyFat({
      sex: 'female',
      heightCm: 160,
      weightKg: 54,
      waistCm: 68,
      neckCm: 31,
      hipCm: 94,
    });
    expect(bfFemale).not.toBeNull();
    expect(bfFemale!.bodyFatPct).toBeGreaterThan(16);
    expect(bfFemale!.bodyFatPct).toBeLessThan(30);
  });

  it('tracks Intermittent Fasting phases & daily meal intake cleanly', () => {
    const start = new Date(Date.now() - 13 * 3600000).toISOString();
    const status = getFastingStatus('if_16_8', start);
    expect(status.active).toBe(true);
    expect(status.elapsedHours).toBeGreaterThanOrEqual(12.9);
    expect(status.phaseId).toContain('Pembakaran Lemak');

    const intake = summarizeDailyIntake({
      dateISO: '2026-12-29',
      waterMl: 1250,
      meals: [
        { id: 'm1', name: 'Dada Ayam', kcal: 165, proteinG: 31, carbsG: 0, fatG: 4, loggedAtISO: '' },
        { id: 'm2', name: 'Nasi Merah', kcal: 166, proteinG: 4, carbsG: 35, fatG: 1, loggedAtISO: '' },
      ],
      updatedAtISO: '',
    });
    expect(intake.kcal).toBe(331);
    expect(intake.proteinG).toBe(35);
    expect(intake.waterMl).toBe(1250);
  });

  it('computes Spinlock Dumbbell Plate breakdown, Epley 1RM, RPE progressive overload, and Muscle Recovery Heatmap', async () => {
    const plates = calculateSpinlockPlates(12, 2.0);
    expect(plates.actualKg).toBe(12);
    expect(plates.platesPerSideKg).toEqual([5]);

    const plates95 = calculateSpinlockPlates(9.5, 2.0);
    expect(plates95.actualKg).toBe(9.5);
    expect(plates95.platesPerSideKg).toEqual([2.5, 1.25]);

    expect(estimate1RM(15, 10)).toBe(20);
    expect(getProgressiveOverloadAdvice(7, 1.25, 'id').action).toBe('increase');
    expect(getProgressiveOverloadAdvice(8, 1.25, 'id').action).toBe('hold');
    expect(getProgressiveOverloadAdvice(9.5, 1.25, 'id').action).toBe('deload');

    const nowMs = Date.now();
    const recovery = computeMuscleRecoveryMap(
      [
        {
          id: 'wk_1',
          dateISO: '2026-12-29',
          title: 'Chest Beginner',
          programId: 'chest_beginner',
          dayNumber: 1,
          durationSec: 900,
          kcal: 150,
          completedExercises: 12,
          totalExercises: 12,
          cameraValidReps: 40,
          cameraRejectedReps: 2,
          createdAtISO: new Date(nowMs - 2 * 3600000).toISOString(),
        },
      ],
      nowMs,
    );
    const chest = recovery.find((m) => m.id === 'chest');
    const calves = recovery.find((m) => m.id === 'calves');
    expect(chest!.recoveryPct).toBeLessThan(65);
    expect(calves!.recoveryPct).toBe(100);
  });

  it('computes Daily Readiness including Low-Impact Recovery mode, Achievement Badges, and syncs wellnessLogs/measurements', async () => {
    const base = await new CoachStore().getProfile();
    const peak = computeDailyReadiness(
      { dateISO: '2026-12-29', waterMl: 2000, sleepHours: 8, soreness: 1, meals: [], updatedAtISO: '' },
      base,
    );
    expect(peak.level).toBe('peak');

    const cycle = computeDailyReadiness(null, { ...base, recoveryMode: 'low_impact_cycle' });
    expect(cycle.level).toBe('recover');
    expect(cycle.labelId).toContain('Siklus');

    const badges = computeAchievementBadges({
      totalWorkouts: 5,
      streakDays: 7,
      totalCameraValidReps: 120,
      formAccuracyPct: 94,
      customCount: 2,
      waterHitToday: true,
      proteinHitToday: true,
      coupleCombinedWeek: 8,
      coupleGoal: 8,
    });
    expect(badges.every((b) => b.unlocked)).toBe(true);

    const merged = mergeClientState(
      {
        profile: base,
        dayLogs: {},
        runs: [],
        wellnessLogs: {
          '2026-12-29': { dateISO: '2026-12-29', waterMl: 1500, meals: [], updatedAtISO: '2026-12-29T08:00:00Z' },
        },
        measurements: [{ dateISO: '2026-12-29', waistCm: 80, neckCm: 37, updatedAtISO: '2026-12-29T08:00:00Z' }],
      },
      {
        profile: base,
        dayLogs: {},
        runs: [],
        wellnessLogs: {
          '2026-12-29': { dateISO: '2026-12-29', waterMl: 750, meals: [], updatedAtISO: '2026-12-29T06:00:00Z' },
        },
        measurements: [],
      },
    );
    expect(merged.wellnessLogs?.['2026-12-29']?.waterMl).toBe(1500);
    expect(merged.measurements?.length).toBe(1);
  });
});
