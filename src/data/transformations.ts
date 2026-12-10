/**
 * Centralised client transformation catalogue.
 *
 * Gallery composites live in `src/assets/home/transformations/library/`.
 * Homepage philosophy pairs remain available for the featured live set.
 *
 * Filter categories are modelled for future expansion but only applied when
 * verified — never inferred from appearance.
 */

import type { ImageMetadata } from 'astro';

export type TransformationCategory = 'male' | 'female';

/** Future Results filters — reserved until verified source data exists. */
export type TransformationFilterId =
  | 'all'
  | TransformationCategory
  | 'fat-loss'
  | 'muscle-gain';

export type TransformationPermission = 'live-site' | 'confirm';

/** Homepage transformation carousel entry */
export type TransformationSlide = {
  id: string;
  label: string;
  liveId?: string;
  imageSrc: string;
  imageAlt: string;
  permission: TransformationPermission;
  permissionNote?: string;
};

/** Philosophy interactive before/after panels */
export type TransformationPair = {
  id: string;
  label: string;
  outlierId: string;
  liveId?: string;
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
  compositeSrc: string;
  permission: TransformationPermission;
  permissionNote?: string;
  timeframe?: string;
};

/** Results page / shared transformation record */
export type TransformationResult = {
  id: string;
  label: string;
  outlierId: string;
  liveId?: string;
  /** Combined before/after composite (primary gallery image) */
  compositeSrc: string;
  compositeAlt: string;
  beforeSrc?: string;
  afterSrc?: string;
  beforeAlt?: string;
  afterAlt?: string;
  /**
   * Only set when verified from source records — never inferred from appearance.
   * Leave undefined until confirmed; Results filters stay hidden until present.
   */
  category?: TransformationCategory;
  /** Reserved for future filters (fat-loss / muscle-gain) once verified. */
  outcome?: 'fat-loss' | 'muscle-gain';
  timeframe?: string;
  resultsSummary?: string;
  testimonial?: string;
  order: number;
  featured?: boolean;
  permission: TransformationPermission;
  permissionNote?: string;
  /** Composites already include BEFORE/AFTER chrome — do not overlay labels */
  hasEmbeddedLabels?: boolean;
};

import helenBefore from '../assets/home/transformations/pairs/helen-before.jpg';
import helenAfter from '../assets/home/transformations/pairs/helen-after.jpg';
import kyleBefore from '../assets/home/transformations/pairs/kyle-before.jpg';
import kyleAfter from '../assets/home/transformations/pairs/kyle-after.jpg';
import jacobBefore from '../assets/home/transformations/pairs/jacob-before.jpg';
import jacobAfter from '../assets/home/transformations/pairs/jacob-after.jpg';
import mollyBefore from '../assets/home/transformations/pairs/molly-before.jpg';
import mollyAfter from '../assets/home/transformations/pairs/molly-after.jpg';
import davideBefore from '../assets/home/transformations/pairs/davide-before.jpg';
import davideAfter from '../assets/home/transformations/pairs/davide-after.jpg';
import nickBefore from '../assets/home/transformations/pairs/nick-before.jpg';
import nickAfter from '../assets/home/transformations/pairs/nick-after.jpg';
import leeBefore from '../assets/home/transformations/pairs/lee-before.jpg';
import leeAfter from '../assets/home/transformations/pairs/lee-after.jpg';
import evieBefore from '../assets/home/transformations/pairs/evie-before.jpg';
import evieAfter from '../assets/home/transformations/pairs/evie-after.jpg';
import aliBefore from '../assets/home/transformations/pairs/ali-before.jpg';
import aliAfter from '../assets/home/transformations/pairs/ali-after.jpg';
import andrewBefore from '../assets/home/transformations/pairs/andrew-before.jpg';
import andrewAfter from '../assets/home/transformations/pairs/andrew-after.jpg';
/** Homepage carousel keeps Davide’s progress composite; Results uses photoshoot library asset. */
import davideProgressComposite from '../assets/home/transformations/library/davide-progress.jpg';

