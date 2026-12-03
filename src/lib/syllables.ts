const VOWELS = new Set([
  'a', 'e', 'i', 'o', 'u',
  'à', 'è', 'é', 'ì', 'í', 'ò', 'ó', 'ù', 'ú',
]);

const STRONG_VOWELS = new Set([
  'a', 'e', 'o',
  'à', 'è', 'é', 'ì', 'í', 'ò', 'ó', 'ù', 'ú',
]);

const ACCENTED_VOWELS = new Set([
  'à', 'è', 'é', 'ì', 'í', 'ò', 'ó', 'ù', 'ú',
]);

const METRE_NAMES: Record<number, string> = {
  2: 'Bisillabo',
  3: 'Trisillabo',
  4: 'Quaternario',
  5: 'Quinario',
  6: 'Senario',
  7: 'Settenario',
  8: 'Ottonario',
  9: 'Novenario',
  10: 'Decasillabo',
  11: 'Endecasillabo',
  12: 'Dodecasillabo',
  14: 'Alessandrino',
};

export function metreName(metricCount: number): string {
  return METRE_NAMES[metricCount] ?? `${metricCount} sillabe`;
}

export function countWordSyllables(rawWord: string): number {
  const word = rawWord.toLowerCase().replace(/[^a-zàèéìíòóùú]/g, '');
  if (!word) return 0;

  const runs: string[] = [];
  let current = '';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (VOWELS.has(ch)) {
      current += ch;
    } else {
      if (current) {
        runs.push(current);
        current = '';
      }
    }
  }
  if (current) runs.push(current);

  if (runs.length === 0) return 0;

  let syllables = 0;
  for (const run of runs) {
    if (run.length === 1) {
      syllables += 1;
      continue;
    }
    // Count nuclei inside a vowel run:
    // adjacent strong vowels form hiatus (separate nuclei);
    // unaccented i/u act as glides next to another vowel.
    let runNuclei = 1;
    for (let i = 1; i < run.length; i++) {
      const prev = run[i - 1];
      const curr = run[i];
      if (STRONG_VOWELS.has(prev) && STRONG_VOWELS.has(curr)) {
        runNuclei += 1;
      }
    }
    syllables += runNuclei;
  }

  return syllables;
}

export interface VerseCount {
  grammatical: number;
  metric: number;
  metre: string;
}

export function countVerse(line: string): VerseCount {
  const clean = line.trim().toLowerCase();
  if (!clean) {
    return { grammatical: 0, metric: 0, metre: '' };
  }

  const rawTokens = clean.match(/[a-zàèéìíòóùú'’]+/g) ?? [];
  const words = rawTokens
    .map((w) => w.replace(/^[’']+|[’']+$/g, ''))
    .filter((w) => /[a-zàèéìíòóùú]/.test(w));

  if (words.length === 0) {
    return { grammatical: 0, metric: 0, metre: '' };
  }

  let grammatical = 0;
  for (const w of words) {
    // Handle apostrophe elision (e.g. "l'onda" -> count whole)
    const cleanW = w.replace(/[’']/g, '');
    grammatical += Math.max(1, countWordSyllables(cleanW));
  }

  let synalepha = 0;
  for (let i = 0; i < words.length - 1; i++) {
    const cur = words[i];
    const next = words[i + 1];
    // Elision with apostrophe already joined
    if (cur.endsWith("'") || cur.endsWith('’')) continue;
    const lastChar = cur[cur.length - 1];
    const startsWithVowel =
      VOWELS.has(next[0]) || (next[0] === 'h' && next.length > 1 && VOWELS.has(next[1]));
    if (VOWELS.has(lastChar) && startsWithVowel) {
      synalepha += 1;
    }
  }

  const lastWord = words[words.length - 1].replace(/[’']/g, '');
  const isTronca =
    lastWord.length > 0 && ACCENTED_VOWELS.has(lastWord[lastWord.length - 1]);

  const metric = Math.max(1, grammatical - synalepha + (isTronca ? 1 : 0));

  return {
    grammatical,
    metric,
    metre: metreName(metric),
  };
}
