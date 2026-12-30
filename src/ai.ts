// The computer's cat, when only one person is playing.
import { distance, knockedCount, KITTEN_NEEDS, type Move, type Point, type Round } from './rules';

export type Brain = {
  think: number; // seconds until it changes its mind
  tap: number; // seconds until the next wiggle
  move: { x: number; y: number };
  pounceNext: boolean;
};

export const createBrain = (): Brain => ({ think: 0.6, tap: 0.3, move: { x: 0, y: 0 }, pounceNext: false });

function head(brain: Brain, from: Point, to: Point, force = 1) {
  const x = to.x - from.x;
  const z = to.z - from.z;
  const length = Math.hypot(x, z) || 1;
  brain.move.x = (x / length) * force;
  brain.move.y = (-z / length) * force;
}

function nearest<T extends Point>(from: Point, list: T[], score = (item: T) => distance(from, item)) {
  let best: T | undefined;
  for (const item of list) if (!best || score(item) < score(best)) best = item;
  return best;
}

export function momBrain(brain: Brain, round: Round, dt: number, skill: number, random = Math.random): Move {
  const { kitten, mom, items, spot, carrying } = round;
  let action = false;
  brain.think -= dt;
  if (brain.think <= 0 || (carrying && brain.think > 0.1)) {
    brain.think = carrying ? 0.1 : 0.22 + random() * 0.2;
    const catchable = !carrying && round.putAway === 0 && kitten.safe === 0;
    const down = nearest(mom, items.filter((item) => item.down));
    const reach = knockedCount(round) >= KITTEN_NEEDS ? 2.2 : 4.5;
    if (carrying) head(brain, mom, spot, skill);
    else if (catchable && (!down || distance(mom, kitten) < reach)) {
      head(brain, mom, kitten, skill);
      const gap = distance(mom, kitten);
      brain.pounceNext = gap > 1 && gap < 2.1 && random() < 0.35;
    } else if (down) {
      if (distance(mom, down) < 0.5) brain.move.x = brain.move.y = 0;
      else head(brain, mom, down, skill);
    } else head(brain, mom, spot, skill * 0.4);
  }
  if (brain.pounceNext) {
    action = true;
    brain.pounceNext = false;
  }
  return { x: brain.move.x, y: brain.move.y, action };
}

export function kittenBrain(brain: Brain, round: Round, dt: number, skill: number, random = Math.random): Move {
  const { kitten, mom, items, carrying } = round;
  let action = false;
  if (carrying) {
    brain.tap -= dt;
    if (brain.tap <= 0) {
      brain.tap = (0.2 + random() * 0.16) / skill;
      action = true;
    }
    return { x: 0, y: 0, action };
  }
  brain.think -= dt;
  if (brain.think <= 0) {
    brain.think = 0.18 + random() * 0.2;
    const gap = distance(kitten, mom);
    if (gap < 2.3 && mom.stun === 0 && kitten.safe < 0.3) {
      // Run from Mom, and curve back toward the middle instead of sticking in a corner.
      const away = {
        x: kitten.x + (kitten.x - mom.x) * 2 - kitten.x * 0.7,
        z: kitten.z + (kitten.z - mom.z) * 2 - kitten.z * 0.7,
      };
      head(brain, kitten, away, skill);
      if (gap < 1.4 && kitten.cooldown === 0 && random() < 0.6) action = true;
    } else {
      const standing = items.filter((item) => !item.down && item.safe === 0);
      const target = nearest(kitten, standing, (item) => distance(kitten, item) - distance(mom, item) * 0.5);
      if (target) head(brain, kitten, target, skill);
      else brain.move.x = brain.move.y = 0;
    }
  }
  return { x: brain.move.x, y: brain.move.y, action };
}
