import React, { useState } from 'react';
import { ChevronDown, ChevronRight, PanelLeft } from 'lucide-react';
import {
  LABEL_COLORS,
  STATUS_META,
  type Doc,
  type LabelColor,
  type Status,
} from '../../types';
import { useStore } from '../../store/useStore';
import { IconButton } from '../../components/ui/Button';

export const DocMetaBar: React.FC<{ doc: Doc }> = ({ doc }) => {
  const characters = useStore((s) => s.characters);
  const places = useStore((s) => s.places);
  const updateDocMeta = useStore((s) => s.updateDocMeta);
  const binderOpen = useStore((s) => s.binderOpen);
  const setBinderOpen = useStore((s) => s.setBinderOpen);

  const [synopsisOpen, setSynopsisOpen] = useState(Boolean(doc.synopsis));

  return (
    <div className="shrink-0 px-4 sm:px-6 py-2.5 border-b border-[var(--line)] bg-surface/55 space-y-2">
      <div className="flex items-center gap-2 min-w-0">
        <IconButton
          size="sm"
          label={binderOpen ? 'Nascondi struttura' : 'Mostra struttura'}
          active={binderOpen}
          onClick={() => setBinderOpen(!binderOpen)}
        >
          <PanelLeft className="w-4 h-4" />
        </IconButton>
        <input
          value={doc.title}
          onChange={(e) =>
            void updateDocMeta(doc.id, { title: e.target.value })
          }
          placeholder="Titolo scena…"
          className="font-display text-xl sm:text-2xl font-semibold text-ink bg-transparent focus:outline-none focus:bg-paper/60 rounded-lg px-2 py-0.5 min-w-0 w-full"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <select
            aria-label="Stato scena"
            value={doc.status}
            onChange={(e) =>
              void updateDocMeta(doc.id, { status: e.target.value as Status })
            }
            className="h-7 px-2 rounded-lg bg-paper/80 border border-[var(--line)] text-ink"
          >
            {(Object.keys(STATUS_META) as Status[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>

          <select
            aria-label="Etichetta colore"
            value={doc.label ?? ''}
            onChange={(e) =>
              void updateDocMeta(doc.id, {
                label: (e.target.value || null) as LabelColor | null,
              })
            }
            className="h-7 px-2 rounded-lg bg-paper/80 border border-[var(--line)] text-ink"
          >
            <option value="">Nessuna etichetta</option>
            {(Object.keys(LABEL_COLORS) as LabelColor[]).map((k) => (
              <option key={k} value={k}>
                {LABEL_COLORS[k].name}
              </option>
            ))}
          </select>

          <select
            aria-label="Punto di vista"
            value={doc.povId ?? ''}
            onChange={(e) =>
              void updateDocMeta(doc.id, { povId: e.target.value || null })
            }
            className="h-7 px-2 rounded-lg bg-paper/80 border border-[var(--line)] text-ink max-w-[140px]"
          >
            <option value="">POV: Nessuno</option>
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                POV: {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Luogo ambientazione"
            value={doc.placeId ?? ''}
            onChange={(e) =>
              void updateDocMeta(doc.id, { placeId: e.target.value || null })
            }
            className="h-7 px-2 rounded-lg bg-paper/80 border border-[var(--line)] text-ink max-w-[140px]"
          >
            <option value="">Luogo: Nessuno</option>
            {places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSynopsisOpen((v) => !v)}
            className="inline-flex items-center gap-1 h-7 px-2 rounded-lg text-ink-2 hover:text-ink hover:bg-surface-2/60"
          >
            {synopsisOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            Sinossi
          </button>
      </div>

      {synopsisOpen && (
        <textarea
          rows={2}
          value={doc.synopsis}
          onChange={(e) =>
            void updateDocMeta(doc.id, { synopsis: e.target.value })
          }
          placeholder="Breve riassunto della scena (visibile anche nella Bacheca indice)…"
          className="w-full rounded-xl bg-paper/75 border border-[var(--line)] px-3 py-1.5 text-xs text-ink placeholder:text-ink-2/60 focus:outline-none focus:border-accent/50 resize-none"
        />
      )}
    </div>
  );
};
