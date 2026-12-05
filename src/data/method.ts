export type MethodPhase = {
  number: string;
  title: string;
  tagline: string;
  description: string;
};

/**
 * Three individualised physique-development phases.
 * Entry point varies by client — not a fixed sequence every client must begin with fat loss.
 */
export const methodPhases: readonly MethodPhase[] = [
  {
    number: '01',
    title: 'SHRED.',
    tagline: 'Lose fat. Reveal muscle.',
    description: 'Reduce body fat, preserve muscle and reveal definition.',
  },
  {
    number: '02',
    title: 'BUILD.',
    tagline: 'Build muscle. Develop shape.',
    description: 'Build muscle, increase strength and develop your frame.',
  },
  {
    number: '03',
    title: 'REFINE.',
    tagline: 'Assess. Adapt. Repeat.',
    description: 'Improve proportions, target weak points and refine the details.',
  },
] as const;

export const methodLine = 'SHRED. BUILD. REFINE.';
