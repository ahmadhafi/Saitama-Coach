import type { SetLogEntry } from './types';

export interface WeightEvaluationInput {
  exerciseName: string;
  currentWeightKg: number;
  sets: ReadonlyArray<Pick<SetLogEntry, 'actualReps' | 'goodForm'>>;
  prescribedSets: number;
  topReps: number;
  incrementKg: number;
  maxWeightKg: number;
  isDeload: boolean;
  isReducedMode: boolean;
}

export interface WeightEvaluationResult {
  nextWeightKg: number;
  increased: boolean;
  atCap: boolean;
  tempoNote?: string;
  message: string;
}

function roundToQuarter(kg: number): number {
  return Math.round(kg * 100) / 100;
}

/**
 * Double progression rule:
 * Raise dumbbell weight ONLY when ALL prescribed working sets hit the top of the rep range
 * AND EVERY set was performed with good form, outside deload / reduced mode, up to the 20 kg cap.
 */
export function evaluateNextWeight(input: WeightEvaluationInput): WeightEvaluationResult {
  const {
    exerciseName,
    currentWeightKg,
    sets,
    prescribedSets,
    topReps,
    incrementKg,
    maxWeightKg,
    isDeload,
    isReducedMode,
  } = input;

  if (isReducedMode) {
    return {
      nextWeightKg: currentWeightKg,
      increased: false,
      atCap: currentWeightKg >= maxWeightKg,
      message: `${exerciseName}: hold ${currentWeightKg} kg (reduced mode pauses increases).`,
    };
  }

  if (isDeload) {
    return {
      nextWeightKg: currentWeightKg,
      increased: false,
      atCap: currentWeightKg >= maxWeightKg,
      message: `${exerciseName}: hold ${currentWeightKg} kg (deload week).`,
    };
  }

  const enoughSets = sets.length >= prescribedSets;
  const relevantSets = sets.slice(0, prescribedSets);
  const allTopReps = enoughSets && relevantSets.every((s) => s.actualReps >= topReps);
  const allGoodForm = enoughSets && relevantSets.every((s) => s.goodForm);

  if (allTopReps && allGoodForm) {
    if (currentWeightKg >= maxWeightKg) {
      return {
        nextWeightKg: maxWeightKg,
        increased: false,
        atCap: true,
        tempoNote: 'At 20 kg DB cap: add 3s lowering tempo or 2s bottom pause.',
        message: `${exerciseName}: at ${maxWeightKg} kg cap — keep weight and slow tempo (3s eccentric / 2s pause).`,
      };
    }

    const nextWeightKg = Math.min(maxWeightKg, roundToQuarter(currentWeightKg + incrementKg));
    return {
      nextWeightKg,
      increased: true,
      atCap: nextWeightKg >= maxWeightKg,
      message: `${exerciseName}: all ${prescribedSets} sets hit ${topReps} clean reps -> raise to ${nextWeightKg} kg.`,
    };
  }

  if (!enoughSets) {
    return {
      nextWeightKg: currentWeightKg,
      increased: false,
      atCap: currentWeightKg >= maxWeightKg,
      message: `${exerciseName}: hold ${currentWeightKg} kg (complete all ${prescribedSets} sets).`,
    };
  }

  if (!allGoodForm) {
    return {
      nextWeightKg: currentWeightKg,
      increased: false,
      atCap: currentWeightKg >= maxWeightKg,
      message: `${exerciseName}: hold ${currentWeightKg} kg (form fault recorded — repeat for clean reps).`,
    };
  }

  return {
    nextWeightKg: currentWeightKg,
    increased: false,
    atCap: currentWeightKg >= maxWeightKg,
    message: `${exerciseName}: hold ${currentWeightKg} kg (build all sets to ${topReps} reps).`,
  };
}

/**
 * Splits a Saitama finisher session total into balanced descending sets.
 */
export function splitFinisherSets(totalReps: number): number[] {
  if (totalReps <= 0) return [];
  if (totalReps <= 12) return [totalReps];
  let numSets = 3;
  if (totalReps >= 45) numSets = 4;
  if (totalReps >= 80) numSets = 5;

  const base = Math.floor(totalReps / numSets);
  const rem = totalReps % numSets;
  return Array.from({ length: numSets }, (_, i) => base + (i < rem ? 1 : 0));
}

/**
 * Computes Saitama finisher target session total for a given plan week (1..52).
 * Starts at half of baseline max and ramps piecewise linearly:
 *   Week 1 -> max(4, round(0.5 * baselineMax))
 *   Week 13 (end of March) -> 40
 *   Week 26 (end of June) -> 60
 *   Week 39 (end of September) -> 80
 *   Weeks 50-52 (December) -> 100
 */
export function computeFinisherTarget(
  baselineMax: number,
  planWeek: number,
  isDeload: boolean,
  isReducedMode: boolean,
): number {
  const start = Math.max(4, Math.min(35, Math.round(baselineMax * 0.5)));
  const w = Math.max(1, Math.min(52, planWeek));

  let baseTarget: number;
  if (w <= 13) {
    baseTarget = start + ((40 - start) * (w - 1)) / 12;
  } else if (w <= 26) {
    baseTarget = 40 + ((60 - 40) * (w - 13)) / 13;
  } else if (w <= 39) {
    baseTarget = 60 + ((80 - 60) * (w - 26)) / 13;
  } else if (w <= 50) {
    baseTarget = 80 + ((100 - 80) * (w - 39)) / 11;
  } else {
    baseTarget = 100;
  }

  let rounded = Math.round(baseTarget);
  if (isDeload) {
    rounded = Math.max(4, Math.round(rounded * (2 / 3)));
  }
  if (isReducedMode) {
    rounded = Math.max(4, Math.round(rounded * 0.5));
  }
  return rounded;
}

export function isDeloadWeek(planWeek: number): boolean {
  return planWeek > 0 && planWeek % 4 === 0 && planWeek < 52;
}

export function roundHalfKm(km: number): number {
  return Math.max(1, Math.round(km * 2) / 2);
}
