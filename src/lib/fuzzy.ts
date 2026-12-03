export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Returns score >= 0 if query is a subsequence of target, else -1.
 * Higher score means tighter / earlier match.
 */
export function fuzzyScore(query: string, target: string): number {
  const q = normalizeText(query.trim());
  if (!q) return 1;
  const t = normalizeText(target);
  if (t === q) return 200;
  const idx = t.indexOf(q);
  if (idx !== -1) {
    return 120 - idx * 0.5 - (t.length - q.length) * 0.1;
  }

  let qi = 0;
  let score = 0;
  let lastMatch = -1;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      score += lastMatch === ti - 1 ? 8 : 3;
      if (ti === 0 || t[ti - 1] === ' ') score += 5;
      lastMatch = ti;
      qi++;
    }
  }
  return qi === q.length ? score : -1;
}
