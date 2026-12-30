// What happens in each chapter, with no drawing in it, so it can be tested on its own.
//   1. The modak game: Mooshika fetches the modaks Ganesha tosses.
//   2. Two noisy visitors: Mooshika catches the quarrelling cats.
//   3. Mother to the rescue: Mom Cat frees Child Cat and gets to the gate.
//   4. Modak sharing: give everyone the same number, and leftovers to Ganesha.

export type Point = { x: number; z: number };
export type Move = { x: number; y: number; action: boolean }; // y is "up the screen"

export type Runner = Point & {
  faceX: number;
  faceZ: number;
  moving: boolean;
  dash: number; // seconds of dash left
  cooldown: number; // seconds until the next dash
};

export const MODAKS_TO_CATCH = 5;
export const SPARE_MODAKS = 3;
export const FLIGHT_SECONDS = 1.1;
export const LIFT_SECONDS = 0.8;
export const EAT_SECONDS = 2.2;

export type StoryEvent =
  | 'toss' | 'eat' | 'dash' // chapter 1
  | 'caughtChild' | 'caughtMom' // chapter 2
  | 'freed' | 'drop' | 'munch' | 'squeak' // chapter 3
  | 'done';

type Base = { halfX: number; halfZ: number; time: number; done: boolean };

export type Toss = Base & {
  chapter: 1;
  mouse: Runner;
  modak: Point & { flight: number; active: boolean };
  eaten: number;
  wait: number; // seconds until the next toss
};

export type Cat = Runner & { caught: boolean; think: number; goX: number; goZ: number };

export type Chase = Base & { chapter: 2; mouse: Runner; mom: Cat; child: Cat };

export type Rescue = Base & {
  chapter: 3;
  mom: Runner;
  mouse: Runner;
  basket: Point;
  gate: Point;
  lift: number; // 0 to 1, how far the basket is lifted
  carrying: boolean;
  modak: (Point & { active: boolean; eating: number }) ;
  spare: number; // modaks Mom can still drop
  angle: number; // where Mooshika is on its round
  chasing: boolean;
  caughtTimes: number;
};

export type Sharer = 'mom' | 'child' | 'mouse';
export type Plate = Sharer | 'ganesha';

/** Each round: how many modaks, and who shares them. */
export const SHARING: { total: number; sharers: Sharer[] }[] = [
  { total: 6, sharers: ['mom', 'child'] },
  { total: 10, sharers: ['mom', 'child'] },
  { total: 9, sharers: ['mom', 'child'] },
  { total: 12, sharers: ['mom', 'child', 'mouse'] },
  { total: 14, sharers: ['mom', 'child', 'mouse'] },
];

export type Share = Base & {
  chapter: 4;
  round: number;
  given: Plate[]; // who got each modak so far, in order
  solved: boolean; // this round is right and waiting for the next one
};

export type Verdict = 'right' | 'pile' | 'unequal' | 'more';

export type Chapter = Toss | Chase | Rescue | Share;

export const createShare = (halfX: number, halfZ: number): Share => ({
  chapter: 4, halfX, halfZ, time: 0, done: false, round: 0, given: [], solved: false,
});

export const plateCount = (game: Share, plate: Plate) => game.given.filter((p) => p === plate).length;
export const pileCount = (game: Share) => SHARING[game.round].total - game.given.length;

export function give(game: Share, plate: Plate) {
  const { sharers } = SHARING[game.round];
  if (game.solved || game.done || pileCount(game) === 0) return false;
  if (plate !== 'ganesha' && !sharers.includes(plate)) return false;
  game.given.push(plate);
  return true;
}

export function takeBack(game: Share) {
  if (game.solved || game.done) return false;
  return game.given.pop() !== undefined;
}

/** Is it fair? The big plate must be empty, everyone equal, and Ganesha gets only what cannot be split. */
export function judge(game: Share): Verdict {
  const { total, sharers } = SHARING[game.round];
  if (pileCount(game) > 0) return 'pile';
  const counts = sharers.map((who) => plateCount(game, who));
  if (counts.some((count) => count !== counts[0])) return 'unequal';
  if (counts[0] !== Math.floor(total / sharers.length)) return 'more';
  game.solved = true;
  return 'right';
}

