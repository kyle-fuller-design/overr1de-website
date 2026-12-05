import type { HeightUnit, WeightUnit } from '../../lib/physique-projection';

const STORAGE_KEY = 'overr1de.physique.units';

export type UnitPrefs = {
  weightUnit: WeightUnit;
  heightUnit: HeightUnit;
};

export const DEFAULT_UNIT_PREFS: UnitPrefs = {
  weightUnit: 'kg',
  heightUnit: 'cm',
};

export function readUnitPrefs(): UnitPrefs {
  if (typeof window === 'undefined') return DEFAULT_UNIT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_UNIT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UnitPrefs>;
    return {
      weightUnit:
        parsed.weightUnit === 'kg' || parsed.weightUnit === 'lb' || parsed.weightUnit === 'st_lb'
          ? parsed.weightUnit
          : DEFAULT_UNIT_PREFS.weightUnit,
      heightUnit:
        parsed.heightUnit === 'cm' || parsed.heightUnit === 'ft_in'
          ? parsed.heightUnit
          : DEFAULT_UNIT_PREFS.heightUnit,
    };
  } catch {
    return DEFAULT_UNIT_PREFS;
  }
}

export function writeUnitPrefs(prefs: UnitPrefs) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota / private-mode failures.
  }
}
