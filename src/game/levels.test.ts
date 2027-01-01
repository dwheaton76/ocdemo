import { describe, expect, it } from 'vitest';
import { PICNIC_PANIC } from './levels';

const SHAPES = new Set(['circle', 'square', 'triangle']);
const BELTS = new Set(['horizontal', 'vertical']);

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
});
