import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { moveOrReorderScene } from '../../lib/reorder';
import { navigate } from '../../lib/router';
import { formatNumber } from '../../lib/format';
import type { Doc } from '../../types';
import { Spotlight } from '../../components/ui/Spotlight';
import { LabelDot, StatusChip } from '../../components/ui/StatusChip';
import { MonogramSeal } from '../../components/ui/Monogram';

export const Corkboard: React.FC = () => {
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const characters = useStore((s) => s.characters);
  const updateDocMeta = useStore((s) => s.updateDocMeta);
  const batchUpdateDocs = useStore((s) => s.batchUpdateDocs);
  const createDoc = useStore((s) => s.createDoc);
  const setActiveDoc = useStore((s) => s.setActiveDoc);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [editingSynopsisId, setEditingSynopsisId] = useState<string | null>(
    null
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const parts = useMemo(
    () =>
      docs
        .filter((d) => d.kind === 'parte')
        .sort((a, b) => a.order - b.order),
    [docs]
  );

  const groups = useMemo(() => {
    const out: Array<{ part: Doc | null; scenes: Doc[] }> = [];
    const orphans = docs
      .filter((d) => d.kind === 'scena' && !d.parentId)
      .sort((a, b) => a.order - b.order);
    if (orphans.length > 0) out.push({ part: null, scenes: orphans });

    for (const part of parts) {
      const children = docs
        .filter((d) => d.kind === 'scena' && d.parentId === part.id)
        .sort((a, b) => a.order - b.order);
      out.push({ part, scenes: children });
    }
    return out;
  }, [docs, parts]);

  if (!project) return null;

  const handleDragStart = (e: DragStartEvent) => {
    setDraggingId(String(e.active.id));
  };

  const handleDragEnd = async (e: DragEndEvent) => {
    setDraggingId(null);
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const updated = moveOrReorderScene(
      docs,
      String(active.id),
      String(over.id)
    );
    await batchUpdateDocs(updated);
  };

  const draggingDoc = draggingId
    ? docs.find((d) => d.id === draggingId)
    : null;

  return (
    <div className="space-y-8">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={(e) => void handleDragEnd(e)}
      >
        {groups.map(({ part, scenes }) => (
          <section key={part?.id ?? 'orphans'} className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {part ? part.title : 'Scene indipendenti'}
              </h2>
              {part && (
                <button
                  type="button"
                  onClick={() =>
                    void createDoc({ kind: 'scena', parentId: part.id })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi scena
                </button>
              )}
            </div>

            <SortableContext
              items={scenes.map((s) => s.id)}
              strategy={rectSortingStrategy}
            >
              {scenes.length === 0 ? (
                <p className="text-xs text-ink-2 italic py-3">
                  Nessuna scena in questa sezione.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {scenes.map((scene) => {
                    const pov = scene.povId
                      ? characters.find((c) => c.id === scene.povId)
                      : undefined;
                    return (
                      <SortableIndexCard
                        key={scene.id}
                        scene={scene}
                        pov={pov}
                        editing={editingSynopsisId === scene.id}
                        onStartEdit={() => setEditingSynopsisId(scene.id)}
                        onStopEdit={() => setEditingSynopsisId(null)}
                        onSynopsisChange={(synopsis) =>
                          void updateDocMeta(scene.id, { synopsis })
                        }
                        onOpen={() => {
                          setActiveDoc(scene.id);
                          navigate({
                            view: 'project',
                            projectId: project.id,
                            section: 'manoscritto',
                            itemId: scene.id,
                          });
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </SortableContext>
          </section>
        ))}

        <DragOverlay>
          {draggingDoc ? (
            <div className="glass rounded-2xl p-4 w-64 shadow-xl">
              <div className="font-display text-lg font-semibold text-ink">
                {draggingDoc.title}
              </div>
              <p className="text-xs text-ink-2 line-clamp-2 mt-1">
                {draggingDoc.synopsis || 'Senza sinossi'}
              </p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
};

const SortableIndexCard: React.FC<{
  scene: Doc;
  pov?: { name: string; sigilColor: Doc['label'] };
  editing: boolean;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onSynopsisChange: (s: string) => void;
  onOpen: () => void;
}> = ({
  scene,
  pov,
  editing,
  onStartEdit,
  onStopEdit,
  onSynopsisChange,
  onOpen,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: scene.id });

  return (
    <Spotlight
      as="article"
      className="rounded-2xl bg-paper ruled-card border border-[var(--line-strong)] p-4 min-h-[175px] flex flex-col justify-between transition-shadow hover:shadow-md"
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
      }}
    >
      <div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        className="relative z-10 flex-1 flex flex-col justify-between cursor-grab active:cursor-grabbing"
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <LabelDot color={scene.label} />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen();
                }}
                className="font-display text-lg font-semibold text-ink hover:text-accent-ink text-left truncate"
              >
                {scene.title}
              </button>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
              title="Apri scena"
              className="p-1 rounded-lg text-ink-2 hover:text-accent-ink shrink-0"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {editing ? (
            <textarea
              autoFocus
              rows={3}
              value={scene.synopsis}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => onSynopsisChange(e.target.value)}
              onBlur={onStopEdit}
              placeholder="Scrivi riassunto…"
              className="w-full rounded-lg bg-paper/95 border border-accent/45 p-1.5 text-xs text-ink focus:outline-none resize-none"
            />
          ) : (
            <p
              onDoubleClick={(e) => {
                e.stopPropagation();
                onStartEdit();
              }}
              title="Doppio clic per modificare la sinossi"
              className="text-xs text-ink-2 leading-[24px] line-clamp-3 cursor-text"
            >
              {scene.synopsis || (
                <span className="italic opacity-65">
                  Doppio clic per scrivere la sinossi…
                </span>
              )}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5 mt-2 border-t border-[var(--line)]">
          <div className="flex items-center gap-1.5">
            <StatusChip status={scene.status} />
            {pov && (
              <MonogramSeal
                name={pov.name}
                color={pov.sigilColor ?? 'ottone'}
                size="xs"
              />
            )}
          </div>
          <span className="text-[11px] font-mono text-ink-2 tnum">
            {formatNumber(scene.wordCount)} p.
          </span>
        </div>
      </div>
    </Spotlight>
  );
};
