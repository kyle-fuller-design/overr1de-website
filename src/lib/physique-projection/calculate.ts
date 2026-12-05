/**
 * Physique projection calculations.
 *
 * See `methodology.md` for the public-facing model, rates, and suitability rules.
 * All mass inputs/outputs are kilograms unless noted.
 *
 * Single public timeframe engine for both By Weight and By Body Fat modes:
 * weekly reduction as % of **remaining** body weight (0.50% / 0.75% / 1.00%).
 * Exceptionally lean body-fat targets omit automated timeframes pending assessment.
 */

import {
  assessSuitability,
  minimumGoalWeightKg,
  targetRequiresTimeframeAssessment,
  TIMEFRAME_ASSESSMENT_COPY,
  type GoalMode,
  type ProjectionInputs,
  type SuitabilityFailureCode,
} from './validation';

/** Weekly remaining-weight reduction rates (illustrative mathematical scenarios). */
export const WEEKLY_RATES = {
  slower: 0.005,
  midpoint: 0.0075,
  faster: 0.01,
} as const;

/**
 * Legacy absolute weekly cap previously applied to the public model.
 * Retained for comparison / review only — not used by the provisional uncapped model.
 */
export const FASTER_WEEKLY_CAP_KG = 1;

/**
 * When false (current provisional model), scenarios use % of remaining body weight only.
 * Flip / reintroduce a kg cap only after suitability review.
 */
export const PUBLIC_MODEL_APPLIES_WEEKLY_KG_CAP = false;

/**
 * Conservative absolute weekly reference drawn from general-population guidance
 * (≈ ACSM ≤ ~0.9–1.0 kg/week). Used only to flag higher-weight scenarios for review —
 * not applied as a calculation cap in the provisional model.
 */
export const CONSERVATIVE_ABSOLUTE_WEEKLY_REVIEW_KG = 1;

const MAX_WEEKS = 260;
const WEIGHT_EPSILON_KG = 0.05;

export type TimeframeResult = {
  slowerWeeks: number;
  midpointWeeks: number;
  fasterWeeks: number;
  /** Inclusive display range — slower → faster. */
  minWeeks: number;
  maxWeeks: number;
};

export type WeightLossProjection = {
  mode: 'weight_loss';
  currentWeightKg: number;
  goalWeightKg: number;
  totalReductionKg: number;
  timeframe: TimeframeResult;
};

export type BodyCompositionProjection = {
  mode: 'body_composition';
  currentWeightKg: number;
  currentBodyFatPct: number;
  targetBodyFatPct: number;
  leanBodyMassKg: number;
  currentFatMassKg: number;
  projectedWeightKg: number;
  projectedFatMassKg: number;
  fatMassReductionKg: number;
  /**
   * Present for eligible automated projections at/above the sex-aware floor.
   * Null when composition is illustrated but timeframe needs individual assessment.
   */
  timeframe: TimeframeResult | null;
  requiresTimeframeAssessment: boolean;
  timeframeAssessmentMessage: string | null;
};

export type ProjectionSuccess = {
  ok: true;
  projection: WeightLossProjection | BodyCompositionProjection;
};

export type ProjectionFailure = {
  ok: false;
  code: SuitabilityFailureCode;
  message: string;
};

export type ProjectionResult = ProjectionSuccess | ProjectionFailure;

/** First-week loss under the faster illustrative scenario (uncapped %). */
export function fasterScenarioFirstWeekLossKg(startKg: number): number {
  return startKg * WEEKLY_RATES.faster;
}

/**
 * True when the faster scenario’s first-week absolute loss exceeds the conservative
 * absolute weekly reference. Does not gate projections — flags for professional review.
 */
export function requiresProfessionalRateReview(startKg: number): boolean {
  return fasterScenarioFirstWeekLossKg(startKg) > CONSERVATIVE_ABSOLUTE_WEEKLY_REVIEW_KG;
}

/**
 * Simulate complete weeks until `startKg` reaches `goalKg` using a % of remaining weight.
 * Durations are whole weeks (any remaining deficit past the epsilon requires another week).
 * Optional `weeklyCapKg` is for legacy / review comparisons only.
 */
