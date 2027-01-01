import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { beltPhysics, shapePhysics } from './belt';
import type { Belt, CreatureSpec, Shape } from './types';
import { COLORS } from './types';

export interface Creature {
  spec: CreatureSpec;
  mesh: THREE.Group;
  body: RAPIER.RigidBody;
  radius: number;
}

export interface CreateCreatureOpts {
  spec: CreatureSpec;
  position: { x: number; y: number };
  RAPIER: typeof RAPIER;
  world: RAPIER.World;
  scene: THREE.Scene;
  dynamic?: boolean;
}

const SHAPE_RADIUS: Record<Shape, number> = {
  circle: 0.55,
  square: 0.55,
  triangle: 0.58,
};

export function shapeRadius(shape: Shape): number {
  return SHAPE_RADIUS[shape];
}

function makeBodyMesh(shape: Shape, color: number, belt: Belt): THREE.Group {
  const g = new THREE.Group();
  const r = SHAPE_RADIUS[shape];
  const mat = new THREE.MeshLambertMaterial({ color });
  let body: THREE.Mesh;

  if (shape === 'circle') {
    body = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 24), mat);
  } else if (shape === 'square') {
    body = new THREE.Mesh(new THREE.BoxGeometry(r * 1.7, r * 1.7, r * 1.5), mat);
  } else {
    // triangle prism
    const geo = new THREE.CylinderGeometry(r * 0.95, r * 0.95, r * 1.4, 3);
    geo.rotateZ(Math.PI / 2); // point sideways a bit
    geo.rotateX(Math.PI / 2); // stand up in Z
    body = new THREE.Mesh(geo, mat);
    body.rotation.z = Math.PI / 2; // point up
  }

  // Belt squeeze visual
  const beltScale = belt === 'horizontal' ? { x: 1.18, y: 0.72, z: 1.18 } : { x: 0.72, y: 1.18, z: 1.18 };
  body.scale.set(beltScale.x, beltScale.y, beltScale.z);
  g.add(body);

  // Belt band
  const bandGeo = shape === 'circle'
    ? new THREE.TorusGeometry(r * 0.92, r * 0.14, 12, 28)
    : new THREE.BoxGeometry(r * 2.1, r * 0.28, r * 1.7);
  const bandMat = new THREE.MeshLambertMaterial({ color: COLORS.belt });
  const band = new THREE.Mesh(bandGeo, bandMat);
  if (shape === 'circle') {
    band.rotation.y = Math.PI / 2;
    band.scale.set(1, beltScale.y, beltScale.x);
  } else {
    band.scale.set(beltScale.x, 1, beltScale.z);
  }
  band.position.z = 0.02;
  g.add(band);

  // Face
  const eyeWhiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const noseMat = new THREE.MeshLambertMaterial({ color: 0xffa07a });
  const mouthMat = new THREE.MeshLambertMaterial({ color: 0x5a2a2a });

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 12, 12), eyeWhiteMat);
    eye.position.set(side * r * 0.22, r * 0.22, r * 0.75);
    g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.08, 10, 10), pupilMat);
    pupil.position.set(side * r * 0.22 + side * 0.02, r * 0.22, r * 0.88);
    g.add(pupil);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.09, 10, 10), noseMat);
  nose.position.set(0, r * 0.02, r * 0.86);
  g.add(nose);

  const mouth = new THREE.Mesh(new THREE.TorusGeometry(r * 0.16, r * 0.04, 8, 16, Math.PI), mouthMat);
  mouth.position.set(0, -r * 0.12, r * 0.82);
  mouth.rotation.z = Math.PI;
  g.add(mouth);

  // Ears
  const earMat = new THREE.MeshLambertMaterial({ color });
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 10, 10), earMat);
    ear.position.set(side * r * 0.55 * (belt === 'vertical' ? 0.75 : 1.05), r * 0.58, 0);
    g.add(ear);
  }

  // Apply overall belt squash to group for readability
  g.userData.baseScale = { x: beltScale.x, y: beltScale.y, z: 1 };
  return g;
}

export function createCreature(opts: CreateCreatureOpts): Creature {
  const { spec, position, RAPIER: R, world, scene, dynamic = true } = opts;
  const r = SHAPE_RADIUS[spec.shape];
  const mesh = makeBodyMesh(spec.shape, spec.color, spec.belt);
  mesh.position.set(position.x, position.y, 0);
  scene.add(mesh);

  const sp = shapePhysics(spec.shape);
  const bp = beltPhysics(spec.belt);

  const desc = dynamic ? R.RigidBodyDesc.dynamic() : R.RigidBodyDesc.fixed();
  desc
    .setTranslation(position.x, position.y, 0)
    .setLinearDamping(bp.linearDamping)
    .setAngularDamping(bp.angularDamping)
    .enabledTranslations(true, true, false)
    .enabledRotations(false, false, true); // side-view 2D: roll on Z only
  const body = world.createRigidBody(desc);

  // Collider by shape (simple/stable)
  let colliderDesc: RAPIER.ColliderDesc;
  if (spec.shape === 'circle') {
    colliderDesc = R.ColliderDesc.ball(r * (spec.belt === 'horizontal' ? 0.95 : 0.9));
  } else if (spec.shape === 'square') {
    const hx = (r * 0.85) * (spec.belt === 'vertical' ? 0.78 : 1.05);
    const hy = (r * 0.85) * (spec.belt === 'horizontal' ? 0.78 : 1.05);
    colliderDesc = R.ColliderDesc.cuboid(hx, hy, 0.5);
  } else {
    // triangle approximated as a slightly smaller ball for stable rolling/tumbling
    colliderDesc = R.ColliderDesc.ball(r * 0.82);
  }

  colliderDesc
    .setDensity(sp.density)
    .setFriction(bp.friction)
    .setRestitution((sp.restitution + bp.restitution) / 2);
  world.createCollider(colliderDesc, body);

  // lock to 2D plane (XY movement, Z roll only)
  body.setEnabledTranslations(true, true, false, true);
  body.setEnabledRotations(false, false, true, true);

  return { spec, mesh, body, radius: r };
}

export function removeCreature(world: RAPIER.World, scene: THREE.Scene, creature: Creature) {
  scene.remove(creature.mesh);
  world.removeRigidBody(creature.body);
}

export function syncCreatureMesh(creature: Creature) {
  const t = creature.body.translation();
  const rot = creature.body.rotation();
  creature.mesh.position.set(t.x, t.y, 0);
  creature.mesh.quaternion.set(rot.x, rot.y, rot.z, rot.w);
}

export function applyLaunchBoost(creature: Creature, power: number) {
  const bp = beltPhysics(creature.spec.belt);
  // Horizontal belt: a bit more wobble/spin resistance is in damping; give small side spin.
  // Vertical belt: stronger forward roll.
  const sign = Math.random() < 0.5 ? -1 : 1;
  const torque = creature.spec.belt === 'vertical' ? bp.rollBoost * power * 0.8 : bp.rollBoost * power * 0.25 * sign;
  creature.body.applyTorqueImpulse({ x: 0, y: 0, z: -torque }, true);
}
