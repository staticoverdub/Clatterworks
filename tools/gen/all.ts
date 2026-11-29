// Every puzzle family, across all the level packs.
import { FAMILIES as BASE } from './families.ts';
import { WATER_FAMILIES } from './water.ts';
import { MUSIC_FAMILIES } from './music.ts';
import { ELECTRIC_FAMILIES } from './electric.ts';
import { GARDEN_FAMILIES } from './garden.ts';
export type { Family, Lesson } from './families.ts';
export const FAMILIES = [...BASE, ...WATER_FAMILIES, ...MUSIC_FAMILIES, ...ELECTRIC_FAMILIES, ...GARDEN_FAMILIES];
