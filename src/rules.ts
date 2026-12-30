// The rules of the game, with no drawing in them, so they can be tested on their own.
// The kitten knocks things over. Mom tidies them, catches the kitten and carries it off.
// When time runs out, the kitten wins if KITTEN_NEEDS things or more are on the floor.

export const ROUND_SECONDS = 45;
export const ITEM_COUNT = 9;
export const KITTEN_NEEDS = 5;
export const WIGGLES_TO_ESCAPE = 5;

const KITTEN_SPEED = 4.6;
const MOM_SPEED = 4.5;
const CARRY_SPEED = 3.6;
const KNOCK_REACH = 0.75;
const TIDY_REACH = 0.9;
const TIDY_SECONDS = 0.35;
const CATCH_REACH = 0.8;
const SPOT_REACH = 1.25;
const PUT_AWAY_SECONDS = 5;
const KNOCK_PAUSE = 0.8; // the kitten needs a breath between two knocks
const TIDY_SAFE = 2.5; // a tidied thing stays up for a while

export type Point = { x: number; z: number };
export type Move = { x: number; y: number; action: boolean }; // y is "up the screen"

export type Item = Point & { down: boolean; tidy: number; safe: number };

export type Cat = Point & {
  faceX: number;
  faceZ: number;
  moving: boolean;
  dash: number; // seconds of dash left
  cooldown: number; // seconds until the next dash
  stun: number; // cannot move
  pause: number; // cannot knock anything over (kitten only)
  safe: number; // cannot be caught (kitten only)
};

export type GameEvent = 'knock' | 'tidy' | 'catch' | 'wiggle' | 'escape' | 'putAway' | 'free' | 'dash' | 'pounce';

export type Round = {
  halfX: number;
  halfZ: number;
  spot: Point; // tub, dinner bowl or bed
  items: Item[];
  kitten: Cat;
  mom: Cat;
  carrying: boolean;
  wiggles: number;
  putAway: number; // seconds the kitten still has to stay in the spot
  time: number;
  over: false | 'kitten' | 'mom';
};

// Where the things stand, as a share of the room's half width and half depth.
const LAYOUT: [number, number][] = [
  [-0.82, -0.72], [-0.28, -0.8], [0.3, -0.62],
  [-0.62, -0.1], [0.04, 0.02], [0.72, 0.02],
  [-0.78, 0.68], [-0.06, 0.72], [0.66, 0.7],
];

const makeCat = (x: number, z: number): Cat => ({
  x, z, faceX: 0, faceZ: 1, moving: false, dash: 0, cooldown: 0, stun: 0, pause: 0, safe: 0,
});

export function createRound(halfX: number, halfZ: number): Round {
  return {
    halfX,
    halfZ,
    spot: { x: halfX - 1.3, z: -halfZ + 1.2 },
    items: LAYOUT.map(([x, z]) => ({ x: x * halfX, z: z * halfZ, down: false, tidy: 0, safe: 0 })),
    kitten: makeCat(-halfX * 0.3, halfZ * 0.35),
    mom: makeCat(halfX * 0.35, -halfZ * 0.3),
    carrying: false,
    wiggles: 0,
    putAway: 0,
    time: ROUND_SECONDS,
    over: false,
  };
}

export const knockedCount = (round: Round) => round.items.reduce((n, item) => n + (item.down ? 1 : 0), 0);

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

function walk(round: Round, cat: Cat, move: Move, speed: number, dt: number) {
  let x = move.x;
  let z = -move.y;
  const length = Math.hypot(x, z);
  if (length > 1) {
    x /= length;
    z /= length;
  }
  cat.moving = length > 0.05;
  if (cat.moving) {
    const whole = Math.hypot(x, z);
    cat.faceX = x / whole;
    cat.faceZ = z / whole;
  }
  if (cat.dash > 0) {
    x = cat.faceX * 2.3;
    z = cat.faceZ * 2.3;
    cat.moving = true;
  }
  cat.x = Math.max(-round.halfX + 0.5, Math.min(round.halfX - 0.5, cat.x + x * speed * dt));
  cat.z = Math.max(-round.halfZ + 0.5, Math.min(round.halfZ - 0.5, cat.z + z * speed * dt));
}

