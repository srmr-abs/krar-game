// The room: floor, walls, the nine things that get knocked over, and the tub, dinner bowl and bed.
import * as THREE from 'three';
import type { Item, Round } from './rules';

const sphere = new THREE.SphereGeometry(1, 20, 16);
const tube = new THREE.CylinderGeometry(1, 1, 1, 24);
const openTube = new THREE.CylinderGeometry(1, 0.86, 1, 32, 1, true);
const cone = new THREE.CylinderGeometry(0.55, 1, 1, 20, 1, true);
const box = new THREE.BoxGeometry(1, 1, 1);
const torus = new THREE.TorusGeometry(1, 0.22, 12, 36);
const disc = new THREE.CircleGeometry(1, 32);
const halo = new THREE.RingGeometry(0.62, 0.76, 32);
const bowl = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);

const materials = new Map<string, THREE.MeshStandardMaterial>();
function paint(color: string) {
  let material = materials.get(color);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide });
    materials.set(color, material);
  }
  return material;
}

function part(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  color: string | THREE.Material,
  position: [number, number, number],
  scale: [number, number, number],
) {
  const mesh = new THREE.Mesh(geometry, typeof color === 'string' ? paint(color) : color);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function flat(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, y: number, size: number) {
  const mesh = part(parent, geometry, material, [0, y, 0], [size, size, 1]);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

const shadow = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.18, depthWrite: false });
export const addShadow = (parent: THREE.Object3D, size: number) => flat(parent, disc, shadow, 0.03, size);

type Builder = (g: THREE.Group) => string | void; // returns the colour of what spills out

const THINGS: Builder[] = [
  (g) => {
    part(g, sphere, '#4d8df6', [0, 0.3, 0], [0.27, 0.3, 0.27]);
    part(g, tube, '#4d8df6', [0, 0.66, 0], [0.1, 0.24, 0.1]);
    part(g, torus, '#ffd166', [0, 0.78, 0], [0.11, 0.11, 0.11]).rotation.x = Math.PI / 2;
  },
  (g) => {
    part(g, sphere, '#ef476f', [0, 0.28, 0], [0.28, 0.28, 0.28]);
    for (const turn of [0, 1, 2]) part(g, torus, '#ff8fab', [0, 0.28, 0], [0.24, 0.24, 0.24]).rotation.set(turn, turn * 1.3, 0);
  },
  (g) => {
    ['#06d6a0', '#ffd166', '#ef476f', '#118ab2'].forEach((color, i) => {
      part(g, box, color, [0, 0.09 + i * 0.15, 0], [0.6 - i * 0.05, 0.14, 0.42]).rotation.y = i * 0.4;
    });
  },
  (g) => {
    part(g, openTube, '#c8673a', [0, 0.2, 0], [0.26, 0.4, 0.26]);
    for (const [x, y, z] of [[0, 0.62, 0], [-0.15, 0.5, 0.05], [0.16, 0.52, -0.03], [0.03, 0.78, 0.02]]) {
      part(g, sphere, '#43a047', [x, y, z], [0.17, 0.19, 0.17]);
    }
    return '#7a4a2e';
  },
  (g) => {
    part(g, tube, '#f8f9fa', [0, 0.28, 0], [0.18, 0.56, 0.18]);
    part(g, tube, '#f8f9fa', [0, 0.65, 0], [0.09, 0.2, 0.09]);
    part(g, tube, '#3a86ff', [0, 0.78, 0], [0.11, 0.07, 0.11]);
    return '#ffffff';
  },
  (g) => {
    part(g, tube, '#5c4d7d', [0, 0.05, 0], [0.24, 0.1, 0.24]);
    part(g, tube, '#5c4d7d', [0, 0.45, 0], [0.04, 0.75, 0.04]);
    part(g, cone, '#ffe29a', [0, 0.88, 0], [0.33, 0.34, 0.33]);
  },
  (g) => {
    ['#ff595e', '#1982c4', '#8ac926'].forEach((color, i) => {
      part(g, box, color, [0, 0.17 + i * 0.32, 0], [0.32, 0.31, 0.32]).rotation.y = i * 0.5;
    });
  },
  (g) => {
    part(g, openTube, '#9b5de5', [0, 0.25, 0], [0.25, 0.5, 0.25]);
    part(g, torus, '#9b5de5', [0.27, 0.27, 0], [0.13, 0.13, 0.13]);
    return '#8d5524';
  },
  (g) => {
    const glass = new THREE.MeshStandardMaterial({ color: '#a8e6ff', transparent: true, opacity: 0.45, roughness: 0.15 });
    part(g, sphere, glass, [0, 0.36, 0], [0.36, 0.34, 0.36]);
    part(g, sphere, '#ff7b00', [0.04, 0.34, 0], [0.13, 0.08, 0.07]);
    part(g, box, '#ff7b00', [-0.12, 0.34, 0], [0.08, 0.1, 0.02]);
    return '#4cc9f0';
  },
];

export type Spot = 'tub' | 'dinner' | 'bed';

