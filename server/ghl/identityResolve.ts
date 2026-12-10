import { emailsMatch, phoneDigits, phonesMatch } from './phoneUtils.ts';

export type IdentityContact = {
  id: string;
  email?: string | null;
  phone?: string | null;
  additionalEmails?: Array<{ email?: string } | string> | null;
  additionalPhones?: Array<{ phone?: string } | string> | null;
};

export type IdentityReviewFlag = 'identity_conflict' | 'identifier_deferred';

export type IdentityPlan =
  | {
      strategy: 'create';
      writeEmail: true;
      /** False when the submitted phone belongs to another contact — omit it. */
      writePhone: boolean;
      reviewFlags: IdentityReviewFlag[];
    }
  | {
      strategy: 'update';
      contactId: string;
      /** Update primary email (only when safe). */
      writeEmail: boolean;
      /** Set/replace primary phone (only when safe). */
      writePhone: boolean;
      reviewFlags: IdentityReviewFlag[];
    };

function contactEmails(contact: IdentityContact): string[] {
  const values: string[] = [];
  if (contact.email) values.push(contact.email);
  for (const entry of contact.additionalEmails ?? []) {
    const email = typeof entry === 'string' ? entry : entry.email;
    if (email) values.push(email);
  }
  return values;
}

function contactPhones(contact: IdentityContact): string[] {
  const values: string[] = [];
  if (contact.phone) values.push(contact.phone);
  for (const entry of contact.additionalPhones ?? []) {
    const phone = typeof entry === 'string' ? entry : entry.phone;
    if (phone) values.push(phone);
  }
  return values;
}

export function contactHasEmail(contact: IdentityContact, email: string): boolean {
  return contactEmails(contact).some((value) => emailsMatch(email, value));
}

export function contactHasPhone(contact: IdentityContact, phone: string): boolean {
  return contactPhones(contact).some((value) => phonesMatch(phone, value));
}

/**
 * Resolve which contact to write and which identifiers may be changed.
 *
 * Matching one identifier is a candidate only — never proof of ownership for
 * overwriting the other primary identifier. Never merges two contacts.
 * Never attaches unverified alternative emails/phones; flag for manual review.
 */
export function resolveIdentityPlan(input: {
  email: string;
  phone: string;
  emailMatch: IdentityContact | null;
  phoneMatch: IdentityContact | null;
}): IdentityPlan {
  const { email, phone, emailMatch, phoneMatch } = input;

  if (!emailMatch && !phoneMatch) {
    return {
      strategy: 'create',
      writeEmail: true,
      writePhone: true,
      reviewFlags: [],
    };
  }

  if (emailMatch && phoneMatch && emailMatch.id === phoneMatch.id) {
    // Same contact: populate empty primary phone; do not rewrite when already present.
    const needsPrimaryPhone = !phoneDigits(emailMatch.phone);
    return {
      strategy: 'update',
      contactId: emailMatch.id,
      writeEmail: false,
      writePhone: needsPrimaryPhone,
      reviewFlags: [],
    };
  }

  if (emailMatch && phoneMatch && emailMatch.id !== phoneMatch.id) {
    // Split identity: accept on email contact, never touch phone contact, never attach phone.
    return {
      strategy: 'update',
      contactId: emailMatch.id,
      writeEmail: false,
      writePhone: false,
      reviewFlags: ['identity_conflict'],
    };
  }

  if (emailMatch && !phoneMatch) {
    const hasPhone = Boolean(phoneDigits(emailMatch.phone));
    if (!hasPhone) {
      // Empty primary phone + submitted phone unused elsewhere → safe to set primary.
      return {
        strategy: 'update',
        contactId: emailMatch.id,
        writeEmail: false,
        writePhone: true,
        reviewFlags: [],
      };
    }
    if (phonesMatch(phone, emailMatch.phone) || contactHasPhone(emailMatch, phone)) {
      return {
        strategy: 'update',
        contactId: emailMatch.id,
        writeEmail: false,
        writePhone: false,
        reviewFlags: [],
      };
    }
    // Different phone, unused elsewhere — keep existing primary; do not auto-attach.
    return {
      strategy: 'update',
      contactId: emailMatch.id,
      writeEmail: false,
      writePhone: false,
      reviewFlags: ['identifier_deferred'],
    };
  }

  // Phone match only — never overwrite that contact’s primary email or attach the
  // submitted email as additional. Create a contact owned by the submitted email
  // (omit conflicting phone) so confirmation goes to the intended address.
  if (!emailMatch && phoneMatch) {
    if (contactHasEmail(phoneMatch, email)) {
      return {
        strategy: 'update',
        contactId: phoneMatch.id,
        writeEmail: false,
        writePhone: false,
        reviewFlags: [],
      };
    }
    return {
      strategy: 'create',
      writeEmail: true,
      writePhone: false,
      reviewFlags: ['identity_conflict'],
    };
  }

  // Exhaustiveness fallback — treat as conflict review on email if present.
  return {
    strategy: 'update',
    contactId: emailMatch!.id,
    writeEmail: false,
    writePhone: false,
    reviewFlags: ['identity_conflict'],
  };
}
