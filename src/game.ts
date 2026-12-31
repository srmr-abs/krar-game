// The Modak Chase: a four chapter story with Lord Ganesha, Mooshika the rat, Mom Cat and Child Cat.
import * as THREE from 'three';
import { createCat } from './cats';
import { createBasket, createGanesha, createGarland, createModak, createMouse } from './characters';
import { addShadow, createCourtyard } from './courtyard';
import { input, resetInput } from './engine/input';
import { beep, meow } from './engine/sound';
import type { Stage } from './engine/stage';
import { CHAPTERS, ENDING, SUMMARY, TITLE, type Line, type Speaker } from './script';
import {
  createChase, createRescue, createShare, createToss, give, judge, nextRound, pileCount, plateCount, step, takeBack,
  FLIGHT_SECONDS, MODAKS_TO_CATCH, SHARING,
  type Chapter, type Plate, type Point, type Runner, type StoryEvent,
} from './story';

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

type Bubble = 'mom' | 'child' | 'mouse';

const PLATES: Plate[] = ['mom', 'child', 'mouse', 'ganesha'];
const PLATE_NAMES: Record<Plate, string> = { mom: 'Mom Cat', child: 'Child Cat', mouse: 'Mooshika', ganesha: 'Ganesha' };
const PLATE_COLOURS: Record<Plate, string> = { mom: '#8b8fa8', child: '#ff9f43', mouse: '#9a8478', ganesha: '#d62828' };

