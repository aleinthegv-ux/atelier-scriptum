import React from 'react';
import { ArrowUpRight, CalendarClock, FileText, MapPin } from 'lucide-react';
import { useStore } from '../store/useStore';
import { backlinks } from '../lib/mentions';
import { navigate } from '../lib/router';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { MonogramSeal } from './ui/Monogram';
import { StatusChip } from './ui/StatusChip';

export const Inspector: React.FC = () => {
  const inspector = useStore((s) => s.inspector);
  const closeInspector = useStore((s) => s.closeInspector);
  const project = useStore((s) => s.project);
  const characters = useStore((s) => s.characters);
  const places = useStore((s) => s.places);
  const events = useStore((s) => s.events);
  const docs = useStore((s) => s.docs);
  const setActiveDoc = useStore((s) => s.setActiveDoc);

  if (!inspector || !project) return null;

  let title = 'Ispettore';
  let subtitle = '';
  let content: React.ReactNode = null;

  if (inspector.kind === 'character') {
    const ch = characters.find((c) => c.id === inspector.id);
    if (!ch) return null;
    title = ch.name;
    subtitle = [ch.role, ch.archetype].filter(Boolean).join(' · ') || 'Personaggio';
    const links = backlinks(ch.id, docs, events);
    content = (
      <div className="space-y-5">
        <div className="flex items-center gap-3.5">
          <MonogramSeal
            name={ch.name}
            color={ch.sigilColor}
            portrait={ch.portrait}
            size="lg"
          />
          <div className="space-y-1">
            {ch.desire && (
              <p className="text-xs text-ink leading-relaxed">
                <span className="font-semibold text-ink-2">Desiderio: </span>
                {ch.desire}
              </p>
            )}
            {ch.flaw && (
              <p className="text-xs text-ink leading-relaxed">
                <span className="font-semibold text-ink-2">Difetto: </span>
                {ch.flaw}
              </p>
            )}
          </div>
        </div>

        {ch.physical && (
          <div>
            <h3 className="text-xs font-semibold text-ink-2 mb-1">Aspetto</h3>
            <p className="text-sm text-ink leading-relaxed">{ch.physical}</p>
          </div>
        )}
        {ch.arc && (
          <div>
            <h3 className="text-xs font-semibold text-ink-2 mb-1">Arco narrativo</h3>
            <p className="text-sm text-ink leading-relaxed">{ch.arc}</p>
          </div>
        )}
        {ch.notes && (
          <div>
            <h3 className="text-xs font-semibold text-ink-2 mb-1">Note</h3>
            <p className="text-sm text-ink leading-relaxed">{ch.notes}</p>
          </div>
        )}

        <div>
          <h3 className="text-xs font-semibold text-ink-2 mb-2">
            Compare nel manoscritto ({links.docs.length})
          </h3>
          {links.docs.length === 0 ? (
            <p className="text-xs text-ink-2">Nessuna scena collegata.</p>
          ) : (
            <div className="space-y-1.5">
              {links.docs.map(({ doc, count, isPov }) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setActiveDoc(doc.id);
                    navigate({
                      view: 'project',
                      projectId: project.id,
                      section: 'manoscritto',
                      itemId: doc.id,
                    });
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-paper/70 hover:bg-surface-2/80 border border-[var(--line)] text-left text-xs"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-ink-2 shrink-0" />
                    <span className="truncate font-medium text-ink">
                      {doc.title}
                    </span>
                  </span>
                  <span className="text-ink-2 shrink-0 tnum">
                    {isPov ? 'POV · ' : ''}
                    {count} {count === 1 ? 'menzione' : 'menzioni'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <Button
          variant="primary"
          className="w-full"
          onClick={() => {
            closeInspector();
            navigate({
              view: 'project',
              projectId: project.id,
              section: 'personaggi',
              itemId: ch.id,
            });
          }}
        >
          Apri scheda completa
          <ArrowUpRight className="w-4 h-4" />
        </Button>
      </div>
    );
  } else if (inspector.kind === 'place') {
    const pl = places.find((p) => p.id === inspector.id);
    if (!pl) return null;
    title = pl.name;
    subtitle = pl.kind || 'Luogo';
    const links = backlinks(pl.id, docs, events);
    content = (
      <div className="space-y-4">
        {pl.image && (
          <img
            src={pl.image}
            alt={pl.name}
            className="w-full h-40 object-cover rounded-xl border border-[var(--line)]"
          />
        )}
        <div className="grid grid-cols-1 gap-3 text-sm">
          {pl.sights && (
            <div className="p-3 rounded-xl bg-paper/70 border border-[var(--line)]">
              <div className="text-xs font-semibold text-ink-2 mb-0.5">Vista</div>
              <p className="text-ink leading-relaxed">{pl.sights}</p>
            </div>
          )}
          {pl.smells && (
            <div className="p-3 rounded-xl bg-paper/70 border border-[var(--line)]">
              <div className="text-xs font-semibold text-ink-2 mb-0.5">Odori</div>
              <p className="text-ink leading-relaxed">{pl.smells}</p>
            </div>
          )}
          {pl.sounds && (
            <div className="p-3 rounded-xl bg-paper/70 border border-[var(--line)]">
              <div className="text-xs font-semibold text-ink-2 mb-0.5">Suoni</div>
              <p className="text-ink leading-relaxed">{pl.sounds}</p>
            </div>
          )}
          {(pl.atmosphere || pl.climate) && (
            <div className="p-3 rounded-xl bg-paper/70 border border-[var(--line)]">
              <div className="text-xs font-semibold text-ink-2 mb-0.5">
                Atmosfera e clima
              </div>
              <p className="text-ink leading-relaxed">
                {[pl.atmosphere, pl.climate].filter(Boolean).join(' · ')}
              </p>
            </div>
          )}
        </div>
        {links.docs.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-ink-2 mb-2">
              Scene collegate ({links.docs.length})
            </h3>
            <div className="space-y-1.5">
              {links.docs.map(({ doc }) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setActiveDoc(doc.id);
                    navigate({
                      view: 'project',
                      projectId: project.id,
                      section: 'manoscritto',
                      itemId: doc.id,
                    });
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-paper/70 hover:bg-surface-2/80 border border-[var(--line)] text-left text-xs text-ink"
                >
                  <MapPin className="w-3.5 h-3.5 text-sage shrink-0" />
                  <span className="truncate">{doc.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <Button
          variant="primary"
          className="w-full"
          onClick={() => {
            closeInspector();
            navigate({
              view: 'project',
              projectId: project.id,
              section: 'luoghi',
              itemId: pl.id,
            });
          }}
        >
          Apri scheda completa
          <ArrowUpRight className="w-4 h-4" />
        </Button>
      </div>
    );
  } else if (inspector.kind === 'event') {
    const ev = events.find((e) => e.id === inspector.id);
    if (!ev) return null;
    title = ev.title;
    subtitle = ev.dateLabel || 'Evento della Timeline';
    content = (
      <div className="space-y-4">
        {ev.description && (
          <p className="text-sm text-ink leading-relaxed">{ev.description}</p>
        )}
        {ev.characterIds.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-ink-2 mb-1.5">
              Personaggi coinvolti
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ev.characterIds.map((cid) => {
                const c = characters.find((x) => x.id === cid);
                if (!c) return null;
                return (
                  <span
                    key={cid}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface text-xs text-ink border border-[var(--line)]"
                  >
                    <MonogramSeal name={c.name} color={c.sigilColor} size="xs" />
                    {c.name}
                  </span>
                );
              })}
            </div>
          </div>
        )}
        {ev.docIds.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-ink-2 mb-1.5">
              Scene collegate
            </div>
            <div className="space-y-1.5">
              {ev.docIds.map((did) => {
                const d = docs.find((x) => x.id === did);
                if (!d) return null;
                return (
                  <button
                    key={did}
                    type="button"
                    onClick={() => {
                      setActiveDoc(d.id);
                      navigate({
                        view: 'project',
                        projectId: project.id,
                        section: 'manoscritto',
                        itemId: d.id,
                      });
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-paper/70 hover:bg-surface-2/80 border border-[var(--line)] text-left text-xs text-ink"
                  >
                    <CalendarClock className="w-3.5 h-3.5 text-brass shrink-0" />
                    <span className="truncate">{d.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <Button
          variant="primary"
          className="w-full"
          onClick={() => {
            closeInspector();
            navigate({
              view: 'project',
              projectId: project.id,
              section: 'timeline',
              itemId: ev.id,
            });
          }}
        >
          Mostra nella Timeline
          <ArrowUpRight className="w-4 h-4" />
        </Button>
      </div>
    );
  } else if (inspector.kind === 'doc') {
    const d = docs.find((x) => x.id === inspector.id);
    if (!d) return null;
    title = d.title;
    subtitle = `${d.wordCount} parole`;
    content = (
      <div className="space-y-4">
        <StatusChip status={d.status} />
        {d.synopsis && (
          <p className="text-sm text-ink leading-relaxed">{d.synopsis}</p>
        )}
        <p className="text-xs text-ink-2 leading-relaxed line-clamp-6">
          {d.text || 'Scena vuota.'}
        </p>
        <Button
          variant="primary"
          className="w-full"
          onClick={() => {
            setActiveDoc(d.id);
            closeInspector();
            navigate({
              view: 'project',
              projectId: project.id,
              section: 'manoscritto',
              itemId: d.id,
            });
          }}
        >
          Apri nel Manoscritto
          <ArrowUpRight className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <Sheet
      open={Boolean(inspector)}
      onClose={closeInspector}
      title={title}
      subtitle={subtitle}
      modal={false}
    >
      {content}
    </Sheet>
  );
};
