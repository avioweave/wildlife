// Age-based lifecycle stages: an organism that matures over a LIFESPAN (years), not a plant cycling through one
// year's seasons (see ./phenology.js for that axis). Pure: no three.js, no DOM.
//
// A species' maturity model is just an ordered, ascending list of stage thresholds:
//   [{ name: 'baby', minAgeYears: 0 }, { name: 'child', minAgeYears: 1 }, ...]
// Age is one float in YEARS (fractional years are fine -- a honeybee's whole egg-to-adult span is under a tenth
// of a year; use daysToYears()/hoursToYears() below rather than inventing a second unit). stageAt() resolves which
// stage an age falls in, plus a 0..1 maturity value: 0 right at the stage's own start, 1 right at the NEXT stage's
// start (or always 1 once in the last, open-ended stage). A host uses maturity to blend a visual proportion toward
// the next stage's look (a baby's rounder/smaller proportions scaling toward a child's, a sapling's thin trunk
// scaling toward a young tree's) -- lerp any scale/shape value between the current and next stage's own reference
// values using this one number, so growth reads as continuous instead of snapping at each boundary.

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** 1 day, in years (365-day year; fine for the fractional spans this module targets). */
export const DAY_YEARS = 1 / 365;
export function daysToYears(d) { return d * DAY_YEARS; }
export function hoursToYears(h) { return h / 24 * DAY_YEARS; }
export function yearsToDays(y) { return y * 365; }

/**
 * Validate a stage config: non-empty array, each entry a real { name, minAgeYears }, strictly ascending
 * minAgeYears, first entry starting at 0. Throws with a specific message rather than silently coercing a
 * malformed config -- a maturity/scale bug from a bad config is much harder to spot than a thrown error.
 */
export function validateStages(config) {
  if (!Array.isArray(config) || config.length === 0) {
    throw new Error('lifecycle: stage config must be a non-empty ordered array of { name, minAgeYears }');
  }
  let prev = -Infinity;
  for (const [i, s] of config.entries()) {
    if (!s || typeof s.name !== 'string' || !s.name) throw new Error(`lifecycle: stage[${i}] needs a string name`);
    if (!Number.isFinite(s.minAgeYears)) throw new Error(`lifecycle: stage[${i}] (${s.name}) needs a finite minAgeYears`);
    if (s.minAgeYears <= prev) throw new Error(`lifecycle: stage[${i}] (${s.name}) minAgeYears must be strictly greater than the previous stage's`);
    prev = s.minAgeYears;
  }
  if (config[0].minAgeYears !== 0) throw new Error('lifecycle: the first stage must start at minAgeYears 0');
  return config;
}

/**
 * Resolve the stage and within-stage maturity for an age (years) against a species' stage config.
 * Returns {
 *   stage           the matched stage's name
 *   index           its index in config
 *   ageYears        the clamped (>= 0) age actually used
 *   stageStartYears age at which this stage began
 *   nextStage       the next stage's name, or null if this is the last (open-ended) stage
 *   nextStageYears  age at which the next stage begins, or null
 *   maturity        0..1: 0 at this stage's own start, 1 at the next stage's start; 1 forever once in the last stage
 * }
 */
export function stageAt(config, ageYears) {
  validateStages(config);
  if (!Number.isFinite(ageYears)) throw new Error('lifecycle: ageYears must be a finite number');
  const age = Math.max(0, ageYears);
  let idx = 0;
  for (let i = 0; i < config.length; i++) {
    if (age >= config[i].minAgeYears) idx = i; else break;
  }
  const stage = config[idx];
  const next = config[idx + 1] || null;
  const start = stage.minAgeYears;
  const end = next ? next.minAgeYears : null;
  const maturity = end != null ? clamp01((age - start) / Math.max(1e-9, end - start)) : 1;
  return {
    stage: stage.name,
    index: idx,
    ageYears: age,
    stageStartYears: start,
    nextStage: next ? next.name : null,
    nextStageYears: end,
    maturity,
  };
}

/** Linear blend of a visual value toward the next stage's value, using stageAt()'s maturity. Clamps to `to` once
 * there is no next stage (the organism has reached its final, open-ended stage). */
export function blend(resolved, from, to) {
  if (resolved.nextStage == null) return to;
  return from + (to - from) * resolved.maturity;
}

// ---------------------------------------------------------------------------------------------------------------
// Two worked example configs, proving the system isn't secretly shaped around one kind of organism.

/**
 * Human-equivalent reference stages. Age bands are common, rough developmental-psychology conventions (infancy/
 * early childhood/adolescence/early-middle-late adulthood groupings used in lifespan-development textbooks and
 * typical pediatric/geriatric age cutoffs), not one single cited study -- treat the exact numbers as reasonable
 * defaults a host can override, not a precise clinical boundary.
 */
export const HUMAN_LIFE_STAGES = [
  { name: 'baby', minAgeYears: 0 },        // infancy: 0-2
  { name: 'child', minAgeYears: 2 },       // early/middle childhood: 2-12
  { name: 'teen', minAgeYears: 13 },       // adolescence: 13-19
  { name: 'young-adult', minAgeYears: 20 }, // 20-34
  { name: 'mature', minAgeYears: 35 },      // 35-49
  { name: 'midlife', minAgeYears: 50 },     // 50-64
  { name: 'senior', minAgeYears: 65 },      // 65+ (open-ended; maturity stays 1)
];

/**
 * Honeybee worker lifecycle: genuinely different SHAPE, not a rescaled human timeline -- 4 stages instead of 7,
 * and the stages mean total metamorphosis (egg -> larva -> pupa -> winged adult), nothing like human development.
 * Timing from standard beekeeping references for a worker (not queen or drone, which run faster/slower): egg
 * hatches ~3 days, larva feeds ~6 more days (day 9), pupa ~12 more days (emerges as an adult worker on day ~21).
 * See e.g. Caron & Connor, "Honey Bee Biology and Beekeeping", or any standard apiculture extension handout for
 * these day counts; mark them as estimates/typical ranges, real colonies vary by a day or two either way.
 */
export const HONEYBEE_WORKER_LIFECYCLE = [
  { name: 'egg', minAgeYears: 0 },
  { name: 'larva', minAgeYears: daysToYears(3) },
  { name: 'pupa', minAgeYears: daysToYears(9) },
  { name: 'adult-worker', minAgeYears: daysToYears(21) }, // open-ended: adult workers live ~5-6 weeks in season
];
