// American Bullfrog age-based metamorphosis, built on @avioweave/growth's generic age lifecycle resolver
// (src/lifecycle.js there: stageAt/blend over an ordered `[{ name, minAgeYears }]` config). growth.js's own
// comments describe this exact shape ("insects/bees are nothing like a human's stages") -- a frog's tadpole to
// adult transition is a genuine third example: unlike the package's own HUMAN_LIFE_STAGES/HONEYBEE_WORKER_LIFECYCLE
// demos, a bullfrog visibly reshapes its BODY as it ages (tail shrinks away while legs grow in), not just scale.
//
// Age timeline is a reasonable estimate from standard herpetology/field-guide references for Lithobates
// catesbeianus specifically: eggs hatch in roughly a week and a half; unlike most frogs, bullfrog TADPOLES are
// unusually long-lived (often a year or more, up to ~2-3 in colder climates, before metamorphosing); froglet
// (hind+front legs present, tail still resorbing) lasts a few more weeks; full adult shape (tail gone) follows.
// Treat these as typical defaults, not a single cited study -- a host with better local data can pass its own
// `config` to morphState() instead.
import { stageAt, blend, daysToYears } from '@avioweave/growth';

export const BULLFROG_LIFECYCLE = [
  { name: 'egg', minAgeYears: 0 },
  { name: 'tadpole', minAgeYears: daysToYears(10) },
  { name: 'froglet', minAgeYears: 1.05 },
  { name: 'adult', minAgeYears: 1.3 },
];

// Body-shape fractions per named stage (not heights -- growth.js only knows ages/stages, not what a frog's body
// looks like, so this repo supplies the shape table and uses growth's blend() to interpolate it continuously).
//   tailFrac: 1 = full tadpole tail, 0 = fully resorbed
//   legFrac: 0 = no legs yet, 1 = full adult hind+front legs
//   bodyFrac: relative body-length scale toward adult size
const SHAPE = {
  egg: { tailFrac: 0, legFrac: 0, bodyFrac: 0.05 },
  tadpole: { tailFrac: 1, legFrac: 0, bodyFrac: 0.3 },
  froglet: { tailFrac: 0.35, legFrac: 0.7, bodyFrac: 0.7 },
  adult: { tailFrac: 0, legFrac: 1, bodyFrac: 1 },
};

/**
 * Continuous bullfrog body shape at a given age (years). u is the same per-animal 0..1 jitter used elsewhere in
 * this repo for natural variation. Returns growth's own resolved stage fields (stage, nextStage, maturity, ...)
 * plus the blended tailFrac/legFrac/bodyFrac this repo's frog builder actually draws.
 */
export function morphState(ageYears, u = 0.5, config = BULLFROG_LIFECYCLE) {
  const r = stageAt(config, ageYears);
  const a = SHAPE[r.stage];
  const b = r.nextStage ? SHAPE[r.nextStage] : a;
  const jitter = 0.95 + 0.1 * u;
  return {
    ...r,
    tailFrac: blend(r, a.tailFrac, b.tailFrac),
    legFrac: blend(r, a.legFrac, b.legFrac),
    bodyFrac: blend(r, a.bodyFrac, b.bodyFrac) * jitter,
  };
}
