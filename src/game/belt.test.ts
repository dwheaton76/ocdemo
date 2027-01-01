import { describe, expect, it } from 'vitest';
import { beltPhysics, HORIZONTAL_BELT, pickBelt, shapePhysics, VERTICAL_BELT } from './belt';

describe('belt config', () => {
  it('picks belt deterministically from injected random', () => {
    expect(pickBelt(() => 0.1)).toBe('horizontal');
    expect(pickBelt(() => 0.9)).toBe('vertical');
  });

  it('makes horizontal belt resist rolling more than vertical belt', () => {
    const horizontal = beltPhysics('horizontal');
    const vertical = beltPhysics('vertical');
    expect(horizontal.angularDamping).toBeGreaterThan(vertical.angularDamping);
  });

  it('gives vertical belt more roll boost than horizontal belt', () => {
    expect(beltPhysics('vertical').rollBoost).toBeGreaterThan(beltPhysics('horizontal').rollBoost);
  });

  it('exports named tuning constants for both belts', () => {
    expect(HORIZONTAL_BELT.angularDamping).toBeGreaterThan(VERTICAL_BELT.angularDamping);
    expect(VERTICAL_BELT.rollBoost).toBeGreaterThan(HORIZONTAL_BELT.rollBoost);
  });
});

describe('shape physics', () => {
  it('returns density and restitution for all shapes', () => {
    for (const shape of ['circle', 'square', 'triangle'] as const) {
      const cfg = shapePhysics(shape);
      expect(typeof cfg.density).toBe('number');
      expect(typeof cfg.restitution).toBe('number');
      expect(cfg.density).toBeGreaterThan(0);
      expect(cfg.restitution).toBeGreaterThanOrEqual(0);
    }
  });
});
