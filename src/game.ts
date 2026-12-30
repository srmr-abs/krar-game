// Mom Cat and Child Cat. They never agree about anything.
// Child Cat knocks things over and dodges. Mom Cat tidies up, catches the child and carries them off.
import * as THREE from 'three';
import { createBrain, kittenBrain, momBrain } from './ai';
import { createCat } from './cats';
import { input, setPlayers } from './engine/input';
import { beep, meow } from './engine/sound';
import type { Stage } from './engine/stage';
import { addShadow, createRoom, type Spot } from './room';
import {
  createRound, distance, knockedCount, step,
  ITEM_COUNT, KITTEN_NEEDS, WIGGLES_TO_ESCAPE,
  type GameEvent, type Move, type Round,
} from './rules';

export type Mode = 'child' | 'mom' | 'two';
export type Match = { mode: Mode; index: number; wins: { child: number; mom: number } };

const ROUNDS: {
  name: string; spot: Spot; label: string; wall: string; floor: string; sky: string; back: string;
  mom: string; child: string; job: string;
}[] = [
  { name: 'Bath time', spot: 'tub', label: 'Bath', wall: '#ffd6ba', floor: '#d9a066', sky: '#aee2ff', back: '#3b2f4a',
    mom: 'Into the bath!', child: 'No bath!', job: 'into the tub' },
  { name: 'Dinner time', spot: 'dinner', label: 'Greens', wall: '#cdeac0', floor: '#c98b5b', sky: '#ffb86b', back: '#3d2b3d',
    mom: 'Eat your greens!', child: 'I want fish!', job: 'to the dinner bowl' },
  { name: 'Bedtime', spot: 'bed', label: 'Bed', wall: '#9d97c9', floor: '#9a7458', sky: '#22305c', back: '#1b1830',
    mom: 'Time for bed!', child: 'Not sleepy!', job: 'to bed' },
];

const LINES: Partial<Record<GameEvent, { mom?: string[]; child?: string[] }>> = {
  knock: { child: ['Oops!', 'It slipped!', 'Bonk!'], mom: ['Not the vase!', 'Stop that!', 'Again?!'] },
  tidy: { mom: ['Every single day...', 'Tidy at last.', 'Leave it alone!'] },
  catch: { mom: ['Got you!', 'Come here, you.'], child: ['Let me go!', 'Unfair!'] },
  escape: { child: ['Ha ha! Free!', 'Too slow!'], mom: ['Come back here!', 'Oh, you!'] },
  putAway: { mom: ['Stay there.', 'And no splashing.'], child: ['Hmph!', 'I did not agree.'] },
  free: { child: ["I'm out!", 'Back again!'], mom: ['Already?!'] },
};

const CHATTER = {
  mom: ['Behave!', 'Come here!', 'Because I said so.', 'One, two...'],
  child: ['No!', "Can't catch me!", 'You always say that!', 'Why?'],
};

const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

