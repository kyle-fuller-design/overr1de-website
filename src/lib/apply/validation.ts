import type { ApplicationAnswers, ApplicationStepId, PersonalDetails } from '../../data/apply/types';
import { isValidInternationalPhone } from './phone';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors = Record<string, string>;

export function validateStep(
  step: ApplicationStepId,
  answers: ApplicationAnswers,
): FieldErrors {
  switch (step) {
    case 'goal':
      return answers.goal ? {} : { goal: 'Please select a goal.' };
    case 'motivation':
      return answers.motivation.length
        ? {}
        : { motivation: 'Please select at least one option.' };
    case 'eventDate':
      if (!answers.eventDate) return { eventDate: 'Please select an option.' };
      if (answers.eventDate.status === 'confirmed' && !answers.eventDate.date) {
        return {
          eventDateValue: 'Please enter your event date, or choose date not yet confirmed.',
        };
      }
      return {};
    case 'photoshootDate':
      if (!answers.photoshootDate) return { photoshootDate: 'Please select an option.' };
      if (answers.photoshootDate.status === 'confirmed' && !answers.photoshootDate.date) {
        return {
          photoshootDateValue:
            'Please enter your photoshoot date, or choose date not yet confirmed.',
        };
      }
      return {};
    case 'competition':
      return answers.competitionPrep === null
        ? { competitionPrep: 'Please select an option.' }
        : {};
    case 'experience':
      return answers.experience ? {} : { experience: 'Please select your experience level.' };
    case 'challenges':
      return answers.challenges.length
        ? {}
        : { challenges: 'Please select at least one option.' };
    case 'readiness':
      return answers.readiness ? {} : { readiness: 'Please select an option.' };
    case 'investment':
      return answers.investment ? {} : { investment: 'Please select an option.' };
    case 'details':
      return validateDetails(answers.details);
    default:
      return {};
  }
}

export function validateDetails(details: PersonalDetails): FieldErrors {
  const errors: FieldErrors = {};

  if (!details.firstName.trim()) errors.firstName = 'Enter your first name.';
  if (!details.lastName.trim()) errors.lastName = 'Enter your last name.';

  const ageNum = Number(details.age);
  if (!details.age.trim() || !Number.isFinite(ageNum)) {
    errors.age = 'Enter your age.';
  } else if (ageNum < 18) {
    errors.age = 'You must be 18 or over to apply.';
  } else if (ageNum > 100) {
    errors.age = 'Enter a valid age.';
  }

  // Location is optional — no validation when empty.

  if (!details.email.trim()) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_RE.test(details.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (!details.phone.trim()) {
    errors.phone = 'Enter your phone number.';
  } else if (!isValidInternationalPhone(details.phoneCountry, details.phone)) {
    errors.phone = 'Enter a valid phone number.';
  }

  return errors;
}

export function isStepComplete(step: ApplicationStepId, answers: ApplicationAnswers): boolean {
  return Object.keys(validateStep(step, answers)).length === 0;
}
