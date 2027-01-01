import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { createCreature, removeCreature, syncCreatureMesh, applyLaunchBoost, shapeRadius } from './creatures';
import { PICNIC_PANIC } from './levels';
import { makeBox, makeGround, initPhysics } from './physics';
import { calcStars } from './scoring';
import { loadBest, saveBest } from './storage';
import { attachSlingshot } from './slingshot';
import { pickBelt } from './belt';
import type { GameScene } from './scene';
import { COLORS } from './types';
import type { CreatureSpec, LevelDef } from './types';
import type { Creature } from './creatures';

export type GameStatus = 'map' | 'aiming' | 'flying' | 'won' | 'lost';

export interface GameSnapshot {
  status: GameStatus;
  level: LevelDef;
  levelIndex: number;
  creaturesLeft: number;
  grumpiesLeft: number;
  stars: number;
  score: number;
  message: string;
}

export interface GameCallbacks {
  onChange: (snap: GameSnapshot) => void;
}

const SLING = { x: 1.8, y: 1.4 };

export class Game {
  readonly scene: GameScene;
  readonly callbacks: GameCallbacks;
  private R!: typeof RAPIER;
  private world!: RAPIER.World;
  private stepPhysics!: (dt: number) => void;
  private creatures: Creature[] = [];
  private grumpies: Creature[] = [];
  private blocks: { mesh: THREE.Mesh; body: RAPIER.RigidBody }[] = [];
  private crewQueue: CreatureSpec[] = [];
  private active: Creature | null = null;
  private launched: Creature[] = [];
  private status: GameStatus = 'map';
  private levelIndex = 0;
  private used = 0;
  private settledTimer = 0;
  private flyTimer = 0;
  private slingshotDispose: (() => void) | null = null;
  private groundBody: RAPIER.RigidBody | null = null;

  constructor(scene: GameScene, callbacks: GameCallbacks) {
    this.scene = scene;
    this.callbacks = callbacks;
  }

  async init() {
    const p = await initPhysics();
    this.R = p.RAPIER;
    this.world = p.world;
    this.stepPhysics = p.step;
    this.groundBody = makeGround(this.R, this.world);
    this.addScenery();
    this.slingshotDispose = attachSlingshot({
      canvas: this.scene.renderer.domElement,
      scene: this.scene,
      anchor: SLING,
      maxPull: 2.2,
      getActiveBody: () => (this.active && this.status === 'aiming'
        ? { body: this.active.body, applyBoost: (power: number) => applyLaunchBoost(this.active!, power) }
        : null),
      onLaunch: () => this.onLaunched(),
      canAim: () => this.status === 'aiming' && !!this.active,
    }).dispose;
    this.emit();
  }

