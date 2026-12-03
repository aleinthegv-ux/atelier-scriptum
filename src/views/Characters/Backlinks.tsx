import React from 'react';
import { CalendarClock, FileText, MapPin } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { backlinks } from '../../lib/mentions';
import { navigate } from '../../lib/router';

export const BacklinksList: React.FC<{
  entityId: string;
}> = ({ entityId }) => {
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const events = useStore((s) => s.events);
  const setActiveDoc = useStore((s) => s.setActiveDoc);

  if (!project) return null;
  const links = backlinks(entityId, docs, events);

  return (
    <div className="space-y-4 pt-4 border-t border-[var(--line)]">
      <div>
        <h3 className="text-xs font-semibold text-ink-2 mb-2">
          Scene nel manoscritto ({links.docs.length})
        </h3>
        {links.docs.length === 0 ? (
          <p className="text-xs text-ink-2">
            Nessuna scena collegata finora. Usa @ nel testo o imposta POV/Luogo.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {links.docs.map(({ doc, count, isPov, isPlace }) => {
              const part = doc.parentId
                ? docs.find((d) => d.id === doc.parentId)
                : null;
              return (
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
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-paper/80 hover:bg-surface-2/80 border border-[var(--line)] text-left"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-accent-ink shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-ink truncate">
                        {doc.title}
                      </span>
                      {part && (
                        <span className="block text-[10px] text-ink-2 truncate">
                          {part.title}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0 text-[11px] text-ink-2 tnum">
                    {isPov && (
                      <span className="px-1.5 py-0.5 rounded bg-accent/14 text-accent-ink text-[10px] font-medium">
                        POV
                      </span>
                    )}
                    {isPlace && (
                      <MapPin className="w-3 h-3 text-sage" />
                    )}
                    {count > 0 && (
                      <span>
                        {count} {count === 1 ? 'menz.' : 'menz.'}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <h3 className="text-xs font-semibold text-ink-2 mb-2">
          Eventi nella Timeline ({links.events.length})
        </h3>
        {links.events.length === 0 ? (
          <p className="text-xs text-ink-2">Nessun evento collegato.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {links.events.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() =>
                  navigate({
                    view: 'project',
                    projectId: project.id,
                    section: 'timeline',
                    itemId: ev.id,
                  })
                }
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-paper/80 hover:bg-surface-2/80 border border-[var(--line)] text-left"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <CalendarClock className="w-3.5 h-3.5 text-brass shrink-0" />
                  <span className="text-xs font-medium text-ink truncate">
                    {ev.title}
                  </span>
                </span>
                <span className="text-[11px] text-ink-2 shrink-0">
                  {ev.dateLabel}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
