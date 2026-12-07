import { describe, expect, it } from 'vitest';
import {
  cmToFeetInches,
  cmToNearestFeetInches,
  feetInchesToCm,
  formatHeightCm,
  formatWeightKg,
  kgToDisplayWeight,
  kgToLb,
  kgToStonePounds,
  lbToKg,
  stonePoundsToKg,
  displayWeightToKg,
  roundWeightDisplay,
} from './units';

describe('weight conversions', () => {
  it('round-trips kg ↔ lb', () => {
    const kg = 82.5;
    expect(lbToKg(kgToLb(kg))).toBeCloseTo(kg, 10);
  });

  it('converts known lb values using international avoirdupois', () => {
    expect(kgToLb(100)).toBeCloseTo(220.462262, 5);
    expect(lbToKg(220.462262)).toBeCloseTo(100, 5);
    expect(lbToKg(1)).toBeCloseTo(0.45359237, 10);
  });

  it('splits stones and pounds without overflow', () => {
    const { stones, pounds } = kgToStonePounds(70);
    expect(stones).toBeGreaterThanOrEqual(10);
    expect(pounds).toBeGreaterThanOrEqual(0);
    expect(pounds).toBeLessThan(14);
    expect(stonePoundsToKg(stones, pounds)).toBeCloseTo(70, 6);
  });

  it('preserves mass across kg → st/lb → kg for representative values', () => {
    for (const kg of [40, 55.5, 70, 82.55, 100, 140.25, 199.9]) {
      const { stones, pounds } = kgToStonePounds(kg);
      expect(stonePoundsToKg(stones, pounds)).toBeCloseTo(kg, 8);
      expect(pounds).toBeLessThan(14);
    }
  });

  it('preserves mass across kg → lb display → kg', () => {
    for (const kg of [60, 82.5, 110]) {
      const display = kgToDisplayWeight(kg, 'lb');
      expect(displayWeightToKg(display, 'lb')).toBeCloseTo(kg, 10);
    }
  });

  it('formats without inventing false precision beyond 1 decimal', () => {
    expect(formatWeightKg(82.55, 'kg')).toBe('82.6 kg');
    expect(formatWeightKg(80, 'lb')).toMatch(/lb$/);
    expect(formatWeightKg(70, 'st_lb')).toMatch(/st .* lb$/);
  });

  it('display rounding helper is stable', () => {
    expect(roundWeightDisplay(10.04, 1)).toBe(10);
    expect(roundWeightDisplay(10.05, 1)).toBe(10.1);
  });
});

describe('height conversions', () => {
  it('round-trips cm ↔ ft/in', () => {
    const cm = 178;
    const { feet, inches } = cmToFeetInches(cm);
    expect(feetInchesToCm(feet, inches)).toBeCloseTo(cm, 6);
    expect(inches).toBeGreaterThanOrEqual(0);
    expect(inches).toBeLessThan(12);
  });

  it('preserves height across cm → ft/in → cm for adult range', () => {
    for (const cm of [140, 165, 178, 183, 200, 220]) {
      const { feet, inches } = cmToFeetInches(cm);
      expect(feetInchesToCm(feet, inches)).toBeCloseTo(cm, 8);
      expect(inches).toBeLessThan(12);
    }
  });

  it('keeps nearest-inch FT/IN display stable across repeated switches', () => {
    for (const pair of [
      { feet: 5, inches: 3 },
      { feet: 6, inches: 0 },
      { feet: 5, inches: 11 },
      { feet: 4, inches: 7 },
    ]) {
      const cm = feetInchesToCm(pair.feet, pair.inches);
      const once = cmToNearestFeetInches(cm);
      expect(once).toEqual(pair);
      const twice = cmToNearestFeetInches(feetInchesToCm(once.feet, once.inches));
      expect(twice).toEqual(pair);
    }
  });

  it('accepts zero inches as a stable imperial height', () => {
    const cm = feetInchesToCm(6, 0);
    expect(cmToNearestFeetInches(cm)).toEqual({ feet: 6, inches: 0 });
  });

  it('formats height units', () => {
    expect(formatHeightCm(178, 'cm')).toBe('178 cm');
    expect(formatHeightCm(178, 'ft_in')).toMatch(/′/);
  });
});
