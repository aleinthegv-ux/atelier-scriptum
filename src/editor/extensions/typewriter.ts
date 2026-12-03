import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { useStore } from '../../store/useStore';

export const Typewriter = Extension.create({
  name: 'typewriter',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('typewriterScroll'),
        view() {
          return {
            update(view, prevState) {
              if (!useStore.getState().typewriter) return;
              if (
                prevState.selection.eq(view.state.selection) &&
                prevState.doc.eq(view.state.doc)
              ) {
                return;
              }
              if (!view.hasFocus()) return;
              requestAnimationFrame(() => {
                try {
                  const scroller = view.dom.closest('.editor-scroll-container');
                  if (!scroller) return;
                  const coords = view.coordsAtPos(view.state.selection.head);
                  const rect = scroller.getBoundingClientRect();
                  const targetCenter = rect.top + rect.height / 2;
                  const delta = coords.top - targetCenter;
                  if (Math.abs(delta) > 12) {
                    scroller.scrollBy({ top: delta, behavior: 'smooth' });
                  }
                } catch {
                  // ignore out-of-range coords
                }
              });
            },
          };
        },
      }),
    ];
  },
});
