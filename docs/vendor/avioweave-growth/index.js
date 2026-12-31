// AvioWeave Growth: shared growth/maturity engine for three.js scenes. Plain ES modules, no three.js dependency
// at all in this package (every export here is pure data/math; a host wires it into whatever it renders with).
export const VERSION = '0.1.0';

// seasonal phenology (extracted from @avioweave/plants; within-one-year growth stages driven by day of year)
export { SEASONS, dayOfYear, parseDate, resolveDay, resolveSnow, hexRgb, lerp3, plantState, phaseName } from './phenology.js';
export { REFERENCE, zoneValue, zoneName, zoneMinTempF, zoneFromLatitude, climateShift, inZone } from './climate.js';

// age-based lifecycle stages (new; growth over a LIFESPAN of years, not a season)
export {
  DAY_YEARS, daysToYears, hoursToYears, yearsToDays,
  validateStages, stageAt, blend,
  HUMAN_LIFE_STAGES, HONEYBEE_WORKER_LIFECYCLE,
} from './lifecycle.js';
