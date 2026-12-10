/**
 * Shared transformation-wall tile set (homepage hero + Results intro).
 * Cropped pair panels only — no branded composites or logos.
 */
import type { ImageMetadata } from 'astro';

import helenBefore from '../assets/home/transformations/pairs/helen-before.jpg';
import helenAfter from '../assets/home/transformations/pairs/helen-after.jpg';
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
import aliBefore from '../assets/home/transformations/pairs/ali-before.jpg';
import aliAfter from '../assets/home/transformations/pairs/ali-after.jpg';
import andrewBefore from '../assets/home/transformations/pairs/andrew-before.jpg';
import andrewAfter from '../assets/home/transformations/pairs/andrew-after.jpg';
import evieBefore from '../assets/home/transformations/pairs/evie-before.jpg';
import evieAfter from '../assets/home/transformations/pairs/evie-after.jpg';
import kyleBefore from '../assets/home/transformations/pairs/kyle-before.jpg';
import kyleAfter from '../assets/home/transformations/pairs/kyle-after.jpg';

export const transformationWallUnique: readonly ImageMetadata[] = [
  helenAfter,
  jacobBefore,
  mollyAfter,
  davideBefore,
  nickAfter,
  leeBefore,
  aliAfter,
  andrewBefore,
  evieAfter,
  kyleBefore,
  helenBefore,
  jacobAfter,
  mollyBefore,
  davideAfter,
  nickBefore,
  leeAfter,
  aliBefore,
  andrewAfter,
  evieBefore,
  kyleAfter,
];

/** Build a dense tile list that avoids immediate neighbour repeats. */
export function buildTransformationWallTiles(
  count: number,
  cols: number,
  unique: readonly ImageMetadata[] = transformationWallUnique,
): ImageMetadata[] {
  const tiles: ImageMetadata[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const left = col > 0 ? tiles[i - 1] : undefined;
    const left2 = col > 1 ? tiles[i - 2] : undefined;
    const above = i >= cols ? tiles[i - cols] : undefined;
    const aboveLeft = i >= cols && col > 0 ? tiles[i - cols - 1] : undefined;
    const aboveRight = i >= cols && col < cols - 1 ? tiles[i - cols + 1] : undefined;

    const blocked = new Set(
      [left, left2, above, aboveLeft, aboveRight].filter(Boolean) as ImageMetadata[],
    );

    let candidates = unique.filter((img) => !blocked.has(img));
    if (candidates.length === 0) {
      candidates = unique.filter((img) => img !== left && img !== above);
    }
    if (candidates.length === 0) candidates = [...unique];

    tiles.push(candidates[(i * 13 + col * 3) % candidates.length]!);
  }
  return tiles;
}
