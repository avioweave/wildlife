// Eastern Painted Turtle: domed carapace + plastron, retractable head/legs/tail. Idle = slow basking breathing
// with occasional head tuck; walk = diagonal-gait leg swing (front-left + back-right together, like a real
// tetrapod belly-crawl) with a gentle side-to-side body roll.
import * as THREE from 'three';
import { makeRng, between } from './rng.js';

export const TURTLE_PRESETS = {
  'painted-turtle': {
    shellColor: 0x3f4a2a, markColor: 0xb5542b, skinColor: 0x3a5a2e, shellLen: 0.16, domeFactor: 1,
  },
  'box-turtle': {
    shellColor: 0x4a3a22, markColor: 0xd9a63e, skinColor: 0x6b5a3a, shellLen: 0.14, domeFactor: 1.7,
  },
};

export function buildTurtle(preset = 'painted-turtle', opts = {}) {
  const cfg = TURTLE_PRESETS[preset] || TURTLE_PRESETS['painted-turtle'];
  const rng = makeRng(opts.seed ?? 1);
  const scale = opts.scale ?? 1;
  const shellColor = cfg.shellColor, markColor = cfg.markColor, skinColor = cfg.skinColor;

  const group = new THREE.Group();
  group.name = `turtle-${preset}`;
  const shellMat = new THREE.MeshStandardMaterial({ color: shellColor, roughness: 0.65 });
  const markMat = new THREE.MeshStandardMaterial({ color: markColor, roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });

  // box turtles carry a genuinely taller, more domed carapace than a painted turtle's flatter basking shell
  const shellLen = cfg.shellLen, shellH = 0.055 * cfg.domeFactor;
  const carapace = new THREE.Mesh(new THREE.SphereGeometry(shellLen * 0.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
  carapace.scale.set(1, shellH / (shellLen * 0.6), 0.82);
  carapace.position.y = shellH * 0.95;
  group.add(carapace);

  for (let i = -1; i <= 1; i++) {
    const scute = new THREE.Mesh(new THREE.CircleGeometry(0.012, 6), markMat);
    scute.rotation.x = -Math.PI / 2;
    scute.position.set(i * shellLen * 0.22, shellH * 1.5, 0);
    group.add(scute);
  }

  const plastron = new THREE.Mesh(new THREE.CylinderGeometry(shellLen * 0.5, shellLen * 0.5, 0.01, 12), markMat);
  plastron.position.y = 0.012;
  group.add(plastron);

  const headPivot = new THREE.Group();
  headPivot.position.set(shellLen * 0.6, shellH * 0.7, 0);
  group.add(headPivot);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, shellLen * 0.3, 6), skinMat);
  neck.rotation.z = Math.PI / 2;
  neck.position.x = shellLen * 0.12;
  headPivot.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), skinMat);
  head.position.x = shellLen * 0.26;
  headPivot.add(head);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.01, shellLen * 0.22, 6), skinMat);
  tail.rotation.z = -Math.PI / 2;
  tail.position.x = -shellLen * 0.62;
  group.add(tail);

  const legPositions = [
    [shellLen * 0.42, 1], [shellLen * 0.42, -1], [-shellLen * 0.42, 1], [-shellLen * 0.42, -1],
  ];
  const legs = legPositions.map(([x, side]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, shellH * 0.3, side * shellLen * 0.46);
    group.add(pivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.03, 3, 6), skinMat);
    leg.rotation.z = Math.PI / 2;
    leg.position.set(0, -0.01, side * 0.025);
    pivot.add(leg);
    return pivot;
  });

  group.scale.setScalar(scale);
  group.userData.jitter = between(rng, 0.9, 1.1);
  group.userData.parts = { headPivot, legs, tail, carapace };

  function animate(t, mode = 'idle') {
    const j = group.userData.jitter;
    carapace.position.y = shellH * 0.95 + Math.sin(t * 0.5 * j) * 0.001;
    headPivot.rotation.y = Math.sin(t * 0.4 * j) * 0.2;
    const tuck = mode === 'idle' ? Math.max(0, Math.sin(t * 0.15 * j) - 0.8) * 5 : 0;
    headPivot.scale.setScalar(1 - tuck * 0.4);
    tail.rotation.y = Math.sin(t * 0.6 * j) * 0.15;

    if (mode === 'walk') {
      const stride = Math.sin(t * 2.6 * j);
      // diagonal gait: FL+BR swing one way, FR+BL swing the other
      legs[0].rotation.z = stride * 0.4; legs[3].rotation.z = stride * 0.4;
      legs[1].rotation.z = -stride * 0.4; legs[2].rotation.z = -stride * 0.4;
      group.position.y = Math.abs(Math.sin(t * 2.6 * j)) * 0.003;
      group.rotation.z = Math.sin(t * 2.6 * j) * 0.03;
    } else {
      legs.forEach((l) => { l.rotation.z *= 0.9; });
      group.position.y = 0;
      group.rotation.z = 0;
    }
  }

  animate(0, 'idle');
  return { group, animate };
}
