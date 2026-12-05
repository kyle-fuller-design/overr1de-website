/**
 * Homepage transformation carousel data.
 *
 * Order follows the live overr1de.com homepage gallery (May 2025+ set),
 * taking the first unique clients. Imagery promoted from the local reference
 * library for review only — wider library remains for the future /results page.
 */

export type TransformationSlide = {
  id: string;
  label: string;
  /** Live WordPress attachment id when known */
  liveId?: string;
  /**
   * Square OVERR1DE before/after composite as published on the live site.
   * Imported asset URL resolved in Transformations.astro.
   */
  imageSrc: string;
  imageAlt: string;
  /**
   * Permission note for review. Live homepage use is treated as existing
   * website permission; items that still need a double-check are flagged.
   */
  permission: 'live-site' | 'confirm';
  permissionNote?: string;
};

/**
 * Clean before/after panels for the Philosophy interactive stack.
 * Panels are cropped from the approved composites — standalone originals
 * were not available in the reference library (see pairs/README.md).
 */
export type TransformationPair = {
  id: string;
  label: string;
  /** Display id e.g. 001 */
  outlierId: string;
  liveId?: string;
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
  /** Composite retained for carousel restore / fallback */
  compositeSrc: string;
  permission: 'live-site' | 'confirm';
  permissionNote?: string;
  /**
   * Verified timeframe only — omit when not confirmed.
   * Do not invent durations.
   */
  timeframe?: string;
};

import helen from '../assets/home/transformations/helen.jpg';
import kyle from '../assets/home/transformations/kyle.jpg';
import jacob from '../assets/home/transformations/jacob.jpg';
import molly from '../assets/home/transformations/molly.jpg';
import davide from '../assets/home/transformations/davide.jpg';
import nick from '../assets/home/transformations/nick.jpg';
import lee from '../assets/home/transformations/lee.jpg';
import evie from '../assets/home/transformations/evie.jpg';
import ali from '../assets/home/transformations/ali.jpg';
import andrew from '../assets/home/transformations/andrew.jpg';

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

/**
 * Live homepage order (unique clients):
 * Helen → Jacob → Molly → Davide → Nick → Lee → Evie → Ali → Andrew
 * (Skipped duplicate Helen-Front at live position 8.)
 */
export const transformationSlides: readonly TransformationSlide[] = [
  {
    id: 'helen',
    label: 'Helen',
    liveId: '6452',
    imageSrc: helen.src,
    imageAlt: 'Helen before and after physique transformation',
    permission: 'live-site',
  },
  {
    id: 'jacob',
    label: 'Jacob',
    liveId: '6453',
    imageSrc: jacob.src,
    imageAlt: 'Jacob before and after physique transformation',
    permission: 'live-site',
  },
  {
    id: 'molly',
    label: 'Molly',
    liveId: '7062',
    imageSrc: molly.src,
    imageAlt: 'Molly before and after physique transformation',
    permission: 'confirm',
    permissionNote: 'Recently added on live site (Nov 2026) — confirm ongoing clearance',
  },
  {
    id: 'davide',
    label: 'Davide',
    liveId: '6674',
    imageSrc: davide.src,
    imageAlt: 'Davide before and after physique transformation',
    permission: 'live-site',
  },
  {
    id: 'nick',
    label: 'Nick',
    liveId: '6456',
    imageSrc: nick.src,
    imageAlt: 'Nick before and after physique transformation',
    permission: 'live-site',
  },
  {
    id: 'lee',
    label: 'Lee',
    liveId: '6457',
    imageSrc: lee.src,
    imageAlt: 'Lee before and after physique transformation',
    permission: 'live-site',
  },
  {
    id: 'evie',
    label: 'Evie',
    liveId: '6459',
    imageSrc: evie.src,
    imageAlt: 'Evie before and after physique transformation, including wedding day',
    permission: 'confirm',
    permissionNote: 'Includes wedding photography — confirm ongoing website clearance',
  },
  {
    id: 'ali',
    label: 'Ali',
    liveId: '6461',
    imageSrc: ali.src,
    imageAlt: 'Ali before and after physique transformation',
    permission: 'live-site',
  },
  {
    id: 'andrew',
    label: 'Andrew',
    liveId: '6462',
    imageSrc: andrew.src,
    imageAlt: 'Andrew before and after physique transformation',
    permission: 'live-site',
  },
] as const;

