export const VERSION = '0.2.0';

export { CATALOG, CATEGORIES, SPECIES_KEYS } from './catalog.js';
export { makeRng, between } from './rng.js';
export { BULLFROG_LIFECYCLE, morphState } from './lifecycle.js';
export { buildBird, BIRD_PRESETS } from './bird.js';
export { buildFish, FISH_PRESETS } from './fish.js';
export { buildTurtle, TURTLE_PRESETS } from './turtle.js';
export { buildFrog } from './frog.js';
export { buildSnake, SNAKE_PRESETS } from './snake.js';
export { buildMammal, MAMMAL_PRESETS } from './mammal.js';

import { CATALOG } from './catalog.js';
import { buildBird } from './bird.js';
import { buildFish } from './fish.js';
import { buildTurtle } from './turtle.js';
import { buildFrog } from './frog.js';
import { buildSnake } from './snake.js';
import { buildMammal } from './mammal.js';

const BUILDERS = { bird: buildBird, fish: buildFish, turtle: buildTurtle, frog: buildFrog, snake: buildSnake, mammal: buildMammal };

/**
 * Build any cataloged species by its key (e.g. 'american-bullfrog'). Returns { group, animate, species, ...extra }
 * where `extra` carries builder-specific extras (the frog's `applyAge`/`getMorph`). `opts` is passed straight to
 * the underlying builder (seed, scale, and for the frog also ageYears).
 */
export function buildSpecies(key, opts = {}) {
  const species = CATALOG[key];
  if (!species) throw new Error(`avioweave-wildlife: unknown species key "${key}"`);
  const build = BUILDERS[species.builder];
  if (!build) throw new Error(`avioweave-wildlife: no builder registered for "${species.builder}"`);
  const result = build(species.preset, opts);
  return { ...result, species: { key, ...species } };
}
