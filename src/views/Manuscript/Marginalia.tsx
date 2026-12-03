import React, { useState } from 'react';
import { Plus, StickyNote, Trash2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { Note, NoteColor } from '../../types';
import { formatRelativeTime } from '../../lib/format';

const NOTE_STYLES: Record<
  NoteColor,
  { bg: string; border: string; swatch: string; label: string }
> = {
  ottone: {
    bg: 'bg-[#F5EBD2] dark:bg-[#332A1B]',
    border: 'border-[#C6A764]/45',
    swatch: '#9A7B3E',
    label: 'Ottone',
  },
  salvia: {
    bg: 'bg-[#E3ECE3] dark:bg-[#222D25]',
    border: 'border-[#4F6554]/40',
    swatch: '#4F6554',
    label: 'Salvia',
  },
  terracotta: {
    bg: 'bg-[#F5E3D8] dark:bg-[#36241B]',
    border: 'border-[#B56733]/40',
    swatch: '#B56733',
    label: 'Terracotta',
  },
  carta: {
    bg: 'bg-paper',
    border: 'border-[var(--line-strong)]',
    swatch: '#9D9082',
    label: 'Carta',
  },
};

export const Marginalia: React.FC<{
  docId: string;
  capturedSelection: string;
}> = ({ docId, capturedSelection }) => {
  const notes = useStore((s) => s.notes);
  const addNote = useStore((s) => s.addNote);
  const updateNote = useStore((s) => s.updateNote);
  const deleteNote = useStore((s) => s.deleteNote);
  const setHighlightTerms = useStore((s) => s.setHighlightTerms);

  const [draft, setDraft] = useState('');
  const [color, setColor] = useState<NoteColor>('ottone');

  const docNotes = notes.filter((n) => n.docId === docId);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    await addNote(docId, draft.trim(), capturedSelection, color);
    setDraft('');
  };

  return (
    <div className="h-full flex flex-col bg-surface/55 border-l border-[var(--line)]">
      <div className="px-3.5 py-2.5 border-b border-[var(--line)] flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-2">
          <StickyNote className="w-3.5 h-3.5 text-brass" />
          Note a margine ({docNotes.length})
        </span>
      </div>

      <form
        onSubmit={handleAdd}
        className="p-3 border-b border-[var(--line)] space-y-2"
      >
        {capturedSelection && (
          <div className="text-[11px] italic text-ink-2 px-2 py-1 rounded-lg bg-paper/75 border border-[var(--line)] line-clamp-2">
            «{capturedSelection}»
          </div>
        )}
        <textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Appunto a margine su questa scena…"
          className="w-full rounded-xl bg-paper/85 border border-[var(--line)] px-2.5 py-2 text-xs text-ink placeholder:text-ink-2/60 focus:outline-none focus:border-accent/55 resize-none"
        />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {(Object.keys(NOTE_STYLES) as NoteColor[]).map((c) => (
              <button
                key={c}
                type="button"
                title={NOTE_STYLES[c].label}
                onClick={() => setColor(c)}
                className={`w-4 h-4 rounded-full border transition-transform ${
                  color === c
                    ? 'scale-110 ring-2 ring-accent/60'
                    : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: NOTE_STYLES[c].swatch }}
              />
            ))}
          </div>
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-strong text-[rgb(var(--on-accent))] text-xs font-medium disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            Aggiungi
          </button>
        </div>
      </form>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 pb-20">
        {docNotes.length === 0 ? (
          <p className="text-xs text-ink-2 text-center py-6 leading-relaxed">
            Nessun appunto su questa scena. Seleziona un brano nel testo per
            ancorare una nota.
          </p>
        ) : (
          docNotes.map((n: Note, idx) => {
            const st = NOTE_STYLES[n.color] ?? NOTE_STYLES.ottone;
            const tilt = idx % 2 === 0 ? '-rotate-[0.45deg]' : 'rotate-[0.45deg]';
            return (
              <div
                key={n.id}
                className={`rounded-xl border p-3 shadow-sm transition-transform hover:rotate-0 ${st.bg} ${st.border} ${tilt}`}
              >
                {n.anchorText && (
                  <button
                    type="button"
                    onClick={() => setHighlightTerms([n.anchorText])}
                    title="Evidenzia nel testo"
                    className="block w-full text-left text-[11px] italic text-ink-2 hover:text-accent-ink mb-1.5 pb-1 border-b border-black/10 truncate"
                  >
                    «{n.anchorText}»
                  </button>
                )}
                <textarea
                  rows={3}
                  value={n.text}
                  onChange={(e) =>
                    void updateNote(n.id, { text: e.target.value })
                  }
                  className="w-full bg-transparent text-xs text-ink leading-relaxed focus:outline-none resize-none"
                />
                <div className="flex items-center justify-between pt-1 text-[10px] text-ink-2">
                  <span>{formatRelativeTime(n.createdAt)}</span>
                  <div className="flex items-center gap-1.5">
                    {(Object.keys(NOTE_STYLES) as NoteColor[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => void updateNote(n.id, { color: c })}
                        aria-label={`Colore ${NOTE_STYLES[c].label}`}
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: NOTE_STYLES[c].swatch }}
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() => void deleteNote(n.id)}
                      aria-label="Elimina nota"
                      className="text-ink-2 hover:text-[#8A382C] p-0.5 ml-1"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
