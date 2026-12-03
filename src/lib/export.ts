import type { JSONContent } from '@tiptap/react';
import type { Doc, Project } from '../types';
import { jsonToPlain } from './text';

export function download(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderInlineMarkdown(node: JSONContent): string {
  if (node.type === 'text') {
    let t = node.text ?? '';
    const marks = node.marks ?? [];
    for (const m of marks) {
      if (m.type === 'bold') t = `**${t}**`;
      else if (m.type === 'italic') t = `*${t}*`;
      else if (m.type === 'code') t = `\`${t}\``;
    }
    return t;
  }
  if (node.type === 'mention') {
    return String(node.attrs?.label ?? '');
  }
  if (node.type === 'hardBreak') return '  \n';
  return (node.content ?? []).map(renderInlineMarkdown).join('');
}

function docToMarkdown(doc: Doc, mode: Project['type']): string {
  const nodes = doc.content?.content ?? [];
  if (nodes.length === 0) return doc.text || '';

  if (mode === 'sceneggiatura') {
    return nodes
      .map((n) => {
        const txt = jsonToPlain(n).trim();
        if (!txt) return '';
        if (n.type === 'sceneHeading') return txt.toUpperCase();
        if (n.type === 'character') return `    ${txt.toUpperCase()}`;
        if (n.type === 'parenthetical') return `  (${txt.replace(/^\(|\)$/g, '')})`;
        if (n.type === 'dialogue') return `  ${txt}`;
        if (n.type === 'transition') return `> ${txt.toUpperCase()}`;
        return txt;
      })
      .filter(Boolean)
      .join('\n\n');
  }

  if (mode === 'poesia') {
    return nodes
      .map((n) => {
        const line = renderInlineMarkdown(n);
        return line ? `${line}  ` : '';
      })
      .join('\n');
  }

  return nodes
    .map((n) => {
      if (n.type === 'horizontalRule') return '* * *';
      if (n.type === 'heading') {
        const lvl = Number(n.attrs?.level ?? 2);
        return `${'#'.repeat(lvl)} ${renderInlineMarkdown(n)}`;
      }
      if (n.type === 'blockquote') {
        return (n.content ?? [])
          .map((c) => `> ${renderInlineMarkdown(c)}`)
          .join('\n');
      }
      return renderInlineMarkdown(n);
    })
    .join('\n\n');
}

function sortHierarchy(docs: Doc[]) {
  const parts = docs
    .filter((d) => d.kind === 'parte')
    .sort((a, b) => a.order - b.order);
  const scenes = docs
    .filter((d) => d.kind === 'scena')
    .sort((a, b) => a.order - b.order);
  return { parts, scenes };
}

export function toMarkdown(project: Project, docs: Doc[]): string {
  const lines: string[] = [`# ${project.title}`];
  if (project.subtitle) lines.push(`*${project.subtitle}*`);
  if (project.author) lines.push(`di ${project.author}`);
  lines.push('');

  const { parts, scenes } = sortHierarchy(docs);

  const orphanScenes = scenes.filter((s) => !s.parentId);
  for (const s of orphanScenes) {
    lines.push(`## ${s.title}`, '', docToMarkdown(s, s.mode ?? project.type), '');
  }

  for (const part of parts) {
    lines.push(`# ${part.title}`, '');
    const children = scenes.filter((s) => s.parentId === part.id);
    for (const s of children) {
      lines.push(`## ${s.title}`, '', docToMarkdown(s, s.mode ?? project.type), '');
    }
  }

  return lines.join('\n');
}

export function toTxt(project: Project, docs: Doc[]): string {
  const lines: string[] = [project.title.toUpperCase()];
  if (project.subtitle) lines.push(project.subtitle);
  if (project.author) lines.push(`di ${project.author}`);
  lines.push('='.repeat(40), '');

  const { parts, scenes } = sortHierarchy(docs);

  const pushScene = (s: Doc) => {
    lines.push(s.title, '-'.repeat(Math.max(12, s.title.length)), '');
    const txt = s.text || jsonToPlain(s.content);
    lines.push(txt, '', '');
  };

  for (const s of scenes.filter((sc) => !sc.parentId)) {
    pushScene(s);
  }
  for (const part of parts) {
    lines.push(part.title.toUpperCase(), '');
    for (const s of scenes.filter((sc) => sc.parentId === part.id)) {
      pushScene(s);
    }
  }
  return lines.join('\n');
}
