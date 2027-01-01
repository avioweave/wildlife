// Snakes: a long tapering segmented spine lying flat on the ground (no legs/fins) -- idle is a slow coil-and-
// breathe settle plus tongue flicks; slither is a real traveling lateral wave down the body (same bend-the-
// downstream-pivots trick as fish.js, but the wave lives in the horizontal plane since the snake is on the
// ground, not swimming). Segment colors alternate per species preset to read as a real pattern (copperhead's
// hourglass/diamond blotches), not a solid tube.
import * as THREE from 'three';
import { makeRng, between } from './rng.js';

export const SNAKE_PRESETS = {
  copperhead: {
    bandColors: [0xa8622f, 0x5a3a20], headColor: 0x9a5a2e, bellyColor: 0xcdb289,
    length: 0.7, maxRad: 0.02, segCount: 9, tongueColor: 0xb5233a,
  },
};

export function buildSnake(preset = 'copperhead', opts = {}) {
  const cfg = SNAKE_PRESETS[preset] || SNAKE_PRESETS.copperhead;
  const rng = makeRng(opts.seed ?? 1);
  const scale = opts.scale ?? 1;
  const group = new THREE.Group();
  group.name = `snake-${preset}`;

  const bandMats = cfg.bandColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
  const headMat = new THREE.MeshStandardMaterial({ color: cfg.headColor, roughness: 0.5 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.6 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: cfg.tongueColor, roughness: 0.4 });

  const segCount = cfg.segCount;
  const segLen = cfg.length / segCount;
  const pivots = [];
  let parent = group;
  for (let i = 0; i < segCount; i++) {
    const pivot = new THREE.Group();
    pivot.position.x = i === 0 ? 0 : segLen;
    parent.add(pivot);
    // taper: wide behind the head, tapering hard toward the tail tip
    const radFrac = Math.max(0.1, 1 - Math.pow(i / (segCount - 1), 1.6));
    const rad = Math.max(0.003, cfg.maxRad * radFrac);
    const mat = i === 0 ? headMat : bandMats[i % bandMats.length];
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(rad, segLen * 0.8, 3, 8), mat);
    seg.rotation.z = Math.PI / 2;
    seg.position.x = segLen / 2;
    seg.position.y = rad * 0.4; // belly rests on the ground
    pivot.add(seg);
    pivots.push(pivot);
    parent = pivot;
  }

  // triangular pit-viper head, wider than the neck: a real field mark (with the vertical-slit pupil below)
  // for telling a venomous pit viper from a harmless round-headed snake at a glance.
  const head = new THREE.Mesh(new THREE.ConeGeometry(cfg.maxRad * 1.3, cfg.maxRad * 1.8, 5), headMat);
  head.rotation.z = -Math.PI / 2;
  head.position.set(cfg.maxRad * 0.6, cfg.maxRad * 0.4, 0);
  pivots[0].add(head);
  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(cfg.maxRad * 0.12, 6, 6), new THREE.MeshStandardMaterial({ color: 0xc9a227 }));
    eye.position.set(cfg.maxRad * 0.7, cfg.maxRad * 0.55, side * cfg.maxRad * 0.4);
    pivots[0].add(eye);
    // Vertical-slit pupil -- along with the broad triangular head, this is one of the two field marks
    // Virginia field guides use to tell a pit viper (copperhead) from a harmless round-pupiled snake at a
    // glance. A tiny flattened sphere reads as a slit at this scale without needing real pupil geometry.
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(cfg.maxRad * 0.06, 5, 5), new THREE.MeshStandardMaterial({ color: 0x0a0a0a }));
    pupil.position.set(cfg.maxRad * 0.1, 0, side * cfg.maxRad * 0.03);
    pupil.scale.set(0.35, 1.8, 0.35);
    pupil.userData.isPupil = true;
    eye.add(pupil);
    return eye;
  });
  const tonguePivot = new THREE.Group();
  tonguePivot.position.set(cfg.maxRad * 1.5, cfg.maxRad * 0.35, 0);
  pivots[0].add(tonguePivot);
  const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.0015, cfg.maxRad * 1.4, 4), tongueMat);
  tongue.rotation.z = Math.PI / 2;
  tongue.position.x = cfg.maxRad * 0.6;
  tonguePivot.add(tongue);

  const belly = new THREE.Mesh(new THREE.CylinderGeometry(cfg.maxRad * 0.4, cfg.maxRad * 0.15, cfg.length * 0.9, 6, 1, true), bellyMat);
  belly.rotation.z = Math.PI / 2;
  belly.position.set(cfg.length * 0.35, -cfg.maxRad * 0.3, 0);
  belly.visible = false; // subtle belly-scale hint, off by default (keeps triangle count small); kept for future use
  group.add(belly);

  group.scale.setScalar(scale);
  group.userData.jitter = between(rng, 0.9, 1.1);
  group.userData.parts = { pivots, head, tonguePivot, eyes };

  function animate(t, mode = 'idle') {
    const j = group.userData.jitter;
    const tongueCycle = (t * 0.6 * j) % 3;
    tonguePivot.visible = tongueCycle < 0.25; // a quick periodic tongue flick
    tonguePivot.rotation.y = tongueCycle < 0.25 ? Math.sin(tongueCycle * Math.PI * 8) * 0.4 : 0;

    if (mode === 'slither') {
      const amp = 0.55, freq = 2.6;
      pivots.forEach((p, i) => {
        if (i === 0) return;
        const phase = i * 0.85;
        p.rotation.y = Math.sin(t * freq * j - phase) * amp * (i / pivots.length);
      });
      // net forward crawl along local +x, reading as real locomotion rather than an in-place wiggle
      group.position.x = (t * 0.08 * j) % 1000;
    } else {
      // idle: a slow coil-breathe -- small residual body wave, no net travel
      pivots.forEach((p, i) => {
        if (i === 0) return;
        p.rotation.y = Math.sin(t * 0.6 * j - i * 0.7) * 0.08;
      });
    }
  }

  animate(0, 'idle');
  return { group, animate };
}