const libraryModules = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/home/transformations/library/*.jpg',
  { eager: true },
);

function librarySrc(id: string): string {
  const filename = id === 'davide' ? 'davide-photoshoot.jpg' : `${id}.jpg`;
  const mod = libraryModules[`../assets/home/transformations/library/${filename}`];
  if (!mod?.default?.src) {
    throw new Error(`Missing transformation library image: ${filename}`);
  }
  return mod.default.src;
}

type PairAssets = {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
};

const featuredPairs: Record<string, PairAssets> = {
  helen: {
    beforeSrc: helenBefore.src,
    afterSrc: helenAfter.src,
    beforeAlt: 'Helen starting physique, front view',
    afterAlt: 'Helen transformed physique, front view',
  },
  kyle: {
    beforeSrc: kyleBefore.src,
    afterSrc: kyleAfter.src,
    beforeAlt: 'Kyle starting physique, front view',
    afterAlt: 'Kyle transformed physique, front view',
  },
  jacob: {
    beforeSrc: jacobBefore.src,
    afterSrc: jacobAfter.src,
    beforeAlt: 'Jacob starting physique, front view',
    afterAlt: 'Jacob transformed physique, front view',
  },
  molly: {
    beforeSrc: mollyBefore.src,
    afterSrc: mollyAfter.src,
    beforeAlt: 'Anonymous client starting physique, front view',
    afterAlt: 'Anonymous client transformed physique, front view',
  },
  davide: {
    beforeSrc: davideBefore.src,
    afterSrc: davideAfter.src,
    beforeAlt: 'Davide starting physique, front view',
    afterAlt: 'Davide transformed physique, front view',
  },
  nick: {
    beforeSrc: nickBefore.src,
    afterSrc: nickAfter.src,
    beforeAlt: 'Nick starting physique, front view',
    afterAlt: 'Nick transformed physique, front view',
  },
  lee: {
    beforeSrc: leeBefore.src,
    afterSrc: leeAfter.src,
    beforeAlt: 'Lee starting physique, side view',
    afterAlt: 'Lee transformed physique, side view',
  },
  evie: {
    beforeSrc: evieBefore.src,
    afterSrc: evieAfter.src,
    beforeAlt: 'Evie starting physique',
    afterAlt: 'Evie transformed physique, wedding day',
  },
  ali: {
    beforeSrc: aliBefore.src,
    afterSrc: aliAfter.src,
    beforeAlt: 'Ali starting physique, back view',
    afterAlt: 'Ali transformed physique, back view',
  },
  andrew: {
    beforeSrc: andrewBefore.src,
    afterSrc: andrewAfter.src,
    beforeAlt: 'Andrew starting physique, front view',
    afterAlt: 'Andrew transformed physique, front view',
  },
};

type CatalogueSeed = {
  id: string;
  label: string;
  liveId?: string;
  order: number;
  featured?: boolean;
  permission: TransformationPermission;
  permissionNote?: string;
};

/**
 * Full Results catalogue — one OVERR1DE-branded composite per client.
 * Featured entries keep interactive before/after pairs for the homepage.
 */
const catalogueSeeds: readonly CatalogueSeed[] = [
  { id: 'helen', label: 'Helen', liveId: '6452', order: 1, featured: true, permission: 'live-site' },
  { id: 'kyle', label: 'Kyle', order: 2, featured: true, permission: 'live-site' },
  { id: 'jacob', label: 'Jacob', liveId: '6453', order: 3, featured: true, permission: 'live-site' },
  {
    id: 'molly',
    label: 'Anonymous',
    liveId: '7062',
    order: 4,
    featured: true,
    permission: 'confirm',
    permissionNote: 'Recently added on live site — display as Anonymous; confirm ongoing clearance',
  },
  {
    id: 'davide',
    label: 'Davide',
    liveId: '6674',
    order: 5,
    featured: true,
    permission: 'live-site',
    permissionNote: 'Results uses 6674 photoshoot composite; homepage carousel keeps progress set',
  },
  { id: 'nick', label: 'Nick', liveId: '6456', order: 6, featured: true, permission: 'live-site' },
  { id: 'lee', label: 'Lee', liveId: '6457', order: 7, featured: true, permission: 'live-site' },
  {
    id: 'evie',
    label: 'Evie',
    liveId: '6459',
    order: 8,
    featured: true,
    permission: 'confirm',
    permissionNote: 'Includes wedding photography — confirm ongoing website clearance',
  },
  { id: 'ali', label: 'Ali', liveId: '6461', order: 9, featured: true, permission: 'live-site' },
  { id: 'andrew', label: 'Andrew', liveId: '6462', order: 10, featured: true, permission: 'live-site' },
  { id: 'becki', label: 'Becki', liveId: '6483', order: 11, permission: 'confirm' },
  { id: 'beth', label: 'Beth', liveId: '6489', order: 12, permission: 'confirm' },
  { id: 'danielle', label: 'Danielle', liveId: '6488', order: 13, permission: 'confirm' },
  { id: 'debs', label: 'Debs', liveId: '6484', order: 14, permission: 'confirm' },
  { id: 'emma', label: 'Emma', liveId: '6494', order: 15, permission: 'confirm' },
  { id: 'hannah', label: 'Hannah', liveId: '6503', order: 16, permission: 'confirm' },
  { id: 'hussain', label: 'Hussain', liveId: '6499', order: 17, permission: 'confirm' },
  { id: 'james', label: 'James', liveId: '6505', order: 18, permission: 'confirm' },
  { id: 'jo', label: 'Jo', liveId: '6508', order: 19, permission: 'confirm' },
  { id: 'jordan', label: 'Jordan', liveId: '6509', order: 20, permission: 'confirm' },
  { id: 'leah', label: 'Leah', liveId: '6514', order: 21, permission: 'confirm' },
  { id: 'maria', label: 'Maria', liveId: '6517', order: 22, permission: 'confirm' },
  { id: 'mariana', label: 'Mariana', liveId: '6530', order: 23, permission: 'confirm' },
  { id: 'matt', label: 'Matt', liveId: '6525', order: 24, permission: 'confirm' },
  { id: 'paul', label: 'Paul', liveId: '6522', order: 25, permission: 'confirm' },
  { id: 'rhiannon', label: 'Rhiannon', liveId: '6521', order: 26, permission: 'confirm' },
  { id: 'rick', label: 'Rick', liveId: '6528', order: 27, permission: 'confirm' },
  { id: 'sarah', label: 'Sarah', liveId: '6531', order: 28, permission: 'confirm' },
  { id: 'shugs', label: 'Shugs', liveId: '6477', order: 29, permission: 'confirm' },
  { id: 'simon', label: 'Simon', liveId: '6472', order: 30, permission: 'confirm' },
  { id: 'susan', label: 'Susan', liveId: '6470', order: 31, permission: 'confirm' },
  { id: 'tash', label: 'Tash', liveId: '6468', order: 32, permission: 'confirm' },
];

