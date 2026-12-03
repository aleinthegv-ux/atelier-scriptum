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
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  FolderPlus,
  GripVertical,
  MoreHorizontal,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { moveOrReorderScene, reorderParts } from '../../lib/reorder';
import { formatNumber } from '../../lib/format';
import { STATUS_META, type Doc, type Status } from '../../types';
import { LabelDot, StatusChip } from '../../components/ui/StatusChip';
import { MonogramSeal } from '../../components/ui/Monogram';
import { Popover } from '../../components/ui/Popover';

export const BinderTree: React.FC<{
  onSelectScene?: () => void;
}> = ({ onSelectScene }) => {
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const characters = useStore((s) => s.characters);
  const activeDocId = useStore((s) => s.activeDocId);
  const setActiveDoc = useStore((s) => s.setActiveDoc);
  const createDoc = useStore((s) => s.createDoc);
  const duplicateDoc = useStore((s) => s.duplicateDoc);
  const updateDocMeta = useStore((s) => s.updateDocMeta);
  const batchUpdateDocs = useStore((s) => s.batchUpdateDocs);
  const deleteDocWithUndo = useStore((s) => s.deleteDocWithUndo);

  const [collapsedParts, setCollapsedParts] = useState<Record<string, boolean>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const parts = useMemo(
    () =>
      docs
        .filter((d) => d.kind === 'parte')
        .sort((a, b) => a.order - b.order),
    [docs]
  );

  const scenesByPart = useMemo(() => {
    const map = new Map<string, Doc[]>();
    for (const p of parts) map.set(p.id, []);
    const orphans: Doc[] = [];
    for (const d of docs) {
      if (d.kind !== 'scena') continue;
      if (d.parentId && map.has(d.parentId)) {
        map.get(d.parentId)!.push(d);
      } else {
        orphans.push(d);
      }
    }
    for (const list of map.values()) list.sort((a, b) => a.order - b.order);
    orphans.sort((a, b) => a.order - b.order);
    return { map, orphans };
  }, [docs, parts]);

  const totalWords = useMemo(
    () => docs.reduce((s, d) => (d.kind === 'scena' ? s + d.wordCount : s), 0),
    [docs]
  );
  const goalPct = project?.wordGoal
    ? Math.min(100, Math.round((totalWords / project.wordGoal) * 100))
    : 0;

  const handleDragStart = (event: DragStartEvent) => {
    setDraggingId(String(event.active.id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setDraggingId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeDoc = docs.find((d) => d.id === String(active.id));
    if (!activeDoc) return;

    if (activeDoc.kind === 'parte') {
      const updated = reorderParts(docs, String(active.id), String(over.id));
      await batchUpdateDocs(updated);
    } else {
      const updated = moveOrReorderScene(
        docs,
        String(active.id),
        String(over.id)
      );
      await batchUpdateDocs(updated);
    }
  };

  const draggingDoc = draggingId ? docs.find((d) => d.id === draggingId) : null;

  const startRename = (d: Doc) => {
    setRenamingId(d.id);
    setRenameVal(d.title);
  };

  const commitRename = async (d: Doc) => {
    setRenamingId(null);
    const trimmed = renameVal.trim();
    if (trimmed && trimmed !== d.title) {
      await updateDocMeta(d.id, { title: trimmed });
    }
  };

  return (
    <aside className="h-full flex flex-col bg-surface/90 border-r border-[var(--line)] select-none">
      {/* Header actions */}
      <div className="px-3 py-2.5 border-b border-[var(--line)] flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink-2">Struttura</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void createDoc({ kind: 'parte' })}
            title="Aggiungi parte o atto"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-ink-2 hover:text-ink hover:bg-surface-2/80"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            Parte
          </button>
          <button
            type="button"
            onClick={() =>
              void createDoc({ kind: 'scena' }).then(() => onSelectScene?.())
            }
            title="Aggiungi scena o capitolo"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-accent/14 text-accent-ink hover:bg-accent/22"
          >
            <Plus className="w-3.5 h-3.5" />
            Scena
          </button>
        </div>
      </div>

      {/* Tree */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 pb-20">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={(e) => void handleDragEnd(e)}
        >
          {scenesByPart.orphans.length > 0 && (
            <SortableContext
              items={scenesByPart.orphans.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-0.5">
                {scenesByPart.orphans.map((scene) => (
                  <SortableSceneRow
                    key={scene.id}
                    scene={scene}
                    active={scene.id === activeDocId}
                    characters={characters}
                    renaming={renamingId === scene.id}
                    renameVal={renameVal}
                    onRenameVal={setRenameVal}
                    onCommitRename={() => void commitRename(scene)}
                    onStartRename={() => startRename(scene)}
                    onSelect={() => {
                      setActiveDoc(scene.id);
                      onSelectScene?.();
                    }}
                    onDuplicate={() => void duplicateDoc(scene.id)}
                    onStatus={(status) =>
                      void updateDocMeta(scene.id, { status })
                    }
                    onDelete={() => void deleteDocWithUndo(scene.id)}
                  />
                ))}
              </div>
            </SortableContext>
          )}

          <SortableContext
            items={parts.map((p) => p.id)}
            strategy={verticalListSortingStrategy}
          >
            {parts.map((part) => {
              const children = scenesByPart.map.get(part.id) ?? [];
              const partWords = children.reduce(
                (sum, c) => sum + c.wordCount,
                0
              );
              const isCollapsed = Boolean(collapsedParts[part.id]);

              return (
                <SortablePartBlock
                  key={part.id}
                  part={part}
                  partWords={partWords}
                  collapsed={isCollapsed}
                  renaming={renamingId === part.id}
                  renameVal={renameVal}
                  onRenameVal={setRenameVal}
                  onCommitRename={() => void commitRename(part)}
                  onStartRename={() => startRename(part)}
                  onToggle={() =>
                    setCollapsedParts((s) => ({
                      ...s,
                      [part.id]: !s[part.id],
                    }))
                  }
                  onAddScene={() =>
                    void createDoc({ kind: 'scena', parentId: part.id }).then(
                      () => onSelectScene?.()
                    )
                  }
                  onDelete={() => void deleteDocWithUndo(part.id)}
                >
                  {!isCollapsed && (
                    <SortableContext
                      items={children.map((c) => c.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="pl-2 space-y-0.5 mt-0.5">
                        {children.length === 0 ? (
                          <div className="px-3 py-1.5 text-[11px] italic text-ink-2/70">
                            Nessuna scena
                          </div>
                        ) : (
                          children.map((scene) => (
                            <SortableSceneRow
                              key={scene.id}
                              scene={scene}
                              active={scene.id === activeDocId}
                              characters={characters}
                              renaming={renamingId === scene.id}
                              renameVal={renameVal}
                              onRenameVal={setRenameVal}
                              onCommitRename={() => void commitRename(scene)}
                              onStartRename={() => startRename(scene)}
                              onSelect={() => {
                                setActiveDoc(scene.id);
                                onSelectScene?.();
                              }}
                              onDuplicate={() => void duplicateDoc(scene.id)}
                              onStatus={(status) =>
                                void updateDocMeta(scene.id, { status })
                              }
                              onDelete={() => void deleteDocWithUndo(scene.id)}
                            />
                          ))
                        )}
                      </div>
                    </SortableContext>
                  )}
                </SortablePartBlock>
              );
            })}
          </SortableContext>

          <DragOverlay>
            {draggingDoc ? (
              <div className="glass rounded-xl px-3 py-2 text-xs font-medium text-ink shadow-xl">
                {draggingDoc.title}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Footer total word count */}
      {project && (
        <div className="px-3.5 py-2.5 border-t border-[var(--line)] space-y-1.5 bg-surface">
          <div className="w-full h-1 rounded-full bg-surface-2 overflow-hidden">
            <div
              className="h-full bg-brass rounded-full transition-all duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-ink-2 tnum">
            <span>
              Totale{' '}
              <strong className="text-ink font-semibold">
                {formatNumber(totalWords)}
              </strong>
            </span>
            <span>{goalPct}% di {formatNumber(project.wordGoal)}</span>
          </div>
        </div>
      )}
    </aside>
  );
};

const SortablePartBlock: React.FC<{
  part: Doc;
  partWords: number;
  collapsed: boolean;
  renaming: boolean;
  renameVal: string;
  onRenameVal: (v: string) => void;
  onCommitRename: () => void;
  onStartRename: () => void;
  onToggle: () => void;
  onAddScene: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}> = ({
  part,
  partWords,
  collapsed,
  renaming,
  renameVal,
  onRenameVal,
  onCommitRename,
  onStartRename,
  onToggle,
  onAddScene,
  onDelete,
  children,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: part.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
      }}
    >
      <div className="group flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg hover:bg-surface-2/60">
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <span
            {...attributes}
            {...listeners}
            className="text-ink-2/45 hover:text-ink-2 cursor-grab active:cursor-grabbing p-0.5"
          >
            <GripVertical className="w-3 h-3" />
          </span>
          <button
            type="button"
            onClick={onToggle}
            className="text-ink-2 hover:text-ink p-0.5"
            aria-label={collapsed ? 'Espandi parte' : 'Comprimi parte'}
          >
            {collapsed ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {renaming ? (
            <input
              autoFocus
              value={renameVal}
              onChange={(e) => onRenameVal(e.target.value)}
              onBlur={onCommitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onCommitRename();
                if (e.key === 'Escape') onCommitRename();
              }}
              className="flex-1 bg-paper px-1.5 py-0.5 rounded text-xs font-semibold text-ink focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={onToggle}
              onDoubleClick={onStartRename}
              className="text-left text-xs font-semibold text-ink truncate flex-1"
            >
              {part.title}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[10px] font-mono text-ink-2 tnum">
            {formatNumber(partWords)}
          </span>
          <button
            type="button"
            onClick={onAddScene}
            title="Nuova scena in questa parte"
            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-surface-2 text-ink-2 hover:text-ink transition-opacity"
          >
            <Plus className="w-3 h-3" />
          </button>
          <Popover
            align="right"
            trigger={(props) => (
              <button
                type="button"
                {...props}
                aria-label="Opzioni parte"
                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-surface-2 text-ink-2 hover:text-ink transition-opacity"
              >
                <MoreHorizontal className="w-3 h-3" />
              </button>
            )}
          >
            {(close) => (
              <div className="text-xs space-y-0.5 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onStartRename();
                  }}
                  className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink"
                >
                  Rinomina parte
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onDelete();
                  }}
                  className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[rgba(138,56,44,0.12)] text-[#8A382C]"
                >
                  Elimina parte e scene
                </button>
              </div>
            )}
          </Popover>
        </div>
      </div>

      {children}
    </div>
  );
};

const SortableSceneRow: React.FC<{
  scene: Doc;
  active: boolean;
  characters: Array<{ id: string; name: string; sigilColor: Doc['label'] }>;
  renaming: boolean;
  renameVal: string;
  onRenameVal: (v: string) => void;
  onCommitRename: () => void;
  onStartRename: () => void;
  onSelect: () => void;
  onDuplicate: () => void;
  onStatus: (s: Status) => void;
  onDelete: () => void;
}> = ({
  scene,
  active,
  characters,
  renaming,
  renameVal,
  onRenameVal,
  onCommitRename,
  onStartRename,
  onSelect,
  onDuplicate,
  onStatus,
  onDelete,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: scene.id });

  const pov = scene.povId
    ? characters.find((c) => c.id === scene.povId)
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
      }}
      className={`group flex items-center justify-between gap-1.5 px-1.5 py-1.5 rounded-xl transition-colors ${
        active
          ? 'bg-paper border border-[var(--line-strong)] shadow-sm text-ink'
          : 'border border-transparent hover:bg-surface-2/60 text-ink-2 hover:text-ink'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <span
          {...attributes}
          {...listeners}
          className="text-ink-2/40 hover:text-ink-2 cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-3 h-3" />
        </span>

        <LabelDot color={scene.label} />
        {!scene.label && (
          <FileText className="w-3.5 h-3.5 text-ink-2/70 shrink-0" />
        )}

        {renaming ? (
          <input
            autoFocus
            value={renameVal}
            onChange={(e) => onRenameVal(e.target.value)}
            onBlur={onCommitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') onCommitRename();
            }}
            className="flex-1 bg-paper px-1.5 py-0.5 rounded text-xs text-ink focus:outline-none border border-accent/50"
          />
        ) : (
          <button
            type="button"
            onClick={onSelect}
            onDoubleClick={onStartRename}
            className={`text-left text-xs truncate flex-1 ${
              active ? 'font-semibold text-ink' : 'font-medium'
            }`}
          >
            {scene.title}
          </button>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {pov && (
          <MonogramSeal
            name={pov.name}
            color={pov.sigilColor ?? 'ottone'}
            size="xs"
          />
        )}
        <StatusChip status={scene.status} compact />
        <span className="text-[10px] font-mono text-ink-2 tnum w-9 text-right">
          {formatNumber(scene.wordCount)}
        </span>

        <Popover
          align="right"
          trigger={(props) => (
            <button
              type="button"
              {...props}
              aria-label={`Azioni per ${scene.title}`}
              className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-surface-2 text-ink-2 hover:text-ink transition-opacity"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
          )}
        >
          {(close) => (
            <div className="text-xs space-y-0.5 p-0.5">
              <button
                type="button"
                onClick={() => {
                  close();
                  onStartRename();
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink"
              >
                Rinomina
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  onDuplicate();
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink flex items-center gap-2"
              >
                <Copy className="w-3 h-3 text-ink-2" /> Duplica
              </button>
              <div className="my-1 border-t border-[var(--line)]" />
              <div className="px-2 py-0.5 text-[10px] font-semibold text-ink-2">
                Stato
              </div>
              {(Object.keys(STATUS_META) as Status[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    close();
                    onStatus(st);
                  }}
                  className="w-full text-left px-2 py-1 rounded-lg hover:bg-surface-2/80 text-ink flex items-center justify-between"
                >
                  <span>{STATUS_META[st].label}</span>
                  {scene.status === st && (
                    <span className="text-[10px] text-accent-ink">●</span>
                  )}
                </button>
              ))}
              <div className="my-1 border-t border-[var(--line)]" />
              <button
                type="button"
                onClick={() => {
                  close();
                  onDelete();
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[rgba(138,56,44,0.12)] text-[#8A382C] flex items-center gap-2"
              >
                <Trash2 className="w-3 h-3" /> Elimina
              </button>
            </div>
          )}
        </Popover>
      </div>
    </div>
  );
};
