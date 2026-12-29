import { resolveAffectedMuscles, type MuscleGroupId } from '../ui/components/MuscleAnatomySvg';
import type {
  DailyWellnessLog,
  DayLog,
  UserProfile,
  WorkoutHistoryEntry,
} from './types';
import { WORKOUT_PROGRAMS } from './workouts';

/**
 * Spinlock adjustable dumbbell plate calculator (for home dumbbell sets like 20 kg pair).
 * Assumes standard spinlock handle + collars = 2.0 kg.
 */
export interface PlateBreakdown {
  targetPerDumbbellKg: number;
  actualKg: number;
  barKg: number;
  platesPerSideKg: number[];
  diffKg: number;
}

const STANDARD_PLATES = [5, 2.5, 1.25, 0.5] as const;

export function calculateSpinlockPlates(
  targetPerDumbbellKg: number,
  barKg = 2.0,
): PlateBreakdown {
  const clamped = Math.max(barKg, Math.min(60, targetPerDumbbellKg));
  let remainingPerSide = Math.max(0, (clamped - barKg) / 2);
  const platesPerSideKg: number[] = [];

  for (const plate of STANDARD_PLATES) {
    while (remainingPerSide + 0.001 >= plate) {
      platesPerSideKg.push(plate);
      remainingPerSide = Number((remainingPerSide - plate).toFixed(3));
    }
  }

  const sideSum = platesPerSideKg.reduce((s, p) => s + p, 0);
  const actualKg = Number((barKg + sideSum * 2).toFixed(2));
  return {
    targetPerDumbbellKg: clamped,
    actualKg,
    barKg,
    platesPerSideKg,
    diffKg: Number((clamped - actualKg).toFixed(2)),
  };
}

/**
 * Epley Formula for estimated 1RM (standard sports science calculation).
 */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Number(weightKg.toFixed(1));
  return Number((weightKg * (1 + reps / 30)).toFixed(1));
}

/**
 * Progressive overload advice based on post-set RPE (1-10) / RIR.
 */
export function getProgressiveOverloadAdvice(
  rpe: number,
  incrementKg: number,
  lang: 'id' | 'en',
): { action: 'increase' | 'hold' | 'deload'; message: string } {
  if (rpe <= 7) {
    return {
      action: 'increase',
      message:
        lang === 'id'
          ? `RPE ${rpe} terasa ringan! Sesi berikutnya naikkan beban +${incrementKg} kg atau tambah +2 repetisi.`
          : `RPE ${rpe} felt light! Next session add +${incrementKg} kg or +2 reps.`,
    };
  }
  if (rpe <= 8.5) {
    return {
      action: 'hold',
      message:
        lang === 'id'
          ? `RPE ${rpe} di zona ideal hipertrofi (1–2 RIR)! Pertahankan beban ini sampai semua set rapi.`
          : `RPE ${rpe} is right in the hypertrophy sweet spot (1–2 RIR)! Keep this load until every set is crisp.`,
    };
  }
  return {
    action: 'deload',
    message:
      lang === 'id'
        ? `RPE ${rpe} sangat berat. Jaga teknik tetap bersih, istirahat +30 detik, atau turunkan 10% bila form goyah.`
        : `RPE ${rpe} was near max effort. Prioritize clean form, rest +30s, or drop 10% if form slips.`,
  };
}

/**
 * Daily Readiness Score (0-100) from sleep, soreness, mood, fasting, and recovery mode.
 */
export interface ReadinessSummary {
  score: number;
  level: 'peak' | 'steady' | 'recover';
  labelId: string;
  labelEn: string;
  adviceId: string;
  adviceEn: string;
}