const fade = (value: number, dt: number) => Math.max(0, value - dt);

/** Moves the round on by dt seconds and adds what happened to `events`. */
export function step(round: Round, dt: number, kittenMove: Move, momMove: Move, events: GameEvent[]) {
  if (round.over) return;
  const { kitten, mom, items, spot } = round;

  for (const cat of [kitten, mom]) {
    cat.dash = fade(cat.dash, dt);
    cat.cooldown = fade(cat.cooldown, dt);
    cat.stun = fade(cat.stun, dt);
    cat.pause = fade(cat.pause, dt);
    cat.safe = fade(cat.safe, dt);
  }

  // The kitten: put away, being carried, or free.
  if (round.putAway > 0) {
    round.putAway = fade(round.putAway, dt);
    kitten.x = spot.x;
    kitten.z = spot.z;
    kitten.moving = false;
    if (round.putAway === 0) {
      kitten.x = spot.x - 1.1;
      kitten.z = spot.z + 0.9;
      kitten.safe = 1.5;
      events.push('free');
    }
  } else if (round.carrying) {
    if (kittenMove.action) {
      round.wiggles += 1;
      events.push('wiggle');
    }
    round.wiggles = Math.max(0, round.wiggles - 1.2 * dt);
    if (round.wiggles >= WIGGLES_TO_ESCAPE) {
      round.carrying = false;
      round.wiggles = 0;
      mom.stun = 1.1;
      kitten.safe = 1.5;
      kitten.dash = 0.25;
      events.push('escape');
    }
  } else {
    if (kittenMove.action && kitten.cooldown === 0) {
      kitten.dash = 0.22;
      kitten.cooldown = 1.3;
      events.push('dash');
    }
    walk(round, kitten, kittenMove, KITTEN_SPEED, dt);
  }

  // Mom.
  if (mom.stun > 0) {
    mom.moving = false;
  } else {
    if (momMove.action && mom.cooldown === 0 && !round.carrying) {
      mom.dash = 0.22;
      mom.cooldown = 1.6;
      events.push('pounce');
    }
    walk(round, mom, momMove, round.carrying ? CARRY_SPEED : MOM_SPEED, dt);
  }

  const kittenFree = !round.carrying && round.putAway === 0;

  // Catching. A dashing kitten slips through Mom's paws.
  if (kittenFree && mom.stun === 0 && kitten.safe === 0 && kitten.dash === 0 && distance(kitten, mom) < CATCH_REACH) {
    round.carrying = true;
    round.wiggles = 0;
    mom.dash = 0;
    events.push('catch');
  }

  if (round.carrying) {
    kitten.x = Math.max(-round.halfX + 0.5, Math.min(round.halfX - 0.5, mom.x + mom.faceX * 0.55));
    kitten.z = Math.max(-round.halfZ + 0.5, Math.min(round.halfZ - 0.5, mom.z + mom.faceZ * 0.55));
    kitten.faceX = mom.faceX;
    kitten.faceZ = mom.faceZ;
    if (distance(mom, spot) < SPOT_REACH) {
      round.carrying = false;
      round.putAway = PUT_AWAY_SECONDS;
      events.push('putAway');
    }
  }

  // Knocking over and tidying.
  for (const item of items) {
    item.safe = fade(item.safe, dt);
    if (!item.down) {
      if (!round.carrying && round.putAway === 0 && item.safe === 0 && kitten.pause === 0 && distance(item, kitten) < KNOCK_REACH) {
        item.down = true;
        item.tidy = 0;
        kitten.pause = KNOCK_PAUSE;
        events.push('knock');
      }
    } else if (!round.carrying && mom.stun === 0 && distance(item, mom) < TIDY_REACH) {
      item.tidy += dt / TIDY_SECONDS;
      if (item.tidy >= 1) {
        item.down = false;
        item.tidy = 0;
        item.safe = TIDY_SAFE;
        events.push('tidy');
      }
    } else {
      item.tidy = Math.max(0, item.tidy - dt);
    }
  }

  round.time = fade(round.time, dt);
  if (knockedCount(round) === ITEM_COUNT) round.over = 'kitten';
  else if (round.time === 0) round.over = knockedCount(round) >= KITTEN_NEEDS ? 'kitten' : 'mom';
}
