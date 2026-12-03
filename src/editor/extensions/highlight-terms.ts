import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { useStore } from '../../store/useStore';

export const highlightTermsKey = new PluginKey('highlightTerms');

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildHighlightDecorations(
  doc: Parameters<typeof DecorationSet.create>[0]
): DecorationSet {
  const { highlightTerms, search } = useStore.getState();
  const decos: Decoration[] = [];

  const hasTerms = highlightTerms.length > 0;
  const hasSearch = search.query.trim().length > 0;
  if (!hasTerms && !hasSearch) {
    return DecorationSet.empty;
  }

  const termRx = hasTerms
    ? new RegExp(
        `(${highlightTerms.map(escapeRegExp).join('|')})`,
        'giu'
      )
    : null;

  const searchQ = search.query.trim();
  const searchRx = hasSearch
    ? new RegExp(
        search.wholeWord
          ? `\\b${escapeRegExp(searchQ)}\\b`
          : escapeRegExp(searchQ),
        search.caseSensitive ? 'gu' : 'giu'
      )
    : null;

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    if (termRx) {
      termRx.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = termRx.exec(node.text)) !== null) {
        decos.push(
          Decoration.inline(pos + m.index, pos + m.index + m[0].length, {
            class: 'hl-term',
          })
        );
      }
    }
    if (searchRx) {
      searchRx.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = searchRx.exec(node.text)) !== null) {
        decos.push(
          Decoration.inline(pos + m.index, pos + m.index + m[0].length, {
            class: 'hl-find',
          })
        );
      }
    }
  });

  return DecorationSet.create(doc, decos);
}

export const HighlightTerms = Extension.create({
  name: 'highlightTerms',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: highlightTermsKey,
        state: {
          init: (_, state) => buildHighlightDecorations(state.doc),
          apply: (tr, old, _, newState) => {
            if (tr.docChanged || tr.getMeta(highlightTermsKey)) {
              return buildHighlightDecorations(newState.doc);
            }
            return old;
          },
        },
        props: {
          decorations(state) {
            return highlightTermsKey.getState(state);
          },
        },
      }),
    ];
  },
});
