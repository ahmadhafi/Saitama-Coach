import type {
  ActivityLevel,
  BiologicalSex,
  BodyMeasurementEntry,
  DailyWellnessLog,
  FastingMode,
  NutritionGoal,
  UserProfile,
} from './types';

export interface DailyNutritionTargets {
  bmr: number;
  tdee: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
  workoutWaterBonusMl: number;
}

export interface IndonesianMealPreset {
  id: string;
  nameId: string;
  nameEn: string;
  portion: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  category: 'protein' | 'carb' | 'snack' | 'drink';
}

/**
 * Curated everyday Indonesian nutritionist-aligned quick-log foods (TKPI / Kemenkes RI references).
 */
export const INDONESIAN_MEAL_PRESETS: ReadonlyArray<IndonesianMealPreset> = [
  { id: 'dada_ayam', nameId: 'Dada Ayam Panggang/Rebus', nameEn: 'Grilled Chicken Breast', portion: '100g', kcal: 165, proteinG: 31, carbsG: 0, fatG: 4, category: 'protein' },
  { id: 'telur_rebus', nameId: 'Telur Rebus Utuh', nameEn: 'Boiled Egg (1 large)', portion: '1 butir', kcal: 78, proteinG: 6, carbsG: 1, fatG: 5, category: 'protein' },
  { id: 'putih_telur', nameId: 'Putih Telur Rebus (3 btr)', nameEn: 'Egg Whites (3)', portion: '3 butir', kcal: 51, proteinG: 11, carbsG: 0, fatG: 0, category: 'protein' },
  { id: 'tempe', nameId: 'Tempe Kukus / Panggang', nameEn: 'Steamed Tempeh', portion: '100g', kcal: 193, proteinG: 20, carbsG: 8, fatG: 11, category: 'protein' },
  { id: 'tahu', nameId: 'Tahu Putih Kukus / Tumis', nameEn: 'Steamed Tofu', portion: '100g', kcal: 80, proteinG: 8, carbsG: 2, fatG: 5, category: 'protein' },
  { id: 'ikan_kembung', nameId: 'Ikan Kembung Bakar/Kukus', nameEn: 'Grilled Mackerel', portion: '100g', kcal: 167, proteinG: 22, carbsG: 0, fatG: 9, category: 'protein' },
  { id: 'ikan_tuna', nameId: 'Ikan Tuna / Tongkol', nameEn: 'Tuna Steak / Canned', portion: '100g', kcal: 132, proteinG: 28, carbsG: 0, fatG: 1, category: 'protein' },
  { id: 'daging_sapi', nameId: 'Daging Sapi Tanpa Lemak', nameEn: 'Lean Beef', portion: '100g', kcal: 190, proteinG: 26, carbsG: 0, fatG: 9, category: 'protein' },
  { id: 'whey_scoop', nameId: 'Whey Protein (1 Scoop)', nameEn: 'Whey Protein Scoop', portion: '30g', kcal: 120, proteinG: 24, carbsG: 3, fatG: 1, category: 'protein' },
  { id: 'nasi_putih', nameId: 'Nasi Putih (1 Centong)', nameEn: 'Steamed White Rice', portion: '150g', kcal: 195, proteinG: 4, carbsG: 43, fatG: 0, category: 'carb' },
  { id: 'nasi_merah', nameId: 'Nasi Merah (1 Centong)', nameEn: 'Brown / Red Rice', portion: '150g', kcal: 166, proteinG: 4, carbsG: 35, fatG: 1, category: 'carb' },
  { id: 'oatmeal', nameId: 'Oatmeal Masak', nameEn: 'Rolled Oats', portion: '50g kering', kcal: 190, proteinG: 7, carbsG: 33, fatG: 3, category: 'carb' },
  { id: 'ubi_rebus', nameId: 'Ubi Cilembu / Kentang Rebus', nameEn: 'Boiled Sweet Potato', portion: '150g', kcal: 130, proteinG: 2, carbsG: 30, fatG: 0, category: 'carb' },
  { id: 'roti_gandum', nameId: 'Roti Gandum Utuh (2 lbr)', nameEn: 'Whole Wheat Bread (2)', portion: '2 lembar', kcal: 160, proteinG: 7, carbsG: 28, fatG: 2, category: 'carb' },
  { id: 'pisang', nameId: 'Pisang Ambon / Cavendish', nameEn: 'Banana (Pre-Workout)', portion: '1 buah', kcal: 105, proteinG: 1, carbsG: 27, fatG: 0, category: 'snack' },
  { id: 'alpukat', nameId: 'Alpukat Segar (½ Buah)', nameEn: 'Half Avocado', portion: '100g', kcal: 160, proteinG: 2, carbsG: 9, fatG: 15, category: 'snack' },
  { id: 'sayur_tumis', nameId: 'Sayur Bening / Tumis Brokoli', nameEn: 'Steamed Greens / Broccoli', portion: '1 mangkuk', kcal: 55, proteinG: 3, carbsG: 9, fatG: 1, category: 'snack' },
  { id: 'kurma', nameId: 'Kurma (3 Butir — Buka/Energi)', nameEn: 'Dates (3 pcs)', portion: '3 butir', kcal: 70, proteinG: 1, carbsG: 18, fatG: 0, category: 'snack' },
  { id: 'kacang_almond', nameId: 'Kacang Almond / Mete Sangrai', nameEn: 'Roasted Almonds', portion: '25g', kcal: 145, proteinG: 5, carbsG: 5, fatG: 12, category: 'snack' },
  { id: 'susu_lowfat', nameId: 'Susu Low-Fat / Kedelai', nameEn: 'Low-Fat / Soy Milk', portion: '250ml', kcal: 110, proteinG: 8, carbsG: 12, fatG: 3, category: 'drink' },
  { id: 'yogurt_plain', nameId: 'Greek Yogurt Plain', nameEn: 'Plain Greek Yogurt', portion: '150g', kcal: 100, proteinG: 14, carbsG: 6, fatG: 2, category: 'drink' },
  { id: 'kopi_hitam', nameId: 'Kopi Hitam Tanpa Gula', nameEn: 'Black Coffee (Pre-Workout)', portion: '1 cangkir', kcal: 5, proteinG: 0, carbsG: 1, fatG: 0, category: 'drink' },
];

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

