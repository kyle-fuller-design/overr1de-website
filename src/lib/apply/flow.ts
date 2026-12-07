import type { ApplicationAnswers, ApplicationStepId } from '../../data/apply/types';

/** Core screens in order — motivation conditionals insert dynamically after motivation. */
export const MAIN_STEPS: readonly ApplicationStepId[] = [
  'goal',
  'motivation',
  'experience',
  'challenges',
  'readiness',
  'investment',
  'details',
] as const;

export function resolveActiveSteps(answers: ApplicationAnswers): ApplicationStepId[] {
  const steps: ApplicationStepId[] = [];

  for (const step of MAIN_STEPS) {
    steps.push(step);

    if (step === 'motivation') {
      if (answers.motivation.includes('event')) steps.push('eventDate');
      if (answers.motivation.includes('photoshoot')) steps.push('photoshootDate');
      if (answers.motivation.includes('bodybuilding')) steps.push('competition');
    }
  }

  return steps;
}

/**
 * Progress reflects completed momentum: first question starts at 0%,
 * confirmation (and only confirmation) reaches 100%.
 * Conditional follow-ups expand the active path and update the bar.
 */
export function getProgressMeta(
  answers: ApplicationAnswers,
  currentStep: ApplicationStepId,
): { current: number; total: number; ratio: number } {
  const steps = resolveActiveSteps(answers);
  const total = Math.max(steps.length, 1);

  if (currentStep === 'intro') {
    return { current: 0, total, ratio: 0 };
  }

  if (currentStep === 'confirmation') {
    return { current: total, total, ratio: 1 };
  }

  if (currentStep === 'ineligible') {
    return { current: total, total, ratio: 1 };
  }

  const index = steps.indexOf(currentStep);
  if (index < 0) {
    return { current: 0, total, ratio: 0 };
  }

  return {
    current: index,
    total,
    ratio: Math.min(1, index / total),
  };
}

export function getNextStep(
  answers: ApplicationAnswers,
  current: ApplicationStepId,
): ApplicationStepId | null {
  if (current === 'intro') return 'goal';

  if (current === 'details') {
    const ageNum = Number(answers.details.age);
    if (Number.isFinite(ageNum) && ageNum > 0 && ageNum < 18) {
      return 'ineligible';
    }
    return 'confirmation';
  }

  const steps = resolveActiveSteps(answers);
  const index = steps.indexOf(current);
  if (index < 0) return null;
  if (index >= steps.length - 1) return 'confirmation';
  return steps[index + 1] ?? null;
}

export function getPreviousStep(
  answers: ApplicationAnswers,
  current: ApplicationStepId,
): ApplicationStepId | null {
  if (current === 'intro' || current === 'ineligible' || current === 'confirmation') {
    return null;
  }

  if (current === 'goal') return 'intro';

  const steps = resolveActiveSteps(answers);
  const index = steps.indexOf(current);
  if (index <= 0) return 'intro';
  return steps[index - 1] ?? 'intro';
}

export function isOptionalStep(step: ApplicationStepId): boolean {
  return step === 'eventDate' || step === 'photoshootDate' || step === 'competition';
}

export function isUnderAgeApplicant(answers: ApplicationAnswers): boolean {
  const ageNum = Number(answers.details.age);
  return Number.isFinite(ageNum) && ageNum > 0 && ageNum < 18;
}
