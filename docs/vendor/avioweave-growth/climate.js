// Climate input: USDA plant hardiness zones, latitude and elevation, turned into a shift of the phenology calendar.
// Pure: no three.js, no DOM. Extracted byte-for-byte from @avioweave/plants' src/climate.js (which re-exports from
// this package now) so plants, trees, garden and anything else with a growing season share one shift calculation.
//
// The species calendar (a species.json's pheno days) is for Front Royal, Virginia: 38.92 N, 200 m, USDA zone 7a,
// the same reference AvioWeave Plants and Trees both already use. A host passes whichever it knows: { zone: '8b' }
// or { latitude: 30.4 } (and optionally elevation in meters). Shifts:
//  - latitude: Hopkins' bioclimatic law, spring events 4 days later per degree north; fall events 2.5 days earlier
//    per degree (the same 4 : 2.5 ratio Trees uses for elevation). An approximation.
//  - zone: each half zone (5 F of average annual extreme minimum) is treated as about 2 degrees of latitude in the
//    eastern United States, so 8 days of spring per half zone. An estimate, documented in docs/SOURCES.md.
//  - elevation: 4 days per 122 m (400 ft) later in spring, 2.5 days earlier in fall (Hopkins; same as Trees).

export const REFERENCE = { zone: '7a', latitude: 38.92, elevation: 200 };
const SPRING_PER_DEG = 4, FALL_PER_DEG = 2.5, DEG_PER_ZONE = 4;   // 2 degrees per half zone

/** '7a' -> 7, '7b' -> 7.5, 7 -> 7, '10' -> 10. Returns NaN for junk. */
export function zoneValue(z) {
  if (typeof z === 'number') return z;
  const m = /^\s*(\d{1,2})\s*([ab])?\s*$/i.exec(String(z ?? ''));
  if (!m) return NaN;
  return +m[1] + (m[2] && m[2].toLowerCase() === 'b' ? 0.5 : 0);
}

/** 7.5 -> '7b' */
export function zoneName(v) {
  const n = Math.floor(v + 1e-9);
  return `${n}${v - n >= 0.5 - 1e-9 ? 'b' : 'a'}`;
}

/** Average annual extreme minimum temperature (F) at the bottom of a zone (USDA: zone 1a starts at -60 F, 5 F per half zone). */
export function zoneMinTempF(z) {
  return -60 + (zoneValue(z) - 1) * 10;
}

/** Rough eastern-US zone from latitude (estimate; a host with a real zone map should pass the zone). */
export function zoneFromLatitude(lat) {
  const v = zoneValue(REFERENCE.zone) + (REFERENCE.latitude - lat) / DEG_PER_ZONE;
  return Math.max(1, Math.min(13.5, Math.round(v * 2) / 2));
}

/**
 * Days to add to the species calendar for a place.
 *  climate: { zone?, latitude?, elevation? } (elevation in meters; defaults to the reference 200 m)
 * Returns { spring, fall, zone } where spring is added to spring dates (positive = later) and fall to fall dates
 * (positive = later). zone is the numeric zone used (from the input or estimated from latitude).
 */
export function climateShift(climate = {}) {
  const c = climate || {};
  let deg = 0;                                   // equivalent degrees north of the reference
  let zone = NaN;
  if (c.latitude != null && Number.isFinite(+c.latitude)) {
    deg = +c.latitude - REFERENCE.latitude;
    zone = c.zone != null ? zoneValue(c.zone) : zoneFromLatitude(+c.latitude);
  } else if (c.zone != null && Number.isFinite(zoneValue(c.zone))) {
    zone = zoneValue(c.zone);
    deg = (zoneValue(REFERENCE.zone) - zone) * DEG_PER_ZONE;
  } else zone = zoneValue(REFERENCE.zone);
  const dz = (c.elevation ?? REFERENCE.elevation) - REFERENCE.elevation;
  const clamp = (v) => Math.max(-75, Math.min(75, v));
  return {
    spring: clamp(deg * SPRING_PER_DEG + dz * (4 / 122)),
    fall: clamp(-deg * FALL_PER_DEG - dz * (2.5 / 122)),
    zone,
  };
}

/** Does a species grow in this zone? sp.zones = [min, max] as numbers, .5 = 'b' (Trees' traits.json format). */
export function inZone(sp, zone) {
  if (zone == null) return true;
  const v = zoneValue(zone);
  if (!Number.isFinite(v) || !sp.zones) return true;
  return v >= sp.zones[0] && v <= sp.zones[1];
}
