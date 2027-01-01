import './style.css';
import { createScene } from './game/scene';

const canvasEl = document.getElementById('game');
if (!(canvasEl instanceof HTMLCanvasElement)) {
  throw new Error('Missing #game canvas');
}

const gameScene = createScene(canvasEl);
window.addEventListener('resize', gameScene.resize);

function loop() {
  gameScene.render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