export function weeksToGoal(options: {
  startKg: number;
  goalKg: number;
  weeklyRate: number;
  weeklyCapKg?: number;
}): number {
  const { startKg, goalKg, weeklyRate, weeklyCapKg } = options;

  if (!(startKg > goalKg + WEIGHT_EPSILON_KG)) return 0;
  if (weeklyRate <= 0) return MAX_WEEKS;

  let weight = startKg;
  let weeks = 0;

  while (weight - goalKg > WEIGHT_EPSILON_KG && weeks < MAX_WEEKS) {
    const remaining = weight - goalKg;
    let loss = weight * weeklyRate;
    if (weeklyCapKg != null) {
      loss = Math.min(loss, weeklyCapKg);
    }
    loss = Math.min(loss, remaining);
    if (loss <= 0) break;
    weight -= loss;
    weeks += 1;
  }

  return weeks;
}

export function calculateTimeframe(startKg: number, goalKg: number): TimeframeResult {
  const weeklyCapKg = PUBLIC_MODEL_APPLIES_WEEKLY_KG_CAP
    ? FASTER_WEEKLY_CAP_KG
    : undefined;

  const slowerWeeks = weeksToGoal({
    startKg,
    goalKg,
    weeklyRate: WEEKLY_RATES.slower,
    weeklyCapKg,
  });
  const midpointWeeks = weeksToGoal({
    startKg,
    goalKg,
    weeklyRate: WEEKLY_RATES.midpoint,
    weeklyCapKg,
  });
  const fasterWeeks = weeksToGoal({
    startKg,
    goalKg,
    weeklyRate: WEEKLY_RATES.faster,
    weeklyCapKg,
  });

  // With ordered rates and no selective caps, faster ≤ midpoint ≤ slower is expected.
  const minWeeks = Math.min(fasterWeeks, midpointWeeks, slowerWeeks);
  const maxWeeks = Math.max(fasterWeeks, midpointWeeks, slowerWeeks);

  return { slowerWeeks, midpointWeeks, fasterWeeks, minWeeks, maxWeeks };
}

/**
 * Series of remaining weights for graphing a scenario (week 0 = start).
 * Uses the same remaining-weight step as {@link weeksToGoal}. When capped by
 * `maxPoints` before the goal, the final point snaps to `goalKg` at the week
 * count from {@link weeksToGoal} so graph labels stay aligned with the timeframe.
 */
export function projectionSeries(options: {
  startKg: number;
  goalKg: number;
  weeklyRate: number;
  weeklyCapKg?: number;
  maxPoints?: number;
}): { week: number; weightKg: number }[] {
  const { startKg, goalKg, weeklyRate, weeklyCapKg, maxPoints = 120 } = options;
  const points: { week: number; weightKg: number }[] = [{ week: 0, weightKg: startKg }];

  if (!(startKg > goalKg + WEIGHT_EPSILON_KG) || weeklyRate <= 0) {
    return points;
  }

  const targetWeeks = weeksToGoal({ startKg, goalKg, weeklyRate, weeklyCapKg });
  const limit = Math.min(maxPoints, Math.max(targetWeeks, 1));

  let weight = startKg;
  let week = 0;

  while (weight - goalKg > WEIGHT_EPSILON_KG && week < limit) {
    const remaining = weight - goalKg;
    let loss = weight * weeklyRate;
    if (weeklyCapKg != null) loss = Math.min(loss, weeklyCapKg);
    loss = Math.min(loss, remaining);
    if (loss <= 0) break;
    weight -= loss;
    week += 1;
    points.push({ week, weightKg: weight });
  }

  const last = points[points.length - 1]!;
  if (last.weightKg > goalKg + WEIGHT_EPSILON_KG) {
    // Snap to goal at the engine week count — never invent an extra week beyond weeksToGoal.
    const snapWeek = Math.min(Math.max(targetWeeks, last.week), maxPoints);
    if (last.week === snapWeek) {
      last.weightKg = goalKg;
    } else {
      points.push({ week: snapWeek, weightKg: goalKg });
    }
  } else if (last.weightKg < goalKg) {
    last.weightKg = goalKg;
  }

  return points;
}

/** Cap applied to graph series — mirrors the active public timeframe model. */
export function publicModelWeeklyCapKg(): number | undefined {
  return PUBLIC_MODEL_APPLIES_WEEKLY_KG_CAP ? FASTER_WEEKLY_CAP_KG : undefined;
}

export function leanBodyMassKg(weightKg: number, bodyFatPct: number): number {
  return weightKg * (1 - bodyFatPct / 100);
}

