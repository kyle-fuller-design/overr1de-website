import {
  challengeOptions,
  competitionOptions,
  dateStatusOptions,
  experienceOptions,
  goalOptions,
  investmentOptions,
  motivationOptions,
  readinessOptions,
  referralOptions,
} from '../../src/data/apply/questions.ts';

function toMap<T extends string>(
  options: readonly { id: T; label: string }[],
): ReadonlyMap<T, string> {
  return new Map(options.map((option) => [option.id, option.label]));
}

export const goalLabelById = toMap(goalOptions);
export const motivationLabelById = toMap(motivationOptions);
export const experienceLabelById = toMap(experienceOptions);
export const challengeLabelById = toMap(challengeOptions);
export const readinessLabelById = toMap(readinessOptions);
export const investmentLabelById = toMap(investmentOptions);
export const referralLabelById = toMap(referralOptions);
export const dateStatusLabelById = toMap(dateStatusOptions);

export function competitionPrepLabel(value: boolean): string {
  const id = value ? 'yes' : 'no';
  const label = competitionOptions.find((option) => option.id === id)?.label;
  if (!label) throw new Error('Missing competition prep label');
  return label;
}

export function requireLabel<T extends string>(
  map: ReadonlyMap<T, string>,
  id: T,
  field: string,
): string {
  const label = map.get(id);
  if (!label) throw new Error(`Unknown ${field} id`);
  return label;
}
