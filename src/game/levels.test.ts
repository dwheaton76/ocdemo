import { describe, expect, it } from 'vitest';
import { PICNIC_PANIC } from './levels';

const SHAPES = new Set(['circle', 'square', 'triangle']);
const BELTS = new Set(['horizontal', 'vertical']);

function overlapsBlock(gx: number, gy: number, radius: number, b: { x: number; y: number; w: number; h: number }) {
  const halfW = b.w / 2;
  const halfH = b.h / 2;
  const dx = Math.abs(gx - b.x);
  const dy = Math.abs(gy - b.y);
  // small clearance so physics doesn't "pop" on spawn
  const clearance = 0.08;
  return dx < halfW + radius + clearance && dy < halfH + radius + clearance;
}

describe('PICNIC_PANIC levels', () => {
  it('has 6 levels with unique ids', () => {
    expect(PICNIC_PANIC).toHaveLength(6);
    const ids = PICNIC_PANIC.map((l) => l.id);
    expect(new Set(ids).size).toBe(6);
  });

  it('each level has crew and grumpies with valid shapes/belts', () => {
    for (const level of PICNIC_PANIC) {
      expect(level.name.length).toBeGreaterThan(0);
      expect(level.crew.length).toBeGreaterThanOrEqual(1);
      expect(level.grumpies.length).toBeGreaterThanOrEqual(1);
      expect(level.blocks.length).toBeGreaterThanOrEqual(1);
      for (const c of level.crew) {
        expect(SHAPES.has(c.shape)).toBe(true);
        if (c.belt) expect(BELTS.has(c.belt)).toBe(true);
      }
      for (const g of level.grumpies) {
        expect(SHAPES.has(g.shape)).toBe(true);
        if (g.belt) expect(BELTS.has(g.belt)).toBe(true);
        expect(typeof g.x).toBe('number');
        expect(typeof g.y).toBe('number');
      }
    }
  });

  it('spawns grumpies without overlapping blocks', () => {
    for (const level of PICNIC_PANIC) {
      for (const g of level.grumpies) {
        for (const b of level.blocks) {
          expect(overlapsBlock(g.x, g.y, 0.6, b), `${level.id} grumpy overlaps block`).toBe(false);
        }
      }
    }
  });
});
