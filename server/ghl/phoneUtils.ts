/** Digit-only form for comparing E.164 variants HighLevel may return. */
export function phoneDigits(value: string | null | undefined): string {
  if (!value) return '';
  return value.replace(/\D/g, '');
}

export function phonesMatch(
  expectedE164: string,
  actual: string | null | undefined,
): boolean {
  const expected = phoneDigits(expectedE164);
  const got = phoneDigits(actual);
  return Boolean(expected) && expected === got;
}

export function emailsMatch(
  expected: string,
  actual: string | null | undefined,
): boolean {
  if (!actual) return false;
  return expected.trim().toLowerCase() === actual.trim().toLowerCase();
}
