import './style.css';
import * as THREE from 'three';
import { createScene } from './game/scene';
import { initPhysics, makeBox, makeGround } from './game/physics';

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

  // Temporary test box (removed/replaced in later tasks)
  const body = makeBox(physics.RAPIER, physics.world, { x: 4, y: 6, w: 1, h: 1, density: 1, friction: 0.8, restitution: 0.2 });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshLambertMaterial({ color: 0xff8a3d }),
  );
  gameScene.scene.add(mesh);

  let last = performance.now();
  function loop(now: number) {
    const dt = (now - last) / 1000;
    last = now;
    physics.step(dt);
    const t = body.translation();
    const r = body.rotation();
    mesh.position.set(t.x, t.y, 0);
    mesh.quaternion.set(r.x, r.y, r.z, r.w);
    gameScene.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

void boot();