function buildSpot(kind: Spot) {
  const g = new THREE.Group();
  if (kind === 'tub') {
    part(g, openTube, '#f4f7fb', [0, 0.3, 0], [0.95, 0.6, 0.95]);
    part(g, torus, '#ffffff', [0, 0.6, 0], [0.94, 0.94, 0.4]).rotation.x = Math.PI / 2;
    flat(g, disc, paint('#6fd3ff'), 0.42, 0.9);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      const r = 0.45 + (i % 3) * 0.13;
      part(g, sphere, '#ffffff', [Math.cos(a) * r, 0.47, Math.sin(a) * r], [0.1, 0.1, 0.1]);
    }
  } else if (kind === 'dinner') {
    flat(g, disc, paint('#e63946'), 0.05, 1.1);
    part(g, bowl, '#ffd166', [0, 0.36, 0], [0.62, 0.34, 0.62]);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const r = i === 0 ? 0 : 0.18 + (i % 2) * 0.2;
      part(g, sphere, i % 2 ? '#52b788' : '#2d6a4f', [Math.cos(a) * r, 0.34, Math.sin(a) * r], [0.17, 0.16, 0.17]);
    }
  } else {
    part(g, torus, '#7b5ea7', [0, 0.2, 0], [0.82, 0.82, 1]).rotation.x = Math.PI / 2;
    flat(g, disc, paint('#cdb4f6'), 0.14, 0.8);
    part(g, sphere, '#ffffff', [0, 0.24, -0.45], [0.38, 0.13, 0.24]);
  }
  return g;
}

function planks() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d')!;
  for (let row = 0; row < 8; row++) {
    const shade = 228 + ((row * 37) % 27);
    pen.fillStyle = `rgb(${shade},${shade},${shade})`;
    pen.fillRect(0, row * 32, 256, 32);
    pen.fillStyle = 'rgba(0,0,0,0.18)';
    pen.fillRect(0, row * 32, 256, 2);
    pen.fillRect((row * 97) % 256, row * 32, 2, 32);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

export function createRoom(scene: THREE.Scene) {
  const floorMaterial = new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.9 });
  const wallMaterial = new THREE.MeshStandardMaterial({ color: '#f6c6a8', roughness: 1 });
  const windowMaterial = new THREE.MeshBasicMaterial({ color: '#9bdcff' });

  const floor = part(scene, box, floorMaterial, [0, -0.1, 0], [1, 0.2, 1]);
  const back = part(scene, box, wallMaterial, [0, 0.7, 0], [1, 1.4, 0.2]);
  const sides = [-1, 1].map(() => part(scene, box, wallMaterial, [0, 0.35, 0], [0.2, 0.7, 1]));
  const windows = [-1, 1].map((side) => part(scene, box, windowMaterial, [side, 0.85, 0], [1.3, 0.8, 0.05]));
  const rug = new THREE.Group();
  flat(rug, disc, paint('#f4a261'), 0.01, 1.9);
  flat(rug, disc, paint('#ffe8c2'), 0.015, 1.45);
  scene.add(rug);

  const downRing = new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.85 });
  const tidyRing = new THREE.MeshBasicMaterial({ color: '#2ecc71' });

  const things = THINGS.map((build, i) => {
    const group = new THREE.Group();
    const tipper = new THREE.Group();
    group.add(tipper);
    const spills = build(tipper);
    addShadow(group, 0.36);
    const spill = new THREE.Group();
    if (spills) {
      flat(spill, disc, paint(spills), 0.025, 0.5);
      spill.position.x = i % 2 ? -0.45 : 0.45;
    }
    const down = flat(group, halo, downRing, 0.05, 0.85);
    const tidy = flat(group, halo, tidyRing, 0.06, 1);
    group.add(spill);
    scene.add(group);
    return { group, tipper, spill, down, tidy, lean: 0, side: i % 2 ? 1 : -1 };
  });

  const spots = { tub: buildSpot('tub'), dinner: buildSpot('dinner'), bed: buildSpot('bed') };
  for (const spot of Object.values(spots)) scene.add(spot);

  return {
    /** Fits the room to a new round. */
    setUp(round: Round, kind: Spot, look: { wall: string; floor: string; sky: string }) {
      const { halfX, halfZ } = round;
      floor.scale.set(halfX * 2 + 0.4, 0.2, halfZ * 2 + 0.4);
      back.scale.x = halfX * 2 + 0.4;
      back.position.z = -halfZ - 0.2;
      sides.forEach((wall, i) => {
        wall.position.x = (i ? 1 : -1) * (halfX + 0.2);
        wall.scale.z = halfZ * 2 + 0.4;
      });
      windows.forEach((pane, i) => pane.position.set((i ? 1 : -1) * halfX * 0.4, 0.8, -halfZ - 0.08));
      wallMaterial.color.set(look.wall);
      floorMaterial.color.set(look.floor);
      windowMaterial.color.set(look.sky);
      for (const [name, spot] of Object.entries(spots)) {
        spot.visible = name === kind;
        spot.position.set(round.spot.x, 0, round.spot.z);
      }
      for (const thing of things) thing.lean = 0;
    },
    update(items: Item[], dt: number, time: number) {
      items.forEach((item, i) => {
        const thing = things[i];
        thing.group.position.set(item.x, 0, item.z);
        thing.lean += ((item.down ? 1 : 0) - thing.lean) * Math.min(1, dt * 12);
        thing.tipper.rotation.z = thing.lean * thing.side * 1.5;
        thing.tipper.position.y = thing.lean * 0.22;
        thing.spill.visible = item.down;
        thing.spill.scale.setScalar(0.3 + thing.lean * 0.7);
        thing.down.visible = item.down;
        thing.down.scale.setScalar(0.85 + Math.sin(time * 6 + i) * 0.05);
        thing.tidy.visible = item.down && item.tidy > 0;
        thing.tidy.scale.setScalar(Math.max(0.05, item.tidy) * 1.1);
      });
    },
  };
}
