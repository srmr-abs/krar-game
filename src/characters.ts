// Lord Ganesha, Mooshika, the modaks and the basket, built from simple shapes. They face +z.
import * as THREE from 'three';

const sphere = new THREE.SphereGeometry(1, 22, 18);
const tube = new THREE.CylinderGeometry(1, 1, 1, 18);
const cone = new THREE.ConeGeometry(1, 1, 18);
const box = new THREE.BoxGeometry(1, 1, 1);
const ring = new THREE.TorusGeometry(1, 0.08, 10, 48);
const dome = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);

const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
const bright = (color: string) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, emissive: color, emissiveIntensity: 0.16, side: THREE.DoubleSide });
const skin = bright('#ff9d8a');
const earPink = bright('#ff5c8a');
const gold = bright('#ffc300');
const yellow = bright('#ffdd00');
const saffron = bright('#ff7b00');
const deepRed = bright('#e00b1c');
const green = bright('#009e4f');
const turquoise = bright('#00b4d8');
const hotPink = bright('#f72585');
const lotus = bright('#ff85c0');
const silver = bright('#dbe7f0');
const red = paint('#d62828');
const ivory = paint('#fffaf0');
const dark = paint('#2b1d1a');
const ratFur = paint('#9a8478');
const ratSkin = paint('#f4a9b4');
const dough = new THREE.MeshStandardMaterial({
  color: '#ffd45c', roughness: 0.5, flatShading: true, emissive: '#ffd45c', emissiveIntensity: 0.14, side: THREE.DoubleSide,
});
const cane = new THREE.MeshStandardMaterial({ color: '#b07a3c', roughness: 0.9, wireframe: true });

function part(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number],
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

const up = new THREE.Vector3(0, 1, 0);

/** A rounded stick from one point to another, used for arms. */
function limb(parent: THREE.Object3D, material: THREE.Material, from: number[], to: number[], radius: number) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const along = b.clone().sub(a);
  const length = along.length();
  const mesh = part(parent, tube, material, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], [radius, length, radius]);
  mesh.quaternion.setFromUnitVectors(up, along.normalize());
  part(parent, sphere, material, [b.x, b.y, b.z], [radius * 1.15, radius * 1.15, radius * 1.15]);
}

