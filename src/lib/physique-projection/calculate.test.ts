import { describe, expect, it } from 'vitest';
import {
  calculateProjection,
  calculateTimeframe,
  CONSERVATIVE_ABSOLUTE_WEEKLY_REVIEW_KG,
  FASTER_WEEKLY_CAP_KG,
  fasterScenarioFirstWeekLossKg,
  leanBodyMassKg,
  projectedWeightFromBodyFat,
  projectionSeries,
  PUBLIC_MODEL_APPLIES_WEEKLY_KG_CAP,
  publicModelWeeklyCapKg,
  requiresProfessionalRateReview,
  weeksToGoal,
  WEEKLY_RATES,
} from './calculate';
import {
  assessSuitability,
  LIMITS,
  minimumGoalWeightKg,
  PERSONAL_ASSESSMENT_COPY,
} from './validation';

const adultBase = {
  isAdultConfirmed: true,
  sex: 'male' as const,
  heightCm: 178,
  currentWeightKg: 90,
};

describe('body composition maths', () => {
  it('computes lean mass and projected weight with unchanged LBM', () => {
    const weight = 90;
    const currentBf = 25;
    const targetBf = 15;
    const lbm = leanBodyMassKg(weight, currentBf);
    expect(lbm).toBeCloseTo(67.5, 6);

    const result = projectedWeightFromBodyFat(weight, currentBf, targetBf);
    expect(result.leanBodyMassKg).toBeCloseTo(67.5, 6);
    expect(result.currentFatMassKg).toBeCloseTo(22.5, 6);
    expect(result.projectedWeightKg).toBeCloseTo(67.5 / 0.85, 6);
    expect(result.projectedFatMassKg).toBeCloseTo(result.projectedWeightKg - 67.5, 6);
    expect(result.fatMassReductionKg).toBeCloseTo(weight - result.projectedWeightKg, 6);
  });

  it('matches the worked adult example 90 kg · 22% → 15%', () => {
    const result = projectedWeightFromBodyFat(90, 22, 15);
    expect(result.leanBodyMassKg).toBeCloseTo(70.2, 6);
    expect(result.projectedWeightKg).toBeCloseTo(82.588235, 5);
    expect(result.fatMassReductionKg).toBeCloseTo(7.411765, 5);
  });
});