export function createGame({ scene, camera }: Stage, resume = 0) {
  scene.background = new THREE.Color('#2b1d4a');
  const courtyard = createCourtyard(scene);
  const ganesha = createGanesha();
  const mouse = createMouse();
  const momCat = createCat('mom');
  const childCat = createCat('child');
  const basket = createBasket();
  const tossed = createModak(1.9);
  const dropped = createModak(1.7);
  const garlands = [createGarland(), createGarland()];
  const shadows = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()];
  shadows.forEach((s, i) => addShadow(s, [0.4, 0.55, 0.4, 0.28][i])); // mouse, mom, child, tossed modak
  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.68, 32),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }),
  );
  marker.rotation.x = -Math.PI / 2;
  scene.add(ganesha.group, mouse.group, momCat.group, childCat.group, basket, tossed, dropped, marker, ...garlands, ...shadows);

  const overlay = $('#overlay');
  const panel = $('#panel');
  const hud = $('#hud');
  const talk = $('#talk');
  const next = $<HTMLButtonElement>('#next');
  const act = $<HTMLButtonElement>('#act');
  const banner = $('#banner');
  const bubbles: Record<Bubble, HTMLElement> = { mom: $('#say-mom'), child: $('#say-child'), mouse: $('#say-mouse') };
  const said: Record<Bubble, number> = { mom: 0, child: 0, mouse: 0 };
  const onScreen = new THREE.Vector3();
  const probe = new THREE.Vector3();

  // Chapter 4: the big plate, one plate each, and the modaks that move between them.
  const plateShape = new THREE.CylinderGeometry(1, 0.9, 0.1, 32);
  const makePlate = (colour: string, size: number) => {
    const mesh = new THREE.Mesh(plateShape, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6 }));
    mesh.scale.set(size, 1, size);
    scene.add(mesh);
    return mesh;
  };
  const bigPlate = makePlate('#118ab2', 1.45);
  const plates = Object.fromEntries(PLATES.map((p) => [p, makePlate(PLATE_COLOURS[p], p === 'ganesha' ? 0.85 : 1.4)])) as Record<Plate, THREE.Mesh>;
  const sweets = Array.from({ length: Math.max(...SHARING.map((s) => s.total)) }, () => {
    const sweet = createModak(1.45);
    scene.add(sweet);
    return sweet;
  });
  const labels = Object.fromEntries(PLATES.map((p) => [p, $(`#count-${p}`)])) as Record<Plate, HTMLElement>;
  const shareBar = $('#share');

  let chapter = 0; // 0 to 3
  let game: Chapter;
  let mode: 'title' | 'talk' | 'play' | 'won' = 'title';
  let lines: Line[] = [];
  let line = 0;
  let afterTalk = () => {};
  let lineShownAt = 0;
  let time = 0;
  let wait = 0;
  let chatter = 2;
  let pressed = false; // the on-screen action button
  let sound = true;

  const tone = (frequency: number, seconds = 0.1) => sound && beep(frequency, seconds, 0.12);
  const voice = (pitch: number) => sound && meow(pitch);

  function say(who: Bubble, text: string) {
    bubbles[who].textContent = text;
    said[who] = 1.6;
  }

  // Keeps the whole courtyard, and Ganesha, on screen.
  function frame() {
    const { halfX, halfZ } = game;
    const tilt = THREE.MathUtils.degToRad(48);
    const top = Math.max(0.35, 1 - 190 / innerHeight); // leave room for the chapter name
    // Chapter 4 has a row of buttons down there; on a narrow screen they take several rows.
    const foot = game.chapter !== 4 ? 130 : innerWidth > 700 ? 200 : 340;
    const bottom = -Math.max(0.35, 1 - foot / innerHeight);
    // Chapter 4 only needs the plates and the cats, so the camera comes in closer.
    const sharingNow = game.chapter === 4;
    const wide = sharingNow ? Math.min(halfX, platePlace('child').x + 1.45) : halfX;
    // Mooshika's plate, at the front, only needs to be seen when it is in the round.
    const last: Plate = game.chapter === 4 && SHARING[game.round].sharers.includes('mouse') ? 'mouse' : 'child';
    const deep = sharingNow ? platePlace(last).z + 1.5 : halfZ;
    let near = 4;
    let far = 90;
    for (let i = 0; i < 22; i++) {
      const away = (near + far) / 2;
      camera.position.set(0, Math.sin(tilt) * away, Math.cos(tilt) * away);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      let fits = true;
      for (const [x, y, z] of [
        [-wide - 0.3, 0, deep + 0.3], [wide + 0.3, 0, deep + 0.3],
        [-wide - 0.3, 1.8, -halfZ], [wide + 0.3, 1.8, -halfZ], [0, 4.3, -halfZ + 0.6],
      ]) {
        probe.set(x, y, z).project(camera);
        if (Math.abs(probe.x) > 0.98 || probe.y > top || probe.y < bottom) fits = false;
      }
      if (fits) far = away;
      else near = away;
    }
  }
  addEventListener('resize', frame);

  function load(index: number) {
    chapter = index;
    const tall = innerHeight > innerWidth;
    const [halfX, halfZ] = tall ? [4.4, 6.4] : [7, 4.6];
    game = [createToss, createChase, createRescue, createShare][index](halfX, halfZ);
    courtyard.plate.visible = game.chapter !== 4;
    courtyard.setSize(halfX, halfZ);
    ganesha.group.position.set(0, 0, -halfZ + 1);
    courtyard.gate.visible = game.chapter === 3;
    if (game.chapter === 3) courtyard.gate.position.set(game.gate.x, 0, game.gate.z);
    said.mom = said.child = said.mouse = 0;
    frame();
  }

  function button(label: string, action: () => void) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', action);
    return element;
  }

  function title() {
    mode = 'title';
    load(0);
    hud.hidden = true;
    talk.hidden = true;
    banner.hidden = true;
    $('#title').textContent = TITLE;
    $('#text').textContent = SUMMARY;
    panel.replaceChildren(
      button('Start the story', () => tell(0)),
      ...CHAPTERS.slice(1).map((c, i) => button(`Chapter ${i + 2}: ${c.name}`, () => tell(i + 1))),
    );
    overlay.hidden = false;
  }

  function show() {
    const [who, text] = lines[line];
    $('#who').textContent = who;
    $('#line').textContent = text;
    talk.dataset.who = who satisfies Speaker;
    next.textContent = line === lines.length - 1 ? 'Go' : 'Next';
    lineShownAt = time;
    if (who === 'Mom Cat') voice(380);
    else if (who === 'Child Cat') voice(760);
    else if (who === 'Mooshika') tone(1300, 0.08);
    else if (who === 'Ganesha') tone(440, 0.35);
  }

  function converse(script: Line[], then: () => void) {
    mode = 'talk';
    lines = script;
    line = 0;
    afterTalk = then;
    overlay.hidden = true;
    hud.hidden = true;
    banner.hidden = true;
    talk.hidden = false;
    show();
    next.focus();
  }

  function tell(index: number) {
    load(index);
    converse(CHAPTERS[index].before, play);
  }

  function play() {
    mode = 'play';
    talk.hidden = true;
    hud.hidden = false;
    next.blur();
    resetInput();
    pressed = false;
    const info = CHAPTERS[chapter];
    $('#chapter').textContent = `Chapter ${chapter + 1}: ${info.name}`;
    $('#help').textContent = info.help;
    act.textContent = info.button;
    act.hidden = game.chapter === 4;
    shareBar.hidden = game.chapter !== 4;
    if (game.chapter === 4) startRound();
    banner.textContent = info.name;
    banner.hidden = false;
    wait = 1.2;
  }

  function finish() {
    if (chapter < CHAPTERS.length - 1) {
      tell(chapter + 1);
      return;
    }
    converse(ENDING, () => {
      talk.hidden = true;
      mode = 'title';
      $('#title').textContent = 'The End';
      $('#text').textContent = 'The child is safe, the modaks are shared, and the argument goes on.';
      panel.replaceChildren(button('Play the story again', () => tell(0)), button('Menu', title));
      overlay.hidden = false;
    });
  }

  function startRound() {
    if (game.chapter !== 4) return;
    const { sharers } = SHARING[game.round];
    for (const plate of PLATES) $(`#give-${plate}`).hidden = plate !== 'ganesha' && !sharers.includes(plate);
    $('#check').textContent = 'Check';
    $('#answer').textContent = '';
    frame();
  }

  const sharing = () => (mode === 'play' && wait <= 0 && game.chapter === 4 ? game : null);

  function handOut(plate: Plate) {
    const g = sharing();
    if (g && give(g, plate)) tone(500 + plateCount(g, plate) * 60, 0.08);
  }

  function undo() {
    const g = sharing();
    if (g && takeBack(g)) tone(300, 0.08);
  }

  function checkShares() {
    const g = sharing();
    if (!g) return;
    if (g.solved) {
      if (nextRound(g)) startRound();
      else {
        mode = 'won';
        wait = 1.4;
        banner.textContent = 'All shared!';
        banner.hidden = false;
      }
      return;
    }
    const { total, sharers } = SHARING[g.round];
    const verdict = judge(g);
    const answer = $('#answer');
    if (verdict === 'right') {
      const each = Math.floor(total / sharers.length);
      const over = total % sharers.length;
      answer.textContent = `Fair! ${total} ÷ ${sharers.length} = ${each} each` + (over ? `, ${over} left for Ganesha.` : '.');
      $('#check').textContent = g.round === SHARING.length - 1 ? 'Finish' : 'Next round';
      tone(660, 0.4);
      say('mom', 'Fine. It is fair.');
      say('child', 'For once!');
    } else if (verdict === 'pile') {
      answer.textContent = 'Some modaks are still on the big plate.';
      say('child', 'Hurry up!');
    } else if (verdict === 'unequal') {
      answer.textContent = 'The plates are not equal yet.';
      const least = sharers.reduce((a, b) => (plateCount(g, b) < plateCount(g, a) ? b : a));
      say(least, 'Not fair!');
      voice(least === 'child' ? 760 : 380);
    } else {
      answer.textContent = 'Everyone can still have one more.';
      say('mouse', 'Squeak! Too many for Ganesha.');
    }
  }

  for (const plate of PLATES) $(`#give-${plate}`).addEventListener('click', () => handOut(plate));
  $('#back').addEventListener('click', undo);
  $('#check').addEventListener('click', checkShares);
  // After a mouse or touch press, let go of the button so Enter means "check" again.
  shareBar.addEventListener('click', (event) => {
    if (event.detail > 0) (event.target as HTMLElement).blur();
  });
  addEventListener('keydown', (event) => {
    if (event.repeat || !sharing()) return;
    const plate = { Digit1: 'mom', Digit2: 'child', Digit3: 'mouse', Digit4: 'ganesha' }[event.code] as Plate | undefined;
    if (plate) handOut(plate);
    else if (event.code === 'Backspace') undo();
    else if (event.code === 'Enter' && !(event.target instanceof HTMLButtonElement)) checkShares();
  });

  next.addEventListener('click', () => {
    if (time - lineShownAt < 0.35) return; // a player still tapping from the chase should not skip the words
    line += 1;
    if (line < lines.length) show();
    else afterTalk();
  });
  $('#skip').addEventListener('click', () => afterTalk());
  act.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    pressed = true;
  });
  act.addEventListener('click', (event) => {
    if (event.detail === 0) pressed = true; // pressed from the keyboard
  });
  const soundButton = $<HTMLButtonElement>('#sound');
  soundButton.addEventListener('click', () => {
    sound = !sound;
    soundButton.textContent = sound ? 'Sound on' : 'Sound off';
    soundButton.blur();
  });
  $('#quit').addEventListener('click', title);

  function react(events: StoryEvent[]) {
    for (const event of events) {
      if (event === 'toss') tone(520, 0.2);
      else if (event === 'eat') {
        tone(880, 0.15);
        say('mouse', pick(['Yum!', 'Sweet!', 'One more!']));
      } else if (event === 'dash') tone(620, 0.06);
      else if (event === 'caughtMom') {
        voice(380);
        say('mom', 'Unpaw me!');
      } else if (event === 'caughtChild') {
        voice(760);
        say('child', 'No fair!');
      } else if (event === 'freed') {
        voice(760);
        say('child', 'Mother!');
        say('mom', 'Hold on. Run!');
      } else if (event === 'drop') tone(330, 0.12);
      else if (event === 'munch') say('mouse', pick(['Oh, modak!', 'Munch munch.']));
      else if (event === 'squeak') {
        tone(1400, 0.2);
        say('mouse', 'Back you go!');
        say('mom', 'Try again.');
      } else if (event === 'done') {
        tone(660, 0.4);
        mode = 'won';
        wait = 1.4;
        banner.textContent = ['Well caught!', 'Both caught!', 'Rescued!', 'All shared!'][chapter];
        banner.hidden = false;
      }
    }
  }

  const squabble: Record<Bubble, string[]> = {
    mom: ['Behave!', 'Come here!', 'This is your fault.'],
    child: ['No!', 'It was you!', "I'm not sharing!"],
    mouse: ['Squeak!', 'Stop that!'],
  };

  function place(who: { group: THREE.Group }, at: Point, face: { x: number; z: number }, dt: number, height = 0) {
    who.group.position.set(at.x, height, at.z);
    const target = Math.atan2(face.x, face.z);
    const delta = Math.atan2(Math.sin(target - who.group.rotation.y), Math.cos(target - who.group.rotation.y));
    who.group.rotation.y += delta * Math.min(1, dt * 14);
  }

  const look = (runner: Runner) => ({ x: runner.faceX, z: runner.faceZ });

  // Puts everyone where the chapter says they are.
  function draw(dt: number) {
    const playing = mode === 'play' || mode === 'won';
    const toViewer = { x: 0, z: 1 };
    const g = game;
    const { halfZ } = g;
    childCat.model.rotation.z = 0;
    basket.visible = g.chapter === 3;
    tossed.visible = shadows[3].visible = false;
    dropped.visible = false;
    for (const garland of garlands) garland.visible = false;
    bigPlate.visible = g.chapter === 4;
    for (const plate of PLATES) plates[plate].visible = false;
    for (const sweet of sweets) if (g.chapter !== 4) sweet.visible = false;

    if (g.chapter === 1) {
      place(mouse, g.mouse, playing ? look(g.mouse) : toViewer, dt);
      momCat.group.visible = childCat.group.visible = false;
      if (g.modak.active) {
        // The modak flies from Ganesha's hand to where it lands.
        const p = 1 - g.modak.flight / FLIGHT_SECONDS;
        const fromZ = -halfZ + 1.6;
        tossed.visible = shadows[3].visible = true;
        tossed.position.set(0.53 + (g.modak.x - 0.53) * p, 1.24 * (1 - p) + Math.sin(Math.PI * p) * 2.4, fromZ + (g.modak.z - fromZ) * p);
        tossed.rotation.y = time * 4;
        shadows[3].position.set(g.modak.x, 0, g.modak.z);
      }
    } else if (g.chapter === 2) {
      momCat.group.visible = childCat.group.visible = true;
      place(mouse, g.mouse, playing ? look(g.mouse) : toViewer, dt);
      [[momCat, g.mom, garlands[0]] as const, [childCat, g.child, garlands[1]] as const].forEach(([model, who, garland]) => {
        const squaring = !playing;
        place(model, who, squaring ? { x: who === g.mom ? 1 : -1, z: 0.4 } : who.caught ? toViewer : look(who), dt);
        model.animate(dt, time, who.moving, true);
        garland.visible = who.caught;
        garland.position.set(who.x, 0, who.z);
      });
    } else if (g.chapter === 4) {
      drawSharing(g, dt);
    } else {
      momCat.group.visible = childCat.group.visible = true;
      place(mouse, g.mouse, playing ? look(g.mouse) : toViewer, dt);
      place(momCat, g.mom, playing ? look(g.mom) : { x: 1, z: 0.3 }, dt);
      momCat.animate(dt, time, g.mom.moving, true);
      if (g.carrying) {
        const held = { x: g.mom.x + g.mom.faceX * 0.55, z: g.mom.z + g.mom.faceZ * 0.55 };
        place(childCat, held, g.done ? toViewer : look(g.mom), dt, 0.5);
        childCat.model.rotation.z = Math.sin(time * 14) * 0.08;
        basket.position.set(g.basket.x + 1, 0.3, g.basket.z);
        basket.rotation.z = 2.1;
      } else {
        place(childCat, g.basket, toViewer, dt);
        basket.position.set(g.basket.x, g.lift * 0.9, g.basket.z);
        basket.rotation.z = g.lift * Math.sin(time * 20) * 0.08;
      }
      childCat.animate(dt, time, g.carrying, true);
      if (g.modak.active) {
        dropped.visible = true;
        dropped.position.set(g.modak.x, 0, g.modak.z);
        dropped.scale.setScalar(1.7 * (1 - Math.min(0.8, g.modak.eating * 0.4)));
      }
    }
    mouse.animate(dt, time, g.chapter !== 4 && g.mouse.moving);
    ganesha.animate(time, mode === 'won' || (mode === 'talk' && lines === ENDING));

    marker.visible = mode === 'play' && g.chapter !== 4;
    if (g.chapter !== 4) {
      const you = g.chapter === 3 ? g.mom : g.mouse;
      marker.position.set(you.x, 0.045, you.z);
      marker.scale.setScalar(1 + Math.sin(time * 5) * 0.05);
    }
    shadows[0].position.set(mouse.group.position.x, 0, mouse.group.position.z);
    shadows[1].visible = shadows[2].visible = g.chapter !== 1;
    shadows[1].position.set(momCat.group.position.x, 0, momCat.group.position.z);
    shadows[2].position.set(childCat.group.position.x, 0, childCat.group.position.z);
  }

  // Where each plate sits. On a narrow screen they are drawn closer together, so they look bigger.
  function platePlace(plate: Plate): Point {
    const { halfX, halfZ } = game;
    const narrow = halfZ > halfX;
    if (plate === 'ganesha') return { x: 0, z: -halfZ + 2.8 };
    if (plate === 'mouse') return { x: 0, z: narrow ? 4.8 : 3.35 };
    const side = narrow ? 1.55 : 3.45;
    return { x: plate === 'mom' ? -side : side, z: narrow ? 2.1 : 1.3 };
  }

  const big = (): Point => ({ x: 0, z: game.halfZ > game.halfX ? -1 : 0.5 });

  // The n-th modak on a plate: one in the middle, six around it, then a second layer.
  function onPlate(at: Point, n: number) {
    const layer = Math.floor(n / 7);
    const spot = n % 7;
    const angle = (spot / 6) * Math.PI * 2;
    const r = spot === 0 ? 0 : 0.95;
    return [at.x + Math.cos(angle) * r, 0.1 + layer * 0.65, at.z + Math.sin(angle) * r] as const;
  }

  function drawSharing(g: Extract<Chapter, { chapter: 4 }>, dt: number) {
    const { total, sharers } = SHARING[g.round];
    const middle = big();
    bigPlate.position.set(middle.x, 0.05, middle.z);
    for (const plate of PLATES) {
      const at = platePlace(plate);
      plates[plate].visible = plate === 'ganesha' || sharers.includes(plate);
      plates[plate].position.set(at.x, 0.05, at.z);
    }
    momCat.group.visible = childCat.group.visible = true;
    const narrow = g.halfZ > g.halfX;
    const behind = (plate: Plate) => {
      const at = platePlace(plate);
      return { x: narrow ? Math.sign(at.x) * 2.35 : at.x, z: at.z - (narrow ? 2 : 1.85) };
    };
    place(momCat, behind('mom'), { x: 0.3, z: 1 }, dt);
    place(childCat, behind('child'), { x: -0.3, z: 1 }, dt);
    const third = platePlace('mouse');
    const waiting = { x: -2.2, z: middle.z - (narrow ? 1.6 : 1.2) };
    place(mouse, sharers.includes('mouse') ? { x: third.x - 2, z: third.z } : waiting, { x: 0.5, z: 1 }, dt);
    momCat.animate(dt, time, false, !g.solved);
    childCat.animate(dt, time, false, !g.solved);

    // Modaks glide from plate to plate, hopping as they go.
    const count: Record<string, number> = {};
    let onPile = 0;
    sweets.forEach((sweet, i) => {
      sweet.visible = i < total;
      if (i >= total) return;
      const plate = g.given[i];
      const n = plate ? (count[plate] = (count[plate] ?? -1) + 1) : onPile++;
      // Ganesha's plate is small, so leftovers sit side by side.
      const [x, y, z] =
        plate === 'ganesha'
          ? [platePlace(plate).x + (n % 2 ? 0.42 : -0.42), 0.1 + Math.floor(n / 2) * 0.65, platePlace(plate).z]
          : onPlate(plate ? platePlace(plate) : middle, n);
      const ease = Math.min(1, dt * 9);
      const nx = sweet.position.x + (x - sweet.position.x) * ease;
      const nz = sweet.position.z + (z - sweet.position.z) * ease;
      sweet.position.set(nx, y + Math.min(1.2, Math.hypot(x - nx, z - nz) * 0.45), nz);
    });
  }

  function pin(element: HTMLElement, at: Point, height: number, visible: boolean) {
    element.hidden = !visible;
    if (!visible) return;
    onScreen.set(at.x, height, at.z).project(camera);
    const half = element.offsetWidth / 2 + 6;
    element.style.left = `${Math.max(half, Math.min(innerWidth - half, ((onScreen.x + 1) / 2) * innerWidth))}px`;
    element.style.top = `${((1 - onScreen.y) / 2) * innerHeight}px`;
  }

  function goal() {
    const g = game;
    if (g.chapter === 4) {
      const { total, sharers } = SHARING[g.round];
      const who = sharers.length === 2 ? 'the two cats' : 'the two cats and Mooshika';
      return `Round ${g.round + 1} of ${SHARING.length}: share ${total} modaks between ${who}`;
    }
    if (g.chapter === 1) return `Modaks: ${g.eaten} of ${MODAKS_TO_CATCH}`;
    if (g.chapter === 2) return `Cats caught: ${Number(g.mom.caught) + Number(g.child.caught)} of 2`;
    const task = g.carrying ? 'Reach the gate!' : g.lift > 0 ? `Lifting ${Math.round(g.lift * 100)}%` : 'Lift the basket';
    return `${task}  ·  Modaks left: ${g.spare}`;
  }

  if (resume > 0 && resume < CHAPTERS.length) tell(resume);
  else title();

  const update = function (dt: number) {
    time += dt;
    said.mom = Math.max(0, said.mom - dt);
    said.child = Math.max(0, said.child - dt);
    said.mouse = Math.max(0, said.mouse - dt);

    if (mode === 'play') {
      if (wait > 0) {
        wait -= dt;
        if (wait <= 0) banner.hidden = true;
      } else {
        const events: StoryEvent[] = [];
        step(game, dt, { x: input.x, y: input.y, action: input.action || pressed }, events);
        pressed = false;
        react(events);
        chatter -= dt;
        if (chatter <= 0 && game.chapter !== 1 && !(game.chapter === 4 && game.solved)) {
          chatter = 2.2 + Math.random() * 2;
          const who = pick(['mom', 'child', 'mouse']) as Bubble;
          if (said[who] === 0) say(who, pick(squabble[who]));
        }
      }
    } else if (mode === 'won') {
      wait -= dt;
      if (wait <= 0) finish();
    }

    draw(dt);
    courtyard.update(time);
    if (mode === 'play' || mode === 'won') $('#goal').textContent = goal();

    const talking = mode === 'play' || mode === 'won';
    pin(bubbles.mouse, mouse.group.position, 1.2, talking && said.mouse > 0);
    for (const plate of PLATES) {
      const shown = talking && game.chapter === 4 && plates[plate].visible;
      if (shown && game.chapter === 4) labels[plate].textContent = `${PLATE_NAMES[plate]}: ${plateCount(game, plate)}`;
      const at = platePlace(plate);
      pin(labels[plate], { x: at.x, z: at.z + 1.3 }, 0.1, shown);
    }
    if (talking && game.chapter === 4) {
      const left = pileCount(game);
      $('#back').toggleAttribute('disabled', game.given.length === 0 || game.solved);
      for (const plate of PLATES) $(`#give-${plate}`).toggleAttribute('disabled', left === 0 || game.solved);
    }
    pin(bubbles.mom, momCat.group.position, 1.9, talking && game.chapter !== 1 && said.mom > 0);
    pin(bubbles.child, childCat.group.position, game.chapter === 3 && !game.carrying ? 1.5 : 1.3, talking && game.chapter !== 1 && said.child > 0);
  };

  // Used to carry the chapter over when the page is updated.
  return { update, chapter: () => (mode === 'title' ? 0 : chapter) };
}