// A modak: a plump dumpling with folded pleats drawn up into a pointed tip.
function modakShape() {
  const outline = [[0.001, 0], [0.2, 0], [0.285, 0.06], [0.3, 0.14], [0.245, 0.23], [0.14, 0.31], [0.065, 0.39], [0.001, 0.5]];
  const around = 48;
  const pleats = 8;
  const points: number[] = [];
  const faces: number[] = [];
  outline.forEach(([radius, y], row) => {
    for (let col = 0; col <= around; col++) {
      const fold = Math.abs(Math.sin((col / around) * Math.PI * pleats));
      const r = radius * (row < 2 ? 1 : 0.78 + fold * 0.3);
      const angle = (col / around) * Math.PI * 2 + y * 1.8; // the folds twist a little toward the tip
      points.push(r * Math.sin(angle), y, r * Math.cos(angle));
    }
  });
  for (let row = 0; row < outline.length - 1; row++) {
    for (let col = 0; col < around; col++) {
      const a = row * (around + 1) + col;
      const b = a + around + 1;
      faces.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

const folded = modakShape();
const leafShape = new THREE.CircleGeometry(1, 24);

/** A modak on its little leaf. */
export function createModak(size = 1) {
  const modak = new THREE.Group();
  const leaf = part(modak, leafShape, green, [0, 0.008, 0], [0.31, 0.31, 1]);
  leaf.rotation.x = -Math.PI / 2;
  part(modak, folded, dough, [0, 0.015, 0], [1, 1, 1]);
  part(modak, cone, saffron, [0, 0.515, 0], [0.04, 0.09, 0.04]);
  modak.scale.setScalar(size);
  return modak;
}

const front = new THREE.Vector3(0, 0, 1);

/** A bangle or armlet round a limb that runs from one point to another. */
function band(parent: THREE.Object3D, material: THREE.Material, from: number[], to: number[], along: number, radius: number) {
  const at = from.map((v, i) => v + (to[i] - v) * along) as [number, number, number];
  const mesh = part(parent, ring, material, at, [radius, radius, radius * 3]);
  mesh.quaternion.setFromUnitVectors(front, new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize());
}

/** A row of beads along a curve: garlands, the shawl, the sacred thread. */
function string(parent: THREE.Object3D, through: number[][], count: number, radius: number, materials: THREE.Material[]) {
  const curve = new THREE.CatmullRomCurve3(through.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  for (let i = 0; i <= count; i++) {
    const at = curve.getPoint(i / count);
    part(parent, sphere, materials[i % materials.length], [at.x, at.y, at.z], [radius, radius, radius]);
  }
}

export function createGanesha() {
  const group = new THREE.Group();
  group.scale.setScalar(1.2);

  // A sunburst behind the head.
  const halo = new THREE.Group();
  halo.position.set(0, 2.15, -0.55);
  group.add(halo);
  [[1.3, deepRed], [1.12, saffron], [0.9, yellow], [0.66, turquoise]].forEach(([size, material], i) => {
    part(halo, leafShape, material as THREE.Material, [0, 0, i * 0.012], [size as number, size as number, 1]);
  });
  part(halo, ring, gold, [0, 0, 0.02], [1.3, 1.3, 1]);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const ray = part(halo, cone, i % 2 ? yellow : saffron, [Math.cos(angle) * 1.44, Math.sin(angle) * 1.44, 0], [0.09, 0.3, 0.04]);
    ray.rotation.z = angle - Math.PI / 2;
  }

  // A lotus seat with two rings of petals.
  part(group, tube, gold, [0, 0.11, 0], [1.3, 0.22, 0.9]);
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const petal = new THREE.Group();
    petal.position.set(Math.sin(angle) * 1.28, 0.3, Math.cos(angle) * 0.9);
    petal.rotation.y = angle;
    group.add(petal);
    part(petal, sphere, i % 2 ? hotPink : lotus, [0, 0, 0], [0.19, 0.32, 0.08]).rotation.x = 0.55;
  }
  part(group, tube, deepRed, [0, 0.46, 0], [1.14, 0.2, 0.78]);
  part(group, ring, gold, [0, 0.56, 0], [1.14, 0.78, 0.5]).rotation.x = Math.PI / 2;

  const body = new THREE.Group(); // breathes
  group.add(body);

  // Crossed legs in a yellow silk dhoti with a red border.
  for (const side of [-1, 1]) {
    part(body, sphere, yellow, [side * 0.42, 0.76, 0.2], [0.64, 0.23, 0.44]).rotation.y = side * 0.35;
    part(body, ring, deepRed, [side * 0.78, 0.76, 0.07], [0.22, 0.22, 2.5]).rotation.y = Math.PI / 2 + side * 0.35;
    part(body, sphere, skin, [-side * 0.45, 0.66, 0.68], [0.22, 0.1, 0.14]);
    part(body, ring, gold, [-side * 0.29, 0.66, 0.66], [0.1, 0.1, 2]).rotation.y = Math.PI / 2;
  }
  for (let i = -2; i <= 2; i++) {
    part(body, box, i % 2 ? deepRed : yellow, [i * 0.085, 0.66, 0.66 - Math.abs(i) * 0.02], [0.08, 0.34, 0.06]).rotation.z = i * 0.09;
  }

  part(body, sphere, skin, [0, 1.22, 0], [0.66, 0.62, 0.53]); // the round belly
  part(body, ring, green, [0, 0.94, 0], [0.6, 0.5, 2.4]).rotation.x = Math.PI / 2; // waist sash
  part(body, sphere, gold, [0, 0.94, 0.52], [0.11, 0.11, 0.07]);
  part(body, sphere, deepRed, [0, 0.94, 0.58], [0.055, 0.055, 0.03]);
  string(body, [[-0.5, 1.66, 0.22], [-0.22, 1.42, 0.5], [0.14, 1.2, 0.54], [0.45, 0.98, 0.36]], 34, 0.022, [ivory]); // sacred thread
  string(body, [[-0.5, 1.72, 0.24], [-0.56, 1.34, 0.5], [-0.34, 1.02, 0.62], [0, 0.93, 0.66], [0.34, 1.02, 0.62], [0.56, 1.34, 0.5], [0.5, 1.72, 0.24]], 36, 0.082, [deepRed, saffron, ivory, saffron]);
  for (const side of [-1, 1]) {
    string(body, [[side * 0.34, 1.76, 0.1], [side * 0.68, 1.55, 0.14], [side * 0.74, 1.08, 0.34], [side * 0.98, 0.64, 0.5]], 22, 0.1, [green]); // shawl
    part(body, sphere, gold, [side * 0.98, 0.62, 0.52], [0.13, 0.09, 0.13]);
  }
  part(body, ring, gold, [0, 1.62, 0.17], [0.42, 0.38, 1.4]).rotation.x = Math.PI / 2 + 0.55;
  part(body, sphere, deepRed, [0, 1.44, 0.53], [0.09, 0.09, 0.06]);

  // The elephant head.
  const head = new THREE.Group();
  body.add(head);
  part(head, sphere, skin, [0, 2.08, 0.08], [0.53, 0.5, 0.45]);
  for (const side of [-1, 1]) part(head, sphere, skin, [side * 0.19, 2.32, 0.17], [0.27, 0.24, 0.27]);
  const ears = [-1, 1].map((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.4, 2.08, 0);
    head.add(ear);
    part(ear, sphere, skin, [side * 0.4, 0, 0], [0.5, 0.6, 0.07]);
    part(ear, sphere, earPink, [side * 0.4, -0.02, 0.05], [0.36, 0.45, 0.045]);
    part(ear, ring, gold, [side * 0.4, 0, 0.04], [0.47, 0.57, 0.7]);
    part(ear, sphere, gold, [side * 0.62, -0.52, 0.08], [0.09, 0.09, 0.06]);
    part(ear, sphere, deepRed, [side * 0.62, -0.68, 0.08], [0.07, 0.1, 0.06]);
    return ear;
  });
  const trunk = new THREE.CatmullRomCurve3(
    [[0, 2.02, 0.46], [0, 1.74, 0.72], [-0.02, 1.48, 0.78], [0.09, 1.3, 0.82], [0.28, 1.24, 0.85], [0.44, 1.35, 0.86]].map(
      ([x, y, z]) => new THREE.Vector3(x, y, z),
    ),
  );
  for (let i = 0; i <= 34; i++) {
    const at = trunk.getPoint(i / 34);
    const r = 0.205 - (i / 34) * 0.12;
    part(head, sphere, skin, [at.x, at.y, at.z], [r, r, r]);
    if (i === 9 || i === 14 || i === 19) part(head, sphere, i === 14 ? gold : deepRed, [at.x, at.y, at.z + r], [0.05, 0.035, 0.02]);
  }
  // One tusk is whole and one is broken: Ganesha is also called Ekadanta.
  for (const [side, length] of [[-1, 0.46], [1, 0.24]]) {
    part(head, cone, ivory, [side * 0.3, 1.83, 0.52], [0.08, length, 0.08]).rotation.set(Math.PI - 0.6, 0, side * 0.45);
  }
  for (const side of [-1, 1]) {
    part(head, sphere, ivory, [side * 0.23, 2.13, 0.49], [0.11, 0.08, 0.05]);
    part(head, sphere, dark, [side * 0.22, 2.12, 0.537], [0.05, 0.062, 0.022]);
    part(head, sphere, ivory, [side * 0.205, 2.145, 0.558], [0.017, 0.017, 0.008]);
    part(head, box, dark, [side * 0.24, 2.27, 0.5], [0.19, 0.028, 0.03]).rotation.z = -side * 0.05;
    part(head, box, yellow, [side * 0.09, 2.38, 0.47], [0.05, 0.19, 0.04]);
  }
  part(head, box, yellow, [0, 2.29, 0.52], [0.22, 0.05, 0.04]);
  part(head, box, deepRed, [0, 2.39, 0.49], [0.055, 0.18, 0.04]);
  part(head, sphere, deepRed, [0, 2.23, 0.54], [0.045, 0.045, 0.02]);

  // A tall jewelled crown.
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.36;
    const point = part(head, cone, gold, [Math.sin(angle) * 0.52, 2.55 + Math.cos(angle) * 0.34, -0.08], [0.11, 0.34, 0.05]);
    point.rotation.z = -angle;
    part(head, sphere, i % 2 ? green : deepRed, [Math.sin(angle) * 0.5, 2.54 + Math.cos(angle) * 0.31, -0.02], [0.05, 0.05, 0.03]);
  }
  part(head, tube, gold, [0, 2.57, 0.06], [0.44, 0.16, 0.4]);
  [deepRed, green, turquoise, green, deepRed].forEach((material, i) => {
    const angle = (i - 2) * 0.42;
    part(head, sphere, material, [Math.sin(angle) * 0.44, 2.57, 0.06 + Math.cos(angle) * 0.4], [0.06, 0.06, 0.035]);
  });
  part(head, tube, deepRed, [0, 2.75, 0.05], [0.33, 0.22, 0.3]);
  part(head, ring, gold, [0, 2.86, 0.05], [0.33, 0.3, 0.8]).rotation.x = Math.PI / 2;
  part(head, tube, turquoise, [0, 2.95, 0.05], [0.24, 0.16, 0.22]);
  part(head, cone, gold, [0, 3.18, 0.05], [0.25, 0.34, 0.23]);
  part(head, sphere, deepRed, [0, 3.38, 0.05], [0.09, 0.09, 0.09]);
  part(head, sphere, gold, [0, 2.75, 0.36], [0.08, 0.1, 0.04]);

  // Four arms, with armlets and bangles: blessing, modak, axe and lotus.
  const arm = (shoulder: number[], elbow: number[], hand: number[]) => {
    limb(body, skin, shoulder, elbow, 0.13);
    limb(body, skin, elbow, hand, 0.1);
    band(body, gold, shoulder, elbow, 0.55, 0.15);
    band(body, gold, elbow, hand, 0.68, 0.12);
    band(body, deepRed, elbow, hand, 0.8, 0.12);
  };
  arm([-0.54, 1.58, 0.05], [-0.92, 1.22, 0.24], [-0.8, 1.45, 0.66]);
  part(body, sphere, skin, [-0.8, 1.62, 0.69], [0.17, 0.21, 0.07]);
  for (let i = -1; i <= 2; i++) part(body, sphere, skin, [-0.8 + (i - 0.5) * 0.075, 1.82, 0.69], [0.038, 0.09, 0.038]);
  part(body, sphere, deepRed, [-0.8, 1.61, 0.755], [0.07, 0.07, 0.02]);
  part(body, sphere, yellow, [-0.8, 1.61, 0.772], [0.028, 0.028, 0.012]);
  arm([0.54, 1.58, 0.05], [0.94, 1.14, 0.24], [0.7, 1.05, 0.72]);
  const held = createModak(1.15);
  held.position.set(0.68, 1.08, 0.82);
  body.add(held);
  for (const side of [-1, 1]) arm([side * 0.48, 1.68, -0.14], [side * 1.18, 1.46, -0.14], [side * 1.55, 1.86, 0.05]);
  // Axe in one upper hand.
  limb(body, gold, [-1.55, 1.62, 0.1], [-1.55, 2.45, 0.1], 0.045);
  part(body, sphere, silver, [-1.71, 2.34, 0.1], [0.17, 0.24, 0.045]);
  part(body, sphere, gold, [-1.55, 2.34, 0.11], [0.08, 0.12, 0.07]);
  // Lotus in the other.
  for (let i = -2; i <= 2; i++) {
    part(body, sphere, i % 2 ? lotus : hotPink, [1.55 + i * 0.1, 2.1 - Math.abs(i) * 0.045, 0.08 - Math.abs(i) * 0.02], [0.075, 0.22, 0.06]).rotation.z = -i * 0.42;
  }
  part(body, sphere, yellow, [1.55, 2.02, 0.15], [0.11, 0.08, 0.08]);

  return {
    group,
    /** `happy` makes the belly shake with laughter. */
    animate(time: number, happy: boolean) {
      body.scale.y = 1 + Math.sin(time * (happy ? 13 : 1.8)) * (happy ? 0.02 : 0.008);
      head.rotation.z = Math.sin(time * 0.9) * 0.02;
      ears.forEach((ear, i) => (ear.rotation.y = Math.sin(time * 2.2) * 0.16 * (i ? 1 : -1)));
      halo.rotation.z = time * 0.12;
    },
  };
}

