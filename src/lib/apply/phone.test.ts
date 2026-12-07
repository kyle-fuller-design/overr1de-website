import { describe, expect, it } from 'vitest';
import { formatInternationalPhone, isValidInternationalPhone } from './phone';

describe('phone helpers', () => {
  it('formats UK numbers into E.164', () => {
    expect(formatInternationalPhone('GB', '07700 900123')).toBe('+447700900123');
    expect(formatInternationalPhone('GB', '7700900123')).toBe('+447700900123');
  });

  it('validates plausible national lengths', () => {
    expect(isValidInternationalPhone('GB', '07700900123')).toBe(true);
    expect(isValidInternationalPhone('GB', '123')).toBe(false);
  });
});
