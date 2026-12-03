import { useEffect, useState } from 'react';
import type { Section } from '../types';

export type Route =
  | { view: 'dashboard' }
  | { view: 'project'; projectId: string; section: Section; itemId?: string }
  | { view: 'print'; projectId: string; format: 'libro' | 'copione' };

const VALID_SECTIONS = new Set<Section>([
  'manoscritto',
  'timeline',
  'personaggi',
  'luoghi',
  'bacheca',
  'officina',
]);

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { view: 'dashboard' };
  const parts = clean.split('/').filter(Boolean);
  if (parts[0] === 'p' && parts[1]) {
    const projectId = decodeURIComponent(parts[1]);
    if (parts[2] === 'stampa') {
      const fmt = parts[3] === 'copione' ? 'copione' : 'libro';
      return { view: 'print', projectId, format: fmt };
    }
    const sec = (parts[2] ?? 'manoscritto') as Section;
    const section = VALID_SECTIONS.has(sec) ? sec : 'manoscritto';
    const itemId = parts[3] ? decodeURIComponent(parts[3]) : undefined;
    return { view: 'project', projectId, section, itemId };
  }
  return { view: 'dashboard' };
}

export function buildHash(route: Route): string {
  if (route.view === 'dashboard') return '#/';
  if (route.view === 'print') {
    return `#/p/${encodeURIComponent(route.projectId)}/stampa/${route.format}`;
  }
  const base = `#/p/${encodeURIComponent(route.projectId)}/${route.section}`;
  return route.itemId ? `${base}/${encodeURIComponent(route.itemId)}` : base;
}

export function navigate(route: Route): void {
  const next = buildHash(route);
  if (window.location.hash !== next) {
    window.location.hash = next;
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    parseHash(window.location.hash)
  );

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return route;
}
