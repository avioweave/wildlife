// Small native mammals: a shared low-poly quadruped builder (body, head, 4 hinged legs, a jointed tail chain)
// parameterized per species preset -- this repo's own rig, distinct from (not shared with) Menagerie's
// larger-animal quadruped.js, scaled for raccoon/opossum-sized animals with species-specific markings (a
// raccoon's mask + ringed tail, an opossum's pale face + long naked prehensile tail) layered on top.
// Idle = standing breathing + head sniff/look; walk = diagonal-gait leg swing, same tetrapod pattern as turtle.js.
import * as THREE from 'three';
import { makeRng, between } from './rng.js';

export const MAMMAL_PRESETS = {
  raccoon: {
    bodyColor: 0x5b5b5a, bellyColor: 0xd9d3c4, maskColor: 0x2a2a2a, earColor: 0x4a4a48,
    bodyLen: 0.26, bodyRad: 0.09, headRad: 0.07, legLen: 0.1, tailLen: 0.24, tailSegs: 5,
    tailRingColors: [0x3a3a38, 0xcfc9b8], prehensileTail: false,
  },
  'virginia-opossum': {
    bodyColor: 0xb9b2a6, bellyColor: 0xe9e2d2, maskColor: 0xe9e2d2, earColor: 0x2b2320,
    bodyLen: 0.3, bodyRad: 0.09, headRad: 0.06, legLen: 0.08, tailLen: 0.28, tailSegs: 6,
    tailRingColors: [0xcf9a86], prehensileTail: true,
  },
};