/**
 * Evidence-based Mifflin-St Jeor BMR, TDEE, ISSN sports nutrition macros, and hydration calculation.
 */
export function computeNutritionTargets(
  profile: UserProfile,
  latestWeightKg?: number,
  workedOutToday = false,
): DailyNutritionTargets {
  const weightKg = Math.max(35, Math.min(200, latestWeightKg ?? profile.weightKg ?? 65));
  const heightCm = Math.max(120, Math.min(220, profile.heightCm || 168));
  const age = Math.max(15, Math.min(85, profile.ageYears ?? 25));
  const sex: BiologicalSex = profile.sex ?? 'male';
  const goal: NutritionGoal = profile.nutritionGoal ?? 'maintain';
  const activity: ActivityLevel = profile.activityLevel ?? 'moderate';

  // Mifflin-St Jeor Equation (clinical nutrition standard)
  const bmrRaw = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
  const bmr = Math.round(bmrRaw);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIER[activity]);

  let calories = tdee;
  if (goal === 'cut') calories = Math.max(sex === 'female' ? 1250 : 1500, tdee - 400);
  else if (goal === 'lean_bulk') calories = tdee + 250;

  // Protein: 1.8g/kg for maintain/bulk, 2.0g/kg during cut to preserve lean muscle mass (ISSN)
  const proteinPerKg = goal === 'cut' ? 2.0 : 1.8;
  const proteinG = Math.round(weightKg * proteinPerKg);
  const fatKcal = Math.round(calories * 0.27);
  const fatG = Math.round(fatKcal / 9);
  const carbsKcal = Math.max(200, calories - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(carbsKcal / 4);

  // Hydration: 35 ml/kg base + 500 ml workout sweat replacement
  const baseWater = Math.round((weightKg * 35) / 50) * 50;
  const workoutWaterBonusMl = workedOutToday ? 500 : 0;

  return {
    bmr,
    tdee,
    calories,
    proteinG,
    carbsG,
    fatG,
    waterMl: baseWater + workoutWaterBonusMl,
    workoutWaterBonusMl,
  };
}

export function summarizeDailyIntake(log: DailyWellnessLog | null): {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
} {
  if (!log) return { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, waterMl: 0 };
  let kcal = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  for (const m of log.meals ?? []) {
    kcal += m.kcal;
    proteinG += m.proteinG;
    carbsG += m.carbsG;
    fatG += m.fatG;
  }
  return {
    kcal: Math.round(kcal),
    proteinG: Math.round(proteinG),
    carbsG: Math.round(carbsG),
    fatG: Math.round(fatG),
    waterMl: Math.round(log.waterMl ?? 0),
  };
}

/**
 * US Navy circumference method for Body Fat % and Lean Body Mass estimation.
 */
