# AvioWeave Wildlife

<img src="icon.svg" width="72" height="72" alt="icon" align="right">

Native small wildlife for browser flight sims: birds, fish, turtles, frogs, toads and similar species.

Part of the [AvioWeave](https://github.com/avioweave) family.

## Vision
Scoped to wildlife actually native to the Front Royal / Shenandoah Valley area first (verify species lists
against real local sources before adding anything), covering:
- Birds (including flock behavior relevant near airports — bird-strike-aware, not just decorative)
- Fish (tied to [Water](https://github.com/avioweave/water) habitats)
- Amphibians/reptiles: turtles, frogs, toads
- Any other small native wildlife that doesn't fit [Menagerie](https://github.com/avioweave/menagerie)'s
  larger-animal scope — if something doesn't fit either repo's theme, it gets a companion repo rather than
  being forced in

> **Working codename — not yet confirmed by Lewis.**

## Species (v0.2.0)

Eleven species across this repo's five categories (bird, fish, reptile, amphibian, small mammal), picked
for being genuinely common/native to the Shenandoah Valley (Virginia DWR species pages, Cornell Lab of
Ornithology, and standard field guides -- common-knowledge facts, not single-source citations):

| Species | Category | Animation | Notes |
| --- | --- | --- | --- |
| Eastern Bluebird (*Sialia sialis*) | bird | idle, fly | perching songbird, not a flocking/bird-strike species |
| Canada Goose (*Branta canadensis*) | bird | idle, walk, fly | flocking, grazes, a real bird-strike-risk species near runways |
| Northern Cardinal (*Cardinalis cardinalis*) | bird | idle, fly | Virginia's state bird; crested, non-flocking, year-round resident |
| Smallmouth Bass (*Micropterus dolomieu*) | fish | idle, swim | tied to [Water](https://github.com/avioweave/water) habitats |
| Brook Trout (*Salvelinus fontinalis*) | fish | idle, swim | Virginia's state fish; native to cold Shenandoah National Park headwaters |
| Eastern Painted Turtle (*Chrysemys picta picta*) | reptile | idle, walk | Virginia's most widespread basking turtle |
| Eastern Box Turtle (*Terrapene carolina carolina*) | reptile | idle, walk | terrestrial, hinged shell can fully close; Virginia state reptile |
| Copperhead (*Agkistrodon contortrix*) | reptile | idle, slither | the only venomous snake common around Front Royal |
| American Bullfrog (*Lithobates catesbeianus*) | amphibian | idle, hop | real tadpole-to-adult metamorphosis, see below |
| Raccoon (*Procyon lotor*) | mammal | idle, walk | black facial mask, ringed tail, common near water |
| Virginia Opossum (*Didelphis virginiana*) | mammal | idle, walk | North America's only native marsupial; naked prehensile tail |

Birds, fish and turtles are built with a segmented-spine/articulated-limb low-poly rig (see `src/bird.js`,
`src/fish.js`, `src/turtle.js`), snakes use a longer tapering spine with no legs/fins (`src/snake.js`), and
small mammals use a shared quadruped rig with species-specific markings (`src/mammal.js`) -- idle and
locomotion animation all bend real joints, not just the whole mesh.

This repo stays scoped to small-to-medium native wildlife. Larger-bodied native species (white-tailed deer,
black bear, coyote) and any conservation-park exotics or farm livestock belong to
[Menagerie](https://github.com/avioweave/menagerie) instead -- see that repo's README for the exact line.

## Growth engine: a real adopter of `@avioweave/growth`

The bullfrog is this repo's one species wired to [`@avioweave/growth`](https://github.com/avioweave/growth)'s
age-based lifecycle resolver (`stageAt`/`blend`) — see `src/lifecycle.js`. A bullfrog's egg → tadpole → froglet
→ adult transition is a genuinely different example from growth's own two built-in demos (`HUMAN_LIFE_STAGES`,
`HONEYBEE_WORKER_LIFECYCLE`): unlike those, a frog visibly **reshapes its body** as it ages — the tail shrinks
away continuously while hind/front legs grow in — so `morphState()` blends `tailFrac`/`legFrac`/`bodyFrac`
instead of just a size. The demo's age slider drives this live via `buildFrog(...).applyAge(years)`.

Age timeline is a reasonable estimate from standard herpetology references, documented in `src/lifecycle.js`:
bullfrog tadpoles are unusually long-lived (often a year or more before metamorphosing) compared to most frogs.

## API

Plain ES modules, `three` peer dependency, no build step.

```js
import { buildSpecies, SPECIES_KEYS, CATALOG } from '@avioweave/wildlife';

const { group, animate } = buildSpecies('eastern-bluebird', { seed: 7 });
scene.add(group);
// in the render loop:
animate(elapsedSeconds, 'fly'); // one of CATALOG[key].locomotion
```

- `buildSpecies(key, opts)` → `{ group, animate(t, mode), species }` (and for the bullfrog, also
  `applyAge(years, u)` / `getMorph()`).
- `CATALOG`, `SPECIES_KEYS`, `CATEGORIES` — the species table and metadata.
- `buildBird`, `buildFish`, `buildTurtle`, `buildFrog`, `buildSnake`, `buildMammal` — the individual
  builders, if you want to bypass the catalog lookup.
- `BULLFROG_LIFECYCLE`, `morphState` — the bullfrog's growth-engine wiring, re-exported for direct use.

## Demo

[avioweave.github.io/wildlife](https://avioweave.github.io/wildlife/) — pick a species, pick its animation
(idle/walk/swim/fly/hop per species), and for the bullfrog, drag the age slider to watch it metamorphose live.

## Tests

`npm test` runs `node --test test/*.test.mjs`: catalog shape/scope checks (stays inside this repo's small-
to-medium-wildlife scope, doesn't drift into Menagerie's larger-animal/livestock territory), determinism,
real-geometry checks for every species, every locomotion mode animating without throwing, per-builder rig
checks (diagonal gaits for turtles/mammals, spine-bend for fish/snakes), and the bullfrog's growth-lifecycle
ordering and body-reshape behavior.

`npm run test:browser` drives the live demo headlessly (Playwright) and checks for real rendered pixels and a
clean console across every species/mode — see `test/browser-demo.mjs`.
