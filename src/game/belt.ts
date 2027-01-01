import type { Belt, BeltPhysics, Shape, ShapePhysics } from './types';

export const HORIZONTAL_BELT: BeltPhysics = {
  friction: 1.1,
  restitution: 0.25,
  linearDamping: 0.25,
  angularDamping: 2.2,
  rollBoost: 0.8,
};

export const VERTICAL_BELT: BeltPhysics = {
  friction: 0.75,
  restitution: 0.2,
  linearDamping: 0.12,
  angularDamping: 0.6,
  rollBoost: 2.4,
};

const SHAPE_PHYSICS: Record<Shape, ShapePhysics> = {
  circle: { density: 0.9, restitution: 0.45 },
  square: { density: 1.1, restitution: 0.2 },
  triangle: { density: 1.25, restitution: 0.15 },
};

export function pickBelt(random: () => number = Math.random): Belt {
  return random() < 0.5 ? 'horizontal' : 'vertical';
}

export function beltPhysics(belt: Belt): BeltPhysics {
  return belt === 'horizontal' ? { ...HORIZONTAL_BELT } : { ...VERTICAL_BELT };
}

export function shapePhysics(shape: Shape): ShapePhysics {
  return { ...SHAPE_PHYSICS[shape] };
}
