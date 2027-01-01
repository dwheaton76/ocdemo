import RAPIER from '@dimforge/rapier3d-compat';

export type Rapier = typeof RAPIER;

export interface PhysicsWorld {
  RAPIER: Rapier;
  world: RAPIER.World;
  step: (dt: number) => void;
}

export async function initPhysics(): Promise<PhysicsWorld> {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  const fixed = 1 / 60;
  let acc = 0;

  function step(dt: number) {
    acc += Math.min(dt, 0.1);
    while (acc >= fixed) {
      world.step();
      acc -= fixed;
    }
  }

  return { RAPIER, world, step };
}

export function makeGround(R: Rapier, world: RAPIER.World) {
  // Main play platform (wide enough for sling + structures, but with edges so things can fall off)
  const bodyDesc = R.RigidBodyDesc.fixed().setTranslation(6.5, -0.25, 0);
  const body = world.createRigidBody(bodyDesc);
  const collider = R.ColliderDesc.cuboid(8.5, 0.25, 4).setFriction(1.0).setRestitution(0.2);
  world.createCollider(collider, body);
  return body;
}

export interface BoxOpts {
  x: number;
  y: number;
  w: number;
  h: number;
  angle?: number;
  density?: number;
  friction?: number;
  restitution?: number;
  linearDamping?: number;
  angularDamping?: number;
  fixed?: boolean;
}

export function makeBox(R: Rapier, world: RAPIER.World, opts: BoxOpts) {
  const desc = opts.fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic();
  desc.setTranslation(opts.x, opts.y, 0);
  if (opts.angle) desc.setRotation({ x: 0, y: 0, z: Math.sin(opts.angle / 2), w: Math.cos(opts.angle / 2) });
  if (opts.linearDamping !== undefined) desc.setLinearDamping(opts.linearDamping);
  if (opts.angularDamping !== undefined) desc.setAngularDamping(opts.angularDamping);
  desc.enabledTranslations(true, true, false).enabledRotations(false, false, true);
  const body = world.createRigidBody(desc);
  let col = R.ColliderDesc.cuboid(opts.w / 2, opts.h / 2, 0.5);
  if (opts.density !== undefined) col = col.setDensity(opts.density);
  if (opts.friction !== undefined) col = col.setFriction(opts.friction);
  if (opts.restitution !== undefined) col = col.setRestitution(opts.restitution);
  world.createCollider(col, body);
  body.setEnabledTranslations(true, true, false, true);
  body.setEnabledRotations(false, false, true, true);
  return body;
}

export interface BallOpts {
  x: number;
  y: number;
  r: number;
  density?: number;
  friction?: number;
  restitution?: number;
  linearDamping?: number;
  angularDamping?: number;
}

export function makeBall(R: Rapier, world: RAPIER.World, opts: BallOpts) {
  const desc = R.RigidBodyDesc.dynamic()
    .setTranslation(opts.x, opts.y, 0)
    .setLinearDamping(opts.linearDamping ?? 0.2)
    .setAngularDamping(opts.angularDamping ?? 0.5)
    .enabledTranslations(true, true, false)
    .enabledRotations(false, false, true);
  const body = world.createRigidBody(desc);
  let col = R.ColliderDesc.ball(opts.r);
  if (opts.density !== undefined) col = col.setDensity(opts.density);
  if (opts.friction !== undefined) col = col.setFriction(opts.friction);
  if (opts.restitution !== undefined) col = col.setRestitution(opts.restitution);
  world.createCollider(col, body);
  // Lock to side-view 2D plane (XY movement, Z roll only)
  body.setEnabledTranslations(true, true, false, true);
  body.setEnabledRotations(false, false, true, true);
  return body;
}
