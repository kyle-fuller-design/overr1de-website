/**
 * Suitability gates for the public-facing physique projection.
 * Conservative by design — prefer “apply for assessment” over unsafe automation.
 */

export const LIMITS = {
  heightCmMin: 140,
  heightCmMax: 220,
  weightKgMin: 40,
  weightKgMax: 200,
  /** Default current-weight slider ceiling; extends dynamically up to weightKgMax. */
  weightKgSliderDefaultMax: 150,
  /** Absolute floor for projected / goal weight. */
  goalWeightKgFloor: 40,
  /** Approximate healthy BMI used to raise the goal-weight floor by height. */
  goalBmiFloor: 18.5,
  /** Minimum meaningful weight loss for a projection. */
  minLossKg: 1,
  /** Cap desired loss as a share of current weight (illustrative public model). */
  maxLossFraction: 0.35,
  /** Current estimated BF — visitors may enter as low as 8%. */
  bodyFatMin: 8,
  bodyFatMax: 50,
  /**
   * Minimum selectable target BF in the UI (slider / numeric / ±).
   * Separate from suitability floors used for automated projections.
   */
  targetBodyFatSelectMinMale: 8,
  targetBodyFatSelectMinFemale: 12,
  /**
   * Suitability floors for automated timeframe estimates by sex.
   * Selectable values below this still receive illustrative composition maths;
   * timeframe estimation is withheld pending individual assessment.
   */
  targetBodyFatMinMale: 10,
  /** Female timeframe floor — accounts for higher essential fat. */
  targetBodyFatMinFemale: 16,
  targetBodyFatMax: 40,
  /** Require at least this much BF% reduction to project. */
  minBodyFatDrop: 1,
} as const;

export type GoalMode = 'weight_loss' | 'body_composition';
export type BiologicalSex = 'male' | 'female';

export type ProjectionInputs = {
  mode: GoalMode;
  /**
   * Optional adult eligibility signal for callers that collect it outside the
   * public calculator UI. Only an explicit `false` blocks projection — omission
   * does not assert that the visitor is an adult.
   */
  isAdultConfirmed?: boolean;
  /** Required for body-composition target validation; optional in weight-loss mode. */
  sex: BiologicalSex | null;
  heightCm: number;
  currentWeightKg: number;
  /** Weight-loss mode: kilograms to lose. */
  desiredLossKg: number;
  /** Body-composition mode. */
  currentBodyFatPct: number;
  targetBodyFatPct: number;
};

export type SuitabilityFailureCode =
  | 'adult_not_confirmed'
  | 'sex_required'
  | 'height_out_of_range'
  | 'weight_out_of_range'
  | 'goal_too_low'
  | 'loss_too_small'
  | 'loss_too_large'
  | 'body_fat_out_of_range'
  | 'target_body_fat_invalid'
  | 'target_not_lower'
  | 'projection_not_meaningful';

export type SuitabilityResult =
  | { ok: true }
  | { ok: false; code: SuitabilityFailureCode; message: string };

export function bmiFloorWeightKg(heightCm: number): number {
  const heightM = heightCm / 100;
  return LIMITS.goalBmiFloor * heightM * heightM;
}

export function minimumGoalWeightKg(heightCm: number): number {
  return Math.max(LIMITS.goalWeightKgFloor, bmiFloorWeightKg(heightCm));
}

/** Minimum selectable target body fat in the calculator UI by sex. */
export function targetBodyFatSelectMin(sex: BiologicalSex): number {
  return sex === 'female'
    ? LIMITS.targetBodyFatSelectMinFemale
    : LIMITS.targetBodyFatSelectMinMale;
}

/**
 * Suitability floor for automated timeframe estimates by sex.
 * Composition maths may still run below this; timeframe estimation does not.
 */
export function targetBodyFatFloor(sex: BiologicalSex): number {
  return sex === 'female' ? LIMITS.targetBodyFatMinFemale : LIMITS.targetBodyFatMinMale;
}

/** True when composition may be illustrated but timeframe needs individual assessment. */
export function targetRequiresTimeframeAssessment(
  sex: BiologicalSex,
  targetBodyFatPct: number,
): boolean {
  return targetBodyFatPct < targetBodyFatFloor(sex);
}

/** Compact qualification when automated timeframe cannot be formed for lean targets. */
export const TIMEFRAME_ASSESSMENT_COPY =
  'A personalised timeframe is required for this advanced physique goal.';

/** Compact status label in the timeframe slot (assessment fallback). */
export const TIMEFRAME_ASSESSMENT_STATUS = 'Personalised timeframe';

