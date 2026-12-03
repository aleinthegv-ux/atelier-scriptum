import React from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { LABEL_COLORS, type LabelColor, type TimelineEvent } from '../../types';
import { navigate } from '../../lib/router';
import { Sheet } from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { FieldLabel, Input, Select, TextArea } from '../../components/ui/Field';

export const EventEditor: React.FC<{
  event: TimelineEvent | null;
  onClose: () => void;
}> = ({ event, onClose }) => {
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const characters = useStore((s) => s.characters);
  const places = useStore((s) => s.places);
  const updateEvent = useStore((s) => s.updateEvent);
  const deleteEvent = useStore((s) => s.deleteEvent);
  const setActiveDoc = useStore((s) => s.setActiveDoc);

  if (!event || !project) return null;

  const scenes = docs
    .filter((d) => d.kind === 'scena')
    .sort((a, b) => a.order - b.order);

  const toggleDoc = (docId: string) => {
    const exists = event.docIds.includes(docId);
    const next = exists
      ? event.docIds.filter((id) => id !== docId)
      : [...event.docIds, docId];
    void updateEvent(event.id, { docIds: next });
  };

  const toggleChar = (charId: string) => {
    const exists = event.characterIds.includes(charId);
    const next = exists
      ? event.characterIds.filter((id) => id !== charId)
      : [...event.characterIds, charId];
    void updateEvent(event.id, { characterIds: next });
  };

  return (
    <Sheet
      open={Boolean(event)}
      onClose={onClose}
      title={event.title || 'Evento'}
      subtitle={event.dateLabel || 'Dettagli evento'}
      modal={false}
      widthClass="w-full sm:w-[420px]"
    >
      <div className="space-y-4">
        <FieldLabel label="Titolo evento">
          <Input
            value={event.title}
            onChange={(e) =>
              void updateEvent(event.id, { title: e.target.value })
            }
          />
        </FieldLabel>

        <div className="grid grid-cols-2 gap-3">
          <FieldLabel label="Data o momento narrativo">
            <Input
              value={event.dateLabel}
              onChange={(e) =>
                void updateEvent(event.id, { dateLabel: e.target.value })
              }
              placeholder="Es. Giorno 3 · Atto II"
            />
          </FieldLabel>
          <FieldLabel label="Traccia">
            <Select
              value={event.laneId}
              onChange={(e) =>
                void updateEvent(event.id, { laneId: e.target.value })
              }
            >
              {project.lanes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </FieldLabel>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FieldLabel label="Luogo">
            <Select
              value={event.placeId ?? ''}
              onChange={(e) =>
                void updateEvent(event.id, {
                  placeId: e.target.value || null,
                })
              }
            >
              <option value="">Nessun luogo</option>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </FieldLabel>

          <FieldLabel label="Colore scheda">
            <Select
              value={event.color ?? ''}
              onChange={(e) =>
                void updateEvent(event.id, {
                  color: (e.target.value || null) as LabelColor | null,
                })
              }
            >
              <option value="">Eredita traccia</option>
              {(Object.keys(LABEL_COLORS) as LabelColor[]).map((k) => (
                <option key={k} value={k}>
                  {LABEL_COLORS[k].name}
                </option>
              ))}
            </Select>
          </FieldLabel>
        </div>

        <FieldLabel label="Descrizione">
          <TextArea
            rows={3}
            value={event.description}
            onChange={(e) =>
              void updateEvent(event.id, { description: e.target.value })
            }
          />
        </FieldLabel>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-ink-2 block">
            Scene collegate ({event.docIds.length})
          </span>
          <div className="max-h-36 overflow-y-auto rounded-xl border border-[var(--line)] bg-paper/65 p-2 space-y-1">
            {scenes.length === 0 ? (
              <p className="text-xs text-ink-2 p-1">Nessuna scena presente.</p>
            ) : (
              scenes.map((sc) => {
                const checked = event.docIds.includes(sc.id);
                return (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg hover:bg-surface-2/60 text-xs"
                  >
                    <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDoc(sc.id)}
                        className="accent-[rgb(var(--accent))]"
                      />
                      <span className="truncate text-ink">{sc.title}</span>
                    </label>
                    {checked && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDoc(sc.id);
                          navigate({
                            view: 'project',
                            projectId: project.id,
                            section: 'manoscritto',
                            itemId: sc.id,
                          });
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-accent-ink hover:underline shrink-0"
                      >
                        Apri scena
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-ink-2 block">
            Personaggi coinvolti ({event.characterIds.length})
          </span>
          <div className="flex flex-wrap gap-1.5">
            {characters.map((c) => {
              const active = event.characterIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleChar(c.id)}
                  className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                    active
                      ? 'bg-accent/16 border-accent/50 text-accent-ink font-medium'
                      : 'bg-paper/70 border-[var(--line)] text-ink-2 hover:text-ink'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--line)] flex justify-between">
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              void deleteEvent(event.id, true);
              onClose();
            }}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Elimina evento
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Chiudi
          </Button>
        </div>
      </div>
    </Sheet>
  );
};