export function computeUsNavyBodyFat(params: {
  sex: BiologicalSex;
  heightCm: number;
  weightKg: number;
  waistCm: number;
  neckCm: number;
  hipCm?: number;
}): { bodyFatPct: number; leanMassKg: number; categoryId: string; categoryEn: string } | null {
  const { sex, heightCm, weightKg, waistCm, neckCm, hipCm } = params;
  if (heightCm <= 0 || waistCm <= 0 || neckCm <= 0) return null;

  let bf = 0;
  if (sex === 'male') {
    const diff = waistCm - neckCm;
    if (diff <= 1) return null;
    bf = 495 / (1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(heightCm)) - 450;
  } else {
    const hip = hipCm ?? waistCm + 18;
    const sum = waistCm + hip - neckCm;
    if (sum <= 1) return null;
    bf = 495 / (1.29579 - 0.35004 * Math.log10(sum) + 0.221 * Math.log10(heightCm)) - 450;
  }

  const clamped = Math.max(4, Math.min(55, Number(bf.toFixed(1))));
  const leanMassKg = Number((weightKg * (1 - clamped / 100)).toFixed(1));

  let categoryId = 'Sehat / Bugar';
  let categoryEn = 'Fitness';
  if (sex === 'male') {
    if (clamped < 14) { categoryId = 'Atletis'; categoryEn = 'Athletic'; }
    else if (clamped < 18) { categoryId = 'Bugar (Fitness)'; categoryEn = 'Fitness'; }
    else if (clamped < 25) { categoryId = 'Normal'; categoryEn = 'Acceptable'; }
    else { categoryId = 'Perlu Cutting'; categoryEn = 'Above Average'; }
  } else {
    if (clamped < 21) { categoryId = 'Atletis'; categoryEn = 'Athletic'; }
    else if (clamped < 25) { categoryId = 'Bugar (Fitness)'; categoryEn = 'Fitness'; }
    else if (clamped < 32) { categoryId = 'Normal'; categoryEn = 'Acceptable'; }
    else { categoryId = 'Perlu Cutting'; categoryEn = 'Above Average'; }
  }

  return { bodyFatPct: clamped, leanMassKg, categoryId, categoryEn };
}

export function getFastingStatus(mode: FastingMode, startISO?: string, nowMs = Date.now()): {
  active: boolean;
  elapsedHours: number;
  targetHours: number;
  pct: number;
  phaseId: string;
  phaseEn: string;
  tipId: string;
  tipEn: string;
} {
  if (mode === 'none') {
    return {
      active: false,
      elapsedHours: 0,
      targetHours: 16,
      pct: 0,
      phaseId: 'Mode Puasa Mati',
      phaseEn: 'Fasting Mode Off',
      tipId: 'Aktifkan Intermittent Fasting 16:8 atau Mode Puasa di Pengaturan.',
      tipEn: 'Enable Intermittent Fasting 16:8 or Fasting Mode in Settings.',
    };
  }
  const targetHours = mode === 'ramadan' ? 13.5 : 16;
  const elapsedHours = startISO
    ? Math.max(0, (nowMs - new Date(startISO).getTime()) / 3600000)
    : 0;
  const pct = Math.min(100, Math.round((elapsedHours / targetHours) * 100));
  const done = elapsedHours >= targetHours;

  return {
    active: Boolean(startISO),
    elapsedHours: Number(elapsedHours.toFixed(1)),
    targetHours,
    pct,
    phaseId: !startISO
      ? 'Siap Mulai Puasa'
      : done
        ? 'Jendela Makan Terbuka!'
        : elapsedHours >= 12
          ? 'Fase Pembakaran Lemak (Fat-Burn)'
          : 'Fase Puasa Aktif',
    phaseEn: !startISO
      ? 'Ready to Start Fast'
      : done
        ? 'Eating Window Open!'
        : elapsedHours >= 12
          ? 'Fat-Burning Zone'
          : 'Fasting Active',
    tipId:
      mode === 'ramadan'
        ? 'Latihan terbaik 45 menit sebelum berbuka (intensitas sedang) atau 90 menit setelah berbuka.'
        : 'Prioritaskan air putih & elektrolit saat puasa; penuhi 30–40g protein saat berbuka.',
    tipEn:
      mode === 'ramadan'
        ? 'Best training window: 45 min before iftar (moderate) or 90 min after breaking fast.'
        : 'Stay hydrated during fast; break your fast with 30–40g lean protein.',
  };
}

export function getLatestMeasurement(list: BodyMeasurementEntry[]): BodyMeasurementEntry | null {
  if (list.length === 0) return null;
  return [...list].sort((a, b) => b.dateISO.localeCompare(a.dateISO))[0] ?? null;
}
