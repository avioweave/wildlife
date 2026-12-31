// Deterministic seeded PRNG (mulberry32), used so every generated animal is reproducible from a seed.
export function makeRng(seed = 1) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function between(rng, lo, hi) { return lo + (hi - lo) * rng(); }
