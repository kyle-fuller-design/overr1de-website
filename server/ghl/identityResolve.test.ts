import { describe, expect, it } from 'vitest';
import { resolveIdentityPlan, type IdentityContact } from './identityResolve.ts';

const emailContact = (overrides: Partial<IdentityContact> = {}): IdentityContact => ({
  id: 'email_contact',
  email: 'alex@example.com',
  phone: null,
  ...overrides,
});

const phoneContact = (overrides: Partial<IdentityContact> = {}): IdentityContact => ({
  id: 'phone_contact',
  email: 'other@example.com',
  phone: '+447700900123',
  ...overrides,
});

describe('resolveIdentityPlan', () => {
  it('creates when neither identifier matches', () => {
    const plan = resolveIdentityPlan({
      email: 'alex@example.com',
      phone: '+447700900123',
      emailMatch: null,
      phoneMatch: null,
    });
    expect(plan).toEqual({
      strategy: 'create',
      writeEmail: true,
      writePhone: true,
      reviewFlags: [],
    });
  });

  it('updates the same contact when email and phone match one record', () => {
    const contact = emailContact({
      id: 'same',
      phone: '+447700900123',
    });
    const plan = resolveIdentityPlan({
      email: 'alex@example.com',
      phone: '+447700900123',
      emailMatch: contact,
      phoneMatch: contact,
    });
    expect(plan.strategy).toBe('update');
    if (plan.strategy !== 'update') return;
    expect(plan.contactId).toBe('same');
    expect(plan.writePhone).toBe(false);
    expect(plan.reviewFlags).toEqual([]);
  });

  it('populates empty primary phone when email and phone resolve to the same contact', () => {
    const contact = emailContact({
      id: 'same',
      phone: null,
    });
    const plan = resolveIdentityPlan({
      email: 'alex@example.com',
      phone: '+447700900123',
      emailMatch: contact,
      phoneMatch: contact,
    });
    expect(plan.strategy).toBe('update');
    if (plan.strategy !== 'update') return;
    expect(plan.contactId).toBe('same');
    expect(plan.writePhone).toBe(true);
    expect(plan.reviewFlags).toEqual([]);
  });

  it('does not overwrite or attach phone when email matches and a different phone is free', () => {
    const plan = resolveIdentityPlan({
      email: 'alex@example.com',
      phone: '+447700900999',
      emailMatch: emailContact({ phone: '+447700900123' }),
      phoneMatch: null,
    });
    expect(plan.strategy).toBe('update');
    if (plan.strategy !== 'update') return;
    expect(plan.writePhone).toBe(false);
    expect(plan.reviewFlags).toContain('identifier_deferred');
  });

  it('sets primary phone when email match has empty phone and number is unused', () => {
    const plan = resolveIdentityPlan({
      email: 'alex@example.com',
      phone: '+447700900123',
      emailMatch: emailContact({ phone: null }),
      phoneMatch: null,
    });
    expect(plan.strategy).toBe('update');
    if (plan.strategy !== 'update') return;
    expect(plan.writePhone).toBe(true);
  });

  it('phone-only match with a new email creates a contact for the submitted email and omits phone', () => {
    const plan = resolveIdentityPlan({
      email: 'new@example.com',
      phone: '+447700900123',
      emailMatch: null,
      phoneMatch: phoneContact(),
    });
    expect(plan.strategy).toBe('create');
    if (plan.strategy !== 'create') return;
    expect(plan.writeEmail).toBe(true);
    expect(plan.writePhone).toBe(false);
    expect(plan.reviewFlags).toContain('identity_conflict');
  });

  it('split identity uses email contact, never attaches phone or merges', () => {
    const plan = resolveIdentityPlan({
      email: 'alex@example.com',
      phone: '+447700900123',
      emailMatch: emailContact({ id: 'A', phone: '+441111111111' }),
      phoneMatch: phoneContact({ id: 'B' }),
    });
    expect(plan.strategy).toBe('update');
    if (plan.strategy !== 'update') return;
    expect(plan.contactId).toBe('A');
    expect(plan.writePhone).toBe(false);
    expect(plan.reviewFlags).toContain('identity_conflict');
  });
});
