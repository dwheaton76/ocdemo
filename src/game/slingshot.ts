import * as THREE from 'three';
import type { GameScene } from './scene';

export interface SlingshotOpts {
  canvas: HTMLCanvasElement;
  scene: GameScene;
  anchor: { x: number; y: number };
  maxPull: number;
  getActiveBody: () => { body: import('@dimforge/rapier3d-compat').default.RigidBody; applyBoost: (power: number) => void } | null;
  onLaunch: (power: number) => void;
  canAim: () => boolean;
}

export function attachSlingshot(opts: SlingshotOpts) {
  const { canvas, scene, anchor, maxPull, getActiveBody, onLaunch, canAim } = opts;
  let dragging = false;
  let pointerId: number | null = null;
  let pull = new THREE.Vector2(0, 0);

  const bandMat = new THREE.LineBasicMaterial({ color: 0x5a3a22 });
  const bandGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(anchor.x, anchor.y, 1),
    new THREE.Vector3(anchor.x, anchor.y, 1),
  ]);
  const band = new THREE.Line(bandGeo, bandMat);
  band.visible = false;
  scene.scene.add(band);

  function setBand(endX: number, endY: number, visible: boolean) {
    const pos = band.geometry.attributes.position;
    pos.setXYZ(0, anchor.x - 0.25, anchor.y + 0.2, 1);
    pos.setXYZ(1, endX, endY, 1);
    pos.needsUpdate = true;
    band.visible = visible;
  }

  function pointerToWorld(e: PointerEvent) {
    return scene.screenToWorld(e.clientX, e.clientY);
  }

  function onDown(e: PointerEvent) {
    if (!canAim()) return;
    const active = getActiveBody();
    if (!active) return;
    const w = pointerToWorld(e);
    const dx = w.x - anchor.x;
    const dy = w.y - anchor.y;
    if (Math.sqrt(dx * dx + dy * dy) > 2.2) return;
    dragging = true;
    pointerId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
    onMove(e);
  }

  function onMove(e: PointerEvent) {
    if (!dragging || e.pointerId !== pointerId) return;
    const active = getActiveBody();
    if (!active) return;
    const w = pointerToWorld(e);
    let dx = w.x - anchor.x;
    let dy = w.y - anchor.y;
    // Only allow pulling back/around, but mainly back
    const len = Math.sqrt(dx * dx + dy * dy);
    const clamped = Math.min(len, maxPull);
    if (len > 0.0001) {
      dx = (dx / len) * clamped;
      dy = (dy / len) * clamped;
    }
    pull.set(dx, dy);
    const px = anchor.x + dx;
    const py = anchor.y + dy;
    active.body.setTranslation({ x: px, y: py, z: 0 }, true);
    active.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    active.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    setBand(px, py, true);
    e.preventDefault();
  }

  function onUp(e: PointerEvent) {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    pointerId = null;
    setBand(anchor.x, anchor.y, false);
    const active = getActiveBody();
    if (!active) return;
    const power = pull.length();
    if (power < 0.25) {
      // snap back to anchor
      active.body.setTranslation({ x: anchor.x, y: anchor.y, z: 0 }, true);
      pull.set(0, 0);
      return;
    }
    const strength = 8.5;
    const impulse = { x: -pull.x * strength, y: -pull.y * strength, z: 0 };
    active.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    active.body.applyImpulse(impulse, true);
    active.applyBoost(power);
    pull.set(0, 0);
    onLaunch(power);
    e.preventDefault();
  }

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  return {
    dispose() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      scene.scene.remove(band);
      band.geometry.dispose();
      bandMat.dispose();
    },
  };
}