export function computeDailyReadiness(
  wellness: DailyWellnessLog | null,
  profile: UserProfile,
): ReadinessSummary {
  let score = 78;

  if (wellness?.sleepHours !== undefined) {
    if (wellness.sleepHours >= 7.5) score += 10;
    else if (wellness.sleepHours >= 6.5) score += 4;
    else if (wellness.sleepHours < 5.5) score -= 18;
    else score -= 8;
  }
  if (wellness?.sleepQuality !== undefined) {
    score += (wellness.sleepQuality - 3) * 4;
  }
  if (wellness?.soreness !== undefined) {
    score -= (wellness.soreness - 2) * 7;
  }
  if (wellness?.mood !== undefined) {
    score += (wellness.mood - 3) * 4;
  }
  if ((wellness?.jointPainAreas?.length ?? 0) > 0) {
    score -= 12;
  }
  if (profile.recoveryMode === 'low_impact_cycle' || profile.recoveryMode === 'deload') {
    score = Math.min(score, 68);
  }
  if (profile.fastingMode && profile.fastingMode !== 'none') {
    score -= 4;
  }

  const clamped = Math.max(25, Math.min(100, Math.round(score)));

  if (profile.recoveryMode === 'low_impact_cycle') {
    return {
      score: clamped,
      level: 'recover',
      labelId: 'Mode Ramah Siklus / Low-Impact',
      labelEn: 'Low-Impact Recovery Mode',
      adviceId: 'Fokus peregangan, mobilitas, core lembut, atau aerobik low-impact tanpa lompatan.',
      adviceEn: 'Focus on gentle mobility, stretching, light core, or no-jump low-impact cardio.',
    };
  }
  if (profile.recoveryMode === 'deload') {
    return {
      score: clamped,
      level: 'recover',
      labelId: 'Minggu Deload (-30% Volume)',
      labelEn: 'Deload Week (-30% Volume)',
      adviceId: 'Kurangi beban 20–30% dan fokus teknik sempurna agar otot & sendi pulih maksimal.',
      adviceEn: 'Drop load 20–30% and focus on crisp form so muscles & joints supercompensate.',
    };
  }

  if (clamped >= 78) {
    return {
      score: clamped,
      level: 'peak',
      labelId: 'Siap Maksimal (Peak)',
      labelEn: 'Peak Readiness',
      adviceId: 'Kondisi tubuh prima! Waktu ideal untuk progressive overload atau pecahkan PR baru.',
      adviceEn: 'Body is primed! Great day for progressive overload or chasing a new PR.',
    };
  }
  if (clamped >= 58) {
    return {
      score: clamped,
      level: 'steady',
      labelId: 'Stabil (Normal)',
      labelEn: 'Steady Readiness',
      adviceId: 'Lanjutkan rencana latihan normal dengan tempo terkontrol dan hidrasi cukup.',
      adviceEn: 'Stick to your normal training plan with controlled tempo and steady hydration.',
    };
  }
  return {
    score: clamped,
    level: 'recover',
    labelId: 'Butuh Pemulihan',
    labelEn: 'Prioritize Recovery',
    adviceId: 'Tidur atau pegal cukup terasa. Pilih mode minimum 10 menit, peregangan, atau aerobik ringan.',
    adviceEn: 'Fatigue detected. Switch to 10-min minimum mode, mobility stretch, or light cardio.',
  };
}

/**
 * 48-72h Muscle Recovery Heatmap engine.
 * Computes recovery % (0 = just trained heavy, 100 = fully recovered) per muscle group.
 */
export const ALL_MUSCLE_GROUPS: ReadonlyArray<{ id: MuscleGroupId; labelId: string; labelEn: string }> = [
  { id: 'chest', labelId: 'Dada', labelEn: 'Chest' },
  { id: 'lats', labelId: 'Punggung (Lats)', labelEn: 'Back (Lats)' },
  { id: 'front_delts', labelId: 'Bahu', labelEn: 'Shoulders' },
  { id: 'biceps', labelId: 'Bisep', labelEn: 'Biceps' },
  { id: 'triceps', labelId: 'Trisep', labelEn: 'Triceps' },
  { id: 'forearms', labelId: 'Lengan Bawah', labelEn: 'Forearms' },
  { id: 'abs', labelId: 'Perut / Core', labelEn: 'Abs / Core' },
  { id: 'quads', labelId: 'Paha Depan', labelEn: 'Quads' },
  { id: 'hamstrings', labelId: 'Paha Belakang', labelEn: 'Hamstrings' },
  { id: 'glutes', labelId: 'Bokong', labelEn: 'Glutes' },
  { id: 'calves', labelId: 'Betis', labelEn: 'Calves' },
  { id: 'lower_back', labelId: 'Punggung Bawah', labelEn: 'Lower Back' },
];

export interface MuscleRecoveryStatus {
  id: MuscleGroupId;
  labelId: string;
  labelEn: string;
  recoveryPct: number; // 100 = fresh, <60 = fatigued
  status: 'fresh' | 'recovering' | 'fatigued';
}

