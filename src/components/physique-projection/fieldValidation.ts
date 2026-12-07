/** Inline calculator-limit copy — distinct from soft advisory / coaching notes. */

export function formatBound(value: number, decimals = 0): string {
  const rounded = Number(value.toFixed(decimals));
  return String(rounded);
}

export function outOfRangeMessage(
  label: string,
  min: number,
  max: number,
  unit: string,
  decimals = 0,
): string {
  const unitSuffix = unit ? ` ${unit}` : '';
  return `${label} must be between ${formatBound(min, decimals)} and ${formatBound(max, decimals)}${unitSuffix}.`;
}

export function invalidNumberMessage(): string {
  return 'Enter a valid number.';
}

/** Current weight — hard calculator input limits. */
export function currentWeightRangeMessage(
  min: number,
  max: number,
  unit: string,
  decimals = 0,
): string {
  return outOfRangeMessage('Current weight', min, max, unit, decimals);
}

/**
 * Target weight — calculator bounds from height + current weight.
 * Distinguishes “too high” (not enough loss) from “too low” (tool limit).
 */
export function targetWeightBoundMessage(
  value: number,
  min: number,
  max: number,
  unit: 'kg' | 'lb' | 'st_lb',
): string {
  if (value > max + 1e-9) {
    if (unit === 'kg') return 'Enter a target at least 1 kg below your current weight.';
    if (unit === 'lb') return 'Enter a target at least 2 lb below your current weight.';
    return 'Enter a target below your current weight.';
  }
  if (value < min - 1e-9) {
    return 'That target is below this calculator’s limit for your height and current weight.';
  }
  return outOfRangeMessage(
    'Target weight',
    min,
    max,
    unit === 'st_lb' ? 'ST / LB' : unit.toUpperCase(),
    unit === 'kg' ? 1 : 0,
  );
}

export function currentBodyFatRangeMessage(min: number, max: number): string {
  return `Current body fat must be between ${formatBound(min)}% and ${formatBound(max)}%.`;
}

/**
 * Target body fat — calculator selectable range (not soft advisory floors).
 * Values below the sex select minimum are calculator limits; leaner goals need assessment.
 */
export function targetBodyFatBoundMessage(
  value: number,
  min: number,
  max: number,
): string {
  if (value < min - 1e-9) {
    return `This calculator accepts targets down to ${formatBound(min)}%. Leaner goals need individual assessment.`;
  }
  if (value > max + 1e-9) {
    return `Choose a target at least 1% below your current body fat (max ${formatBound(max)}%).`;
  }
  return `Target body fat must be between ${formatBound(min)}% and ${formatBound(max)}%.`;
}

export function heightCmRangeMessage(min: number, max: number): string {
  return `Height must be between ${formatBound(min)} and ${formatBound(max)} cm.`;
}

export function heightImperialRangeMessage(minCm: number, maxCm: number): string {
  return `Height must be between ${formatBound(minCm)} and ${formatBound(maxCm)} cm (calculator limit).`;
}

export function isOutOfRange(value: number, min: number, max: number): boolean {
  return !Number.isFinite(value) || value < min - 1e-9 || value > max + 1e-9;
}
