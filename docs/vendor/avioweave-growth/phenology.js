// Seasonal growth state of an organism from its own phenology data (a plain object with bud/leaf/flower/seed/
// peak/drop day numbers, matching the shape AvioWeave Plants' and Trees' species.json entries already use).
// Pure: no three.js, no DOM. Extracted byte-for-byte from @avioweave/plants' src/phenology.js (which re-exports
// from this package now) so plants, trees, garden and anything else with a growing season share one engine.
//
// Same conventions across AvioWeave scenery libraries: days of year at Front Royal, Virginia (zone 7a, 200 m),
// colors as sRGB [r, g, b] in 0..1, a per-plant/tree random u in [0, 1) giving a few days of jitter, and the same
// signature shape:
//   treeState(sp, doy, elevM, u, table, phase)   (Trees)
//   plantState(sp, doy, elevM, u, table, climate) (Plants; climate = { zone?, latitude? })
// SEASONS and resolveDay() match across libraries, so one season string drives all of them.
//
// For maturation over YEARS rather than within one year (a sapling growing into a mature tree, an animal aging
// through life stages), see ./lifecycle.js instead -- a different axis of growth with its own module.

import { climateShift } from './climate.js';

export const SEASONS = [
  { key: 'bloom', label: 'Spring bloom (Apr 12)', doy: 102 },
  { key: 'spring', label: 'Late spring (May 10)', doy: 130 },
  { key: 'summer', label: 'Summer (Jul 9)', doy: 190 },
  { key: 'fall', label: 'Fall color (Oct 22)', doy: 295 },
  { key: 'late-fall', label: 'Leaf drop (Nov 10)', doy: 314 },
  { key: 'winter', label: 'Winter (Jan 15)', doy: 15 },
  { key: 'snow', label: 'Winter snow (Jan 15)', doy: 15, snow: true },
];

export function dayOfYear(date) {
  const d = date instanceof Date ? date : parseDate(String(date));
  const start = Date.UTC(d.getFullYear(), 0, 1);
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86400000) + 1;
}