export function createGame({ scene, camera }: Stage, resume?: Match) {
  const room = createRoom(scene);
  const momCat = createCat('mom');
  const childCat = createCat('child');
  const shadows = [new THREE.Group(), new THREE.Group()];
  addShadow(shadows[0], 0.55);
  addShadow(shadows[1], 0.4);
  scene.add(momCat.group, childCat.group, ...shadows);

  const overlay = $('#overlay');
  const hud = $('#hud');
  const panel = $('#panel');
  const hint = $('#hint');
  const banner = $('#banner');
  const bubbles = { mom: $('#say-mom'), child: $('#say-child'), spot: $('#say-spot') };
  const said = { mom: 0, child: 0 };
  const spotOnScreen = new THREE.Vector3();
  const probe = new THREE.Vector3();

  let match: Match = { mode: 'child', index: 0, wins: { child: 0, mom: 0 } };
  let playing = false; // false while a menu is up: the computer plays both cats behind it
  let round: Round;
  let brains = { child: createBrain(), mom: createBrain() };
  let countdown = 0;
  let after = 0; // seconds since the round ended
  let time = 0;
  let chatter = 2;
  let shownResult = false;
  let sound = true;

  const meowFor = (who: 'mom' | 'child') => sound && playing && meow(who === 'mom' ? 380 : 760);
  const tone = (frequency: number, seconds?: number) => sound && playing && beep(frequency, seconds, 0.12);

  function say(who: 'mom' | 'child', text: string) {
    bubbles[who].textContent = text;
    said[who] = 1.6;
  }

  // Keeps the whole room on screen, whatever its shape.
  function frame() {
    const { halfX, halfZ } = round;
    const tilt = THREE.MathUtils.degToRad(56);
    const top = Math.max(0.35, 1 - 240 / innerHeight); // leave room for the score at the top
    const bottom = -Math.max(0.6, 1 - 100 / innerHeight); // and for the help line at the bottom
    let near = 4;
    let far = 80;
    for (let i = 0; i < 20; i++) {
      const away = (near + far) / 2;
      camera.position.set(0, Math.sin(tilt) * away, Math.cos(tilt) * away + 0.2);
      camera.lookAt(0, 0, 0.2);
      camera.updateMatrixWorld();
      let fits = true;
      for (const x of [-halfX - 0.3, halfX + 0.3]) {
        for (const [y, z] of [[0, halfZ + 0.3], [1.4, -halfZ - 0.3]]) {
          probe.set(x, y, z).project(camera);
          if (Math.abs(probe.x) > 0.98 || probe.y > top || probe.y < bottom) fits = false;
        }
      }
      if (fits) far = away;
      else near = away;
    }
  }
  addEventListener('resize', frame);

  function newRound() {
    const tall = innerHeight > innerWidth;
    round = createRound(tall ? 4.4 : 7, tall ? 6.4 : 4.6);
    const look = ROUNDS[match.index];
    room.setUp(round, look.spot, look);
    scene.background = new THREE.Color(look.back);
    bubbles.spot.textContent = look.label;
    brains = { child: createBrain(), mom: createBrain() };
    after = 0;
    shownResult = false;
    said.mom = said.child = 0;
    frame();
  }

  function startRound() {
    playing = true;
    newRound();
    setPlayers(match.mode === 'two' ? 2 : 1);
    overlay.hidden = true;
    hud.hidden = false;
    (document.activeElement as HTMLElement | null)?.blur();
    countdown = 2.6;
    const look = ROUNDS[match.index];
    $('#round').textContent = `Round ${match.index + 1}: ${look.name}`;
    $('#score').textContent = `Child Cat ${match.wins.child}  ·  Mom Cat ${match.wins.mom}`;
    banner.textContent = `${look.name}!`;
    banner.hidden = false;
    hint.textContent = {
      child: 'You are Child Cat. Drag, WASD or arrows to move. Tap or Space to dash.',
      mom: `You are Mom Cat. Drag, WASD or arrows to move. Tap or Space to pounce. Carry Child Cat ${look.job}.`,
      two: 'Child Cat: left side, or WASD and Space. Mom Cat: right side, or arrows and Enter.',
    }[match.mode];
    say('mom', look.mom);
    say('child', look.child);
    meowFor('mom');
  }

  function startMatch(mode: Mode) {
    match = { mode, index: 0, wins: { child: 0, mom: 0 } };
    startRound();
  }

  function button(label: string, action: () => void) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', action);
    return element;
  }

  function show(title: string, text: string, buttons: HTMLButtonElement[], focus = false) {
    $('#title').textContent = title;
    $('#text').textContent = text;
    panel.replaceChildren(...buttons);
    overlay.hidden = false;
    // Wait a moment, so a player who is still tapping Space does not skip the result.
    if (focus) setTimeout(() => buttons[0].focus(), 900);
  }

  function menu() {
    playing = false;
    match = { mode: 'child', index: 0, wins: { child: 0, mom: 0 } };
    hud.hidden = true;
    banner.hidden = true;
    hint.textContent = '';
    newRound();
    countdown = 0;
    show('Mom Cat and Child Cat', `They never agree about anything. Child Cat wins a round with ${KITTEN_NEEDS} or more things on the floor. Mom Cat wins with fewer.`, [
      button('Play as Child Cat', () => startMatch('child')),
      button('Play as Mom Cat', () => startMatch('mom')),
      button('Two players', () => startMatch('two')),
    ]);
  }

  function result() {
    const winner = round.over === 'kitten' ? 'child' : 'mom';
    match.wins[winner] += 1;
    const champion = match.wins.child === 2 ? 'Child Cat' : match.wins.mom === 2 ? 'Mom Cat' : null;
    const down = knockedCount(round);
    const text = `${down} of ${ITEM_COUNT} things on the floor. Child Cat ${match.wins.child}, Mom Cat ${match.wins.mom}.`;
    setPlayers(1);
    hint.textContent = '';
    if (champion) {
      show(`${champion} wins the day!`, `${text} Tomorrow they will argue again.`, [
        button('Play again', () => startMatch(match.mode)),
        button('Menu', menu),
      ], true);
    } else {
      match.index += 1;
      show(`${winner === 'child' ? 'Child Cat' : 'Mom Cat'} wins the round`, text, [
        button(`Next: ${ROUNDS[match.index].name}`, startRound),
        button('Menu', menu),
      ], true);
    }
  }

  const soundButton = $<HTMLButtonElement>('#sound');
  soundButton.addEventListener('click', () => {
    sound = !sound;
    soundButton.textContent = sound ? 'Sound on' : 'Sound off';
    soundButton.blur();
  });
  $('#quit').addEventListener('click', menu);

  function react(events: GameEvent[]) {
    for (const event of events) {
      const lines = LINES[event];
      const often = event === 'knock' || event === 'tidy' ? 0.3 : 1;
      if (lines && Math.random() < often) {
        if (lines.mom && (said.mom < 0.6 || often === 1)) say('mom', pick(lines.mom));
        if (lines.child && (said.child < 0.6 || often === 1)) say('child', pick(lines.child));
      }
      if (event === 'knock') tone(170, 0.15);
      else if (event === 'tidy') tone(880, 0.08);
      else if (event === 'catch') meowFor('child');
      else if (event === 'escape') meowFor('mom');
      else if (event === 'putAway') tone(330, 0.4);
      else if (event === 'wiggle') tone(520, 0.05);
      else if (event === 'dash' || event === 'pounce') tone(620, 0.07);
    }
  }

  function moves(dt: number): [Move, Move] {
    const human = (player: number): Move => ({ ...input.move(player), action: input.action(player) });
    const childHuman = playing && match.mode !== 'mom';
    const momHuman = playing && match.mode !== 'child';
    const child = childHuman ? human(0) : kittenBrain(brains.child, round, dt, 0.96);
    const mom = momHuman ? human(match.mode === 'two' ? 1 : 0) : momBrain(brains.mom, round, dt, 0.95);
    return [child, mom];
  }

  function place(dt: number) {
    const { kitten, mom, carrying, putAway, spot } = round;
    const cross = distance(kitten, mom) < 3 || carrying;
    const turn = (group: THREE.Group, x: number, z: number) => {
      const target = Math.atan2(x, z);
      const delta = Math.atan2(Math.sin(target - group.rotation.y), Math.cos(target - group.rotation.y));
      group.rotation.y += delta * Math.min(1, dt * 14);
    };

    momCat.group.position.set(mom.x, 0, mom.z);
    turn(momCat.group, mom.faceX, mom.faceZ);
    momCat.animate(dt, time, mom.moving, cross);
    momCat.stars.visible = mom.stun > 0;

    childCat.group.position.set(kitten.x, carrying ? 0.55 : putAway > 0 ? 0.2 : 0, kitten.z);
    if (putAway > 0) turn(childCat.group, -spot.x, 1); // glare at Mom from the tub
    else turn(childCat.group, kitten.faceX, kitten.faceZ);
    childCat.animate(dt, time, kitten.moving || carrying, cross || putAway > 0);
    childCat.model.rotation.z = carrying ? Math.sin(time * 28) * (0.12 + round.wiggles * 0.08) : 0;
    childCat.stars.visible = false;

    shadows[0].position.set(mom.x, 0, mom.z);
    shadows[1].position.set(kitten.x, 0, kitten.z);
    shadows[1].visible = !carrying && putAway === 0;
  }

  function pin(element: HTMLElement, x: number, y: number, z: number, visible: boolean) {
    element.hidden = !visible;
    if (!visible) return;
    spotOnScreen.set(x, y, z).project(camera);
    const half = element.offsetWidth / 2 + 6;
    element.style.left = `${Math.max(half, Math.min(innerWidth - half, ((spotOnScreen.x + 1) / 2) * innerWidth))}px`;
    element.style.top = `${((1 - spotOnScreen.y) / 2) * innerHeight}px`;
  }

  function showHud() {
    const down = knockedCount(round);
    $('#time').textContent = `0:${String(Math.ceil(round.time)).padStart(2, '0')}`;
    $('#mess-fill').style.width = `${(down / ITEM_COUNT) * 100}%`;
    $('#mess-text').textContent = `On the floor: ${down} of ${ITEM_COUNT}`;
    $('#mess').classList.toggle('winning', down >= KITTEN_NEEDS);
  }

  if (resume && resume.wins.child < 2 && resume.wins.mom < 2) {
    match = resume;
    startRound();
  } else menu();

  const update = function (dt: number) {
    time += dt;
    said.mom = Math.max(0, said.mom - dt);
    said.child = Math.max(0, said.child - dt);

    if (countdown > 0) {
      countdown = Math.max(0, countdown - dt);
      if (countdown < 0.8) banner.textContent = 'Go!';
      if (countdown === 0) banner.hidden = true;
    } else if (!round.over) {
      const events: GameEvent[] = [];
      const [child, mom] = moves(dt);
      step(round, dt, child, mom, events);
      react(events);
      chatter -= dt;
      if (chatter <= 0) {
        chatter = 2.5 + Math.random() * 2;
        const who = Math.random() < 0.5 ? 'mom' : 'child';
        if (said[who] === 0) {
          say(who, pick(CHATTER[who]));
          meowFor(who);
        }
      }
      if (playing && round.carrying && match.mode !== 'mom') {
        bubbles.child.textContent = `Wiggle! Tap fast ${'●'.repeat(Math.ceil(round.wiggles))}${'○'.repeat(Math.max(0, WIGGLES_TO_ESCAPE - Math.ceil(round.wiggles)))}`;
        said.child = Math.max(said.child, 0.2);
      }
    } else {
      after += dt;
      if (!playing && after > 1.5) newRound();
      else if (playing && after > 1 && !shownResult) {
        shownResult = true;
        result();
      }
    }

    room.update(round.items, dt, time);
    place(dt);
    showHud();
    const { kitten, mom, spot } = round;
    pin(bubbles.mom, mom.x, 1.9, mom.z, playing && said.mom > 0 && overlay.hidden === true);
    pin(bubbles.child, kitten.x, round.carrying ? 1.5 : 1.15, kitten.z, playing && said.child > 0 && overlay.hidden === true);
    pin(bubbles.spot, spot.x, 0.1, spot.z + 1.2, playing && overlay.hidden === true);
  };

  return { update, match: () => (playing ? match : undefined) };
}
