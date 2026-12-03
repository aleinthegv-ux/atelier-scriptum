import React, { useEffect, useMemo, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useStore } from '../store/useStore';
import {
  getActiveScreenplayType,
  screenplayAutocompleteRef,
} from './extensions/screenplay';

const PREFIXES = ['INT. ', 'EST. ', 'INT./EST. '];
const TIMES = ['GIORNO', 'NOTTE', 'ALBA', 'TRAMONTO', 'CONTINUO'];

export const ScreenplayAutocomplete: React.FC<{
  editor: Editor | null;
}> = ({ editor }) => {
  const characters = useStore((s) => s.characters);
  const places = useStore((s) => s.places);
  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState(0);
  const [dismissedText, setDismissedText] = useState<string | null>(null);

  useEffect(() => {
    if (!editor) return;
    const bump = () => setTick((n) => n + 1);
    editor.on('selectionUpdate', bump);
    editor.on('update', bump);
    return () => {
      editor.off('selectionUpdate', bump);
      editor.off('update', bump);
    };
  }, [editor]);

  const suggestion = useMemo(() => {
    void tick;
    if (!editor || !editor.isFocused) return null;
    const blockType = getActiveScreenplayType(editor);
    const { $from } = editor.state.selection;
    const text = $from.parent.textContent;
    if (dismissedText === text) return null;

    let options: Array<{ label: string; apply: string }> = [];

    if (blockType === 'character') {
      const usedNames = new Set<string>();
      editor.state.doc.descendants((node) => {
        if (node.type.name === 'character' && node.textContent.trim()) {
          usedNames.add(node.textContent.trim().toUpperCase());
        }
      });
      for (const c of characters) {
        if (c.name.trim()) usedNames.add(c.name.trim().toUpperCase());
      }
      const q = text.trim().toUpperCase();
      options = Array.from(usedNames)
        .filter((name) => (!q || name.startsWith(q)) && name !== q)
        .slice(0, 6)
        .map((name) => ({ label: name, apply: name }));
    } else if (blockType === 'sceneHeading') {
      const upper = text.toUpperCase();
      if (!upper.trim()) {
        options = PREFIXES.map((p) => ({ label: p.trim(), apply: p }));
      } else if (upper.includes(' — ') || upper.includes(' - ')) {
        const sep = upper.includes(' — ') ? ' — ' : ' - ';
        const idx = upper.lastIndexOf(sep);
        const head = text.slice(0, idx) + ' — ';
        const tail = upper.slice(idx + sep.length).trim();
        options = TIMES.filter((t) => !tail || (t.startsWith(tail) && t !== tail)).map(
          (t) => ({ label: t, apply: head + t })
        );
      } else {
        const matchedPrefix = PREFIXES.find((p) => upper.startsWith(p));
        if (matchedPrefix) {
          const rest = upper.slice(matchedPrefix.length).trim();
          options = places
            .map((p) => p.name.toUpperCase())
            .filter((name) => (!rest || name.includes(rest)) && name !== rest)
            .slice(0, 6)
            .map((name) => ({
              label: name,
              apply: `${matchedPrefix}${name} — `,
            }));
        }
      }
    }

    if (options.length === 0) return null;

    let coords = { left: 100, bottom: 160 };
    try {
      const pos = editor.view.coordsAtPos($from.pos);
      coords = { left: pos.left, bottom: pos.bottom };
    } catch {
      return null;
    }

    return { options, coords, from: $from.start(), to: $from.end(), text };
  }, [editor, tick, characters, places, dismissedText]);

  useEffect(() => {
    screenplayAutocompleteRef.autocompleteOpen = Boolean(suggestion);
    return () => {
      screenplayAutocompleteRef.autocompleteOpen = false;
    };
  }, [suggestion]);

  useEffect(() => {
    setSelected(0);
  }, [suggestion?.text]);

  useEffect(() => {
    if (!suggestion || !editor) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((i) => (i + 1) % suggestion.options.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected(
          (i) => (i - 1 + suggestion.options.length) % suggestion.options.length
        );
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setDismissedText(suggestion.text);
      } else if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const chosen = suggestion.options[selected];
        if (chosen) {
          editor
            .chain()
            .focus()
            .insertContentAt({ from: suggestion.from, to: suggestion.to }, chosen.apply)
            .run();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [suggestion, selected, editor]);

  if (!suggestion || !editor) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: Math.min(suggestion.coords.left, window.innerWidth - 260),
        top: Math.min(suggestion.coords.bottom + 6, window.innerHeight - 200),
        zIndex: 60,
      }}
      className="glass rounded-xl p-1.5 w-60 font-script text-xs shadow-lg"
    >
      {suggestion.options.map((opt, idx) => (
        <button
          key={opt.label}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            editor
              .chain()
              .focus()
              .insertContentAt(
                { from: suggestion.from, to: suggestion.to },
                opt.apply
              )
              .run();
          }}
          className={`w-full text-left px-2.5 py-1.5 rounded-lg truncate ${
            idx === selected
              ? 'bg-accent/18 text-ink font-bold'
              : 'text-ink-2 hover:text-ink hover:bg-surface/70'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
};
