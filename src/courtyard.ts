// The festive courtyard: stone floor, rangoli, garlands, lamps, a plate of modaks and the gate mat.
import * as THREE from 'three';
import { createModak } from './characters';

const sphere = new THREE.SphereGeometry(1, 14, 10);
const tube = new THREE.CylinderGeometry(1, 1, 1, 20);
const cone = new THREE.ConeGeometry(1, 1, 12);
const box = new THREE.BoxGeometry(1, 1, 1);
const disc = new THREE.CircleGeometry(1, 36);

const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
const flame = new THREE.MeshBasicMaterial({ color: '#ffd23f' });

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

function flat(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, rx: number, rz = rx) {
  const mesh = part(parent, disc, material, [x, y, z], [rx, rz, 1]);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

const shadow = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.2, depthWrite: false });
export const addShadow = (parent: THREE.Object3D, size: number) => flat(parent, shadow, 0, 0.03, 0, size);

function tiles() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d')!;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const shade = 225 + (((row * 4 + col) * 53) % 30);
      pen.fillStyle = `rgb(${shade},${shade},${shade})`;
      pen.fillRect(col * 64, row * 64, 64, 64);
      pen.fillStyle = 'rgba(0,0,0,0.16)';
      pen.fillRect(col * 64, row * 64, 64, 2);
      pen.fillRect(col * 64, row * 64, 2, 64);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

export function createCourtyard(scene: THREE.Scene) {
  const stone = new THREE.MeshStandardMaterial({ map: tiles(), color: '#e8b98a', roughness: 0.95 });
  const clay = paint('#b5523b');
  const backdrop = paint('#12708f');
  const trim = paint('#ffd166');
  const marigold = [paint('#ff9f1c'), paint('#ffd60a')];
  const leaf = paint('#2d6a4f');

  const floor = part(scene, box, stone, [0, -0.1, 0], [1, 0.2, 1]);
  const wall = part(scene, box, backdrop, [0, 0.8, 0], [1, 1.6, 0.25]);
  const ledge = part(scene, box, trim, [0, 1.63, 0], [1, 0.1, 0.35]);
  const pillars = [-1, 1].map(() => {
    const pillar = new THREE.Group();
    part(pillar, tube, trim, [0, 0.12, 0], [0.36, 0.24, 0.36]);
    part(pillar, tube, clay, [0, 1.2, 0], [0.24, 2, 0.24]);
    part(pillar, tube, trim, [0, 2.3, 0], [0.34, 0.2, 0.34]);
    scene.add(pillar);
    return pillar;
  });

  // Marigold garland with mango leaves, hung along the wall in loops.
  const flowers = Array.from({ length: 49 }, (_, i) => part(scene, sphere, marigold[i % 2], [0, 0, 0], [0.13, 0.13, 0.13]));
  const leaves = Array.from({ length: 9 }, () => part(scene, cone, leaf, [0, 0, 0], [0.11, 0.34, 0.04]));
  for (const hanging of leaves) hanging.rotation.z = Math.PI;

  const rangoli = new THREE.Group();
  ['#ffffff', '#e63946', '#ffd60a', '#2a9d8f'].forEach((color, i) => flat(rangoli, paint(color), 0, 0.012 + i * 0.004, 0, 1.5 - i * 0.36));
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    flat(rangoli, paint(i % 2 ? '#ff7aa8' : '#ffffff'), Math.cos(angle) * 1.82, 0.014, Math.sin(angle) * 1.82, 0.2);
  }
  scene.add(rangoli);

  const lamps = [-1, 1].map(() => {
    const lamp = new THREE.Group();
    part(lamp, tube, clay, [0, 0.11, 0], [0.26, 0.2, 0.26]);
    part(lamp, tube, trim, [0, 0.22, 0], [0.28, 0.05, 0.28]);
    const fire = part(lamp, cone, flame, [0, 0.42, 0], [0.09, 0.3, 0.09]);
    scene.add(lamp);
    return { lamp, fire };
  });

  const plate = new THREE.Group();
  part(plate, tube, trim, [0, 0.05, 0], [0.75, 0.08, 0.75]);
  for (const [x, y, z] of [[-0.34, 0.09, 0.08], [0.34, 0.09, 0.08], [0, 0.09, -0.32], [0, 0.09, 0.4], [0, 0.55, 0]]) {
    const modak = createModak(1.2);
    modak.position.set(x, y, z);
    plate.add(modak);
  }
  scene.add(plate);

  const gate = new THREE.Group();
  flat(gate, paint('#2a9d8f'), 0, 0.02, 0, 0.9);
  flat(gate, paint('#8ecae6'), 0, 0.026, 0, 0.62);
  for (const side of [-1, 1]) {
    part(gate, tube, clay, [side * 0.95, 0.35, 0], [0.11, 0.7, 0.11]);
    part(gate, sphere, marigold[0], [side * 0.95, 0.78, 0], [0.17, 0.15, 0.17]);
  }
  scene.add(gate);

  return {
    gate,
    plate,
    /** Fits the courtyard to the size of the chapter. */
    setSize(halfX: number, halfZ: number) {
      floor.scale.set(halfX * 2 + 0.4, 0.2, halfZ * 2 + 0.4);
      wall.scale.x = ledge.scale.x = halfX * 2 + 0.4;
      wall.position.z = ledge.position.z = -halfZ - 0.2;
      pillars.forEach((pillar, i) => pillar.position.set((i ? 1 : -1) * (halfX - 0.1), 0, -halfZ));
      flowers.forEach((flower, i) => {
        const t = i / (flowers.length - 1);
        flower.position.set((t * 2 - 1) * (halfX - 0.2), 1.55 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.45, -halfZ + 0.02);
      });
      leaves.forEach((hanging, i) => hanging.position.set((i / 8 - 0.5) * 2 * (halfX - 0.6), 1.4, -halfZ + 0.02));
      lamps.forEach(({ lamp }, i) => lamp.position.set((i ? 1 : -1) * (halfX - 0.15), 0, halfZ - 0.15));
      plate.position.set(-2.45, 0, -halfZ + 1.5);
      rangoli.position.z = halfZ * 0.18;
    },
    update(time: number) {
      lamps.forEach(({ fire }, i) => fire.scale.set(0.09, 0.3 + Math.sin(time * 11 + i * 2) * 0.05, 0.09));
    },
  };
}