export function buildMammal(preset = 'raccoon', opts = {}) {
  const cfg = MAMMAL_PRESETS[preset] || MAMMAL_PRESETS.raccoon;
  const rng = makeRng(opts.seed ?? 1);
  const scale = opts.scale ?? 1;
  const group = new THREE.Group();
  group.name = `mammal-${preset}`;

  const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.85 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.85 });
  const maskMat = new THREE.MeshStandardMaterial({ color: cfg.maskColor, roughness: 0.8 });
  const earMat = new THREE.MeshStandardMaterial({ color: cfg.earColor, roughness: 0.8 });
  const tailMats = cfg.tailRingColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));

  const hipY = cfg.legLen + cfg.bodyRad;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.bodyRad, cfg.bodyLen, 4, 8), bodyMat);
  body.rotation.z = Math.PI / 2;
  body.position.y = hipY;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad * 0.8, 10, 6), bellyMat);
  belly.position.set(0, hipY - cfg.bodyRad * 0.45, 0);
  belly.scale.set(1, 0.6, 0.85);
  group.add(belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(cfg.bodyLen / 2 + cfg.bodyRad * 0.3, hipY + cfg.bodyRad * 0.25, 0);
  group.add(headPivot);
  const head = new THREE.Mesh(new THREE.SphereGeometry(cfg.headRad, 10, 8), bodyMat);
  headPivot.add(head);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.45, cfg.headRad * 0.9, 8), cfg.prehensileTail ? bellyMat : maskMat);
  snout.rotation.z = -Math.PI / 2;
  snout.position.set(cfg.headRad * 0.85, -cfg.headRad * 0.1, 0);
  headPivot.add(snout);
  if (!cfg.prehensileTail) {
    // raccoon bandit mask across the eyes
    const mask = new THREE.Mesh(new THREE.TorusGeometry(cfg.headRad * 0.65, cfg.headRad * 0.22, 6, 10, Math.PI), maskMat);
    mask.rotation.y = Math.PI / 2;
    mask.position.set(cfg.headRad * 0.4, cfg.headRad * 0.05, 0);
    headPivot.add(mask);
  }
  const ears = [-1, 1].map((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.35, cfg.headRad * 0.5, 6), earMat);
    ear.position.set(-cfg.headRad * 0.1, cfg.headRad * 0.85, side * cfg.headRad * 0.55);
    headPivot.add(ear);
    return ear;
  });

  const legSpecs = [
    { x: cfg.bodyLen * 0.38, side: 1 }, { x: cfg.bodyLen * 0.38, side: -1 },
    { x: -cfg.bodyLen * 0.38, side: 1 }, { x: -cfg.bodyLen * 0.38, side: -1 },
  ];
  const legs = legSpecs.map(({ x, side }) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, hipY - cfg.bodyRad * 0.2, side * cfg.bodyRad * 0.75);
    group.add(pivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.bodyRad * 0.16, cfg.legLen * 0.8, 3, 6), bodyMat);
    leg.position.y = -cfg.legLen / 2;
    pivot.add(leg);
    return pivot;
  });

  // tail: a jointed chain so it can curl (opossum prehensile rest pose) or swing (raccoon), ringed by material.
  const tailSegLen = cfg.tailLen / cfg.tailSegs;
  const tailPivots = [];
  let tParent = group;
  let tOffset = { x: -cfg.bodyLen / 2, y: hipY, z: 0 };
  for (let i = 0; i < cfg.tailSegs; i++) {
    const pivot = new THREE.Group();
    if (i === 0) pivot.position.set(tOffset.x, tOffset.y, tOffset.z);
    else pivot.position.x = -tailSegLen;
    tParent.add(pivot);
    const rad = cfg.bodyRad * (0.5 - i * 0.06);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(Math.max(0.006, rad), tailSegLen * 0.75, 3, 6), tailMats[i % tailMats.length]);
    seg.rotation.z = Math.PI / 2;
    seg.position.x = -tailSegLen / 2;
    pivot.add(seg);
    tailPivots.push(pivot);
    tParent = pivot;
  }
  if (cfg.prehensileTail) {
    // opossum tail rests in a loose downward curl
    tailPivots.forEach((p, i) => { p.rotation.y = -0.35 - i * 0.05; });
  }

  group.scale.setScalar(scale);
  group.userData.jitter = between(rng, 0.9, 1.1);
  group.userData.parts = { body, headPivot, ears, legs, tailPivots };

  function animate(t, mode = 'idle') {
    const j = group.userData.jitter;
    const breathe = 1 + Math.sin(t * 1.3 * j) * 0.015;
    body.scale.set(1, breathe, breathe);
    headPivot.rotation.y = Math.sin(t * 0.5 * j) * 0.3;
    headPivot.rotation.x = Math.sin(t * 0.33 * j) * 0.1;
    ears.forEach((e, i) => { e.rotation.z = Math.sin(t * 1.8 * j + i) * 0.1; });

    if (mode === 'walk') {
      const stride = Math.sin(t * 4.2 * j);
      // diagonal gait: FL+BR together, FR+BL opposite (same tetrapod pattern as turtle.js)
      legs[0].rotation.x = stride * 0.55; legs[3].rotation.x = stride * 0.55;
      legs[1].rotation.x = -stride * 0.55; legs[2].rotation.x = -stride * 0.55;
      body.position.y = hipY + Math.abs(Math.cos(t * 4.2 * j)) * cfg.bodyRad * 0.15;
      group.rotation.z = Math.sin(t * 4.2 * j) * 0.03;
      if (cfg.prehensileTail) {
        tailPivots.forEach((p, i) => { p.rotation.y = -0.35 - i * 0.05 + Math.sin(t * 4.2 * j - i * 0.5) * 0.06; });
      } else {
        tailPivots[0].rotation.y = Math.sin(t * 4.2 * j) * 0.2;
      }
    } else {
      legs.forEach((l) => { l.rotation.x *= 0.85; });
      body.position.y = hipY;
      group.rotation.z = 0;
      if (!cfg.prehensileTail) tailPivots[0].rotation.y = Math.sin(t * 0.8 * j) * 0.25;
    }
  }

  animate(0, 'idle');
  return { group, animate };
}
