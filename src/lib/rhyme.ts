const ACCENT_MAP: Record<string, string> = {
  à: 'a',
  è: 'e',
  é: 'e',
  ì: 'i',
  í: 'i',
  ò: 'o',
  ó: 'o',
  ù: 'u',
  ú: 'u',
};

const VOWEL_RX = /[aeiouàèéìíòóùú]/;
const ACCENTED_END_RX = /[àèéìíòóùú]$/;

function normalizeAccents(s: string): string {
  return s.replace(/[àèéìíòóùú]/g, (c) => ACCENT_MAP[c] ?? c);
}

export function extractLastWord(verse: string): string {
  const matches = verse.toLowerCase().match(/[a-zàèéìíòóùú]+/g);
  return matches && matches.length > 0 ? matches[matches.length - 1] : '';
}

export function rhymeKey(rawLastWord: string): string {
  const w = rawLastWord.toLowerCase().replace(/[^a-zàèéìíòóùú]/g, '');
  if (!w) return '';
  if (ACCENTED_END_RX.test(w)) {
    return normalizeAccents(w[w.length - 1]);
  }

  // Locate vowel nuclei indices (start index of each vowel run)
  const nuclei: number[] = [];
  let inVowel = false;
  for (let i = 0; i < w.length; i++) {
    const isV = VOWEL_RX.test(w[i]);
    if (isV && !inVowel) {
      nuclei.push(i);
      inVowel = true;
    } else if (!isV) {
      inVowel = false;
    }
  }

  if (nuclei.length === 0) return '';
  if (nuclei.length === 1) return normalizeAccents(w.slice(nuclei[0]));

  // Penultimate syllable's stressed vowel (best deterministic approximation for Italian paroxytones)
  const startIdx = nuclei[nuclei.length - 2];
  // If penultimate run has multiple vowels (e.g., "cuore"), take last strong vowel of that run
  let runEnd = startIdx;
  while (runEnd + 1 < w.length && VOWEL_RX.test(w[runEnd + 1])) {
    runEnd++;
  }
  let stressPos = startIdx;
  for (let i = startIdx; i <= runEnd; i++) {
    if ('aeoàèéòó'.includes(w[i])) {
      stressPos = i;
    }
  }

  return normalizeAccents(w.slice(stressPos));
}

export const RHYME_PALETTE = [
  '#B56733', // terracotta
  '#4F6554', // salvia
  '#9A7B3E', // ottone
  '#445C72', // blu inchiostro
  '#9E5C58', // rosa antico
  '#6E6256', // tortora
];

export interface VerseRhymeInfo {
  letter: string | null;
  color: string | null;
  key: string;
}

export function computeRhymes(verses: string[]): VerseRhymeInfo[] {
  const keys = verses.map((v) => rhymeKey(extractLastWord(v)));
  const counts = new Map<string, number>();
  for (const k of keys) {
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }

  const assigned = new Map<string, { letter: string; color: string }>();
  let nextIdx = 0;

  return keys.map((key) => {
    if (!key || (counts.get(key) ?? 0) < 2) {
      return { letter: null, color: null, key };
    }
    let info = assigned.get(key);
    if (!info) {
      const letter = String.fromCharCode(65 + (nextIdx % 26));
      const color = RHYME_PALETTE[nextIdx % RHYME_PALETTE.length];
      info = { letter, color };
      assigned.set(key, info);
      nextIdx++;
    }
    return { letter: info.letter, color: info.color, key };
  });
}

export function scheme(verses: string[]): string {
  return computeRhymes(verses)
    .map((r) => r.letter ?? '·')
    .join('');
}
