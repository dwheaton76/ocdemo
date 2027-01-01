import './style.css';
import { createScene } from './game/scene';
import { Game } from './game/game';
import { createUI } from './game/ui';
import type { GameSnapshot } from './game/game';

const canvasEl = document.getElementById('game');
if (!(canvasEl instanceof HTMLCanvasElement)) {
  throw new Error('Missing #game canvas');
}
const canvas = canvasEl;
const uiRootEl = document.getElementById('ui');
if (!(uiRootEl instanceof HTMLDivElement)) {
  throw new Error('Missing #ui root');
}
const uiRoot = uiRootEl;

async function boot() {
  const scene = createScene(canvas);
  window.addEventListener('resize', scene.resize);
  window.addEventListener('orientationchange', () => setTimeout(scene.resize, 50));

  const game = new Game(scene, {
    onChange: (snap: GameSnapshot) => ui.update(snap),
  });
  const ui = createUI(uiRoot, game);

  await game.init();
  game.showMap();

  let last = performance.now();
  function loop(now: number) {
    const dt = (now - last) / 1000;
    last = now;
    game.update(dt);
    scene.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

void boot().catch((err) => {
  console.error(err);
  const msg = document.createElement('div');
  msg.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;font:18px/1.4 Trebuchet MS,sans-serif;color:#2b2b2b;background:#9be7ff;';
  msg.textContent = 'Oops! Could not start Belt Creatures. Please refresh.';
  document.body.appendChild(msg);
});
