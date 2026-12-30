import './style.css';
import { startInput } from './engine/input';
import { startLoop } from './engine/loop';
import { createStage } from './engine/stage';
import { createGame } from './game';

// Present only when the game is played as a Claude artifact: keeps your chapter if the page is updated.
type Hot = { snapshot(take: () => unknown): void; ready?(start: (data: unknown) => void): void; data?: unknown };
const hot = (window as { claude?: { hot?: Hot } }).claude?.hot;

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const stage = createStage(canvas);
startInput(canvas);

function start(data?: unknown) {
  const game = createGame(stage, (data as { chapter?: number } | undefined)?.chapter ?? 0);
  hot?.snapshot(() => ({ chapter: game.chapter() }));
  startLoop(stage, game.update);
}

if (hot?.ready) hot.ready(start);
else start(hot?.data);
