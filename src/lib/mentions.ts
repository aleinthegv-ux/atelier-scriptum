import type { JSONContent } from '@tiptap/react';
import type { Doc, TimelineEvent } from '../types';

export interface MentionRef {
  id: string;
  kind: 'character' | 'place' | 'event';
  label: string;
}

export function extractMentions(
  node: JSONContent | null | undefined
): MentionRef[] {
  const out: MentionRef[] = [];
  if (!node) return out;
  const walk = (n: JSONContent) => {
    if (n.type === 'mention' && n.attrs?.id) {
      out.push({
        id: String(n.attrs.id),
        kind: (n.attrs.kind as MentionRef['kind']) ?? 'character',
        label: String(n.attrs.label ?? ''),
      });
    }
    if (n.content) {
      for (const child of n.content) walk(child);
    }
  };
  walk(node);
  return out;
}

export interface DocBacklink {
  doc: Doc;
  count: number;
  isPov: boolean;
  isPlace: boolean;
}

export interface BacklinksResult {
  docs: DocBacklink[];
  events: TimelineEvent[];
}

export function backlinks(
  entityId: string,
  docs: Doc[],
  events: TimelineEvent[]
): BacklinksResult {
  const docLinks: DocBacklink[] = [];
  for (const doc of docs) {
    if (doc.kind !== 'scena') continue;
    const mentions = extractMentions(doc.content);
    const count = mentions.filter((m) => m.id === entityId).length;
    const isPov = doc.povId === entityId;
    const isPlace = doc.placeId === entityId;
    if (count > 0 || isPov || isPlace) {
      docLinks.push({ doc, count, isPov, isPlace });
    }
  }
  docLinks.sort((a, b) => b.count - a.count || a.doc.order - b.doc.order);

  const eventLinks = events.filter(
    (ev) =>
      ev.characterIds.includes(entityId) ||
      ev.placeId === entityId ||
      ev.docIds.includes(entityId)
  );

  return { docs: docLinks, events: eventLinks };
}

export function renameMentionsInJson(
  node: JSONContent | null,
  entityId: string,
  newLabel: string
): { json: JSONContent | null; changed: boolean } {
  if (!node) return { json: node, changed: false };
  let changed = false;

  const mapNode = (n: JSONContent): JSONContent => {
    if (n.type === 'mention' && n.attrs?.id === entityId) {
      if (n.attrs.label !== newLabel) {
        changed = true;
        return {
          ...n,
          attrs: { ...n.attrs, label: newLabel },
        };
      }
      return n;
    }
    if (!n.content) return n;
    const nextContent = n.content.map(mapNode);
    return changed ? { ...n, content: nextContent } : n;
  };

  const next = mapNode(node);
  return { json: next, changed };
}

export function removeMentionsInJson(
  node: JSONContent | null,
  entityId: string
): { json: JSONContent | null; changed: boolean } {
  if (!node) return { json: node, changed: false };
  let changed = false;

  const mapNode = (n: JSONContent): JSONContent => {
    if (n.type === 'mention' && n.attrs?.id === entityId) {
      changed = true;
      return {
        type: 'text',
        text: String(n.attrs?.label ?? ''),
      };
    }
    if (!n.content) return n;
    const nextContent = n.content.map(mapNode);
    return changed ? { ...n, content: nextContent } : n;
  };

  const next = mapNode(node);
  return { json: next, changed };
}
