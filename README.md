# Mom Cat and Child Cat

A small 3D game about two cats who are always in conflict.

- **Child Cat** knocks things over and dashes away.
- **Mom Cat** tidies up, catches the child and carries them to the bath, dinner or bed.
- A round lasts 45 seconds. Child Cat wins it with 5 or more of the 9 things on the floor. Otherwise Mom Cat wins.
- A match is the best of three rounds: bath time, dinner time and bedtime.

Play against the computer as either cat, or two players on one screen.

## Controls

| | Move | Dash, pounce or wiggle free |
| --- | --- | --- |
| One player | Drag, WASD or arrows | Tap, Space or Enter |
| Two players: Child Cat | Left half of the screen, or WASD | Tap left, or Space |
| Two players: Mom Cat | Right half of the screen, or arrows | Tap right, or Enter |

## Run it

Needs Node 20.19+ (version 20) or 22.12+.

```sh
npm install
npm run dev
```

`npm run build:page` packs the game into one file, `dist-page/index.html`.

## Where things are

- `src/rules.ts`: the rules and speeds. Change these to make either cat stronger.
- `src/ai.ts`: the computer's cat.
- `src/cats.ts`, `src/room.ts`: what you see.
- `src/game.ts`: rounds, menus and what the cats say.
