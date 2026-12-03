import { arrayMove } from '@dnd-kit/sortable';
import type { Doc } from '../types';

export function reorderParts(docs: Doc[], activeId: string, overId: string): Doc[] {
  const parts = docs
    .filter((d) => d.kind === 'parte')
    .sort((a, b) => a.order - b.order);
  const oldIdx = parts.findIndex((p) => p.id === activeId);
  const newIdx = parts.findIndex((p) => p.id === overId);
  if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return [];

  const moved = arrayMove(parts, oldIdx, newIdx);
  return moved.map((p, idx) => ({ ...p, order: idx }));
}

export function moveOrReorderScene(
  docs: Doc[],
  activeId: string,
  overId: string,
  targetParentId?: string | null
): Doc[] {
  const active = docs.find((d) => d.id === activeId && d.kind === 'scena');
  if (!active) return [];

  const overDoc = docs.find((d) => d.id === overId);
  const destParentId =
    targetParentId !== undefined
      ? targetParentId
      : overDoc?.kind === 'parte'
        ? overDoc.id
        : overDoc?.parentId ?? active.parentId;

  const updated: Doc[] = [];
  const sourceParentId = active.parentId;

  if (sourceParentId === destParentId) {
    const siblings = docs
      .filter((d) => d.kind === 'scena' && d.parentId === sourceParentId)
      .sort((a, b) => a.order - b.order);
    const oldIdx = siblings.findIndex((s) => s.id === activeId);
    const newIdx = overDoc && overDoc.kind === 'scena'
      ? siblings.findIndex((s) => s.id === overId)
      : siblings.length - 1;
    if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return [];
    const moved = arrayMove(siblings, oldIdx, newIdx);
    moved.forEach((s, idx) => {
      if (s.order !== idx) updated.push({ ...s, order: idx });
    });
    return updated;
  }

  // Moving across parts
  const sourceSiblings = docs
    .filter(
      (d) => d.kind === 'scena' && d.parentId === sourceParentId && d.id !== activeId
    )
    .sort((a, b) => a.order - b.order);

  const destSiblings = docs
    .filter((d) => d.kind === 'scena' && d.parentId === destParentId)
    .sort((a, b) => a.order - b.order);

  const insertAt =
    overDoc && overDoc.kind === 'scena'
      ? Math.max(0, destSiblings.findIndex((s) => s.id === overId))
      : destSiblings.length;

  const movedActive: Doc = { ...active, parentId: destParentId };
  destSiblings.splice(insertAt, 0, movedActive);

  sourceSiblings.forEach((s, idx) => {
    updated.push({ ...s, order: idx });
  });
  destSiblings.forEach((s, idx) => {
    updated.push({ ...s, order: idx });
  });

  return updated;
}
