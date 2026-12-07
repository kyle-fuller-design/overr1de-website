import { describe, expect, it } from 'vitest';
import { emptyAnswers } from '../../data/apply/types';
import { isStepComplete, validateDetails, validateStep } from './validation';

describe('apply validation', () => {
  it('requires at least one motivation without requiring follow-ups yet', () => {
    expect(validateStep('motivation', emptyAnswers()).motivation).toBeTruthy();
    expect(
      validateStep('motivation', {
        ...emptyAnswers(),
        motivation: ['event' as const],
      }),
    ).toEqual({});
  });

  it('validates event date follow-ups on their own screen', () => {
    expect(validateStep('eventDate', emptyAnswers()).eventDate).toBeTruthy();

    const unconfirmed = {
      ...emptyAnswers(),
      eventDate: { status: 'unconfirmed' as const },
    };
    expect(validateStep('eventDate', unconfirmed)).toEqual({});

    const confirmedMissingDate = {
      ...emptyAnswers(),
      eventDate: { status: 'confirmed' as const },
    };
    expect(validateStep('eventDate', confirmedMissingDate).eventDateValue).toBeTruthy();
  });

  it('requires contact fields and treats location as optional', () => {
    expect(validateDetails(emptyAnswers().details).firstName).toBeTruthy();
    expect(validateDetails(emptyAnswers().details).location).toBeUndefined();

    const ok = validateDetails({
      firstName: 'Alex',
      lastName: 'Taylor',
      age: '28',
      location: '',
      email: 'alex@example.com',
      phoneCountry: 'GB',
      phone: '07700900123',
    });
    expect(ok).toEqual({});
  });

  it('rejects under-18 applicants with a clear age message', () => {
    const errors = validateDetails({
      firstName: 'Alex',
      lastName: 'Taylor',
      age: '16',
      location: 'United Kingdom',
      email: 'alex@example.com',
      phoneCountry: 'GB',
      phone: '07700900123',
    });
    expect(errors.age).toMatch(/18/);
    expect(
      isStepComplete('details', {
        ...emptyAnswers(),
        details: {
          firstName: 'Alex',
          lastName: 'Taylor',
          age: '16',
          location: '',
          email: 'alex@example.com',
          phoneCountry: 'GB',
          phone: '07700900123',
        },
      }),
    ).toBe(false);
  });

  it('rejects incomplete phone numbers', () => {
    const errors = validateDetails({
      firstName: 'Alex',
      lastName: 'Taylor',
      age: '28',
      location: '',
      email: 'alex@example.com',
      phoneCountry: 'GB',
      phone: '123',
    });
    expect(errors.phone).toBeTruthy();
  });
});
