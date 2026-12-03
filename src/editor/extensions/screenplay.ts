import { Node, mergeAttributes, type JSONContent } from '@tiptap/core';
import type { Editor } from '@tiptap/react';

export type ScreenplayBlockType =
  | 'sceneHeading'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition';

export const SCREENPLAY_LABELS: Record<ScreenplayBlockType, string> = {
  sceneHeading: 'Intestazione scena',
  action: 'Azione',
  character: 'Personaggio',
  parenthetical: 'Parentetica',
  dialogue: 'Dialogo',
  transition: 'Transizione',
};

const NEXT_ON_ENTER: Record<ScreenplayBlockType, ScreenplayBlockType> = {
  sceneHeading: 'action',
  action: 'action',
  character: 'dialogue',
  parenthetical: 'dialogue',
  dialogue: 'action',
  transition: 'sceneHeading',
};

const TAB_CYCLE: ScreenplayBlockType[] = [
  'action',
  'character',
  'transition',
  'sceneHeading',
];

export const ScreenplayDocument = Node.create({
  name: 'doc',
  topNode: true,
  content: 'screenplayBlock+',
});

export interface ScreenplayRefState {
  autocompleteOpen: boolean;
}

export const screenplayAutocompleteRef: ScreenplayRefState = {
  autocompleteOpen: false,
};

function createScreenplayBlock(name: ScreenplayBlockType) {
  return Node.create({
    name,
    group: 'block screenplayBlock',
    content: 'inline*',
    defining: true,
    parseHTML() {
      return [{ tag: `p[data-sp="${name}"]` }];
    },
    renderHTML({ HTMLAttributes }) {
      return [
        'p',
        mergeAttributes(HTMLAttributes, { 'data-sp': name }),
        0,
      ];
    },
  });
}

export const SceneHeadingNode = createScreenplayBlock('sceneHeading');
export const ActionNode = createScreenplayBlock('action');
export const CharacterNode = createScreenplayBlock('character');
export const ParentheticalNode = createScreenplayBlock('parenthetical');
export const DialogueNode = createScreenplayBlock('dialogue');
export const TransitionNode = createScreenplayBlock('transition');

export function getActiveScreenplayType(editor: Editor): ScreenplayBlockType {
  const { $from } = editor.state.selection;
  const name = $from.parent.type.name as ScreenplayBlockType;
  return name in SCREENPLAY_LABELS ? name : 'action';
}

export function setScreenplayBlockType(
  editor: Editor,
  type: ScreenplayBlockType
): boolean {
  return editor.chain().focus().setNode(type).run();
}

export const ScreenplayKeymap = Node.create({
  name: 'screenplayKeymap',
  addKeyboardShortcuts() {
    const cycleTab = (reverse: boolean) => {
      if (screenplayAutocompleteRef.autocompleteOpen) return false;
      const cur = getActiveScreenplayType(this.editor);
      if (cur === 'dialogue') {
        return setScreenplayBlockType(this.editor, 'parenthetical');
      }
      if (cur === 'parenthetical') {
        return setScreenplayBlockType(this.editor, 'dialogue');
      }
      const idx = TAB_CYCLE.indexOf(cur);
      const base = idx === -1 ? 0 : idx;
      const next =
        TAB_CYCLE[
          (base + (reverse ? TAB_CYCLE.length - 1 : 1)) % TAB_CYCLE.length
        ];
      return setScreenplayBlockType(this.editor, next);
    };

    return {
      Enter: () => {
        if (screenplayAutocompleteRef.autocompleteOpen) return false;
        const { state } = this.editor;
        const { $from, empty } = state.selection;
        const curType = $from.parent.type.name as ScreenplayBlockType;
        if (!(curType in NEXT_ON_ENTER)) return false;

        const isEmptyNode = $from.parent.content.size === 0;
        if (
          empty &&
          isEmptyNode &&
          (curType === 'character' || curType === 'dialogue' || curType === 'parenthetical')
        ) {
          return this.editor.commands.setNode('action');
        }

        const nextType = NEXT_ON_ENTER[curType];
        const atEnd = $from.parentOffset === $from.parent.content.size;

        if (atEnd) {
          return this.editor
            .chain()
            .splitBlock()
            .setNode(nextType)
            .run();
        }
        return this.editor.chain().splitBlock().run();
      },
      Tab: () => cycleTab(false),
      'Shift-Tab': () => cycleTab(true),
      'Mod-1': () => setScreenplayBlockType(this.editor, 'sceneHeading'),
      'Mod-2': () => setScreenplayBlockType(this.editor, 'action'),
      'Mod-3': () => setScreenplayBlockType(this.editor, 'character'),
      'Mod-4': () => setScreenplayBlockType(this.editor, 'parenthetical'),
      'Mod-5': () => setScreenplayBlockType(this.editor, 'dialogue'),
      'Mod-6': () => setScreenplayBlockType(this.editor, 'transition'),
    };
  },
});

export function convertContentForMode(
  content: JSONContent | null | undefined,
  targetMode: 'romanzo' | 'sceneggiatura' | 'poesia'
): JSONContent {
  const nodes = content?.content ?? [];
  if (targetMode === 'sceneggiatura') {
    const spTypes = new Set([
      'sceneHeading',
      'action',
      'character',
      'parenthetical',
      'dialogue',
      'transition',
    ]);
    const mapped: JSONContent[] = nodes.map((n) => {
      if (n.type && spTypes.has(n.type)) return n;
      return {
        type: 'action',
        content: n.content,
      };
    });
    return {
      type: 'doc',
      content: mapped.length ? mapped : [{ type: 'action' }],
    };
  }

  // Convert screenplay nodes to paragraphs
  const mapped: JSONContent[] = nodes.map((n) => {
    if (
      n.type &&
      [
        'sceneHeading',
        'action',
        'character',
        'parenthetical',
        'dialogue',
        'transition',
      ].includes(n.type)
    ) {
      return {
        type: 'paragraph',
        content: n.content,
      };
    }
    return n;
  });
  return {
    type: 'doc',
    content: mapped.length ? mapped : [{ type: 'paragraph' }],
  };
}
