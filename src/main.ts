import './style.css';
import * as THREE from 'three';
import { createScene } from './game/scene';
import { initPhysics, makeGround } from './game/physics';
import { createCreature, syncCreatureMesh } from './game/creatures';
import type { CreatureSpec } from './game/types';

const canvasEl = document.getElementById('game');
if (!(canvasEl instanceof HTMLCanvasElement)) {
  throw new Error('Missing #game canvas');
}
const canvas = canvasEl;

async function boot() {
  const gameScene = createScene(canvas);
  window.addEventListener('resize', gameScene.resize);

  const physics = await initPhysics();
  makeGround(physics.RAPIER, physics.world);

  const specs: CreatureSpec[] = [
    { id: 'c1', shape: 'circle', belt: 'horizontal', color: 0xffd166, role: 'crew' },
    { id: 'c2', shape: 'square', belt: 'vertical', color: 0x06d6a0, role: 'crew' },
    { id: 'c3', shape: 'triangle', belt: 'horizontal', color: 0x118ab2, role: 'grumpy' },
  ];
  const creatures = specs.map((spec, i) =>
    createCreature({
      spec,
      position: { x: 3 + i * 2, y: 5 + i * 0.5 },
      RAPIER: physics.RAPIER,
      world: physics.world,
      scene: gameScene.scene,
    }),
  );

  let last = performance.now();
  function loop(now: number) {
    const dt = (now - last) / 1000;
    last = now;
    physics.step(dt);
    for (const c of creatures) syncCreatureMesh(c);
    gameScene.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

void boot();