export function assessSuitability(inputs: ProjectionInputs): SuitabilityResult {
  const { isAdultConfirmed, heightCm, currentWeightKg, mode, sex } = inputs;

  if (isAdultConfirmed === false) {
    return {
      ok: false,
      code: 'adult_not_confirmed',
      message:
        'Automated projections are available for adults aged 18 or over. Apply for a personalised assessment.',
    };
  }

  if (
    !Number.isFinite(heightCm) ||
    heightCm < LIMITS.heightCmMin ||
    heightCm > LIMITS.heightCmMax
  ) {
    return {
      ok: false,
      code: 'height_out_of_range',
      message: 'Enter a height within the supported adult range to generate a projection.',
    };
  }

  if (
    !Number.isFinite(currentWeightKg) ||
    currentWeightKg < LIMITS.weightKgMin ||
    currentWeightKg > LIMITS.weightKgMax
  ) {
    return {
      ok: false,
      code: 'weight_out_of_range',
      message: 'Enter a current weight within the supported range to generate a projection.',
    };
  }

  const goalFloor = minimumGoalWeightKg(heightCm);

  if (mode === 'weight_loss') {
    const loss = inputs.desiredLossKg;
    if (!Number.isFinite(loss) || loss < LIMITS.minLossKg) {
      return {
        ok: false,
        code: 'loss_too_small',
        message: 'Increase the desired weight loss slightly to generate a meaningful projection.',
      };
    }

    const maxLoss = currentWeightKg * LIMITS.maxLossFraction;
    if (loss > maxLoss + 1e-6) {
      return {
        ok: false,
        code: 'loss_too_large',
        message:
          'That target is beyond what this illustrative tool can project. Apply for an individual assessment.',
      };
    }

    const goal = currentWeightKg - loss;
    if (goal < goalFloor - 1e-6) {
      return {
        ok: false,
        code: 'goal_too_low',
        message:
          'That goal weight sits below a conservative threshold for this tool. Apply for a personalised assessment.',
      };
    }
  } else {
    if (sex !== 'male' && sex !== 'female') {
      return {
        ok: false,
        code: 'sex_required',
        message:
          'Select male or female so we can apply an appropriate body-fat target range, or switch to By Weight mode.',
      };
    }

    const { currentBodyFatPct, targetBodyFatPct } = inputs;
    const selectMin = targetBodyFatSelectMin(sex);

    if (
      !Number.isFinite(currentBodyFatPct) ||
      currentBodyFatPct < LIMITS.bodyFatMin ||
      currentBodyFatPct > LIMITS.bodyFatMax
    ) {
      return {
        ok: false,
        code: 'body_fat_out_of_range',
        message:
          'Current body fat must sit within a conservative public range. Unsure? Switch to By Weight mode.',
      };
    }

    if (
      !Number.isFinite(targetBodyFatPct) ||
      targetBodyFatPct < selectMin ||
      targetBodyFatPct > LIMITS.targetBodyFatMax
    ) {
      return {
        ok: false,
        code: 'target_body_fat_invalid',
        message:
          'That target body fat is outside the supported input range. Adjust the target or apply for individual guidance.',
      };
    }

    // Targets below suitabilityFloor remain calculable for composition maths;
    // timeframe suitability is assessed separately in calculateProjection.

    if (targetBodyFatPct > currentBodyFatPct - LIMITS.minBodyFatDrop + 1e-9) {
      return {
        ok: false,
        code: 'target_not_lower',
        message: 'Choose a target body fat at least 1% below your current estimate.',
      };
    }
  }

  return { ok: true };
}

export const SUITABILITY_COPY: Record<SuitabilityFailureCode, string> = {
  adult_not_confirmed:
    'Automated projections are available for adults aged 18 or over. Apply for a personalised assessment.',
  sex_required:
    'Select male or female so we can apply an appropriate body-fat target range, or switch to By Weight mode.',
  height_out_of_range: 'Enter a height within the supported adult range to generate a projection.',
  weight_out_of_range: 'Enter a current weight within the supported range to generate a projection.',
  goal_too_low:
    'That goal weight sits below a conservative threshold for this tool. Apply for a personalised assessment.',
  loss_too_small: 'Increase the desired weight loss slightly to generate a meaningful projection.',
  loss_too_large:
    'That target is beyond what this illustrative tool can project. Apply for an individual assessment.',
  body_fat_out_of_range:
    'Current body fat must sit within a conservative public range. Unsure? Switch to By Weight mode.',
  target_body_fat_invalid:
    'That target body fat is outside the supported input range. Adjust the target or apply for individual guidance.',
  target_not_lower: 'Choose a target body fat at least 1% below your current estimate.',
  projection_not_meaningful:
    'We cannot generate a reliable illustrative projection from these inputs. Apply for an individual assessment.',
};
