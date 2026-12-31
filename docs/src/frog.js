// American Bullfrog: the one species in this repo wired to @avioweave/growth's age lifecycle (see lifecycle.js)
// -- morphState(ageYears) drives tailFrac/legFrac/bodyFrac continuously, so a tadpole visibly grows legs and
// loses its tail as `ageYears` increases, rather than the model just scaling up. Idle = throat-sac breathing
// pulse (only visible once legFrac is high enough to be a land-breathing frog); hop = crouch-and-leap cycle.
import * as THREE from 'three';
import { makeRng, between } from './rng.js';
import { morphState } from './lifecycle.js';

export function buildFrog(preset = 'bullfrog', opts = {}) {
  const rng = makeRng(opts.seed ?? 1);
  const scale = opts.scale ?? 1;
  const skinColor = 0x3f6b2a, bellyColor = 0xd8cf9a, tailColor = 0x6b8a4a;

  const group = new THREE.Group();
  group.name = `frog-${preset}`;
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyColor, roughness: 0.6 });
  const tailMat = new THREE.MeshStandardMaterial({ color: tailColor, roughness: 0.6, transparent: true });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skinMat);
  body.scale.set(1.3, 0.85, 1);
  body.position.y = 0.03;
  group.add(body);

  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), bellyMat);
  throat.position.set(0.045, 0.015, 0);
  group.add(throat);

  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), skinMat);
    eye.position.set(0.035, 0.06, side * 0.018);
    group.add(eye);
    return eye;
  });

  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.045, 0.02, 0);
  group.add(tailPivot);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 8), tailMat);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -0.03;
  tailPivot.add(tail);

  const legSpecs = [
    { x: -0.02, side: 1, hind: true }, { x: -0.02, side: -1, hind: true },
    { x: 0.03, side: 1, hind: false }, { x: 0.03, side: -1, hind: false },
  ];
  const legs = legSpecs.map((spec) => {
    const pivot = new THREE.Group();
    pivot.position.set(spec.x, 0.015, spec.side * 0.03);
    group.add(pivot);
    const len = spec.hind ? 0.07 : 0.035;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(spec.hind ? 0.012 : 0.008, len * 0.6, 3, 6), skinMat);
    upper.rotation.z = Math.PI / 2;
    upper.position.set(spec.side * -0.01, -len * 0.3, spec.side * len * 0.4);
    pivot.add(upper);
    pivot.userData.hind = spec.hind;
    return pivot;
  });

  group.scale.setScalar(scale);
  group.userData.jitter = between(rng, 0.9, 1.1);
  group.userData.parts = { body, throat, tailPivot, tail, legs, eyes };

  /**
   * Apply the growth-lifecycle body shape (tailFrac/legFrac/bodyFrac) for a given age in years. Call this once
   * per age change (not every animate() frame) -- it reshapes geometry, animate() only poses it.
   */
  function applyAge(ageYears, u = 0.5) {
    const m = morphState(ageYears, u);
    group.userData.morph = m;
    const overallScale = 0.4 + m.bodyFrac * 0.6; // hatchling tadpole is small, adult is full size
    group.scale.setScalar(scale * overallScale);

    tail.scale.set(m.tailFrac, m.tailFrac, 1 + (1 - m.tailFrac) * 0.2);
    tailPivot.visible = m.tailFrac > 0.01;
    tailMat.opacity = Math.max(0.15, m.tailFrac);

    legs.forEach((l) => {
      const legScale = l.userData.hind ? m.legFrac : m.legFrac * 0.85;
      l.scale.setScalar(Math.max(0.05, legScale));
      l.visible = legScale > 0.06;
    });

    // a tadpole's body is rounder/finless; nudge the body toward a more fish-like oval as legFrac stays low
    body.scale.set(1.3 - m.legFrac * 0.15, 0.85 + (1 - m.legFrac) * 0.1, 1 - (1 - m.legFrac) * 0.1);
    throat.visible = m.legFrac > 0.5; // only land-breathing frogs show a throat sac
    return m;
  }
  applyAge(opts.ageYears ?? 2, between(rng, 0, 1));

  function animate(t, mode = 'idle') {
    const j = group.userData.jitter;
    const m = group.userData.morph;
    if (throat.visible) {
      const pulse = 1 + Math.max(0, Math.sin(t * 3 * j)) * 0.4;
      throat.scale.set(pulse, pulse, pulse);
    }
    eyes.forEach((e, i) => { e.rotation.y = Math.sin(t * 0.3 * j + i) * 0.1; });
    if (m.tailFrac > 0.01) tailPivot.rotation.y = Math.sin(t * 2.4 * j) * 0.4 * m.tailFrac;

    if (mode === 'hop' && m.legFrac > 0.3) {
      const cyc = (t * 1.4 * j) % 1;
      const crouch = cyc < 0.25 ? cyc / 0.25 : 0; // crouch
      const air = cyc >= 0.25 && cyc < 0.75 ? (cyc - 0.25) / 0.5 : 0; // airborne arc
      const land = cyc >= 0.75 ? (cyc - 0.75) / 0.25 : 0;
      const squat = 1 - crouch * 0.4 - land * 0.4;
      body.position.y = 0.03 * squat;
      legs.forEach((l) => { l.rotation.x = (crouch ? -crouch * 0.6 : land ? -land * 0.6 : 0.2) * (l.userData.hind ? 1 : 0.6); });
      group.position.y = (air > 0 ? Math.sin(air * Math.PI) * 0.045 : 0) * (0.5 + m.bodyFrac * 0.5);
    } else {
      body.position.y = 0.03;
      legs.forEach((l) => { l.rotation.x = Math.sin(t * 0.5 * j) * 0.05; });
      group.position.y = 0;
    }
  }

  animate(0, 'idle');
  return { group, animate, applyAge, getMorph: () => group.userData.morph };
}
