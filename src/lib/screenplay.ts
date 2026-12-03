import type { JSONContent } from '@tiptap/react';
import { jsonToPlain } from './text';
import { formatDecimal } from './format';

export interface ScriptEstimate {
  lines: number;
  pages: number;
  minutes: number;
  label: string;
}

export function estimatePages(json: JSONContent | null | undefined): ScriptEstimate {
  const nodes = json?.content ?? [];
  let lines = 0;

  for (const node of nodes) {
    const text = jsonToPlain(node).trim();
    const type = node.type ?? 'action';

    if (
      type === 'sceneHeading' ||
      type === 'action' ||
      type === 'character' ||
      type === 'transition'
    ) {
      if (lines > 0) lines += 1;
    }

    if (!text) {
      lines += 1;
      continue;
    }

    if (type === 'sceneHeading' || type === 'character' || type === 'transition') {
      lines += 1;
    } else if (type === 'parenthetical') {
      lines += Math.max(1, Math.ceil(text.length / 25));
    } else if (type === 'dialogue') {
      lines += Math.max(1, Math.ceil(text.length / 35));
    } else {
      lines += Math.max(1, Math.ceil(text.length / 60));
    }
  }

  const pages = lines > 0 ? Math.max(0.1, lines / 55) : 0;
  const minutes = Math.round(pages);
  const label =
    pages > 0
      ? `≈ ${formatDecimal(pages)} pagine · ≈ ${Math.max(1, minutes)} min`
      : '0 pagine · 0 min';

  return { lines, pages, minutes, label };
}