/** Moves on after a right answer. Returns false when that was the last round. */
export function nextRound(game: Share) {
  if (!game.solved) return true;
  if (game.round === SHARING.length - 1) {
    game.done = true;
    return false;
  }
  game.round += 1;
  game.given = [];
  game.solved = false;
  return true;
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

const runner = (x: number, z: number): Runner => ({ x, z, faceX: 0, faceZ: 1, moving: false, dash: 0, cooldown: 0 });

const clampTo = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

// Ganesha sits against the back wall. Nobody walks through the throne.
export const THRONE = { halfWidth: 1.7, depth: 2.1 };

function keepInside(chapter: Base, who: Point) {
  who.x = clampTo(who.x, chapter.halfX - 0.5);
  who.z = clampTo(who.z, chapter.halfZ - 0.5);
  const front = -chapter.halfZ + THRONE.depth;
  if (Math.abs(who.x) < THRONE.halfWidth && who.z < front) {
    // Push out by the shortest way.
    const toSide = THRONE.halfWidth - Math.abs(who.x);
    if (toSide < front - who.z) who.x = (who.x < 0 ? -1 : 1) * THRONE.halfWidth;
    else who.z = front;
  }
}

function walk(chapter: Base, who: Runner, x: number, z: number, speed: number, dt: number) {
  const length = Math.hypot(x, z);
  if (length > 1) {
    x /= length;
    z /= length;
  }
  who.moving = length > 0.05;
  if (who.moving) {
    const whole = Math.hypot(x, z);
    who.faceX = x / whole;
    who.faceZ = z / whole;
  }
  if (who.dash > 0) {
    x = who.faceX * 2.2;
    z = who.faceZ * 2.2;
    who.moving = true;
  }
  who.x += x * speed * dt;
  who.z += z * speed * dt;
  keepInside(chapter, who);
}

function tickDash(who: Runner, dt: number) {
  who.dash = Math.max(0, who.dash - dt);
  who.cooldown = Math.max(0, who.cooldown - dt);
}

function tryDash(who: Runner, move: Move, events: StoryEvent[]) {
  if (move.action && who.cooldown === 0) {
    who.dash = 0.22;
    who.cooldown = 1.1;
    events.push('dash');
  }
}

export function createToss(halfX: number, halfZ: number): Toss {
  return {
    chapter: 1, halfX, halfZ, time: 0, done: false,
    mouse: runner(halfX * 0.4, 0),
    modak: { x: 0, z: 0, flight: 0, active: false },
    eaten: 0,
    wait: 0.8,
  };
}

// Where the five modaks land, as a share of the room. Always the same, so it stays fair.
const LANDINGS: [number, number][] = [[-0.65, 0.1], [0.6, 0.55], [-0.35, 0.72], [0.75, -0.3], [-0.72, -0.45]];

function stepToss(game: Toss, dt: number, move: Move, events: StoryEvent[]) {
  const { mouse, modak } = game;
  tickDash(mouse, dt);
  tryDash(mouse, move, events);
  walk(game, mouse, move.x, -move.y, 4.4, dt);
  if (!modak.active) {
    game.wait -= dt;
    if (game.wait <= 0) {
      const [x, z] = LANDINGS[game.eaten % LANDINGS.length];
      modak.x = x * game.halfX;
      modak.z = z * game.halfZ;
      modak.flight = FLIGHT_SECONDS;
      modak.active = true;
      events.push('toss');
    }
    return;
  }
  modak.flight = Math.max(0, modak.flight - dt);
  if (modak.flight === 0 && distance(mouse, modak) < 0.7) {
    modak.active = false;
    game.wait = 0.7;
    game.eaten += 1;
    events.push('eat');
    if (game.eaten === MODAKS_TO_CATCH) {
      game.done = true;
      events.push('done');
    }
  }
}

const cat = (x: number, z: number): Cat => ({ ...runner(x, z), caught: false, think: 0.8, goX: 0, goZ: 0 });

export function createChase(halfX: number, halfZ: number): Chase {
  return {
    chapter: 2, halfX, halfZ, time: 0, done: false,
    mouse: runner(0, -halfZ + 3),
    mom: cat(-halfX * 0.6, halfZ * 0.5),
    child: cat(halfX * 0.6, halfZ * 0.5),
  };
}

// A cat runs from Mooshika, curving back toward the middle so it does not stick in a corner.
function flee(game: Chase, who: Cat, speed: number, dt: number, random: () => number) {
  who.think -= dt;
  if (who.think <= 0) {
    who.think = 0.3 + random() * 0.35;
    const gap = distance(who, game.mouse);
    let x: number;
    let z: number;
    if (gap < 3.8) {
      x = (who.x - game.mouse.x) / (gap || 1) - (who.x / game.halfX) * 0.75 + (random() - 0.5) * 0.9;
      z = (who.z - game.mouse.z) / (gap || 1) - (who.z / game.halfZ) * 0.75 + (random() - 0.5) * 0.9;
    } else {
      x = random() * 2 - 1;
      z = random() * 2 - 1;
    }
    const length = Math.hypot(x, z) || 1;
    who.goX = x / length;
    who.goZ = z / length;
  }
  walk(game, who, who.goX, who.goZ, speed, dt);
}

function stepChase(game: Chase, dt: number, move: Move, events: StoryEvent[], random: () => number) {
  const { mouse, mom, child } = game;
  tickDash(mouse, dt);
  tryDash(mouse, move, events);
  walk(game, mouse, move.x, -move.y, 4.4, dt);
  for (const [who, speed, event] of [[mom, 4.1, 'caughtMom'], [child, 3.7, 'caughtChild']] as const) {
    if (who.caught) {
      who.moving = false;
      continue;
    }
    flee(game, who, speed, dt, random);
    if (distance(mouse, who) < 0.8) {
      who.caught = true;
      events.push(event);
    }
  }
  if (mom.caught && child.caught) {
    game.done = true;
    events.push('done');
  }
}

export function createRescue(halfX: number, halfZ: number): Rescue {
  const basket = { x: halfX - 1.7, z: -halfZ + 1.9 };
  const gate = { x: -halfX + 1.2, z: halfZ - 1 };
  return {
    chapter: 3, halfX, halfZ, time: 0, done: false,
    mom: runner(gate.x, gate.z),
    mouse: runner(basket.x, basket.z + 1.6),
    basket,
    gate,
    lift: 0,
    carrying: false,
    modak: { x: 0, z: 0, active: false, eating: 0 },
    spare: SPARE_MODAKS,
    angle: Math.PI / 2,
    chasing: false,
    caughtTimes: 0,
  };
}

function stepRescue(game: Rescue, dt: number, move: Move, events: StoryEvent[]) {
  const { mom, mouse, basket, gate, modak } = game;

  // Mom moves. The action key drops a modak to keep Mooshika busy.
  if (move.action && game.spare > 0 && !modak.active) {
    game.spare -= 1;
    Object.assign(modak, { x: mom.x, z: mom.z, active: true, eating: 0 });
    events.push('drop');
  }
  walk(game, mom, move.x, -move.y, game.carrying ? 3.2 : 4.3, dt);

  // Mooshika: go to a dropped modak, else chase Mom, else walk round the basket.
  if (modak.active) {
    const gap = distance(mouse, modak);
    if (gap < 0.45) {
      if (modak.eating === 0) events.push('munch');
      mouse.moving = false;
      modak.eating += dt;
      if (modak.eating >= EAT_SECONDS) modak.active = false;
    } else walk(game, mouse, (modak.x - mouse.x) / gap, (modak.z - mouse.z) / gap, 4.2, dt);
  } else {
    const gap = distance(mouse, mom);
    const notice = game.carrying ? 30 : 2.7; // once the child is free, it never gives up
    if (gap < notice) game.chasing = true;
    else if (gap > notice + 1.6) game.chasing = false;
    if (game.chasing) {
      const speed = Math.max(2.6, (game.carrying ? 3.6 : 3.5) - game.caughtTimes * 0.3);
      walk(game, mouse, (mom.x - mouse.x) / (gap || 1), (mom.z - mouse.z) / (gap || 1), speed, dt);
    } else {
      game.angle += dt * 1.1;
      const x = basket.x + Math.cos(game.angle) * 1.6 - mouse.x;
      const z = basket.z + Math.sin(game.angle) * 1.6 - mouse.z;
      const length = Math.max(0.4, Math.hypot(x, z));
      walk(game, mouse, x / length, z / length, 2.2, dt);
    }
    // Caught: back to the gate, and the child goes back under the basket.
    if (distance(mouse, mom) < 0.7) {
      game.caughtTimes += 1;
      Object.assign(mom, { x: gate.x, z: gate.z });
      Object.assign(mouse, { x: basket.x, z: basket.z + 1.6 });
      game.carrying = false;
      game.chasing = false;
      game.lift = 0;
      game.spare = SPARE_MODAKS;
      events.push('squeak');
      return;
    }
  }

  // Lifting the basket, then taking the child to the gate.
  if (!game.carrying) {
    if (distance(mom, basket) < 1.05) {
      game.lift = Math.min(1, game.lift + dt / LIFT_SECONDS);
      if (game.lift === 1) {
        game.carrying = true;
        events.push('freed');
      }
    } else game.lift = Math.max(0, game.lift - dt);
  } else if (distance(mom, gate) < 1) {
    game.done = true;
    events.push('done');
  }
}

/** Moves the chapter on by dt seconds and adds what happened to `events`. */
export function step(game: Chapter, dt: number, move: Move, events: StoryEvent[], random: () => number = Math.random) {
  if (game.done) return;
  game.time += dt;
  if (game.chapter === 1) stepToss(game, dt, move, events);
  else if (game.chapter === 2) stepChase(game, dt, move, events, random);
  else if (game.chapter === 3) stepRescue(game, dt, move, events);
  // Chapter 4 moves only when a modak is given: see give() and judge().
}
