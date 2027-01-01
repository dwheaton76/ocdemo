export type Shape = 'circle' | 'square' | 'triangle';
export type Belt = 'horizontal' | 'vertical';
export type Role = 'crew' | 'grumpy';

export interface CreatureSpec {
  id: string;
  shape: Shape;
  belt: Belt;
  color: number;
  role: Role;
}

export interface BeltPhysics {
  friction: number;
  restitution: number;
  linearDamping: number;
  angularDamping: number;
  rollBoost: number;
}

export interface ShapePhysics {
  density: number;
  restitution: number;
}

export interface CrewDef {
  shape: Shape;
  belt?: Belt;
}

export interface GrumpyDef {
  shape: Shape;
  belt?: Belt;
  x: number;
  y: number;
}

export type BlockKind = 'wood' | 'stone' | 'glass';

export interface BlockDef {
  kind: BlockKind;
  x: number;
  y: number;
  w: number;
  h: number;
  angle?: number;
}

export interface LevelDef {
  id: string;
  name: string;
  par: number;
  crew: CrewDef[];
  grumpies: GrumpyDef[];
  blocks: BlockDef[];
}

export const COLORS = {
  circle: 0xffd166,
  square: 0x06d6a0,
  triangle: 0x118ab2,
  grumpy: 0xef476f,
  belt: 0x3a2c2c,
  sky: 0x9be7ff,
  grass: 0x7ed957,
  wood: 0xd4a373,
  stone: 0xb7b7a4,
  glass: 0xa8dadc,
} as const;