export function projectedWeightFromBodyFat(
  weightKg: number,
  currentBodyFatPct: number,
  targetBodyFatPct: number,
): {
  leanBodyMassKg: number;
  currentFatMassKg: number;
  projectedWeightKg: number;
  projectedFatMassKg: number;
  fatMassReductionKg: number;
} {
  const lbm = leanBodyMassKg(weightKg, currentBodyFatPct);
  const currentFat = weightKg - lbm;
  const projected = lbm / (1 - targetBodyFatPct / 100);
  const projectedFat = projected - lbm;

  return {
    leanBodyMassKg: lbm,
    currentFatMassKg: currentFat,
    projectedWeightKg: projected,
    projectedFatMassKg: projectedFat,
    fatMassReductionKg: weightKg - projected,
  };
}

export function calculateProjection(inputs: ProjectionInputs): ProjectionResult {
  const suitability = assessSuitability(inputs);
  if (!suitability.ok) {
    return suitability;
  }

  if (inputs.mode === 'weight_loss') {
    const goalWeightKg = inputs.currentWeightKg - inputs.desiredLossKg;
    const timeframe = calculateTimeframe(inputs.currentWeightKg, goalWeightKg);

    if (timeframe.maxWeeks <= 0 || timeframe.minWeeks >= MAX_WEEKS) {
      return {
        ok: false,
        code: 'projection_not_meaningful',
        message:
          'We cannot generate a reliable illustrative projection from these inputs. Apply for an individual assessment.',
      };
    }

    return {
      ok: true,
      projection: {
        mode: 'weight_loss',
        currentWeightKg: inputs.currentWeightKg,
        goalWeightKg,
        totalReductionKg: inputs.desiredLossKg,
        timeframe,
      },
    };
  }

  const composition = projectedWeightFromBodyFat(
    inputs.currentWeightKg,
    inputs.currentBodyFatPct,
    inputs.targetBodyFatPct,
  );

  const goalFloor = minimumGoalWeightKg(inputs.heightCm);
  if (composition.projectedWeightKg < goalFloor - 1e-6) {
    return {
      ok: false,
      code: 'goal_too_low',
      message:
        'That goal weight sits below a conservative threshold for this tool. Apply for a personalised assessment.',
    };
  }

  if (composition.fatMassReductionKg < 1) {
    return {
      ok: false,
      code: 'projection_not_meaningful',
      message:
        'We cannot generate a reliable illustrative projection from these inputs. Apply for an individual assessment.',
    };
  }

  // Sex is guaranteed by assessSuitability in body-composition mode.
  const sex = inputs.sex!;
  const needsTimeframeAssessment = targetRequiresTimeframeAssessment(
    sex,
    inputs.targetBodyFatPct,
  );

  if (needsTimeframeAssessment) {
    return {
      ok: true,
      projection: {
        mode: 'body_composition',
        currentWeightKg: inputs.currentWeightKg,
        currentBodyFatPct: inputs.currentBodyFatPct,
        targetBodyFatPct: inputs.targetBodyFatPct,
        leanBodyMassKg: composition.leanBodyMassKg,
        currentFatMassKg: composition.currentFatMassKg,
        projectedWeightKg: composition.projectedWeightKg,
        projectedFatMassKg: composition.projectedFatMassKg,
        fatMassReductionKg: composition.fatMassReductionKg,
        timeframe: null,
        requiresTimeframeAssessment: true,
        timeframeAssessmentMessage: TIMEFRAME_ASSESSMENT_COPY,
      },
    };
  }

  const timeframe = calculateTimeframe(
    inputs.currentWeightKg,
    composition.projectedWeightKg,
  );

  if (timeframe.maxWeeks <= 0 || timeframe.minWeeks >= MAX_WEEKS) {
    return {
      ok: false,
      code: 'projection_not_meaningful',
      message:
        'We cannot generate a reliable illustrative projection from these inputs. Apply for an individual assessment.',
    };
  }

  return {
    ok: true,
    projection: {
      mode: 'body_composition',
      currentWeightKg: inputs.currentWeightKg,
      currentBodyFatPct: inputs.currentBodyFatPct,
      targetBodyFatPct: inputs.targetBodyFatPct,
      leanBodyMassKg: composition.leanBodyMassKg,
      currentFatMassKg: composition.currentFatMassKg,
      projectedWeightKg: composition.projectedWeightKg,
      projectedFatMassKg: composition.projectedFatMassKg,
      fatMassReductionKg: composition.fatMassReductionKg,
      timeframe,
      requiresTimeframeAssessment: false,
      timeframeAssessmentMessage: null,
    },
  };
}

export type { GoalMode, ProjectionInputs };
