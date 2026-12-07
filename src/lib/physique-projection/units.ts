/**
 * Physique projection — unit conversion helpers.
 *
 * Canonical storage units:
 * - Mass: kilograms
 * - Height: centimetres
 *
 * Display units are derived for UI only. Changing display units must never
 * mutate the underlying physical measurements.
 */

export type WeightUnit = 'kg' | 'st_lb' | 'lb';
export type HeightUnit = 'cm' | 'ft_in';

export const KG_PER_LB = 0.45359237;
export const LB_PER_KG = 1 / KG_PER_LB;
export const LB_PER_STONE = 14;
export const CM_PER_INCH = 2.54;
export const INCHES_PER_FOOT = 12;

export type StonePounds = {
  stones: number;
  pounds: number;
};

export type FeetInches = {
  feet: number;
  inches: number;
};

/** Convert kilograms → pounds. */
export function kgToLb(kg: number): number {
  return kg * LB_PER_KG;
}

/** Convert pounds → kilograms. */
export function lbToKg(lb: number): number {
  return lb * KG_PER_LB;
}

/** Convert kilograms → stones + pounds (pounds in [0, 14)). */
export function kgToStonePounds(kg: number): StonePounds {
  const totalLb = kgToLb(kg);
  let stones = Math.floor(totalLb / LB_PER_STONE);
  let pounds = totalLb - stones * LB_PER_STONE;

  // Floating-point guard: 13.999… lb should not spill into the next stone.
  if (pounds >= LB_PER_STONE - 1e-9) {
    stones += 1;
    pounds = 0;
  }

  return { stones, pounds };
}

/** Convert stones + pounds → kilograms. */
export function stonePoundsToKg(stones: number, pounds: number): number {
  return lbToKg(stones * LB_PER_STONE + pounds);
}

/** Convert centimetres → feet + inches (fractional inches in [0, 12)). */
export function cmToFeetInches(cm: number): FeetInches {
  const totalInches = cm / CM_PER_INCH;
  let feet = Math.floor(totalInches / INCHES_PER_FOOT);
  let inches = totalInches - feet * INCHES_PER_FOOT;

  if (inches >= INCHES_PER_FOOT - 1e-9) {
    feet += 1;
    inches = 0;
  }

  return { feet, inches };
}

/**
 * Convert centimetres → whole feet + whole inches for UI display.
 * Rounding to the nearest inch first keeps FT/IN ↔ CM switches stable and
 * prevents sibling-field drift when editing one imperial field at a time.
 */
export function cmToNearestFeetInches(cm: number): FeetInches {
  let totalInches = Math.round(cm / CM_PER_INCH);
  let feet = Math.floor(totalInches / INCHES_PER_FOOT);
  let inches = totalInches - feet * INCHES_PER_FOOT;

  if (inches >= INCHES_PER_FOOT) {
    feet += 1;
    inches = 0;
  }

  return { feet, inches };
}

/** Convert feet + inches → centimetres. */
export function feetInchesToCm(feet: number, inches: number): number {
  return (feet * INCHES_PER_FOOT + inches) * CM_PER_INCH;
}

/** Round for display — weight to 1 decimal in kg/lb, stones keep integer + 1dp lb. */
export function roundWeightDisplay(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function roundHeightCm(cm: number): number {
  return Math.round(cm);
}

export function formatWeightKg(kg: number, unit: WeightUnit): string {
  if (unit === 'kg') {
    return `${roundWeightDisplay(kg, 1)} kg`;
  }
  if (unit === 'lb') {
    return `${roundWeightDisplay(kgToLb(kg), 1)} lb`;
  }
  const { stones, pounds } = kgToStonePounds(kg);
  return `${stones} st ${roundWeightDisplay(pounds, 1)} lb`;
}

export function formatHeightCm(cm: number, unit: HeightUnit): string {
  if (unit === 'cm') {
    return `${roundHeightCm(cm)} cm`;
  }
  const { feet, inches } = cmToNearestFeetInches(cm);
  return `${feet}′ ${inches}″`;
}

/** Convert a display weight value (single number) into kg for kg/lb modes. */
export function displayWeightToKg(value: number, unit: 'kg' | 'lb'): number {
  return unit === 'kg' ? value : lbToKg(value);
}

/** Convert kg into a single display number for kg/lb modes. */
export function kgToDisplayWeight(kg: number, unit: 'kg' | 'lb'): number {
  return unit === 'kg' ? kg : kgToLb(kg);
}