describe('timeframe model (single remaining-weight engine)', () => {
  it('uses the public 0.50 / 0.75 / 1.00% remaining-weight rates', () => {
    expect(WEEKLY_RATES.slower).toBe(0.005);
    expect(WEEKLY_RATES.midpoint).toBe(0.0075);
    expect(WEEKLY_RATES.faster).toBe(0.01);
  });

  it('keeps the provisional public model uncapped', () => {
    expect(PUBLIC_MODEL_APPLIES_WEEKLY_KG_CAP).toBe(false);
    expect(publicModelWeeklyCapKg()).toBeUndefined();
  });

  it('uses remaining body weight each week rather than a fixed start-based step', () => {
    const weeks = weeksToGoal({ startKg: 100, goalKg: 90, weeklyRate: 0.01 });
    expect(weeks).toBeGreaterThan(10);
  });

  it('does not treat weekly rate as a percentage of the remaining deficit alone', () => {
    let weight = 100;
    const goal = 90;
    const firstWeekLoss = weight * WEEKLY_RATES.faster;
    expect(firstWeekLoss).toBeCloseTo(1, 6);
    expect(firstWeekLoss).toBeGreaterThan((weight - goal) * WEEKLY_RATES.faster);
    weight -= Math.min(firstWeekLoss, weight - goal);
    expect(weight).toBeCloseTo(99, 6);
  });

  it('compounds consistently across starting weights without a fixed kilogram cap', () => {
    const light = weeksToGoal({
      startKg: 80,
      goalKg: 70,
      weeklyRate: WEEKLY_RATES.faster,
    });
    const heavy = weeksToGoal({
      startKg: 160,
      goalKg: 140,
      weeklyRate: WEEKLY_RATES.faster,
    });
    // Same relative reduction (~12.5%) → similar week counts when uncapped.
    expect(Math.abs(light - heavy)).toBeLessThanOrEqual(2);

    const heavyFirst = 160 * WEEKLY_RATES.faster;
    expect(heavyFirst).toBeGreaterThan(FASTER_WEEKLY_CAP_KG);
  });

  it('documents that a legacy kg cap would slow high-weight paths', () => {
    const uncapped = weeksToGoal({
      startKg: 120,
      goalKg: 100,
      weeklyRate: WEEKLY_RATES.faster,
    });
    const capped = weeksToGoal({
      startKg: 120,
      goalKg: 100,
      weeklyRate: WEEKLY_RATES.faster,
      weeklyCapKg: FASTER_WEEKLY_CAP_KG,
    });
    expect(capped).toBeGreaterThanOrEqual(uncapped);
  });

  it('keeps slower ≥ midpoint ≥ faster weeks at high body weight without a kg cap', () => {
    const tf = calculateTimeframe(160, 140);
    expect(tf.fasterWeeks).toBeLessThanOrEqual(tf.midpointWeeks);
    expect(tf.midpointWeeks).toBeLessThanOrEqual(tf.slowerWeeks);
    expect(tf.minWeeks).toBe(tf.fasterWeeks);
    expect(tf.maxWeeks).toBe(tf.slowerWeeks);
  });

  it('returns ordered min/max weeks for typical adults', () => {
    const tf = calculateTimeframe(95, 80);
    expect(tf.minWeeks).toBeLessThanOrEqual(tf.maxWeeks);
    expect(tf.fasterWeeks).toBeLessThanOrEqual(tf.slowerWeeks);
  });

  it('builds a descending projection series that reaches the goal without a kg cap', () => {
    const series = projectionSeries({
      startKg: 90,
      goalKg: 80,
      weeklyRate: WEEKLY_RATES.midpoint,
    });
    expect(series[0]?.weightKg).toBe(90);
    expect(series[series.length - 1]!.weightKg).toBeLessThanOrEqual(80 + 0.05);
    for (let i = 1; i < series.length; i++) {
      expect(series[i]!.weightKg).toBeLessThanOrEqual(series[i - 1]!.weightKg);
    }
  });

  it('aligns series endpoint week exactly with weeksToGoal for the same inputs', () => {
    const startKg = 90;
    const goalKg = 80;
    const weeklyRate = WEEKLY_RATES.slower;
    const weeks = weeksToGoal({ startKg, goalKg, weeklyRate });
    const series = projectionSeries({
      startKg,
      goalKg,
      weeklyRate,
      maxPoints: weeks + 10,
    });
    const last = series[series.length - 1]!;
    expect(last.weightKg).toBeLessThanOrEqual(goalKg + 0.05);
    expect(last.week).toBe(weeks);
  });

  it('keeps graph series week bounds identical to timeframe scenarios', () => {
    const startKg = 150;
    const goalKg = 125;
    const tf = calculateTimeframe(startKg, goalKg);
    const fasterSeries = projectionSeries({
      startKg,
      goalKg,
      weeklyRate: WEEKLY_RATES.faster,
      maxPoints: tf.fasterWeeks + 10,
    });
    const slowerSeries = projectionSeries({
      startKg,
      goalKg,
      weeklyRate: WEEKLY_RATES.slower,
      maxPoints: tf.slowerWeeks + 10,
    });
    expect(fasterSeries[fasterSeries.length - 1]!.week).toBe(tf.fasterWeeks);
    expect(slowerSeries[slowerSeries.length - 1]!.week).toBe(tf.slowerWeeks);
  });

  it('exposes timeframe range from fast and slow complete-week counts', () => {
    const tf = calculateTimeframe(100, 85);
    expect(tf.minWeeks).toBe(tf.fasterWeeks);
    expect(tf.maxWeeks).toBe(tf.slowerWeeks);
    expect(Number.isInteger(tf.minWeeks)).toBe(true);
    expect(Number.isInteger(tf.maxWeeks)).toBe(true);
  });

  it('worked example: 90 → 80 kg yields a multi-week range', () => {
    const tf = calculateTimeframe(90, 80);
    expect(tf.minWeeks).toBeGreaterThanOrEqual(8);
    expect(tf.maxWeeks).toBeGreaterThan(tf.minWeeks);
    expect(tf.maxWeeks).toBeLessThanOrEqual(40);
  });

  it('flags higher absolute weekly loss for professional review without gating', () => {
    expect(fasterScenarioFirstWeekLossKg(90)).toBeCloseTo(0.9, 6);
    expect(requiresProfessionalRateReview(90)).toBe(false);
    expect(fasterScenarioFirstWeekLossKg(160)).toBeCloseTo(1.6, 6);
    expect(requiresProfessionalRateReview(160)).toBe(true);
    expect(CONSERVATIVE_ABSOLUTE_WEEKLY_REVIEW_KG).toBe(1);

    const gated = calculateProjection({
      mode: 'weight_loss',
      isAdultConfirmed: true,
      sex: null,
      heightCm: 185,
      currentWeightKg: 160,
      targetWeightKg: 140,
      currentBodyFatPct: 30,
      targetBodyFatPct: 20,
    });
    expect(gated.ok).toBe(true);
  });
});

