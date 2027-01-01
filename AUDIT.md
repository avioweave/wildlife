# Cross-audit with avioweave/menagerie (2027-01-01)

Scope: verify live demo renders all 11 species with no console errors, check for rig-code
duplication that should share a common helper, and check species accuracy against real
reference (the copperhead in particular). Done alongside the same audit of
[avioweave/menagerie](https://github.com/avioweave/menagerie) — see that repo's own AUDIT.md.

## Live demo: verified clean

Drove the real live demo (`https://avioweave.github.io/wildlife/`) in headless Chromium
(Playwright), not just the local build: set every one of the 11 species, cycled every one of
its listed animation modes (idle/walk/swim/fly/slither/hop), and watched both `console.error`
and uncaught page errors the whole time. Zero errors. Also ran the repo's own
`test/browser-demo.mjs` suite against a local static server — 37/37 checks pass (real pixel
variety per species/mode, visibly different frames between modes, the bullfrog's monotonic
tail-shrink/leg-growth morph curve, no console errors).

**Fixed**: `test:browser` itself didn't run on a fresh clone — `playwright` was required by
`test/browser-demo.mjs` but never listed in `devDependencies`, so `npm install && npm run
test:browser` failed with `Cannot find module 'playwright'` before ever launching a browser.
Added `playwright` as a devDependency (verified against the real npm registry, not a cached
local copy).

## Rig duplication: a real, org-wide pattern -- needs your call, not unilaterally fixed here

You asked specifically whether this repo's `mammal.js` and Menagerie's `quadruped.js` should
share a common rigging helper. They're independently very similar (capsule body + belly
sphere + head pivot with idle sniff/look sway + ear twitch + a diagonal-gait 4-leg walk
animation + a seeded jitter factor), but I went and checked the rest of the org too, and this
is now a THREE-repo pattern, not two:

- `wildlife/src/mammal.js` (raccoon, opossum)
- `menagerie/src/quadruped.js` (tiger, lion, horse, cow, goat, sheep, pig, donkey)
- `pets/src/dog.js` and `pets/src/cat.js` (corgi, lab mix, shepherd, labrador, beagle, ...)

All four files independently re-implement essentially the same capsule-body/belly-sphere/
head-pivot/4-leg-diagonal-gait/jitter-seed rig, each hand-tuned with its own preset table.
That's the exact "third/fourth independent copy" signal the org's own workflow notes call out
as the point to extract a shared helper, the same way `@avioweave/growth` now exists because
plant phenology was independently reinvented in more than one repo.

I deliberately did **not** create a new shared package (e.g. `@avioweave/quadruped-rig`) or
migrate any of the three repos onto one during this audit — that's a real architectural
change affecting three live, shipped repos with their own tests and a chosen rig API
(`buildMammal`/`buildQuadruped`/`buildDog`/`buildCat` all have slightly different preset
shapes already), and per the org's workflow this kind of call is yours to make, not something
to land unasked inside an audit pass. Also checked: `avioweave/rigging` already exists but is
explicitly scoped to **vehicle** joints (hinges, linked axles, trailer fifth-wheels) with zero
three.js dependency in its core — it's not the right home for an animal body-plan rig, so this
would be a genuinely new shared module, not "finish adopting a library that already exists."

**What I'd recommend if you want to proceed**: a small `@avioweave/animal-rig` (or similar)
exposing just the generic skeleton-building step (capsule torso, belly, head pivot with
idle sway, N-leg pivot chain with a diagonal-gait walk cycle, tail pivot) parameterized by a
config object, leaving every species-specific visual feature (stripes, masks, wool, a
prehensile-tail curl, a flattened snout) as an add-on layer each repo still owns -- similar to
how `@avioweave/growth` only owns the generic age-lifecycle math and callers still build their
own species-specific morph logic on top.

## Species accuracy: copperhead

Checked the copperhead (the repo's only venomous species, and the one you specifically asked
about) against real field-identification marks for Virginia pit vipers vs. harmless snakes:

- **Broad triangular head, visibly wider than the neck** -- already present and visually
  confirmed (screenshot), genuinely distinguishable from a narrow-headed harmless snake at this
  scale. Added a regression test (`copperhead: triangular pit-viper head is wider than the
  neck`) so a future edit can't silently flatten this back down.
- **Vertical-slit ("cat-eye") pupil** -- this was genuinely missing. The model had a plain
  round black eye, which is actually the harmless-snake trait (most of Virginia's nonvenomous
  snakes have round pupils); a vertical slit pupil is one of the two most commonly taught
  field marks for telling a pit viper from a harmless snake at a glance, alongside head shape.
  **Fixed**: added a small flattened-sphere pupil (`scale.set(0.35, 1.8, 0.35)`) as a child of
  each eye, with a regression test.
- **Heat-sensing loreal pit** (the "pit" in "pit viper," between eye and nostril) and the
  **single row of subcaudal scales under the tail** (vs. a harmless snake's double row) were
  not modeled. At this repo's polygon/detail budget (9 body segments, ~0.02m max radius) these
  are both much finer detail than the existing geometry resolves to elsewhere on the model
  (the belly-scale hint mesh is already built but kept `visible = false` to hold the triangle
  count down) -- adding them would be a real but modest-value change given how small and
  distant these creatures typically render in the actual flight-sim scene. Flagging as a
  "would be nice, low priority" item rather than fixing now.
- The catalog's own note text ("hourglass-blotched pattern") somewhat overclaims what the
  geometry delivers -- the body segments alternate two solid colors per ring, which reads as a
  banded pattern, not the real hourglass-shaped crossbands (narrow across the back, wide on
  the flanks) a real copperhead has. This is a genuine but low-stakes documentation/fidelity
  gap: either soften the catalog note's wording, or do a follow-up pass giving each band
  segment a non-uniform per-side color/width to actually approximate the hourglass shape. Your
  call on which -- noting it here rather than guessing which you'd prefer.

## Demo/library drift risk (structural, not a bug found yet)

This repo ships "no build step" -- `docs/src/*.js` is a hand-copied mirror of `src/*.js` for
the live Pages demo. They were byte-identical at audit time, but nothing previously enforced
that going forward; a future fix landed only in `src/` (or only in `docs/src/`) would silently
make the live demo diverge from the published library with no test catching it. **Added** a
test (`docs/src/*.js mirrors src/*.js exactly`) that fails loudly the moment the two drift, so
this is enforced on every `npm test` rather than relying on manual discipline.

## Not done

- Did not touch `@avioweave/growth` or menagerie's equivalent — out of scope for this pass,
  and growth's own repo already has its own tests.
- Did not create the shared rig helper described above -- see that section.