  private addScenery() {
    // Slingshot posts
    const mat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.6, 0.18), mat);
    left.position.set(SLING.x - 0.2, 0.6, 0.2);
    this.scene.scene.add(left);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.6, 0.18), mat);
    right.position.set(SLING.x + 0.2, 0.6, -0.2);
    this.scene.scene.add(right);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.5), mat);
    base.position.set(SLING.x, 0.1, 0);
    this.scene.scene.add(base);
  }

  getLevels() {
    return PICNIC_PANIC.map((l, i) => ({ ...l, index: i, best: loadBest(l.id) }));
  }

  startLevel(index: number) {
    this.levelIndex = Math.max(0, Math.min(index, PICNIC_PANIC.length - 1));
    this.loadLevel(PICNIC_PANIC[this.levelIndex]);
  }

  restart() {
    this.loadLevel(PICNIC_PANIC[this.levelIndex]);
  }

  nextLevel() {
    if (this.levelIndex < PICNIC_PANIC.length - 1) this.startLevel(this.levelIndex + 1);
    else this.showMap();
  }

  showMap() {
    this.clearWorld();
    this.status = 'map';
    this.emit('Pick a level!');
  }

  private clearWorld() {
    for (const c of this.creatures) removeCreature(this.world, this.scene.scene, c);
    for (const c of this.grumpies) removeCreature(this.world, this.scene.scene, c);
    for (const b of this.blocks) {
      this.scene.scene.remove(b.mesh);
      this.world.removeRigidBody(b.body);
    }
    this.creatures = [];
    this.grumpies = [];
    this.blocks = [];
    this.launched = [];
    this.active = null;
    this.crewQueue = [];
    this.used = 0;
    this.settledTimer = 0;
  }

  private loadLevel(level: LevelDef) {
    this.clearWorld();
    this.status = 'aiming';
    this.used = 0;

    // Blocks
    for (const b of level.blocks) {
      const color = b.kind === 'wood' ? COLORS.wood : b.kind === 'stone' ? COLORS.stone : COLORS.glass;
      const mat = new THREE.MeshLambertMaterial({ color, transparent: b.kind === 'glass', opacity: b.kind === 'glass' ? 0.55 : 1 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, 1), mat);
      mesh.position.set(b.x, b.y, 0);
      if (b.angle) mesh.rotation.z = b.angle;
      this.scene.scene.add(mesh);
      const body = makeBox(this.R, this.world, {
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        angle: b.angle,
        density: b.kind === 'stone' ? 2.2 : b.kind === 'glass' ? 0.6 : 1.0,
        friction: 0.8,
        restitution: b.kind === 'glass' ? 0.1 : 0.2,
        linearDamping: 0.2,
        angularDamping: 0.4,
      });
      this.blocks.push({ mesh, body });
    }

    // Grumpies
    this.grumpies = level.grumpies.map((g, i) => {
      const spec: CreatureSpec = {
        id: `${level.id}-g${i}`,
        shape: g.shape,
        belt: g.belt ?? pickBelt(Math.random),
        color: COLORS.grumpy,
        role: 'grumpy',
      };
      return createCreature({ spec, position: { x: g.x, y: g.y }, RAPIER: this.R, world: this.world, scene: this.scene.scene });
    });

    // Crew queue
    this.crewQueue = level.crew.map((c, i) => ({
      id: `${level.id}-c${i}`,
      shape: c.shape,
      belt: c.belt ?? pickBelt(Math.random),
      color: COLORS[c.shape],
      role: 'crew' as const,
    }));

    this.spawnNextCrew();
    this.emit(`Level: ${level.name}`);
  }

  private spawnNextCrew() {
    this.active = null;
    if (this.crewQueue.length === 0) {
      this.status = 'lost';
      this.emit('Out of crew! Tap retry.');
      return;
    }
    const spec = this.crewQueue.shift()!;
    const creature = createCreature({
      spec,
      position: { x: SLING.x, y: SLING.y },
      RAPIER: this.R,
      world: this.world,
      scene: this.scene.scene,
    });
    // Keep it parked at sling until launch
    creature.body.setGravityScale(0, true);
    creature.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    creature.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.creatures.push(creature);
    this.active = creature;
    this.status = 'aiming';
    this.emit();
  }

  private onLaunched() {
    if (!this.active) return;
    this.used += 1;
    this.active.body.setGravityScale(1, true);
    this.launched.push(this.active);
    this.active = null;
    this.status = 'flying';
    this.settledTimer = 0;
    this.flyTimer = 0;
    this.emit('Wheee!');
  }

  update(dt: number) {
    if (this.status === 'map') return;
    this.stepPhysics(dt);

    // Active creature stays parked by gravityScale=0 while aiming; slingshot moves it during drag.

    for (const c of this.creatures) syncCreatureMesh(c);
    for (const g of this.grumpies) syncCreatureMesh(g);
    for (const b of this.blocks) {
      const t = b.body.translation();
      const r = b.body.rotation();
      b.mesh.position.set(t.x, t.y, 0);
      b.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }

    this.cleanupFallen();

    if (this.status === 'flying') {
      this.flyTimer += dt;
      if (this.isSettled()) {
        this.settledTimer += dt;
      } else {
        this.settledTimer = 0;
      }
      if (this.settledTimer > 1.0 || this.flyTimer > 6) {
        this.checkOutcome();
      }
    }
  }

  private isSettled(): boolean {
    const bodies = [...this.launched, ...this.grumpies, ...this.blocks.map((b) => ({ body: b.body }) as unknown as Creature)];
    for (const item of bodies) {
      const body = (item as Creature).body ?? (item as { body: RAPIER.RigidBody }).body;
      const v = body.linvel();
      const speed = Math.hypot(v.x, v.y, v.z);
      if (speed > 0.25) return false;
    }
    return true;
  }

  private cleanupFallen() {
    const fell = (x: number, y: number) => y < -4 || x < -5 || x > 16;
    const remainingGrumpies: Creature[] = [];
    for (const g of this.grumpies) {
      const t = g.body.translation();
      if (fell(t.x, t.y)) {
        removeCreature(this.world, this.scene.scene, g);
      } else {
        remainingGrumpies.push(g);
      }
    }
    this.grumpies = remainingGrumpies;

    const remainingBlocks: { mesh: THREE.Mesh; body: RAPIER.RigidBody }[] = [];
    for (const b of this.blocks) {
      const t = b.body.translation();
      if (fell(t.x, t.y)) {
        this.scene.scene.remove(b.mesh);
        this.world.removeRigidBody(b.body);
      } else {
        remainingBlocks.push(b);
      }
    }
    this.blocks = remainingBlocks;

    // Clean up launched crew that fell out of the world (keep active aiming creature)
    const remainingCreatures: Creature[] = [];
    for (const c of this.creatures) {
      const t = c.body.translation();
      const isFallenLaunched = fell(t.x, t.y) && c !== this.active;
      if (isFallenLaunched) {
        removeCreature(this.world, this.scene.scene, c);
      } else {
        remainingCreatures.push(c);
      }
    }
    this.creatures = remainingCreatures;
    this.launched = this.launched.filter((c) => this.creatures.includes(c));
  }

  private checkOutcome() {
    if (this.grumpies.length === 0) {
      this.status = 'won';
      const level = PICNIC_PANIC[this.levelIndex];
      const stars = calcStars(this.used, level.par);
      const score = Math.max(100, 1000 + (level.crew.length - this.used) * 250 + stars * 100);
      saveBest(level.id, { stars, score });
      this.emit(`You cleared ${level.name}!`);
      return;
    }
    if (this.crewQueue.length === 0) {
      this.status = 'lost';
      this.emit('So close! Try again.');
      return;
    }
    this.spawnNextCrew();
  }

  getSnapshot(message = ''): GameSnapshot {
    const level = PICNIC_PANIC[this.levelIndex];
    const stars = this.status === 'won' ? calcStars(this.used, level.par) : 0;
    const score = this.status === 'won' ? Math.max(100, 1000 + (level.crew.length - this.used) * 250 + stars * 100) : 0;
    return {
      status: this.status,
      level,
      levelIndex: this.levelIndex,
      creaturesLeft: this.crewQueue.length + (this.active ? 1 : 0),
      grumpiesLeft: this.grumpies.length,
      stars,
      score,
      message,
    };
  }

  private emit(message = '') {
    this.callbacks.onChange(this.getSnapshot(message));
  }

  dispose() {
    this.slingshotDispose?.();
    this.clearWorld();
  }
}
