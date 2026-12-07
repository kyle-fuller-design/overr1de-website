import { describe, expect, it } from 'vitest';
import {
  assessSuitability,
  bmiFloorWeightKg,
  LIMITS,
  minimumGoalWeightKg,
  targetBodyFatFloor,
  targetBodyFatSelectMin,
  targetRequiresPersonalAssessment,
} from './validation';

describe('goal weight floors', () => {
  it('uses the greater of absolute 40 kg and BMI 18.5', () => {
    expect(minimumGoalWeightKg(150)).toBeGreaterThan(LIMITS.goalWeightKgFloor);
    expect(minimumGoalWeightKg(150)).toBeCloseTo(bmiFloorWeightKg(150), 8);
    expect(minimumGoalWeightKg(140)).toBeGreaterThanOrEqual(LIMITS.goalWeightKgFloor);
  });
});

describe('sex-aware body-fat floors', () => {
  it('uses selectable minima of 8% male and 12% female', () => {
    expect(targetBodyFatSelectMin('male')).toBe(8);
    expect(targetBodyFatSelectMin('female')).toBe(12);
  });

  it('keeps soft suitability advisory floors at 10% male and 16% female', () => {
    expect(targetBodyFatFloor('male')).toBe(10);
    expect(targetBodyFatFloor('female')).toBe(16);
  });

  it('allows selectable-but-lean targets through hard suitability', () => {
    const maleLean = assessSuitability({
      mode: 'body_composition',
      isAdultConfirmed: true,
      sex: 'male',
      heightCm: 178,
      currentWeightKg: 90,
      targetWeightKg: 0,
      currentBodyFatPct: 22,
      targetBodyFatPct: 8,
    });
    expect(maleLean.ok).toBe(true);

    const femaleLean = assessSuitability({
      mode: 'body_composition',
      isAdultConfirmed: true,
      sex: 'female',
      heightCm: 165,
      currentWeightKg: 70,
      targetWeightKg: 0,
      currentBodyFatPct: 24,
      targetBodyFatPct: 12,
    });
    expect(femaleLean.ok).toBe(true);
  });
});

describe('assessSuitability boundaries', () => {
  const base = {
    isAdultConfirmed: true,
    sex: 'male' as const,
    heightCm: 178,
    currentWeightKg: 90,
    targetWeightKg: 82,
    currentBodyFatPct: 22,
    targetBodyFatPct: 15,
  };

  it('flags personal assessment advisories below soft floors without blocking suitability', () => {
    expect(targetRequiresPersonalAssessment('male', 9)).toBe(true);
    expect(targetRequiresPersonalAssessment('male', 10)).toBe(false);
    expect(targetRequiresPersonalAssessment('female', 15)).toBe(true);
    expect(targetRequiresPersonalAssessment('female', 16)).toBe(false);
  });

  it('allows current estimated body fat as low as 8%', () => {
    const atEight = assessSuitability({
      mode: 'body_composition',
      ...base,
      currentBodyFatPct: 8,
      targetBodyFatPct: 10,
    });
    // 8% current with 10% target fails the "target must be lower" gate, not BF range.
    expect(atEight.ok).toBe(false);
    if (!atEight.ok) {
      expect(atEight.code).toBe('target_not_lower');
    }

    const belowEight = assessSuitability({
      mode: 'body_composition',
      ...base,
      currentBodyFatPct: 7,
      targetBodyFatPct: 15,
    });
    expect(belowEight.ok).toBe(false);
    if (!belowEight.ok) {
      expect(belowEight.code).toBe('body_fat_out_of_range');
    }
  });


  it('allows confirmed adults in weight-loss mode without sex', () => {
    expect(
      assessSuitability({ mode: 'weight_loss', ...base, sex: null }).ok,
    ).toBe(true);
  });

  it('blocks only when adult eligibility is explicitly denied', () => {
    const denied = assessSuitability({
      mode: 'weight_loss',
      ...base,
      isAdultConfirmed: false,
    });
    expect(denied.ok).toBe(false);
    if (denied.ok) return;
    expect(denied.code).toBe('adult_not_confirmed');

    const { isAdultConfirmed: _ignored, ...withoutAdultFlag } = base;
    expect(assessSuitability({ mode: 'weight_loss', ...withoutAdultFlag }).ok).toBe(true);
  });

  it('blocks height and weight outside supported ranges', () => {
    expect(
      assessSuitability({ mode: 'weight_loss', ...base, heightCm: 139 }).ok,
    ).toBe(false);
    expect(
      assessSuitability({ mode: 'weight_loss', ...base, currentWeightKg: 39 }).ok,
    ).toBe(false);
  });

  it('blocks tiny weight-loss targets', () => {
    const result = assessSuitability({
      mode: 'weight_loss',
      ...base,
      targetWeightKg: base.currentWeightKg - 0.5,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('loss_too_small');
  });
});
