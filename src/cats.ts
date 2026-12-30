// The two cats, built from simple shapes. They face +z.
import * as THREE from 'three';

const sphere = new THREE.SphereGeometry(1, 20, 16);
const cone = new THREE.ConeGeometry(1, 1, 16);
const tube = new THREE.CylinderGeometry(1, 1, 1, 12);
const box = new THREE.BoxGeometry(1, 1, 1);
const ring = new THREE.TorusGeometry(1, 0.12, 8, 28);
const star = new THREE.OctahedronGeometry(0.1);

const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
const dark = paint('#1f1b24');
const white = paint('#fffaf0');
const pink = paint('#ff8fab');
const gold = paint('#ffd166');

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

export type CatModel = ReturnType<typeof createCat>;

export function createCat(kind: 'mom' | 'child') {
  const mom = kind === 'mom';
  const fur = paint(mom ? '#8b8fa8' : '#ff9f43');
  const stripe = paint(mom ? '#5d6079' : '#d9702a');

  const group = new THREE.Group(); // placed and turned by the game
  const model = new THREE.Group(); // bobs and wiggles
  group.add(model);

  part(model, sphere, fur, [0, 0.45, -0.05], [0.36, 0.33, 0.5]);
  part(model, sphere, white, [0, 0.38, 0.14], [0.27, 0.25, 0.3]);
  for (const z of [-0.25, -0.05, 0.15]) part(model, box, stripe, [0, 0.76 - Math.abs(z + 0.05) * 0.25, z], [0.3, 0.05, 0.07]);

  const head = new THREE.Group();
  head.position.set(0, mom ? 0.86 : 0.83, 0.36);
  head.scale.setScalar(mom ? 1 : 1.18); // children have big heads
  model.add(head);
  part(head, sphere, fur, [0, 0, 0], [0.33, 0.29, 0.29]);
  for (const side of [-1, 1]) {
    part(head, cone, fur, [side * 0.19, 0.29, 0], [0.13, 0.24, 0.1]).rotation.z = -side * 0.28;
    part(head, cone, pink, [side * 0.19, 0.28, 0.055], [0.07, 0.15, 0.05]).rotation.z = -side * 0.28;
    part(head, sphere, white, [side * 0.075, -0.09, 0.25], [0.1, 0.075, 0.07]);
    for (const tilt of [-0.18, 0.12]) {
      part(head, box, white, [side * 0.27, -0.08 + tilt * 0.15, 0.24], [0.24, 0.008, 0.008]).rotation.z = side * tilt;
    }
  }
  const eyes = [-1, 1].map((side) => {
    const eye = part(head, sphere, dark, [side * 0.12, 0.04, 0.262], [0.052, 0.07, 0.035]);
    part(eye, sphere, white, [0.3, 0.35, 0.8], [0.32, 0.3, 0.32]);
    return eye;
  });
  // Cross little eyebrows: these two are never happy with each other.
  const brows = [-1, 1].map((side) => {
    const brow = part(head, box, dark, [side * 0.12, 0.14, 0.27], [0.11, 0.025, 0.02]);
    brow.rotation.z = side * 0.35;
    return brow;
  });
  part(head, sphere, pink, [0, -0.04, 0.315], [0.04, 0.03, 0.03]);

  if (mom) {
    for (const side of [-1, 1]) part(head, cone, pink, [0.2 + side * 0.09, 0.27, 0.1], [0.08, 0.16, 0.06]).rotation.z = (side * Math.PI) / 2;
    part(head, sphere, gold, [0.2, 0.27, 0.12], [0.045, 0.045, 0.045]);
  } else {
    const collar = part(model, ring, paint('#2ec4b6'), [0, 0.62, 0.3], [0.22, 0.22, 0.22]);
    collar.rotation.x = 1.25;
    part(model, sphere, gold, [0, 0.54, 0.52], [0.065, 0.065, 0.065]);
  }

  const legs = [
    [-0.2, 0.22], [0.2, 0.22], [-0.2, -0.3], [0.2, -0.3],
  ].map(([x, z]) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.3, z);
    model.add(hip);
    part(hip, tube, fur, [0, -0.13, 0], [0.085, 0.24, 0.085]);
    part(hip, sphere, white, [0, -0.25, 0.04], [0.1, 0.06, 0.13]);
    return hip;
  });

  const tail = Array.from({ length: 8 }, (_, i) =>
    part(model, sphere, i > 5 ? white : i % 2 ? stripe : fur, [0, 0.5, -0.5 - i * 0.08], [0.09, 0.09, 0.09]),
  );

  const stars = new THREE.Group();
  stars.position.y = 1.4;
  stars.visible = false;
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    part(stars, star, gold, [Math.cos(angle) * 0.35, 0, Math.sin(angle) * 0.35], [1, 1, 1]);
  }
  group.add(stars);

  group.scale.setScalar(mom ? 1.12 : 0.8);

  let phase = mom ? 0 : 2;
  return {
    group,
    model,
    stars,
    /** Moves legs, tail and face. `time` is in seconds. */
    animate(dt: number, time: number, moving: boolean, cross: boolean) {
      if (moving) phase += dt * (mom ? 11 : 15);
      legs.forEach((leg, i) => {
        leg.rotation.x = moving ? Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : 0;
      });
      model.position.y = moving ? Math.abs(Math.sin(phase)) * 0.06 : 0;
      tail.forEach((bead, i) => {
        const t = i / 7;
        bead.position.x = Math.sin(time * (cross ? 9 : 3) + i * 0.6 + (mom ? 0 : 2)) * 0.16 * t;
        bead.position.y = 0.5 + t * t * 0.55;
      });
      for (const brow of brows) brow.visible = cross;
      const blink = (time + (mom ? 1.3 : 0)) % 3.7 < 0.12;
      for (const eye of eyes) eye.scale.y = blink ? 0.01 : 0.07;
      stars.rotation.y = time * 5;
    },
  };
}
