// Boot: wire the canvas, the input and the game loop, then run.
// Screenshot staging: ?shot=play stages a live wave, ?shot=wave5 a later
// wave, ?shot=gameover the final-score screen. Without a shot parameter
// the game opens on its title screen like any player would see it.
import { LumenDriftGame } from './game.js';
import { InputState } from './input.js';

const canvas = document.getElementById('game');
const game = new LumenDriftGame(canvas);
const input = new InputState(canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot === 'play') {
  game.stageForShot(3, 1250, 3);
} else if (shot === 'wave5') {
  game.stageForShot(5, 3420, 2);
  game.combo = 3;
  game.comboTimer = 2;
} else if (shot === 'gameover') {
  game.stageGameOver(4860, 7, 4, 63);
}

canvas.addEventListener('mousedown', () => game.sounds.unlock());
window.addEventListener('keydown', () => game.sounds.unlock(), { once: true });

let lastMs = performance.now();

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
  lastMs = nowMs;
  game.update(dt, input, nowMs);
  game.draw(nowMs);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