export const transformationResults: readonly TransformationResult[] = catalogueSeeds.map(
  (seed) => {
    const pairs = featuredPairs[seed.id];
    const altLabel = seed.label === 'Anonymous' ? 'Anonymous client' : seed.label;
    return {
      id: seed.id,
      label: seed.label,
      outlierId: String(seed.order).padStart(3, '0'),
      liveId: seed.liveId,
      compositeSrc: librarySrc(seed.id),
      compositeAlt: `${altLabel} before and after physique transformation`,
      ...(pairs ?? {}),
      order: seed.order,
      featured: seed.featured,
      permission: seed.permission,
      permissionNote: seed.permissionNote,
      hasEmbeddedLabels: true,
    };
  },
);

/** Live homepage carousel order (unique clients; Kyle reserved for Philosophy / Results). */
const homepageCarouselIds = [
  'helen',
  'jacob',
  'molly',
  'davide',
  'nick',
  'lee',
  'evie',
  'ali',
  'andrew',
] as const;

export const transformationSlides: readonly TransformationSlide[] = homepageCarouselIds.map(
  (id) => {
    const item = transformationResults.find((r) => r.id === id)!;
    const imageSrc =
      id === 'davide' ? davideProgressComposite.src : item.compositeSrc;
    return {
      id: item.id,
      label: item.label,
      liveId: item.liveId,
      imageSrc,
      imageAlt: item.compositeAlt,
      permission: item.permission,
      permissionNote: item.permissionNote,
    };
  },
);

export const transformationPairs: readonly TransformationPair[] = transformationResults
  .filter((r) => r.beforeSrc && r.afterSrc)
  .map((item) => ({
    id: item.id,
    label: item.label,
    outlierId: item.outlierId,
    liveId: item.liveId,
    beforeSrc: item.beforeSrc!,
    afterSrc: item.afterSrc!,
    beforeAlt: item.beforeAlt ?? `${item.label} before`,
    afterAlt: item.afterAlt ?? `${item.label} after`,
    compositeSrc: item.compositeSrc,
    permission: item.permission,
    permissionNote: item.permissionNote,
    timeframe: item.timeframe,
  }));

/** Future filter control ids — UI stays dormant until verified categories exist. */
export const TRANSFORMATION_FILTERS: { id: TransformationFilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'male', label: 'Men' },
  { id: 'female', label: 'Women' },
  { id: 'fat-loss', label: 'Fat Loss' },
  { id: 'muscle-gain', label: 'Muscle Gain' },
];

export const hasVerifiedCategories = transformationResults.some(
  (r) => r.category != null || r.outcome != null,
);

