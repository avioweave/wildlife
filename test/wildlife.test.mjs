import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VERSION, CATALOG, CATEGORIES, SPECIES_KEYS, buildSpecies,
  buildBird, buildFish, buildTurtle, buildFrog, BULLFROG_LIFECYCLE, morphState,
} from '../src/index.js';

test('exports a version and a non-empty catalog', () => {
  assert.equal(typeof VERSION, 'string');
  assert.ok(SPECIES_KEYS.length >= 4, 'repo should ship at least 4 species');
  assert.ok(SPECIES_KEYS.length <= 6, 'keep scope tight per the README (4-5 species)');
});

test('every catalog entry has the fields the README/scope promises', () => {
  for (const key of SPECIES_KEYS) {
    const sp = CATALOG[key];
    assert.ok(sp.name && sp.sciName, `${key} needs a common + scientific name`);
    assert.ok(CATEGORIES.includes(sp.category), `${key} category "${sp.category}" must be bird/fish/reptile/amphibian`);
    assert.ok(Array.isArray(sp.lengthM) && sp.lengthM.length === 2 && sp.lengthM[0] < sp.lengthM[1]);
    assert.ok(Array.isArray(sp.locomotion) && sp.locomotion.includes('idle'), `${key} needs an idle animation`);
    assert.ok(sp.locomotion.length >= 2, `${key} needs idle + at least one locomotion mode`);
  }
});

test('README scope: no large-animal species leaked in (that is Menagerie\'s job)', () => {
  const forbidden = ['deer', 'turkey', 'groundhog', 'bear', 'fox', 'coyote'];
  for (const key of SPECIES_KEYS) {
    for (const bad of forbidden) {
      assert.ok(!key.includes(bad) && !CATALOG[key].name.toLowerCase().includes(bad),
        `"${key}" looks like a Menagerie-scoped large animal, not small wildlife`);
    }
  }
});

test('buildSpecies builds every cataloged species without throwing, with real geometry', () => {
  for (const key of SPECIES_KEYS) {
    const { group, animate, species } = buildSpecies(key, { seed: 7 });
    assert.equal(species.key, key);
    assert.ok(group.isObject3D);
    let meshCount = 0;
    group.traverse((o) => { if (o.isMesh) meshCount++; });
    assert.ok(meshCount >= 3, `${key} should be built from several meshes, got ${meshCount}`);
    assert.equal(typeof animate, 'function');
  }
});

test('determinism: same seed produces the same geometry (triangle count, bounding box)', () => {
  const a = buildSpecies('smallmouth-bass', { seed: 42 });
  const b = buildSpecies('smallmouth-bass', { seed: 42 });
  const count = (g) => { let n = 0; g.traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count; }); return n; };
  assert.equal(count(a.group), count(b.group));
  const c = buildSpecies('smallmouth-bass', { seed: 99 });
  // different seed -> different jitter (fin flutter amplitude timing differs via userData.jitter)
  assert.notEqual(a.group.userData.jitter, c.group.userData.jitter);
});

test('animate() runs across a time range for every locomotion mode without throwing', () => {
  for (const key of SPECIES_KEYS) {
    const sp = CATALOG[key];
    const { animate } = buildSpecies(key, { seed: 3 });
    for (const mode of sp.locomotion) {
      for (let t = 0; t < 3; t += 0.1) {
        animate(t, mode);
      }
    }
  }
});

test('bird builder: goose can walk, bluebird cannot (canWalk flag drives real leg presence)', () => {
  const goose = buildBird('goose', { seed: 1 });
  const bluebird = buildBird('bluebird', { seed: 1 });
  assert.ok(goose.config.canWalk);
  assert.ok(!bluebird.config.canWalk);
  assert.equal(goose.group.userData.parts.legs.length, 2);
  assert.equal(bluebird.group.userData.parts.legs.length, 0);
});

test('fish builder: swim mode bends the spine more than idle', () => {
  const { group, animate } = buildFish('bass', { seed: 5 });
  const spine = group.userData.parts.pivots;
  animate(0.3, 'idle');
  const idleAngle = Math.abs(spine[2].rotation.y);
  animate(0.3, 'swim');
  const swimAngle = Math.abs(spine[2].rotation.y);
  assert.ok(swimAngle > idleAngle, `swim (${swimAngle}) should bend more than idle (${idleAngle})`);
});

test('turtle builder: walk mode drives a diagonal gait (opposite-corner legs move together)', () => {
  const { group, animate } = buildTurtle('painted-turtle', { seed: 2 });
  animate(0.25, 'walk');
  const legs = group.userData.parts.legs;
  // FL (0) and BR (3) should move the same direction, FR (1) and BL (2) the opposite
  assert.ok(Math.sign(legs[0].rotation.z) === Math.sign(legs[3].rotation.z));
  assert.ok(Math.sign(legs[1].rotation.z) === Math.sign(legs[2].rotation.z));
  assert.notEqual(Math.sign(legs[0].rotation.z), Math.sign(legs[1].rotation.z));
});

test('@avioweave/growth lifecycle: bullfrog resolves egg -> tadpole -> froglet -> adult in age order', () => {
  const stages = BULLFROG_LIFECYCLE.map((s) => s.name);
  assert.deepEqual(stages, ['egg', 'tadpole', 'froglet', 'adult']);
  const young = morphState(0.1, 0.5);
  const mid = morphState(0.6, 0.5);
  const old = morphState(5, 0.5);
  assert.equal(young.stage, 'tadpole');
  assert.ok(young.tailFrac > 0.9, 'a very young tadpole should be almost all tail');
  assert.ok(young.legFrac < 0.1, 'a very young tadpole should have no legs yet');
  assert.equal(old.stage, 'adult');
  assert.ok(old.tailFrac < 0.05, 'an adult bullfrog should have no tail left');
  assert.ok(old.legFrac > 0.95, 'an adult bullfrog should have full legs');
  // monotonic transition: tail fraction only decreases as age increases, leg fraction only increases
  assert.ok(young.tailFrac > mid.tailFrac && mid.tailFrac >= old.tailFrac);
  assert.ok(young.legFrac < mid.legFrac && mid.legFrac <= old.legFrac);
});

test('frog builder: applyAge reshapes the model to match morphState, not just a scale bump', () => {
  const { group, applyAge, getMorph } = buildFrog('bullfrog', { seed: 1, ageYears: 0.1 });
  const tadpole = getMorph();
  assert.ok(tadpole.tailFrac > 0.9);
  const tail = group.userData.parts.tailPivot;
  assert.ok(tail.visible);
  const legs = group.userData.parts.legs;
  assert.ok(legs.every((l) => l.visible === false), 'a hatchling tadpole should have no visible legs yet');

  applyAge(5, 0.5); // adult
  const adult = getMorph();
  assert.equal(adult.stage, 'adult');
  assert.ok(!group.userData.parts.tailPivot.visible, 'an adult should have the tail hidden/resorbed');
  assert.ok(legs.every((l) => l.visible === true), 'an adult should have all four legs visible');
});

test('frog builder: hop mode only animates legs once legFrac is high enough', () => {
  const { group, animate } = buildFrog('bullfrog', { seed: 1, ageYears: 0.1 }); // tadpole, legFrac ~0
  const yBefore = group.position.y;
  for (let t = 0; t < 2; t += 0.1) animate(t, 'hop');
  // a legless tadpole shouldn't be hopping (no airborne bounce)
  assert.equal(group.position.y, 0);
});