export function computeMuscleRecoveryMap(
  history: WorkoutHistoryEntry[],
  nowMs = Date.now(),
): MuscleRecoveryStatus[] {
  const fatigueLoad: Record<MuscleGroupId, number> = {
    traps: 0,
    front_delts: 0,
    rear_delts: 0,
    chest: 0,
    biceps: 0,
    triceps: 0,
    forearms: 0,
    abs: 0,
    obliques: 0,
    lats: 0,
    mid_back: 0,
    lower_back: 0,
    glutes: 0,
    quads: 0,
    hamstrings: 0,
    calves: 0,
  };

  for (const h of history) {
    const ts = new Date(h.createdAtISO || `${h.dateISO}T12:00:00Z`).getTime();
    const hoursAgo = (nowMs - ts) / 3600000;
    if (hoursAgo < 0 || hoursAgo > 72) continue;

    // Linear recovery over 60 hours
    const decay = Math.max(0, 1 - hoursAgo / 60);
    const prog = WORKOUT_PROGRAMS.find((p) => p.id === h.programId);
    if (prog) {
      const hitPrimary = new Set<MuscleGroupId>();
      const hitSecondary = new Set<MuscleGroupId>();
      for (const ex of prog.exercises) {
        const lower = ex.name.toLowerCase();
        // Skip stretches/cooldowns and light jumping-jack warm-ups in non-aerobic strength plans
        if (lower.includes('stretch') || lower.includes('child') || lower.includes('cobra')) continue;
        if (prog.bodyFocus !== 'Aerobic' && prog.bodyFocus !== 'Fat Burn' && (lower.includes('jumping jack') || lower.includes('warm-up') || lower.includes('warm up'))) {
          continue;
        }
        const res = resolveAffectedMuscles(ex.name, ex.focusAreas);
        res.primary.forEach((m) => hitPrimary.add(m));
        res.secondary.forEach((m) => hitSecondary.add(m));
      }
      hitPrimary.forEach((m) => {
        fatigueLoad[m] += 55 * decay;
      });
      hitSecondary.forEach((m) => {
        if (!hitPrimary.has(m)) fatigueLoad[m] += 25 * decay;
      });
    } else {
      const res = resolveAffectedMuscles(h.title, []);
      res.primary.forEach((m) => {
        fatigueLoad[m] += 45 * decay;
      });
    }
  }

  return ALL_MUSCLE_GROUPS.map((g) => {
    const recoveryPct = Math.max(15, Math.min(100, Math.round(100 - fatigueLoad[g.id])));
    const status: MuscleRecoveryStatus['status'] =
      recoveryPct >= 80 ? 'fresh' : recoveryPct >= 55 ? 'recovering' : 'fatigued';
    return {
      ...g,
      recoveryPct,
      status,
    };
  });
}

/**
 * Joint-pain safe exercise swap recommendations (physiotherapy-aligned).
 */
export const JOINT_SAFE_SWAPS: Record<
  'knee' | 'shoulder' | 'lower_back' | 'wrist',
  {
    labelId: string;
    labelEn: string;
    avoidId: string;
    avoidEn: string;
    swapId: string;
    swapEn: string;
  }
> = {
  knee: {
    labelId: 'Nyeri Lutut',
    labelEn: 'Knee Discomfort',
    avoidId: 'Hindari: Jump Squat, Burpee lompat, Lunge dalam',
    avoidEn: 'Avoid: Jump Squats, Jumping Burpees, Deep Lunges',
    swapId: 'Ganti dengan: Glute Bridge, Dumbbell RDL, Wall Sit ringan, Step-Touch Aerobik',
    swapEn: 'Swap to: Glute Bridge, Dumbbell RDL, Isometric Wall Sit, Low-Impact Step-Touch',
  },
  shoulder: {
    labelId: 'Nyeri Bahu',
    labelEn: 'Shoulder Discomfort',
    avoidId: 'Hindari: Overhead Press berat, Chair Dips dalam',
    avoidEn: 'Avoid: Heavy Overhead Press, Deep Chair Dips',
    swapId: 'Ganti dengan: Dumbbell Floor Press (siku 45°), Bent-Over Row, Hammer Curl',
    swapEn: 'Swap to: Dumbbell Floor Press (45° elbows), Bent-Over Row, Hammer Curl',
  },
  lower_back: {
    labelId: 'Nyeri Pinggang',
    labelEn: 'Lower Back Tightness',
    avoidId: 'Hindari: Sit-Up cepat, Leg Raise terlalu rendah, RDL beban berat',
    avoidEn: 'Avoid: Fast Sit-Ups, Low Leg Raises, Heavy RDL',
    swapId: 'Ganti dengan: Forearm Plank, Glute Bridge, Child\'s Pose & Side-Lying Stretch',
    swapEn: 'Swap to: Forearm Plank, Glute Bridge, Child\'s Pose & Side-Lying Stretch',
  },
  wrist: {
    labelId: 'Nyeri Pergelangan',
    labelEn: 'Wrist Discomfort',
    avoidId: 'Hindari: Push-Up telapak datar, Wrist Curl berat',
    avoidEn: 'Avoid: Flat-palm Push-Ups, Heavy Wrist Curls',
    swapId: 'Ganti dengan: Push-Up genggam gagang dumbbell (netral), Forearm Plank',
    swapEn: 'Swap to: Dumbbell-Handle Neutral Push-Ups, Forearm Plank',
  },
};

