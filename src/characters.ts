// Lord Ganesha, Mooshika, the modaks and the basket, built from simple shapes. They face +z.
import * as THREE from 'three';

const sphere = new THREE.SphereGeometry(1, 22, 18);
const tube = new THREE.CylinderGeometry(1, 1, 1, 18);
const cone = new THREE.ConeGeometry(1, 1, 18);
const box = new THREE.BoxGeometry(1, 1, 1);
const ring = new THREE.TorusGeometry(1, 0.08, 10, 48);
const dome = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);

const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
const skin = paint('#f2a7a0');
const innerEar = paint('#e5857f');
const gold = paint('#ffc43d');
const orange = paint('#f77f00');
const red = paint('#d62828');
const ivory = paint('#fff6e0');
const dark = paint('#2b1d1a');
const lotus = paint('#ff7aa8');
const ratFur = paint('#9a8478');
const ratSkin = paint('#f4a9b4');
const dough = new THREE.MeshStandardMaterial({ color: '#fff0c9', roughness: 0.6, flatShading: true });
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

const outline = [[0, 0], [0.17, 0.02], [0.24, 0.1], [0.21, 0.2], [0.1, 0.27], [0.035, 0.33], [0, 0.38]];
const modakShape = new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), 11);

export function createModak(size = 1) {
  const modak = new THREE.Mesh(modakShape, dough);
  modak.scale.setScalar(size);
  return modak;
}

export function createGanesha() {
  const group = new THREE.Group();

  // Seat.
  part(group, box, gold, [0, 0.2, 0], [2.8, 0.4, 1.5]);
  part(group, tube, red, [0, 0.5, 0], [1.25, 0.2, 0.75]);
  part(group, ring, gold, [0, 2.15, -0.45], [1.05, 1.05, 1]);

  const body = new THREE.Group(); // breathes
  group.add(body);

  // Crossed legs and feet.
  for (const side of [-1, 1]) {
    part(body, sphere, orange, [side * 0.38, 0.75, 0.2], [0.6, 0.2, 0.42]).rotation.y = side * 0.35;
    part(body, sphere, skin, [-side * 0.3, 0.68, 0.65], [0.2, 0.09, 0.13]);
  }
  part(body, sphere, skin, [0, 1.2, 0], [0.62, 0.6, 0.5]); // belly
  part(body, ring, orange, [0, 0.95, 0], [0.57, 0.48, 2]).rotation.x = Math.PI / 2;
  part(body, ring, gold, [0, 1.55, 0.16], [0.4, 0.36, 0.7]).rotation.x = Math.PI / 2 + 0.55;
  part(body, sphere, red, [0, 1.36, 0.5], [0.07, 0.07, 0.05]);

  // Head, with big ears and a trunk that curls toward the modak.
  const head = new THREE.Group();
  body.add(head);
  part(head, sphere, skin, [0, 2.05, 0.08], [0.5, 0.48, 0.44]);
  const ears = [-1, 1].map((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.4, 2.08, 0);
    head.add(ear);
    part(ear, sphere, skin, [side * 0.34, 0, 0], [0.42, 0.52, 0.07]);
    part(ear, sphere, innerEar, [side * 0.34, -0.02, 0.05], [0.29, 0.38, 0.04]);
    part(ear, sphere, gold, [side * 0.55, -0.45, 0.06], [0.07, 0.07, 0.05]);
    return ear;
  });
  const trunk = new THREE.CatmullRomCurve3(
    [[0, 2.0, 0.44], [0, 1.72, 0.66], [0.01, 1.45, 0.7], [0.12, 1.28, 0.72], [0.3, 1.26, 0.74], [0.4, 1.38, 0.76]].map(
      ([x, y, z]) => new THREE.Vector3(x, y, z),
    ),
  );
  for (let i = 0; i <= 26; i++) {
    const point = trunk.getPoint(i / 26);
    const r = 0.17 - (i / 26) * 0.095;
    part(head, sphere, skin, [point.x, point.y, point.z], [r, r, r]);
  }
  // One tusk is shorter than the other: Ganesha is also called Ekadanta.
  for (const [side, length] of [[-1, 0.34], [1, 0.18]]) {
    part(head, cone, ivory, [side * 0.23, 1.82, 0.5], [0.06, length, 0.06]).rotation.set(Math.PI - 0.55, 0, side * 0.3);
  }
  for (const side of [-1, 1]) {
    part(head, sphere, dark, [side * 0.19, 2.13, 0.49], [0.05, 0.06, 0.03]);
    part(head, sphere, ivory, [side * 0.175, 2.15, 0.517], [0.016, 0.016, 0.01]);
    part(head, box, dark, [side * 0.2, 2.24, 0.49], [0.15, 0.025, 0.02]).rotation.z = -side * 0.18;
  }
  part(head, box, red, [0, 2.3, 0.5], [0.05, 0.17, 0.03]);
  for (const side of [-1, 1]) part(head, box, ivory, [side * 0.08, 2.32, 0.49], [0.03, 0.12, 0.02]);
  // Crown.
  part(head, tube, gold, [0, 2.52, 0.04], [0.34, 0.16, 0.3]);
  part(head, cone, gold, [0, 2.78, 0.03], [0.29, 0.4, 0.26]);
  part(head, sphere, gold, [0, 3.0, 0.03], [0.08, 0.08, 0.08]);
  part(head, sphere, red, [0, 2.53, 0.35], [0.07, 0.07, 0.05]);

  // Four arms: a blessing hand, a modak, and two lotuses.
  limb(body, skin, [-0.5, 1.52, 0.05], [-0.82, 1.18, 0.2], 0.12);
  limb(body, skin, [-0.82, 1.18, 0.2], [-0.68, 1.42, 0.55], 0.095);
  part(body, sphere, skin, [-0.68, 1.55, 0.58], [0.13, 0.17, 0.05]);
  part(body, sphere, red, [-0.68, 1.55, 0.625], [0.045, 0.045, 0.02]);
  limb(body, skin, [0.5, 1.52, 0.05], [0.84, 1.14, 0.2], 0.12);
  limb(body, skin, [0.84, 1.14, 0.2], [0.55, 1.18, 0.66], 0.095);
  const held = createModak(0.75);
  held.position.set(0.53, 1.24, 0.7);
  body.add(held);
  for (const side of [-1, 1]) {
    limb(body, skin, [side * 0.45, 1.62, -0.12], [side * 1.08, 1.4, -0.12], 0.11);
    limb(body, skin, [side * 1.08, 1.4, -0.12], [side * 1.4, 1.76, 0.05], 0.09);
    part(body, sphere, lotus, [side * 1.41, 1.91, 0.06], [0.15, 0.1, 0.15]);
    part(body, cone, lotus, [side * 1.41, 2.01, 0.06], [0.08, 0.16, 0.08]);
    part(body, ring, gold, [side * 1.2, 1.54, -0.03], [0.11, 0.11, 2]).rotation.x = Math.PI / 2;
  }

  return {
    group,
    /** `happy` makes the belly shake with laughter. */
    animate(time: number, happy: boolean) {
      body.scale.y = 1 + Math.sin(time * (happy ? 13 : 1.8)) * (happy ? 0.02 : 0.008);
      head.rotation.z = Math.sin(time * 0.9) * 0.02;
      ears.forEach((ear, i) => (ear.rotation.y = Math.sin(time * 2.2) * 0.16 * (i ? 1 : -1)));
      held.visible = true;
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
