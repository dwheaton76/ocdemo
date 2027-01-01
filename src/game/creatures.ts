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
  const dark = new THREE.MeshLambertMaterial({ color: COLORS.belt });
  const buckleMat = new THREE.MeshLambertMaterial({ color: 0xffd54a });

  // Body: pinched at belt, bulging on either side.
  if (shape === 'circle') {
    // Waist core (squished by belt)
    const waist = new THREE.Mesh(new THREE.SphereGeometry(r * 0.72, 24, 24), mat);
    if (belt === 'horizontal') {
      waist.scale.set(1.25, 0.55, 1.15);
    } else {
      waist.scale.set(0.55, 1.25, 1.15);
    }
    g.add(waist);

    // Bulges
    const bulgeGeo = new THREE.SphereGeometry(r * 0.62, 20, 20);
    for (const side of [-1, 1] as const) {
      const bulge = new THREE.Mesh(bulgeGeo, mat);
      if (belt === 'horizontal') {
        bulge.scale.set(1.15, 0.9, 1.05);
        bulge.position.set(0, side * r * 0.48, 0);
      } else {
        bulge.scale.set(0.9, 1.15, 1.05);
        bulge.position.set(side * r * 0.48, 0, 0);
      }
      g.add(bulge);
    }

    // Belt strap
    const strap = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, r * 0.11, 10, 28), dark);
    if (belt === 'horizontal') {
      strap.rotation.x = Math.PI / 2;
      strap.scale.set(1.28, 1.2, 1);
      strap.position.y = 0;
    } else {
      strap.rotation.y = Math.PI / 2;
      strap.scale.set(1.2, 1.28, 1);
      strap.position.x = 0;
    }
    g.add(strap);
  } else if (shape === 'square') {
    const w = r * 1.7;
    const h = r * 1.7;
    const d = r * 1.5;
    // Waist
    const waist = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, h * 0.55, d * 0.92), mat);
    if (belt === 'vertical') {
      waist.scale.set(0.62, 1.45, 1);
    } else {
      waist.scale.set(1.2, 0.75, 1);
    }
    g.add(waist);
    // Bulges
    for (const side of [-1, 1] as const) {
      const bulge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.55, d), mat);
      if (belt === 'horizontal') {
        bulge.scale.set(1.18, 0.85, 1);
        bulge.position.set(0, side * r * 0.42, 0);
      } else {
        bulge.scale.set(0.85, 1.18, 1);
        bulge.position.set(side * r * 0.42, 0, 0);
      }
      g.add(bulge);
    }
    // Strap
    const strap = new THREE.Mesh(new THREE.BoxGeometry(w * 1.35, r * 0.24, d * 1.12), dark);
    if (belt === 'vertical') {
      strap.scale.set(0.45, 4.8, 1);
    } else {
      strap.scale.set(1, 1, 1);
    }
    g.add(strap);
  } else {
    // Triangle: pinched prism with bulges
    const makeTri = (sx: number, sy: number) => {
      const geo = new THREE.CylinderGeometry(r * 0.95 * sx, r * 0.95 * sx, r * 1.2 * sy, 3);
      geo.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(geo, mat);
      m.rotation.z = Math.PI / 2; // point up
      return m;
    };
    const waist = makeTri(belt === 'vertical' ? 0.6 : 0.95, belt === 'horizontal' ? 0.45 : 0.9);
    if (belt === 'horizontal') waist.scale.set(1.1, 0.7, 1);
    else waist.scale.set(0.7, 1.1, 1);
    g.add(waist);
    for (const side of [-1, 1] as const) {
      const bulge = makeTri(0.9, 0.55);
      if (belt === 'horizontal') {
        bulge.scale.set(1.15, 0.85, 1);
        bulge.position.set(0, side * r * 0.42, 0);
      } else {
        bulge.scale.set(0.85, 1.15, 1);
        bulge.position.set(side * r * 0.42, 0, 0);
      }
      g.add(bulge);
    }
    const strap = new THREE.Mesh(new THREE.BoxGeometry(r * 2.0, r * 0.24, r * 1.6), dark);
    if (belt === 'vertical') strap.scale.set(0.45, 4.8, 1);
    else strap.scale.set(1.05, 1, 1);
    g.add(strap);
  }

  // Buckle
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(r * 0.28, r * 0.22, r * 0.12), buckleMat);
  if (belt === 'horizontal') {
    buckle.position.set(0, 0, r * 0.95);
  } else {
    buckle.position.set(0, 0, r * 0.95);
    buckle.rotation.z = Math.PI / 2;
  }
  g.add(buckle);

  // Face (on front)
  const eyeWhiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const noseMat = new THREE.MeshLambertMaterial({ color: 0xffa07a });
  const mouthMat = new THREE.MeshLambertMaterial({ color: 0x5a2a2a });
  const faceY = belt === 'horizontal' ? r * 0.34 : r * 0.18;
  const faceX = belt === 'vertical' ? r * 0.38 : r * 0.22;
  const faceZ = r * 0.95;

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 12, 12), eyeWhiteMat);
    eye.position.set(side * faceX * 0.7, faceY, faceZ);
    g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.075, 10, 10), pupilMat);
    pupil.position.set(side * faceX * 0.7 + side * 0.02, faceY, faceZ + 0.1);
    g.add(pupil);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.085, 10, 10), noseMat);
  nose.position.set(0, faceY - r * 0.2, faceZ + 0.08);
  g.add(nose);

  const mouth = new THREE.Mesh(new THREE.TorusGeometry(r * 0.14, r * 0.035, 8, 16, Math.PI), mouthMat);
  mouth.position.set(0, faceY - r * 0.36, faceZ + 0.04);
  mouth.rotation.z = Math.PI;
  g.add(mouth);

  // Ears
  const earMat = new THREE.MeshLambertMaterial({ color });
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 10, 10), earMat);
    if (belt === 'horizontal') {
      ear.position.set(side * r * 0.75, r * 0.55, 0.1);
    } else {
      ear.position.set(side * r * 0.55, r * 0.75, 0.1);
    }
    g.add(ear);
  }

  g.userData.baseScale = { x: 1, y: 1, z: 1 };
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