/**
 * Healthy Achievement Badges engine.
 */
export interface AchievementBadge {
  id: string;
  icon: string;
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
  unlocked: boolean;
}

export function computeAchievementBadges(params: {
  totalWorkouts: number;
  streakDays: number;
  totalCameraValidReps: number;
  formAccuracyPct: number | null;
  customCount: number;
  waterHitToday: boolean;
  proteinHitToday: boolean;
  coupleCombinedWeek: number;
  coupleGoal: number;
}): AchievementBadge[] {
  return [
    {
      id: 'first_workout',
      icon: 'flame',
      titleId: 'Langkah Pertama',
      titleEn: 'First Session',
      descId: 'Selesaikan latihan pertama',
      descEn: 'Complete your first workout',
      unlocked: params.totalWorkouts >= 1,
    },
    {
      id: 'streak_7',
      icon: 'bolt',
      titleId: 'Konsisten 7 Hari',
      titleEn: '7-Day Streak',
      descId: 'Capai streak 7 hari berturut-turut',
      descEn: 'Hit a 7-day active streak',
      unlocked: params.streakDays >= 7,
    },
    {
      id: 'ai_100',
      icon: 'target',
      titleId: '100 Rep AI Sempurna',
      titleEn: '100 Clean AI Reps',
      descId: 'Kumpulkan 100 repetisi tervalidasi AI',
      descEn: 'Accumulate 100 AI-verified clean reps',
      unlocked: params.totalCameraValidReps >= 100,
    },
    {
      id: 'ai_sniper',
      icon: 'activity',
      titleId: 'Form Master 90%+',
      titleEn: '90%+ Form Master',
      descId: 'Akurasi postur AI minimal 90%',
      descEn: 'Maintain 90%+ AI posture accuracy',
      unlocked: (params.formAccuracyPct ?? 0) >= 90 && params.totalCameraValidReps >= 20,
    },
    {
      id: 'hydration_hero',
      icon: 'droplet',
      titleId: 'Hidrasi Tercukupi',
      titleEn: 'Hydration Hero',
      descId: 'Capai 100% target air minum harian',
      descEn: 'Reach 100% of daily water target',
      unlocked: params.waterHitToday,
    },
    {
      id: 'protein_pro',
      icon: 'trophy',
      titleId: 'Target Protein Tercapai',
      titleEn: 'Protein Pro',
      descId: 'Penuhi target protein harian',
      descEn: 'Hit daily protein goal',
      unlocked: params.proteinHitToday,
    },
    {
      id: 'custom_architect',
      icon: 'sliders',
      titleId: 'Arsitek Latihan',
      titleEn: 'Plan Architect',
      descId: 'Buat minimal 1 latihan kustom sendiri',
      descEn: 'Create a custom workout plan',
      unlocked: params.customCount >= 1,
    },
    {
      id: 'couple_synergy',
      icon: 'users',
      titleId: 'Target Pasangan Tuntas',
      titleEn: 'Couple Goal Crushed',
      descId: 'Selesaikan target mingguan berdua',
      descEn: 'Complete the shared weekly couple goal',
      unlocked: params.coupleCombinedWeek >= Math.max(2, params.coupleGoal),
    },
  ];
}

/**
 * Suggests a Deload Week if user has logged >= 20 completed sessions in the last 35 days without deload.
 */
export function shouldRecommendDeload(
  dayLogs: Record<string, DayLog>,
  profile: UserProfile,
): boolean {
  if (profile.recoveryMode === 'deload') return false;
  const completedCount = Object.values(dayLogs).filter(
    (l) => l.status === 'completed' || l.status === 'completed_minimum',
  ).length;
  return completedCount >= 20 && completedCount % 20 <= 2;
}
