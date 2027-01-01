// Smallmouth bass: a segmented spine (head + 3 body segments + tail fin) so swim motion is a real traveling
// sine wave down the body, not just a wagging tail. Idle = slow fin flutter/hover; swim = full-body undulation.
import * as THREE from 'three';
import { makeRng, between } from './rng.js';

export const FISH_PRESETS = {
  bass: {
    bodyColor: 0x4f6b3a, bellyColor: 0xcdbf8f, finColor: 0x33451f, length: 0.34, maxRad: 0.06, spots: false,
  },
  'brook-trout': {
    bodyColor: 0x2e4d3d, bellyColor: 0xe8734a, finColor: 0x1f3a2e, length: 0.22, maxRad: 0.035, spots: true,
  },
};

export function buildFish(preset = 'bass', opts = {}) {
  const cfg = FISH_PRESETS[preset] || FISH_PRESETS.bass;
  const rng = makeRng(opts.seed ?? 1);
  const scale = opts.scale ?? 1;
  const bodyColor = cfg.bodyColor, bellyColor = cfg.bellyColor, finColor = cfg.finColor;
  const length = cfg.length, maxRad = cfg.maxRad;

  const group = new THREE.Group();
  group.name = `fish-${preset}`;
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.4, metalness: 0.15 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyColor, roughness: 0.5 });
  const finMat = new THREE.MeshStandardMaterial({ color: finColor, roughness: 0.6, side: THREE.DoubleSide });

  // Spine: an array of pivots along X, each carrying the segment ahead of it, so rotating pivot[i] about Y
  // bends everything downstream -- a cheap stand-in for proper skinning that still reads as body undulation.
  const segCount = 5;
  const segLen = length / segCount;
  const pivots = [];
  let parent = group;
  for (let i = 0; i < segCount; i++) {
    const pivot = new THREE.Group();
    pivot.position.x = i === 0 ? 0 : segLen;
    parent.add(pivot);
    const radFrac = 1 - Math.pow((i / (segCount - 1)) - 0.25, 2) * 1.2;
    const rad = Math.max(0.012, maxRad * Math.max(0.15, radFrac));
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(rad, segLen * 0.7, 4, 8), i < 3 ? bodyMat : bellyMat);
    seg.rotation.z = Math.PI / 2;
    seg.position.x = segLen / 2;
    pivot.add(seg);
    pivots.push(pivot);
    parent = pivot;
  }
  pivots[0].add((() => {
    const eyeGeo = new THREE.SphereGeometry(0.008, 6, 6);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
    const g = new THREE.Group();
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(0.02, 0.015, s * 0.035);
      g.add(eye);
    });
    return g;
  })());

  const tailPivot = pivots[pivots.length - 1];
  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(maxRad * 1.3, maxRad * 1.6, 3), finMat);
  tailFin.rotation.z = Math.PI / 2;
  tailFin.scale.set(0.4, 1, 1);
  tailFin.position.x = segLen * 0.9;
  tailPivot.add(tailFin);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(maxRad * 0.9, maxRad * 1.1, 3), finMat);
  dorsal.rotation.z = Math.PI;
  dorsal.rotation.x = Math.PI / 2;
  dorsal.position.set(-segLen * 0.3, maxRad * 0.9, 0);
  pivots[1].add(dorsal);

  const pectorals = [-1, 1].map((side) => {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(maxRad * 0.5, maxRad * 0.9, 3), finMat);
    fin.rotation.z = Math.PI / 2;
    fin.rotation.y = side * 0.5;
    fin.position.set(-segLen * 0.1, -maxRad * 0.3, side * maxRad * 0.9);
    pivots[0].add(fin);
    return fin;
  });

  if (cfg.spots) {
    // brook trout's pale spots along the flank -- small flattened discs, not a texture
    const spotMat = new THREE.MeshStandardMaterial({ color: 0xe8d9a0, roughness: 0.5 });
    for (let i = 0; i < 6; i++) {
      const spot = new THREE.Mesh(new THREE.CircleGeometry(maxRad * 0.12, 6), spotMat);
      spot.rotation.y = Math.PI / 2;
      const segIdx = 1 + (i % 3);
      pivots[Math.min(segIdx, pivots.length - 1)].add(spot);
      spot.position.set(segLen * 0.2, maxRad * 0.1, (i % 2 === 0 ? 1 : -1) * maxRad * 0.55);
    }
  }

  group.scale.setScalar(scale);
  group.userData.jitter = between(rng, 0.85, 1.15);
  group.userData.parts = { pivots, tailFin, pectorals };

  function animate(t, mode = 'idle') {
    const j = group.userData.jitter;
    const amp = mode === 'swim' ? 0.28 : 0.06;
    const freq = mode === 'swim' ? 3.2 : 0.8;
    pivots.forEach((p, i) => {
      if (i === 0) return;
      const phase = i * 0.9;
      p.rotation.y = Math.sin(t * freq * j - phase) * amp * (i / pivots.length);
    });
    pectorals.forEach((f, i) => {
      f.rotation.x = Math.sin(t * 2 * j + i) * (mode === 'swim' ? 0.1 : 0.35);
    });
    group.position.y = mode === 'swim' ? Math.sin(t * freq * 0.5 * j) * 0.01 : Math.sin(t * 0.6 * j) * 0.004;
  }

  animate(0, 'idle');
  return { group, animate };
}
