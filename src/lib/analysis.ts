import type { Doc } from '../types';
import { ITALIAN_STOPWORDS, TIC_WORDS, countWords, jsonToPlain } from './text';

export interface WordFrequency {
  word: string;
  count: number;
}

export interface StyleAnalysisResult {
  words: number;
  chars: number;
  sentences: number;
  avgSentenceLen: number;
  readingMin: number;
  declamationMin: number;
  dialoguePct: number;
  narrationPct: number;
  topRepeated: WordFrequency[];
  tics: WordFrequency[];
  menteAdverbs: number;
  longSentences: number;
}

function splitTokens(text: string): string[] {
  const matches = text.toLowerCase().match(/[\p{L}’']+/gu);
  if (!matches) return [];
  return matches.map((w) => w.replace(/^[’']+|[’']+$/g, '')).filter(Boolean);
}

export function analyzeDocs(docs: Doc[]): StyleAnalysisResult {
  const plainParts: string[] = [];
  let dialogueChars = 0;
  let totalCharsForRatio = 0;

  for (const doc of docs) {
    const t = doc.text || jsonToPlain(doc.content);
    plainParts.push(t);

    const hasScriptNodes = doc.content?.content?.some((n) =>
      ['dialogue', 'parenthetical', 'action', 'sceneHeading'].includes(
        n.type ?? ''
      )
    );

    if (hasScriptNodes && doc.content?.content) {
      for (const node of doc.content.content) {
        const nodeText = jsonToPlain(node);
        const len = nodeText.trim().length;
        if (!len) continue;
        if (node.type === 'dialogue' || node.type === 'parenthetical') {
          dialogueChars += len;
          totalCharsForRatio += len;
        } else if (node.type === 'action') {
          totalCharsForRatio += len;
        }
      }
    } else {
      const cleanLen = t.replace(/\s+/g, ' ').trim().length;
      totalCharsForRatio += cleanLen;

      // Quoted dialogues («...», "...", “...”)
      const quoteMatches = t.match(/«[^»]+»|“[^”]+”|"[^"]+"/g) ?? [];
      let quotedSum = 0;
      for (const q of quoteMatches) quotedSum += q.length;

      // Line-initial dialogue dashes (— ..., – ..., - ...)
      let dashSum = 0;
      for (const line of t.split('\n')) {
        const trimmed = line.trim();
        if (/^[—–-]\s+/.test(trimmed)) {
          dashSum += trimmed.length;
        }
      }
      dialogueChars += Math.min(cleanLen, quotedSum + dashSum);
    }
  }

  const fullText = plainParts.join('\n');
  const words = countWords(fullText);
  const chars = fullText.replace(/\s+/g, '').length;

  const rawSentences = fullText
    .split(/[.!?…]+/g)
    .map((s) => s.trim())
    .filter((s) => countWords(s) > 0);

  const sentences = rawSentences.length;
  const longSentences = rawSentences.filter((s) => countWords(s) > 40).length;
  const avgSentenceLen = sentences > 0 ? words / sentences : 0;

  const readingMin = words > 0 ? Math.max(0.1, words / 230) : 0;
  const declamationMin = words > 0 ? Math.max(0.1, words / 130) : 0;

  const dialoguePct =
    totalCharsForRatio > 0
      ? Math.min(100, Math.round((dialogueChars / totalCharsForRatio) * 100))
      : 0;
  const narrationPct = totalCharsForRatio > 0 ? 100 - dialoguePct : 0;

  const tokens = splitTokens(fullText);
  const freq = new Map<string, number>();
  const allFreq = new Map<string, number>();
  let menteAdverbs = 0;

  for (const tok of tokens) {
    allFreq.set(tok, (allFreq.get(tok) ?? 0) + 1);
    if (tok.length > 6 && tok.endsWith('mente')) {
      menteAdverbs++;
    }
    if (tok.length >= 3 && !ITALIAN_STOPWORDS.has(tok)) {
      freq.set(tok, (freq.get(tok) ?? 0) + 1);
    }
  }

  const topRepeated: WordFrequency[] = Array.from(freq.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'it'))
    .slice(0, 25)
    .map(([word, count]) => ({ word, count }));

  const lowerText = fullText.toLowerCase();
  const tics: WordFrequency[] = [];
  for (const tic of TIC_WORDS) {
    if (tic.includes("'")) {
      const rx = new RegExp(`\\b${tic.replace("'", "['’]")}\\b`, 'gi');
      const m = lowerText.match(rx);
      if (m && m.length > 0) tics.push({ word: tic, count: m.length });
    } else {
      const c = allFreq.get(tic) ?? 0;
      if (c > 0) tics.push({ word: tic, count: c });
    }
  }
  tics.sort((a, b) => b.count - a.count);

  return {
    words,
    chars,
    sentences,
    avgSentenceLen,
    readingMin,
    declamationMin,
    dialoguePct,
    narrationPct,
    topRepeated,
    tics,
    menteAdverbs,
    longSentences,
  };
}
