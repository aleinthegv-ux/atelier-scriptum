import React, { useState } from 'react';
import { CalendarClock, Columns2, FileText, MapPin, User, X } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { LABEL_COLORS } from '../../types';
import { ManuscriptEditor } from '../../editor/ManuscriptEditor';
import { IconButton } from '../../components/ui/Button';
import { MonogramSeal } from '../../components/ui/Monogram';

export const SplitPane: React.FC = () => {
  const splitTarget = useStore((s) => s.splitTarget);
  const setSplitTarget = useStore((s) => s.setSplitTarget);
  const setSplitOpen = useStore((s) => s.setSplitOpen);
  const docs = useStore((s) => s.docs);
  const activeDocId = useStore((s) => s.activeDocId);
  const characters = useStore((s) => s.characters);
  const places = useStore((s) => s.places);
  const events = useStore((s) => s.events);
  const project = useStore((s) => s.project);

  const [editable, setEditable] = useState(false);

  const scenes = docs
    .filter((d) => d.kind === 'scena' && d.id !== activeDocId)
    .sort((a, b) => a.order - b.order);

  const chosenDoc =
    scenes.find((s) => s.id === splitTarget.docId) ?? scenes[0] ?? null;

  const entityKind = splitTarget.entityKind ?? 'character';
  const chosenChar =
    characters.find((c) => c.id === splitTarget.entityId) ??
    characters[0] ??
    null;
  const chosenPlace =
    places.find((p) => p.id === splitTarget.entityId) ?? places[0] ?? null;

  return (
    <div className="h-full flex flex-col bg-surface/40 border-l border-[var(--line)] min-h-0">
      <div className="shrink-0 px-3 py-2 border-b border-[var(--line)] flex items-center justify-between gap-2 bg-surface/75">
        <div className="flex items-center gap-1 text-xs">
          <Columns2 className="w-3.5 h-3.5 text-brass mr-1" />
          {(
            [
              ['scena', 'Scena'],
              ['timeline', 'Timeline'],
              ['scheda', 'Scheda'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSplitTarget({ tab: id })}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                splitTarget.tab === id
                  ? 'bg-accent/16 text-accent-ink'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <IconButton
          size="sm"
          label="Chiudi vista affiancata"
          onClick={() => setSplitOpen(false)}
        >
          <X className="w-3.5 h-3.5" />
        </IconButton>
      </div>

      {splitTarget.tab === 'scena' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 px-3 py-2 border-b border-[var(--line)] flex items-center justify-between gap-2">
            <select
              value={chosenDoc?.id ?? ''}
              onChange={(e) => setSplitTarget({ docId: e.target.value })}
              className="h-7 px-2 rounded-lg bg-paper/85 border border-[var(--line)] text-xs text-ink flex-1 min-w-0"
            >
              {scenes.length === 0 ? (
                <option value="">Nessun’altra scena disponibile</option>
              ) : (
                scenes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))
              )}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs text-ink-2 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={editable}
                onChange={(e) => setEditable(e.target.checked)}
                className="accent-[rgb(var(--accent))]"
              />
              Modifica
            </label>
          </div>
          {chosenDoc ? (
            <div className="flex-1 min-h-0">
              <ManuscriptEditor doc={chosenDoc} readOnly={!editable} />
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-ink-2 p-6 text-center">
              Crea un’altra scena per consultarla affiancata.
            </div>
          )}
        </div>
      )}

      {splitTarget.tab === 'timeline' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 pb-20">
          {events.length === 0 ? (
            <div className="text-xs text-ink-2 text-center py-8">
              Nessun evento presente nella Timeline.
            </div>
          ) : (
            events.map((ev) => {
              const lane = project?.lanes.find((l) => l.id === ev.laneId);
              const colorHex = lane
                ? LABEL_COLORS[lane.color]?.hex
                : '#9A7B3E';
              return (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-paper/80 border border-[var(--line)] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: colorHex }}
                      />
                      {ev.title}
                    </span>
                    <span className="text-[11px] text-ink-2">
                      {ev.dateLabel}
                    </span>
                  </div>
                  {ev.description && (
                    <p className="text-xs text-ink-2 leading-relaxed">
                      {ev.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1 text-[10px] text-ink-2">
                    {lane && <span>{lane.name}</span>}
                    {ev.docIds.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {ev.docIds.length} scene
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {splitTarget.tab === 'scheda' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 px-3 py-2 border-b border-[var(--line)] flex items-center gap-2">
            <div className="inline-flex rounded-lg bg-surface-2/70 p-0.5 text-xs">
              <button
                type="button"
                onClick={() =>
                  setSplitTarget({
                    entityKind: 'character',
                    entityId: characters[0]?.id,
                  })
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md ${
                  entityKind === 'character'
                    ? 'bg-paper text-ink font-medium shadow-sm'
                    : 'text-ink-2'
                }`}
              >
                <User className="w-3 h-3" /> Personaggi
              </button>
              <button
                type="button"
                onClick={() =>
                  setSplitTarget({
                    entityKind: 'place',
                    entityId: places[0]?.id,
                  })
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md ${
                  entityKind === 'place'
                    ? 'bg-paper text-ink font-medium shadow-sm'
                    : 'text-ink-2'
                }`}
              >
                <MapPin className="w-3 h-3" /> Luoghi
              </button>
            </div>

            <select
              value={
                entityKind === 'character'
                  ? chosenChar?.id ?? ''
                  : chosenPlace?.id ?? ''
              }
              onChange={(e) => setSplitTarget({ entityId: e.target.value })}
              className="h-7 px-2 rounded-lg bg-paper/85 border border-[var(--line)] text-xs text-ink flex-1 min-w-0"
            >
              {entityKind === 'character'
                ? characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))
                : places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-20">
            {entityKind === 'character' ? (
              chosenChar ? (
                <>
                  <div className="flex items-center gap-3">
                    <MonogramSeal
                      name={chosenChar.name}
                      color={chosenChar.sigilColor}
                      portrait={chosenChar.portrait}
                    />
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-ink">
                        {chosenChar.name}
                      </h3>
                      <p className="text-xs text-ink-2">
                        {[chosenChar.role, chosenChar.archetype]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>
                  {[
                    ['Desiderio', chosenChar.desire],
                    ['Difetto fatale', chosenChar.flaw],
                    ['Arco', chosenChar.arc],
                    ['Tratti fisici', chosenChar.physical],
                    ['Psicologia', chosenChar.psychology],
                    ['Note', chosenChar.notes],
                  ]
                    .filter(([, v]) => Boolean(v))
                    .map(([k, v]) => (
                      <div key={k} className="space-y-0.5">
                        <div className="text-xs font-semibold text-ink-2">
                          {k}
                        </div>
                        <p className="text-sm text-ink leading-relaxed">{v}</p>
                      </div>
                    ))}
                </>
              ) : (
                <p className="text-xs text-ink-2">
                  Nessun personaggio creato.
                </p>
              )
            ) : chosenPlace ? (
              <>
                <div>
                  <h3 className="font-display text-2xl font-semibold text-ink">
                    {chosenPlace.name}
                  </h3>
                  <p className="text-xs text-ink-2">{chosenPlace.kind}</p>
                </div>
                {[
                  ['Vista', chosenPlace.sights],
                  ['Odori', chosenPlace.smells],
                  ['Suoni', chosenPlace.sounds],
                  ['Atmosfera', chosenPlace.atmosphere],
                  ['Clima', chosenPlace.climate],
                  ['Note', chosenPlace.notes],
                ]
                  .filter(([, v]) => Boolean(v))
                  .map(([k, v]) => (
                    <div key={k} className="space-y-0.5">
                      <div className="text-xs font-semibold text-ink-2">
                        {k}
                      </div>
                      <p className="text-sm text-ink leading-relaxed">{v}</p>
                    </div>
                  ))}
              </>
            ) : (
              <p className="text-xs text-ink-2">Nessun luogo creato.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
