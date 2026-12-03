import Mention from '@tiptap/extension-mention';
import { ReactRenderer } from '@tiptap/react';
import { useStore } from '../../store/useStore';
import { fuzzyScore } from '../../lib/fuzzy';
import {
  MentionList,
  type MentionCandidate,
  type MentionListHandle,
} from '../MentionList';

export const EntityMention = Mention.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      kind: {
        default: 'character',
        parseHTML: (el) => el.getAttribute('data-kind') || 'character',
        renderHTML: (attrs) => ({
          'data-kind': attrs.kind || 'character',
          'data-id': attrs.id || '',
        }),
      },
    };
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      {
        ...HTMLAttributes,
        class: 'mention',
        'data-kind': node.attrs.kind || 'character',
        'data-id': node.attrs.id || '',
      },
      `@${node.attrs.label ?? node.attrs.id}`,
    ];
  },
}).configure({
  HTMLAttributes: {
    class: 'mention',
  },
  suggestion: {
    char: '@',
    allowSpaces: true,
    items: ({ query }): MentionCandidate[] => {
      const state = useStore.getState();
      const filterGroup = <T,>(
        arr: T[],
        mapFn: (item: T) => MentionCandidate
      ): MentionCandidate[] => {
        const mapped = arr.map(mapFn);
        if (!query.trim()) return mapped.slice(0, 8);
        return mapped
          .map((c) => ({ c, s: fuzzyScore(query, c.label) }))
          .filter((x) => x.s >= 0)
          .sort((a, b) => b.s - a.s)
          .slice(0, 8)
          .map((x) => x.c);
      };

      const chars = filterGroup(state.characters, (c) => ({
        id: c.id,
        label: c.name,
        kind: 'character',
        detail: c.role || undefined,
      }));
      const places = filterGroup(state.places, (p) => ({
        id: p.id,
        label: p.name,
        kind: 'place',
        detail: p.kind || undefined,
      }));
      const events = filterGroup(state.events, (e) => ({
        id: e.id,
        label: e.title,
        kind: 'event',
        detail: e.dateLabel || undefined,
      }));

      return [...chars, ...places, ...events];
    },
    render: () => {
      let component: ReactRenderer<MentionListHandle> | null = null;
      let wrapper: HTMLDivElement | null = null;

      const positionWrapper = (clientRect?: (() => DOMRect | null) | null) => {
        if (!wrapper || !clientRect) return;
        const rect = clientRect();
        if (!rect) return;
        const left = Math.min(rect.left, window.innerWidth - 304);
        const top =
          rect.bottom + 8 + 260 > window.innerHeight
            ? Math.max(8, rect.top - 260)
            : rect.bottom + 8;
        wrapper.style.left = `${Math.max(8, left)}px`;
        wrapper.style.top = `${top}px`;
      };

      return {
        onStart: (props) => {
          wrapper = document.createElement('div');
          wrapper.style.position = 'fixed';
          wrapper.style.zIndex = '70';
          document.body.appendChild(wrapper);

          component = new ReactRenderer(MentionList, {
            props,
            editor: props.editor,
          });
          wrapper.appendChild(component.element);
          positionWrapper(props.clientRect);
        },
        onUpdate: (props) => {
          component?.updateProps(props);
          positionWrapper(props.clientRect);
        },
        onKeyDown: (props) => {
          if (props.event.key === 'Escape') {
            component?.destroy();
            wrapper?.remove();
            component = null;
            wrapper = null;
            return true;
          }
          return component?.ref?.onKeyDown(props) ?? false;
        },
        onExit: () => {
          component?.destroy();
          wrapper?.remove();
          component = null;
          wrapper = null;
        },
      };
    },
  },
});
