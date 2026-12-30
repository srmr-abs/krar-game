# Mom Cat and Child Cat: The Modak Chase

A small 3D story game about Lord Ganesha, Mooshika the rat, and two cats who never agree.

1. **The modak game:** Ganesha tosses modaks and you fetch them as Mooshika.
2. **Two noisy visitors:** the quarrelling cats arrive, and Mooshika catches them both.
3. **Mother to the rescue:** as Mom Cat, lift the basket off Child Cat and reach the gate. Drop modaks to keep Mooshika busy.
4. **Modak sharing:** five rounds of fair shares. Give every plate the same number, and any that cannot be split to Ganesha.

The cats argue about their shares anyway.

## Controls

Move by dragging, or with WASD or the arrows. Tap, Space, Enter or the round button dashes, and in chapter 3 drops a modak. Chapter 4 uses the buttons, or keys 1 to 4, Backspace and Enter.

## Run it

Needs Node 20.19+ (version 20) or 22.12+.

```sh
npm install
npm run dev
```

`npm run build:page` packs the game into one file, `dist-page/index.html`.

## Where things are

- `src/script.ts`: the words of the story.
- `src/story.ts`: what happens in each chapter, and the speeds.
- `src/characters.ts`, `src/cats.ts`, `src/courtyard.ts`: what you see.
- `src/game.ts`: chapters, talking, controls.
