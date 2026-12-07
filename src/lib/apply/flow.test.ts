import { describe, expect, it } from 'vitest';
import { emptyAnswers } from '../../data/apply/types';
import {
  getNextStep,
  getPreviousStep,
  getProgressMeta,
  MAIN_STEPS,
  resolveActiveSteps,
} from './flow';

describe('apply flow', () => {
  it('keeps seven core screens without standalone age, timeline, why or referral', () => {
    expect(resolveActiveSteps(emptyAnswers())).toEqual([...MAIN_STEPS]);
    expect(MAIN_STEPS).toHaveLength(7);
    expect(MAIN_STEPS).not.toContain('age');
    expect(MAIN_STEPS).not.toContain('timeline');
    expect(MAIN_STEPS).not.toContain('why');
    expect(MAIN_STEPS).not.toContain('referral');
  });

  it('inserts motivation conditionals only when selected', () => {
    expect(resolveActiveSteps(emptyAnswers())).not.toContain('eventDate');

    const withEvent = {
      ...emptyAnswers(),
      motivation: ['event' as const],
    };
    const steps = resolveActiveSteps(withEvent);
    expect(steps.indexOf('eventDate')).toBeGreaterThan(steps.indexOf('motivation'));
    expect(steps).toContain('eventDate');
    expect(steps).not.toContain('photoshootDate');
    expect(steps).not.toContain('competition');
  });

  it('inserts multiple conditionals in a stable order', () => {
    const answers = {
      ...emptyAnswers(),
      motivation: ['bodybuilding' as const, 'photoshoot' as const, 'event' as const],
    };
    const steps = resolveActiveSteps(answers);
    const motivationIndex = steps.indexOf('motivation');
    expect(steps.slice(motivationIndex + 1, motivationIndex + 4)).toEqual([
      'eventDate',
      'photoshootDate',
      'competition',
    ]);
  });

  it('navigates through conditional follow-ups as separate screens', () => {
    const answers = {
      ...emptyAnswers(),
      motivation: ['photoshoot' as const],
    };
    expect(getNextStep(answers, 'motivation')).toBe('photoshootDate');
    expect(getNextStep(answers, 'photoshootDate')).toBe('experience');
    expect(getPreviousStep(answers, 'photoshootDate')).toBe('motivation');
    expect(getPreviousStep(answers, 'experience')).toBe('photoshootDate');
  });

  it('skips conditionals when motivations are removed', () => {
    const answers = {
      ...emptyAnswers(),
      motivation: ['confidence' as const],
      eventDate: { status: 'confirmed' as const, date: '2026-08-01' },
    };
    expect(getNextStep(answers, 'motivation')).toBe('experience');
    expect(resolveActiveSteps(answers)).not.toContain('eventDate');
  });

  it('starts the questionnaire on the goal screen', () => {
    expect(getNextStep(emptyAnswers(), 'intro')).toBe('goal');
    expect(getPreviousStep(emptyAnswers(), 'goal')).toBe('intro');
  });

  it('routes under-18 applicants from details to ineligible', () => {
    const answers = {
      ...emptyAnswers(),
      details: { ...emptyAnswers().details, age: '16' },
    };
    expect(getNextStep(answers, 'details')).toBe('ineligible');
  });

  it('updates progress when conditionals enter the path', () => {
    const base = emptyAnswers();
    expect(getProgressMeta(base, 'goal').ratio).toBe(0);
    expect(getProgressMeta(base, 'goal').total).toBe(7);

    const withEvent = {
      ...base,
      motivation: ['event' as const],
    };
    const meta = getProgressMeta(withEvent, 'eventDate');
    expect(meta.total).toBe(8);
    expect(meta.ratio).toBeCloseTo(2 / 8);
    expect(meta.ratio).toBeLessThan(1);

    expect(getProgressMeta(withEvent, 'confirmation').ratio).toBe(1);
  });
});
