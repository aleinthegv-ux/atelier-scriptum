import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { countVerse } from '../../lib/syllables';
import { computeRhymes } from '../../lib/rhyme';
import { ITALIAN_STOPWORDS } from '../../lib/text';

export interface PoetryOptionsState {
  rhymeHighlight: boolean;
  repHighlight: boolean;
}

export const poetryPluginKey = new PluginKey('poetryMetrics');

function buildPoetryDecorations(
  doc: Parameters<typeof DecorationSet.create>[0],
  opts: PoetryOptionsState
): DecorationSet {
  const decos: Decoration[] = [];
  const paragraphs: Array<{ pos: number; text: string; nodeSize: number }> = [];

  doc.forEach((node, offset) => {
    if (node.type.name === 'paragraph') {
      paragraphs.push({
        pos: offset,
        text: node.textContent,
        nodeSize: node.nodeSize,
      });
    }
  });

  const nonEmptyTexts = paragraphs.map((p) => p.text);
  const rhymes = computeRhymes(nonEmptyTexts);

  // Repeated words calculation (non-stopword, length >= 3, count >= 2)
  const wordCounts = new Map<string, number>();
  if (opts.repHighlight) {
    for (const p of paragraphs) {
      const matches = p.text.toLowerCase().match(/[\p{L}]+/gu) ?? [];
      for (const w of matches) {
        if (w.length >= 3 && !ITALIAN_STOPWORDS.has(w)) {
          wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
        }
      }
    }
  }

  paragraphs.forEach((p, idx) => {
    const trimmed = p.text.trim();
    if (!trimmed) return;

    const counts = countVerse(trimmed);
    const rhyme = rhymes[idx];

    const widgetPos = p.pos + p.nodeSize - 1;
    decos.push(
      Decoration.widget(
        widgetPos,
        () => {
          const span = document.createElement('span');
          span.className = 'verse-meta';
          span.contentEditable = 'false';
          span.title = `${counts.grammatical} sillabe grammaticali · ${counts.metric} metriche (${counts.metre})`;

          const num = document.createElement('span');
          num.textContent = String(counts.metric);
          span.appendChild(num);

          if (opts.rhymeHighlight && rhyme?.letter) {
            const badge = document.createElement('span');
            badge.textContent = rhyme.letter;
            badge.style.color = rhyme.color ?? '';
            badge.style.fontWeight = '700';
            span.appendChild(badge);
          }
          return span;
        },
        { side: 1, key: `vm-${idx}-${counts.metric}-${rhyme?.letter ?? ''}-${opts.rhymeHighlight}` }
      )
    );

    if (opts.rhymeHighlight && rhyme?.color) {
      const m = /([a-zàèéìíòóùú]+)[^a-zàèéìíòóùú]*$/i.exec(p.text);
      if (m && m.index !== undefined) {
        const from = p.pos + 1 + m.index;
        const to = from + m[1].length;
        decos.push(
          Decoration.inline(from, to, {
            style: `background: ${rhyme.color}24; border-bottom: 1.5px solid ${rhyme.color}; border-radius: 3px;`,
          })
        );
      }
    }

    if (opts.repHighlight) {
      const rx = /[\p{L}]+/gu;
      let match: RegExpExecArray | null;
      while ((match = rx.exec(p.text)) !== null) {
        const w = match[0].toLowerCase();
        if ((wordCounts.get(w) ?? 0) >= 2) {
          const from = p.pos + 1 + match.index;
          const to = from + match[0].length;
          decos.push(Decoration.inline(from, to, { class: 'poetry-rep' }));
        }
      }
    }
  });

  return DecorationSet.create(doc, decos);
}

export const PoetryMetrics = Extension.create<{
  getOptions: () => PoetryOptionsState;
}>({
  name: 'poetryMetrics',
  addOptions() {
    return {
      getOptions: () => ({ rhymeHighlight: false, repHighlight: false }),
    };
  },
  addProseMirrorPlugins() {
    const getOptions = this.options.getOptions;
    return [
      new Plugin({
        key: poetryPluginKey,
        state: {
          init: (_, state) => buildPoetryDecorations(state.doc, getOptions()),
          apply: (tr, old, _, newState) => {
            if (tr.docChanged || tr.getMeta(poetryPluginKey)) {
              return buildPoetryDecorations(newState.doc, getOptions());
            }
            return old;
          },
        },
        props: {
          decorations(state) {
            return poetryPluginKey.getState(state);
          },
        },
      }),
    ];
  },
});