export function createMouse() {
  const group = new THREE.Group(); // placed and turned by the game
  const model = new THREE.Group();
  group.add(model);
  part(model, sphere, ratFur, [0, 0.26, -0.05], [0.24, 0.22, 0.34]);
  part(model, sphere, ivory, [0, 0.21, 0.06], [0.18, 0.16, 0.24]);
  part(model, sphere, ratFur, [0, 0.42, 0.27], [0.18, 0.17, 0.18]);
  part(model, cone, ratFur, [0, 0.39, 0.46], [0.11, 0.2, 0.1]).rotation.x = Math.PI / 2;
  part(model, sphere, ratSkin, [0, 0.39, 0.57], [0.045, 0.045, 0.045]);
  for (const side of [-1, 1]) {
    part(model, sphere, ratFur, [side * 0.17, 0.62, 0.22], [0.13, 0.13, 0.035]);
    part(model, sphere, ratSkin, [side * 0.17, 0.62, 0.25], [0.09, 0.09, 0.02]);
    part(model, sphere, dark, [side * 0.08, 0.47, 0.42], [0.032, 0.04, 0.025]);
    part(model, box, ivory, [side * 0.16, 0.38, 0.46], [0.18, 0.006, 0.006]).rotation.z = side * 0.15;
    for (const z of [-0.22, 0.14]) part(model, sphere, ratSkin, [side * 0.16, 0.05, z], [0.07, 0.05, 0.1]);
  }
  part(model, ring, red, [0, 0.29, 0.12], [0.22, 0.2, 1.6]);
  const tail = Array.from({ length: 10 }, (_, i) =>
    part(model, sphere, ratSkin, [0, 0.18, -0.38 - i * 0.07], [0.04, 0.04, 0.05]),
  );
  group.scale.setScalar(1.15);
  let phase = 0;
  return {
    group,
    model,
    animate(dt: number, time: number, moving: boolean) {
      if (moving) phase += dt * 20;
      model.position.y = moving ? Math.abs(Math.sin(phase)) * 0.07 : 0;
      tail.forEach((bead, i) => {
        bead.position.x = Math.sin(time * 6 + i * 0.55) * 0.012 * i;
        bead.position.y = 0.16 + (i * i) * 0.003;
      });
    },
  };
}

export function createBasket() {
  const group = new THREE.Group();
  part(group, dome, cane, [0, 0, 0], [0.85, 1.25, 0.85]);
  part(group, ring, paint('#8a5a28'), [0, 0.03, 0], [0.86, 0.86, 1.4]).rotation.x = Math.PI / 2;
  part(group, sphere, red, [0, 1.27, 0], [0.09, 0.07, 0.09]);
  return group;
}

/** A loop of marigolds that holds a caught cat still. */
export function createGarland() {
  const group = new THREE.Group();
  const petals = [paint('#ff9f1c'), paint('#ffd60a')];
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    part(group, sphere, petals[i % 2], [Math.cos(angle) * 0.62, 0.3, Math.sin(angle) * 0.62], [0.11, 0.09, 0.11]);
  }
  return group;
}