export const transformationPairs: readonly TransformationPair[] = [
  {
    id: 'helen',
    label: 'Helen',
    outlierId: '001',
    liveId: '6452',
    beforeSrc: helenBefore.src,
    afterSrc: helenAfter.src,
    beforeAlt: 'Helen starting physique, front view',
    afterAlt: 'Helen transformed physique, front view',
    compositeSrc: helen.src,
    permission: 'live-site',
  },
  {
    id: 'kyle',
    label: 'Kyle',
    outlierId: '002',
    beforeSrc: kyleBefore.src,
    afterSrc: kyleAfter.src,
    beforeAlt: 'Kyle starting physique, front view',
    afterAlt: 'Kyle transformed physique, front view',
    compositeSrc: kyle.src,
    permission: 'live-site',
  },
  {
    id: 'jacob',
    label: 'Jacob',
    outlierId: '003',
    liveId: '6453',
    beforeSrc: jacobBefore.src,
    afterSrc: jacobAfter.src,
    beforeAlt: 'Jacob starting physique, front view',
    afterAlt: 'Jacob transformed physique, front view',
    compositeSrc: jacob.src,
    permission: 'live-site',
  },
  {
    id: 'molly',
    label: 'Molly',
    outlierId: '004',
    liveId: '7062',
    beforeSrc: mollyBefore.src,
    afterSrc: mollyAfter.src,
    beforeAlt: 'Molly starting physique, front view',
    afterAlt: 'Molly transformed physique, front view',
    compositeSrc: molly.src,
    permission: 'confirm',
    permissionNote: 'Recently added on live site (Nov 2026) — confirm ongoing clearance',
  },
  {
    id: 'davide',
    label: 'Davide',
    outlierId: '005',
    liveId: '6674',
    beforeSrc: davideBefore.src,
    afterSrc: davideAfter.src,
    beforeAlt: 'Davide starting physique, front view',
    afterAlt: 'Davide transformed physique, front view',
    compositeSrc: davide.src,
    permission: 'live-site',
  },
  {
    id: 'nick',
    label: 'Nick',
    outlierId: '006',
    liveId: '6456',
    beforeSrc: nickBefore.src,
    afterSrc: nickAfter.src,
    beforeAlt: 'Nick starting physique, front view',
    afterAlt: 'Nick transformed physique, front view',
    compositeSrc: nick.src,
    permission: 'live-site',
  },
  {
    id: 'lee',
    label: 'Lee',
    outlierId: '007',
    liveId: '6457',
    beforeSrc: leeBefore.src,
    afterSrc: leeAfter.src,
    beforeAlt: 'Lee starting physique, side view',
    afterAlt: 'Lee transformed physique, side view',
    compositeSrc: lee.src,
    permission: 'live-site',
  },
  {
    id: 'evie',
    label: 'Evie',
    outlierId: '008',
    liveId: '6459',
    beforeSrc: evieBefore.src,
    afterSrc: evieAfter.src,
    beforeAlt: 'Evie starting physique',
    afterAlt: 'Evie transformed physique, wedding day',
    compositeSrc: evie.src,
    permission: 'confirm',
    permissionNote: 'Includes wedding photography — confirm ongoing website clearance',
  },
  {
    id: 'ali',
    label: 'Ali',
    outlierId: '009',
    liveId: '6461',
    beforeSrc: aliBefore.src,
    afterSrc: aliAfter.src,
    beforeAlt: 'Ali starting physique, back view',
    afterAlt: 'Ali transformed physique, back view',
    compositeSrc: ali.src,
    permission: 'live-site',
  },
  {
    id: 'andrew',
    label: 'Andrew',
    outlierId: '010',
    liveId: '6462',
    beforeSrc: andrewBefore.src,
    afterSrc: andrewAfter.src,
    beforeAlt: 'Andrew starting physique, front view',
    afterAlt: 'Andrew transformed physique, front view',
    compositeSrc: andrew.src,
    permission: 'live-site',
  },
] as const;
