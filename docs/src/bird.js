// Birds: a shared low-poly builder parameterized per species preset (bluebird: small perching songbird;
// goose: larger grazing/flocking species). Idle = perched/standing breathing + head turns; walk = waddle gait
// (goose only -- a bluebird hops/perches, it doesn't walk); fly = wing-flap cycle for both.
import * as THREE from 'three';
import { makeRng, between } from './rng.js';

export const BIRD_PRESETS = {
  bluebird: {
    bodyColor: 0x3b6fd6, bellyColor: 0xcf7a3e, bodyLen: 0.1, bodyRad: 0.045, headRad: 0.035,
    wingLen: 0.09, wingRad: 0.03, legLen: 0.035, flapHz: 6.5, canWalk: false,
  },
  goose: {
    bodyColor: 0x2b2b2b, bellyColor: 0xe9e4d6, bodyLen: 0.5, bodyRad: 0.16, headRad: 0.07,
    wingLen: 0.42, wingRad: 0.1, legLen: 0.22, flapHz: 2.6, canWalk: true, neckLen: 0.38,
  },
  cardinal: {
    bodyColor: 0xc5222b, bellyColor: 0xe05a5a, bodyLen: 0.095, bodyRad: 0.042, headRad: 0.034,
    wingLen: 0.085, wingRad: 0.028, legLen: 0.03, flapHz: 7, canWalk: false, crest: true,
  },
};

export function buildBird(preset = 'bluebird', opts = {}) {
  const cfg = BIRD_PRESETS[preset] || BIRD_PRESETS.bluebird;
  const rng = makeRng(opts.seed ?? 1);
  const scale = opts.scale ?? 1;
  const group = new THREE.Group();
  group.name = `bird-${preset}`;

  const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.75 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.8 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe0a438, roughness: 0.5 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xd98f3f, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.bodyRad, cfg.bodyLen, 4, 8), bodyMat);
  body.rotation.z = Math.PI / 2;
  body.position.y = cfg.legLen + cfg.bodyRad;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad * 0.8, 8, 6), bellyMat);
  belly.position.set(0, body.position.y - cfg.bodyRad * 0.3, cfg.bodyRad * 0.3);
  belly.scale.set(1, 0.7, 0.9);
  group.add(belly);

  const neckLen = cfg.neckLen ?? cfg.bodyRad * 1.2;
  const headPivot = new THREE.Group();
  headPivot.position.set(0, body.position.y + cfg.bodyRad * 0.4, cfg.bodyLen / 2 + cfg.bodyRad * 0.2);
  group.add(headPivot);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(cfg.headRad * 0.55, cfg.bodyRad * 0.5, neckLen, 8), bodyMat);
  neck.position.set(0, neckLen / 2, neckLen * 0.25);
  neck.rotation.x = -Math.PI / 2.6;
  headPivot.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(cfg.headRad, 10, 8), bodyMat);
  head.position.set(0, neckLen * 0.92, neckLen * 0.5);
  headPivot.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.35, cfg.headRad * 1.1, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, head.position.y, head.position.z + cfg.headRad * 0.9);
  headPivot.add(beak);
  if (cfg.crest) {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.3, cfg.headRad * 1.1, 5), bodyMat);
    crest.position.set(0, head.position.y + cfg.headRad * 0.9, head.position.z - cfg.headRad * 0.1);
    crest.rotation.x = -0.4;
    headPivot.add(crest);
  }

  const tail = new THREE.Mesh(new THREE.ConeGeometry(cfg.bodyRad * 0.9, cfg.bodyLen * 0.7, 6), bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.35;
  tail.position.set(0, body.position.y + cfg.bodyRad * 0.1, -cfg.bodyLen / 2 - cfg.bodyRad * 0.1);
  group.add(tail);

  const wings = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * cfg.bodyRad * 0.9, body.position.y + cfg.bodyRad * 0.2, 0);
    group.add(pivot);
    const wing = new THREE.Mesh(new THREE.ConeGeometry(cfg.wingRad, cfg.wingLen, 6), bodyMat);
    wing.rotation.z = side * Math.PI / 2;
    wing.position.x = side * cfg.wingLen * 0.5;
    pivot.add(wing);
    return pivot;
  });

  const legs = cfg.canWalk ? [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * cfg.bodyRad * 0.5, cfg.legLen, cfg.bodyRad * 0.1);
    group.add(pivot);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(cfg.bodyRad * 0.1, cfg.bodyRad * 0.08, cfg.legLen, 6), legMat);
    leg.position.y = -cfg.legLen / 2;
    pivot.add(leg);
    const foot = new THREE.Mesh(new THREE.ConeGeometry(cfg.bodyRad * 0.22, cfg.bodyRad * 0.35, 4), legMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -cfg.legLen, cfg.bodyRad * 0.2);
    pivot.add(foot);
    return pivot;
  }) : [];

  group.scale.setScalar(scale);
  group.userData.jitter = between(rng, 0.9, 1.1);
  group.userData.parts = { body, head, headPivot, tail, wings, legs };

  function animate(t, mode = 'idle') {
    const j = group.userData.jitter;
    const breathe = 1 + Math.sin(t * 1.6 * j) * 0.02;
    body.scale.set(1, breathe, breathe);
    headPivot.rotation.y = Math.sin(t * 0.7 * j) * 0.35;
    tail.rotation.y = Math.sin(t * 1.1 * j) * 0.25;

    if (mode === 'fly') {
      const flap = Math.sin(t * Math.PI * 2 * cfg.flapHz * j);
      wings.forEach((w, i) => { w.rotation.z = (i === 0 ? -1 : 1) * (0.15 + flap * 1.05); });
      group.position.y = Math.abs(Math.sin(t * Math.PI * cfg.flapHz * j)) * 0.01 * scale;
    } else {
      wings.forEach((w) => { w.rotation.z = Math.sin(t * 2.2 * j) * 0.05; });
      group.position.y = 0;
    }

    if (mode === 'walk' && cfg.canWalk) {
      const stride = Math.sin(t * 5.5 * j);
      legs.forEach((l, i) => { l.rotation.x = (i === 0 ? 1 : -1) * stride * 0.5; });
      body.position.y = (cfg.legLen + cfg.bodyRad) + Math.abs(Math.cos(t * 5.5 * j)) * cfg.bodyRad * 0.12;
      group.rotation.z = Math.sin(t * 5.5 * j) * 0.04; // waddle roll
    } else {
      legs.forEach((l) => { l.rotation.x = 0; });
      body.position.y = cfg.legLen + cfg.bodyRad;
      if (mode !== 'fly') group.rotation.z = 0;
    }
  }

  animate(0, 'idle');
  return { group, animate, config: cfg };
}
