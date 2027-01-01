import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadBest, saveBest } from './storage';

function mockLocalStorage(store: Record<string, string> = {}) {
  return {
    getItem: vi.fn((key: string) => (key in store ? store[key] : null)),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      for (const k of Object.keys(store)) delete store[k];
    }),
    key: vi.fn(),
    length: 0,
  } as unknown as Storage;
}

describe('storage', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('round-trips best result', () => {
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', mockLocalStorage(store));
    saveBest('level-1', { stars: 2, score: 1200 });
    expect(loadBest('level-1')).toEqual({ stars: 2, score: 1200 });
  });

  it('keeps higher stars and score', () => {
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', mockLocalStorage(store));
    saveBest('level-1', { stars: 2, score: 1200 });
    saveBest('level-1', { stars: 1, score: 900 });
    saveBest('level-1', { stars: 3, score: 1500 });
    expect(loadBest('level-1')).toEqual({ stars: 3, score: 1500 });
  });

  it('does not throw when localStorage throws', () => {
    const broken = {
      getItem: vi.fn(() => {
        throw new Error('blocked');
      }),
      setItem: vi.fn(() => {
        throw new Error('blocked');
      }),
    } as unknown as Storage;
    vi.stubGlobal('localStorage', broken);
    expect(() => saveBest('level-1', { stars: 3, score: 100 })).not.toThrow();
    expect(loadBest('level-1')).toBeNull();
  });
});
