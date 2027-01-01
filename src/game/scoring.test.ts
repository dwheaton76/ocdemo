import { describe, expect, it } from 'vitest';
import { calcStars } from './scoring';

describe('calcStars', () => {
  it('awards 3 stars when creatures used is within par', () => {
    expect(calcStars(1, 2)).toBe(3);
    expect(calcStars(2, 2)).toBe(3);
  });

  it('awards 2 stars when one over par', () => {
    expect(calcStars(3, 2)).toBe(2);
  });

  it('awards 1 star when more than one over par', () => {
    expect(calcStars(4, 2)).toBe(1);
    expect(calcStars(9, 2)).toBe(1);
  });
});