// parse 'YYYY-MM-DD' (local calendar date); '' or invalid -> today
export function parseDate(s, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
  if (!m) return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

/**
 * Day of year from any of: a number (day of year), a Date, 'YYYY-MM-DD', a SEASONS key, or an options object
 * { dayOfYear } | { date } | { season } (the same object Trees' resolveDay takes). Default: summer (190).
 */
export function resolveDay(o) {
  if (o == null) return 190;
  if (typeof o === 'number') return ((Math.round(o) - 1) % 365 + 365) % 365 + 1;
  if (o instanceof Date) return dayOfYear(o);
  if (typeof o === 'string') {
    const s = SEASONS.find((x) => x.key === o);
    if (s) return s.doy;
    return dayOfYear(parseDate(o));
  }
  if (Number.isFinite(o.dayOfYear)) return resolveDay(o.dayOfYear);
  if (o.date != null) return resolveDay(o.date);
  const s = SEASONS.find((x) => x.key === o.season);
  return s ? s.doy : 190;
}

/** Is it snowing on the ground for this input? (season 'snow' or { snow: true }) */
export function resolveSnow(o) {
  if (o && typeof o === 'object' && !(o instanceof Date)) return o.snow ? 1 : (o.season === 'snow' ? 1 : 0);
  return o === 'snow' ? 1 : 0;
}

export function hexRgb(h) {
  const v = parseInt(String(h).slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ramp = (x, a, b) => clamp01((x - a) / Math.max(1e-6, b - a));
const wrap = (d) => ((d - 1) % 365 + 365) % 365 + 1;
// d inside the (possibly year-wrapping) window [a, b]
const inWin = (d, a, b) => { a = wrap(a); b = wrap(b); return a <= b ? d >= a && d <= b : d >= a || d <= b; };
// fraction of the way through a (possibly wrapping) window
const winT = (d, a, b) => { a = wrap(a); b = wrap(b); const span = ((b - a) % 365 + 365) % 365 || 1; return clamp01((((d - a) % 365 + 365) % 365) / span); };

const cache = new WeakMap();
function prep(sp) {
  let c = cache.get(sp);
  if (c) return c;
  const col = sp.colors;
  c = {
    spring: hexRgb(col.spring), summer: hexRgb(col.summer), fall: col.fall.map(hexRgb),
    winter: col.winter ? hexRgb(col.winter) : hexRgb(col.fall[col.fall.length - 1]),
    flower: col.flower ? hexRgb(col.flower) : hexRgb(col.summer), variants: (col.flower_variants || []).map(hexRgb),
    bud: col.bud ? hexRgb(col.bud) : null, age: col.age ? hexRgb(col.age) : null,
    stem: col.stem ? hexRgb(col.stem) : null,
    seed: sp.seedhead?.color ? hexRgb(sp.seedhead.color) : [0.45, 0.36, 0.25],
    brown: [0.45, 0.36, 0.25],
  };
  cache.set(sp, c);
  return c;
}

/**
 * State of one plant on a day.
 *  sp: species entry; doy: day of year; elevM: ground elevation (m); u: per-plant random in [0, 1) (jitter and
 *  color variant); table: the species.json document (elevation coefficients); climate: { zone?, latitude? }.
 * Returns {
 *   present   false when nothing shows above ground (spring ephemerals in summer, annuals in winter)
 *   form      'growing' | 'stalk' (dried winter skeleton) | 'rosette' (basal leaves only) | 'evergreen' | 'bare' (leafless vine)
 *   grow      0..1 stem height / leaf size
 *   leafAmt   0..1 share of leaves still on the plant
 *   leaf, stem, flowerColor, seedColor: sRGB [r, g, b]
 *   flower    0..1 open flowers;  budding 0..1 buds about to open
 *   seed      0..1 seed heads formed;  ripe 0..1 how far they have ripened (color)
 *   release   0..1 floating seeds in the air now;  released 0..1 share already gone (dandelion clocks go bald)
 *   progress  0..1 fall color;  dry 0..1 how dried out stems are;  flop 0..1 (evergreen ferns lie down in winter)
 * }
 */
export function plantState(sp, doy, elevM, u, table, climate = {}) {
  const c = prep(sp);
  const p = sp.pheno;
  const d = wrap(Math.round(doy));
  const sh = climateShift({ ...(climate || {}), elevation: elevM ?? climate?.elevation });
  const j = (u - 0.5) * 8;                                             // +-4 days per plant
  // spring-driven dates take the spring shift, fall dates the fall shift, summer dates a blend
  const S = (a) => a + j + lerp(sh.spring, sh.fall, clamp01((a - 150) / 90));
  const bud = S(p.bud), leafFull = S(p.leaf), col = S(p.color), peak = S(p.peak);
  const holds = p.drop >= 365 + 30;                                    // grasses: never collapse within the year
  const drop = holds ? Infinity : S(p.drop);
  const persist = p.persist != null ? p.persist + j + sh.spring : null;
  const fallCol = c.fall.length > 1 ? lerp3(c.fall[0], c.fall[1], Math.pow((u * 3.7) % 1, 1.6)) : c.fall[0];
  const flowerColor = c.variants.length ? c.variants[Math.floor(u * 7919) % c.variants.length] : c.flower;
  const out = {
    present: true, form: 'growing', grow: 1, leafAmt: 1, leaf: c.summer, stem: c.stem || c.summer,
    flower: 0, budding: 0, flowerColor, seed: 0, ripe: 0, seedColor: c.seed, release: 0, released: 0,
    progress: 0, dry: 0, flop: 0, age: 0,
  };
  const winter = p.winter;
  const fw = p.flower ? [S(p.flower[0]), S(p.flower[1])] : null;
  const sw = p.seed ? [S(p.seed[0]), S(p.seed[1])] : null;
  const rw = p.release ? [S(p.release[0]), S(p.release[1])] : null;
  const growing = d >= bud && d < drop;

  // seeds: ripen through the seed window; dried heads stay on standing stalks
  const seedFrom = (dd) => {
    if (!sw) return;
    const s1 = sw[1] > 365 ? sw[1] - 365 : null;                       // window running into next year
    if (dd >= sw[0] || (s1 != null && dd <= s1)) {
      out.seed = dd >= sw[0] ? ramp(dd, sw[0], sw[0] + 10) : 1;
      out.ripe = dd >= sw[0] ? ramp(dd, sw[0], Math.min(sw[1], sw[0] + 45)) : 1;
    }
  };
  const releaseFrom = (dd) => {
    if (!rw) return;
    if (inWin(dd, rw[0], rw[1])) {
      const t = winT(dd, rw[0], rw[1]);
      out.release = Math.min(1, t * 6) * (1 - ramp(t, 0.85, 1));
      out.released = t;
    } else if (inWin(dd, rw[1], rw[1] + 60)) out.released = 1;
  };

  if (growing) {
    out.grow = 0.12 + 0.88 * ramp(d, bud, leafFull);
    out.leaf = lerp3(c.spring, c.summer, ramp(d, bud, leafFull + 14));
    if (winter === 'evergreen') {
      // evergreen: summer color, a winter tint from the fall dates on, fronds lie down
      const w = ramp(d, col, peak);
      out.leaf = lerp3(out.leaf, c.winter, w);
      out.flop = (p.flop || 0) * w;
    } else {
      out.progress = ramp(d, col, peak);
      let lf = lerp3(out.leaf, fallCol, out.progress);
      if (holds) lf = lerp3(lf, c.winter, ramp(d, peak, peak + 45));
      else lf = lerp3(lf, c.brown, 0.55 * ramp(d, peak, drop));
      out.leaf = lf;
      if (!holds) out.leafAmt = 1 - 0.75 * ramp(d, peak - (peak - col) * 0.3, drop);
      out.dry = holds ? ramp(d, col, peak + 30) : ramp(d, col, drop);
    }
    out.stem = c.stem ? lerp3(c.stem, c.winter, out.dry) : lerp3(lerp3(out.leaf, [0.55, 0.6, 0.36], 0.35), c.winter, Math.max(out.dry, 0.08));
    if (fw) {
      const len = Math.max(4, fw[1] - fw[0]);
      out.flower = ramp(d, fw[0], fw[0] + len * 0.15) * (1 - ramp(d, fw[1] - len * 0.2, fw[1] + 3));
      out.budding = ramp(d, fw[0] - 14, fw[0]) * (1 - out.flower) * (d < fw[1] ? 1 : 0);
      out.age = clamp01((d - fw[0]) / len);
      if (p.rebloom) {
        const r0 = S(p.rebloom[0]), r1 = S(p.rebloom[1]), rl = Math.max(4, r1 - r0);
        const rb = ramp(d, r0, r0 + rl * 0.2) * (1 - ramp(d, r1 - rl * 0.2, r1)) * p.rebloom[2];
        out.flower = Math.max(out.flower, rb);
      }
    }
    seedFrom(d);
    if (out.seed > 0 && sw && !['stalk'].includes(winter)) {
      // seeds shed a few weeks after the window on plants that don't stand through winter
      out.seed *= 1 - ramp(d, sw[1], sw[1] + 20);
    }
    if (out.seed > 0) releaseFrom(d);
    return out;
  }

  // dormant season (before bud or after drop)
  const regrow = p.regrow != null ? S(p.regrow) : null;
  if (winter === 'evergreen') {
    out.leaf = c.winter; out.flop = p.flop || 0; out.form = 'evergreen'; out.stem = lerp3(c.winter, c.brown, 0.3);
    seedFrom(d); releaseFrom(d);
    return out;
  }
  if (winter === 'stalk') {
    const standing = d >= drop || (persist != null && d < Math.min(persist, bud));
    if (!standing) { out.present = false; out.grow = 0; return out; }
    out.form = 'stalk'; out.dry = 1; out.leaf = lerp3(c.winter, c.brown, sp.group === 'grass' ? 0 : 0.3);
    out.stem = c.winter; out.leafAmt = sp.group === 'grass' || sp.group === 'rush' ? 1 : 0.3;
    if (sw) { out.seed = 1; out.ripe = 1; }
    releaseFrom(d);
    return out;
  }
  if (winter === 'rosette') {
    if (regrow != null && d >= drop && d < regrow) { out.present = false; out.grow = 0; return out; }
    out.form = 'rosette'; out.grow = 0.55; out.leaf = c.winter; out.stem = c.winter;
    releaseFrom(d);
    return out;
  }
  if (winter === 'bare') {
    out.form = 'bare'; out.leafAmt = 0; out.stem = c.winter; out.leaf = c.winter; out.dry = 1;
    seedFrom(d);
    return out;
  }
  // 'gone': nothing above ground
  out.present = false; out.grow = 0; out.leafAmt = 0;
  return out;
}

/** Short label for docs, tests and the demo. */
export function phaseName(st) {
  if (!st.present) return 'dormant (nothing above ground)';
  if (st.form === 'stalk') return st.release > 0.05 ? 'winter stalks, seeds flying' : 'winter stalks';
  if (st.form === 'rosette') return 'winter rosette';
  if (st.form === 'evergreen') return 'evergreen (winter)';
  if (st.form === 'bare') return st.seed > 0.3 ? 'bare vine with berries' : 'bare vine';
  if (st.flower > 0.3) return 'flowering';
  if (st.release > 0.1) return 'seeds flying';
  if (st.progress > 0.5) return 'fall color';
  if (st.seed > 0.3) return 'seed heads';
  if (st.budding > 0.3) return 'in bud';
  if (st.grow < 0.6) return 'emerging';
  if (st.grow < 0.95) return 'growing';
  return 'leafy';
}
