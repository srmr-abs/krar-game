// Keyboard, touch and mouse for one or two players.
//   input.move(player)    direction from -1 to 1 (right and up are positive)
//   input.action(player)  true for one frame when that player presses the action key or taps
//
// One player: WASD or arrows, Space or Enter, drag and tap anywhere.
// Two players: player 0 has WASD, Space and the left half of the screen.
//              player 1 has the arrows, Enter and the right half.

type Drag = { player: number; startX: number; startY: number; x: number; y: number };

const keys = new Set<string>();
const drags = new Map<number, Drag>();
const taps = [false, false];
let players = 1;

const DRAG_RANGE = 55; // pixels of dragging that count as full speed
const TAP_RANGE = 12; // moving less than this is a tap

const clamp = (value: number) => Math.max(-1, Math.min(1, value));
const held = (code: string) => Number(keys.has(code));

const SETS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], action: ['Space'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], action: ['Enter', 'NumpadEnter'] },
];

export const input = {
  move(player: number) {
    const sets = players === 1 ? SETS : [SETS[player]];
    let x = 0;
    let y = 0;
    for (const set of sets) {
      x += held(set.right[0]) - held(set.left[0]);
      y += held(set.up[0]) - held(set.down[0]);
    }
    for (const drag of drags.values()) {
      if (players === 1 || drag.player === player) {
        x += drag.x;
        y += drag.y;
      }
    }
    return { x: clamp(x), y: clamp(y) };
  },
  action: (player: number) => (players === 1 ? taps[0] || taps[1] : taps[player]),
};

export function setPlayers(count: 1 | 2) {
  players = count;
  keys.clear();
  drags.clear();
  taps.fill(false);
}

export function startInput(canvas: HTMLCanvasElement) {
  addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLButtonElement) return; // let Space and Enter press the button
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) {
      SETS.forEach((set, player) => {
        if (set.action.includes(event.code)) taps[player] = true;
      });
    }
    keys.add(event.code);
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', () => {
    keys.clear(); // keyup never arrives after switching windows
    drags.clear();
  });

  const side = (x: number) => (players === 2 && x > innerWidth / 2 ? 1 : 0);

  canvas.addEventListener('pointerdown', (event) => {
    const player = side(event.clientX);
    if ([...drags.values()].some((drag) => drag.player === player)) {
      taps[player] = true; // a second finger taps while the first one steers
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    drags.set(event.pointerId, { player, startX: event.clientX, startY: event.clientY, x: 0, y: 0 });
  });
  canvas.addEventListener('pointermove', (event) => {
    const drag = drags.get(event.pointerId);
    if (!drag) return;
    drag.x = clamp((event.clientX - drag.startX) / DRAG_RANGE);
    drag.y = clamp((drag.startY - event.clientY) / DRAG_RANGE);
  });
  const release = (event: PointerEvent) => {
    const drag = drags.get(event.pointerId);
    if (!drag) return;
    const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (event.type === 'pointerup' && moved < TAP_RANGE) taps[drag.player] = true;
    drags.delete(event.pointerId);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
}

// The loop calls this after every frame.
export function endInputFrame() {
  taps.fill(false);
}