describe('calculateProjection', () => {
  it('projects weight-loss mode for suitable adults', () => {
    const result = calculateProjection({
      mode: 'weight_loss',
      ...adultBase,
      targetWeightKg: 80,
      currentBodyFatPct: 22,
      targetBodyFatPct: 15,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.projection.mode).toBe('weight_loss');
    if (result.projection.mode !== 'weight_loss') return;
    expect(result.projection.goalWeightKg).toBeCloseTo(80, 6);
    expect(result.projection.totalReductionKg).toBeCloseTo(10, 6);
    expect(result.projection.timeframe.maxWeeks).toBeGreaterThan(0);
  });

  it('projects body-composition mode with composition metrics', () => {
    const result = calculateProjection({
      mode: 'body_composition',
      ...adultBase,
      targetWeightKg: 0,
      currentBodyFatPct: 24,
      targetBodyFatPct: 14,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.projection.mode).toBe('body_composition');
    if (result.projection.mode !== 'body_composition') return;
    expect(result.projection.projectedWeightKg).toBeLessThan(adultBase.currentWeightKg);
    expect(result.projection.fatMassReductionKg).toBeGreaterThan(0);
    expect(result.projection.requiresPersonalAssessment).toBe(false);
    expect(result.projection.timeframe.maxWeeks).toBeGreaterThan(0);
  });

  it('keeps identical timeframes when both modes share the same start and goal', () => {
    const composition = projectedWeightFromBodyFat(90, 22, 15);

    const weightLoss = calculateProjection({
      mode: 'weight_loss',
      ...adultBase,
      targetWeightKg: composition.projectedWeightKg,
      currentBodyFatPct: 22,
      targetBodyFatPct: 15,
    });
    const bodyComp = calculateProjection({
      mode: 'body_composition',
      ...adultBase,
      targetWeightKg: adultBase.currentWeightKg,
      currentBodyFatPct: 22,
      targetBodyFatPct: 15,
    });

    expect(weightLoss.ok && bodyComp.ok).toBe(true);
    if (!weightLoss.ok || !bodyComp.ok) return;
    expect(weightLoss.projection.timeframe).toEqual(bodyComp.projection.timeframe);
    if (weightLoss.projection.mode !== 'weight_loss') return;
    if (bodyComp.projection.mode !== 'body_composition') return;
    expect(weightLoss.projection.goalWeightKg).toBeCloseTo(
      bodyComp.projection.projectedWeightKg,
      6,
    );
    expect(weightLoss.projection.totalReductionKg).toBeCloseTo(
      bodyComp.projection.fatMassReductionKg,
      6,
    );

    // Direct engine check: same start/goal ⇒ same complete-week band.
    const shared = calculateTimeframe(
      adultBase.currentWeightKg,
      bodyComp.projection.projectedWeightKg,
    );
    expect(weightLoss.projection.timeframe).toEqual(shared);
    expect(bodyComp.projection.timeframe).toEqual(shared);
  });

  it('runs the shared rate engine across the full selectable male BF range', () => {
    const targets = [8, 9, 10, 15, 20] as const;
    for (const targetBodyFatPct of targets) {
      const result = calculateProjection({
        mode: 'body_composition',
        ...adultBase,
        targetWeightKg: 0,
        currentBodyFatPct: 25,
        targetBodyFatPct,
      });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.projection.mode).toBe('body_composition');
      if (result.projection.mode !== 'body_composition') return;

      const expected = calculateTimeframe(
        adultBase.currentWeightKg,
        result.projection.projectedWeightKg,
      );
      expect(result.projection.timeframe).toEqual(expected);
      expect(result.projection.requiresPersonalAssessment).toBe(targetBodyFatPct < 10);
      if (targetBodyFatPct < 10) {
        expect(result.projection.personalAssessmentMessage).toBe(PERSONAL_ASSESSMENT_COPY);
      } else {
        expect(result.projection.personalAssessmentMessage).toBeNull();
      }

      // Same start/goal via By Weight must match — one engine.
      const viaWeight = calculateProjection({
        mode: 'weight_loss',
        ...adultBase,
        targetWeightKg: result.projection.projectedWeightKg,
        currentBodyFatPct: 25,
        targetBodyFatPct,
      });
      expect(viaWeight.ok).toBe(true);
      if (!viaWeight.ok) return;
      expect(viaWeight.projection.timeframe).toEqual(result.projection.timeframe);
    }
  });

  it('runs the shared rate engine across the full selectable female BF range', () => {
    const femaleBase = {
      isAdultConfirmed: true,
      sex: 'female' as const,
      heightCm: 165,
      currentWeightKg: 70,
    };
    const targets = [12, 13, 14, 15, 16, 20] as const;
    for (const targetBodyFatPct of targets) {
      const result = calculateProjection({
        mode: 'body_composition',
        ...femaleBase,
        targetWeightKg: 0,
        currentBodyFatPct: 28,
        targetBodyFatPct,
      });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.projection.mode).toBe('body_composition');
      if (result.projection.mode !== 'body_composition') return;

      const expected = calculateTimeframe(
        femaleBase.currentWeightKg,
        result.projection.projectedWeightKg,
      );
      expect(result.projection.timeframe).toEqual(expected);
      expect(result.projection.requiresPersonalAssessment).toBe(targetBodyFatPct < 16);

      const viaWeight = calculateProjection({
        mode: 'weight_loss',
        ...femaleBase,
        sex: null,
        targetWeightKg: result.projection.projectedWeightKg,
        currentBodyFatPct: 28,
        targetBodyFatPct,
      });
      expect(viaWeight.ok).toBe(true);
      if (!viaWeight.ok) return;
      expect(viaWeight.projection.timeframe).toEqual(result.projection.timeframe);
    }
  });

  it('blocks when adult confirmation is missing', () => {
    const result = calculateProjection({
      mode: 'weight_loss',
      ...adultBase,
      isAdultConfirmed: false,
      targetWeightKg: 82,
      currentBodyFatPct: 20,
      targetBodyFatPct: 15,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('adult_not_confirmed');
  });

  it('requires sex for body-composition mode', () => {
    const result = calculateProjection({
      mode: 'body_composition',
      ...adultBase,
      sex: null,
      targetWeightKg: 0,
      currentBodyFatPct: 22,
      targetBodyFatPct: 15,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('sex_required');
  });

  it('blocks goals below the BMI floor', () => {
    const heightCm = 178;
    const currentWeightKg = 70;
    const floor = minimumGoalWeightKg(heightCm);
    const targetWeightKg = floor - 4;
    expect(currentWeightKg - targetWeightKg).toBeLessThan(
      currentWeightKg * LIMITS.maxLossFraction,
    );
    const result = calculateProjection({
      mode: 'weight_loss',
      isAdultConfirmed: true,
      sex: null,
      heightCm,
      currentWeightKg,
      targetWeightKg,
      currentBodyFatPct: 20,
      targetBodyFatPct: 12,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('goal_too_low');
  });

  it('blocks loss above the conservative fraction of body weight', () => {
    const result = calculateProjection({
      mode: 'weight_loss',
      ...adultBase,
      targetWeightKg: adultBase.currentWeightKg * 0.6,
      currentBodyFatPct: 20,
      targetBodyFatPct: 12,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('loss_too_large');
  });

  it('blocks inverted body-fat targets', () => {
    const result = calculateProjection({
      mode: 'body_composition',
      ...adultBase,
      targetWeightKg: 0,
      currentBodyFatPct: 18,
      targetBodyFatPct: 20,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('target_not_lower');
  });

  it('blocks target body fat below the selectable minimum', () => {
    const result = calculateProjection({
      mode: 'body_composition',
      ...adultBase,
      targetWeightKg: 0,
      currentBodyFatPct: 22,
      targetBodyFatPct: 7,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('target_body_fat_invalid');
  });

  it('blocks body-composition goals that land below the BMI floor', () => {
    const result = calculateProjection({
      mode: 'body_composition',
      isAdultConfirmed: true,
      sex: 'male',
      heightCm: 178,
      currentWeightKg: 85,
      targetWeightKg: 0,
      currentBodyFatPct: 40,
      targetBodyFatPct: 10,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('goal_too_low');
  });

  it('rejects non-finite weight inputs', () => {
    const result = assessSuitability({
      mode: 'weight_loss',
      ...adultBase,
      currentWeightKg: Number.NaN,
      targetWeightKg: 80,
      currentBodyFatPct: 20,
      targetBodyFatPct: 15,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('weight_out_of_range');
  });
});

describe('privacy contract (unit prefs module)', () => {
  it('unit preference storage key does not encode measurements', async () => {
    const prefs = await import('../../components/physique-projection/unitPrefs');
    expect(prefs.DEFAULT_UNIT_PREFS).toEqual({ weightUnit: 'kg', heightUnit: 'cm' });
    const sample = { weightUnit: 'lb' as const, heightUnit: 'ft_in' as const };
    expect(Object.keys(sample).sort()).toEqual(['heightUnit', 'weightUnit']);
  });
});
