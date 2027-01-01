export interface BestResult {
  stars: number;
  score: number;
}

function key(levelId: string): string {
  return `belt-creatures:v1:best:${levelId}`;
}

export function loadBest(levelId: string): BestResult | null {
  try {
    const raw = localStorage.getItem(key(levelId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BestResult>;
    if (typeof parsed.stars !== 'number' || typeof parsed.score !== 'number') return null;
    return { stars: parsed.stars, score: parsed.score };
  } catch {
    return null;
  }
}

export function saveBest(levelId: string, result: BestResult): void {
  try {
    const prev = loadBest(levelId);
    const best: BestResult = {
      stars: Math.max(prev?.stars ?? 0, result.stars),
      score: Math.max(prev?.score ?? 0, result.score),
    };
    localStorage.setItem(key(levelId), JSON.stringify(best));
  } catch {
    // Storage may be blocked (private mode/quota). Game should continue.
  }
}
