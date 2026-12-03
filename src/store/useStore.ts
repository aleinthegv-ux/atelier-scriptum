import { create } from 'zustand';
import type { JSONContent } from '@tiptap/react';
import {
  del,
  deleteProjectCascade,
  getAll,
  getAllByProject,
  getById,
  put,
} from '../db/db';
import type {
  Character,
  DailyStat,
  Doc,
  DocMode,
  InspectorTarget,
  LabelColor,
  Lane,
  Note,
  NoteColor,
  Place,
  Project,
  ProjectType,
  Settings,
  Snapshot,
  Sprint,
  TimelineEvent,
} from '../types';
import { countWords, jsonToPlain } from '../lib/text';
import { todayISO } from '../lib/format';
import { removeMentionsInJson, renameMentionsInJson } from '../lib/mentions';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'info' | 'ok' | 'warn';
  undoLabel?: string;
  onUndo?: () => void;
}

export interface SearchState {
  query: string;
  caseSensitive: boolean;
  wholeWord: boolean;
}

export interface SplitTarget {
  tab: 'scena' | 'timeline' | 'scheda';
  docId?: string;
  entityKind?: 'character' | 'place';
  entityId?: string;
}

interface StoreState {
  initialized: boolean;
  settings: Settings;
  projects: Project[];
  allDailyStats: DailyStat[];
  projectWordTotals: Record<string, number>;

  // Active project bundle
  activeProjectId: string | null;
  project: Project | null;
  docs: Doc[];
  characters: Character[];
  places: Place[];
  events: TimelineEvent[];
  notes: Note[];
  snapshots: Snapshot[];
  sprints: Sprint[];

  // Active doc & UI state
  activeDocId: string | null;
  inspector: InspectorTarget | null;
  focusMode: boolean;
  typewriter: boolean;
  splitOpen: boolean;
  splitTarget: SplitTarget;
  binderOpen: boolean;
  paletteOpen: boolean;
  marginaliaOpen: boolean;
  snapshotsOpen: boolean;
  highlightTerms: string[];
  search: SearchState;
  externalContentNonce: Record<string, number>;

  saveState: 'idle' | 'saving' | 'saved';
  lastSavedAt: number | null;
  toasts: ToastItem[];

  // Actions
  init: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  setTheme: (theme: 'giorno' | 'sera') => Promise<void>;
  toggleTheme: () => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;

  loadProject: (projectId: string) => Promise<void>;
  unloadProject: () => void;
  createProject: (opts: {
    type: ProjectType;
    title: string;
    subtitle?: string;
    author?: string;
    wordGoal: number;
    dailyGoal: number;
  }) => Promise<string>;
  updateProject: (patch: Partial<Project>) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;

  // Docs
  setActiveDoc: (docId: string | null) => void;
  createDoc: (opts: {
    kind: 'parte' | 'scena';
    parentId?: string | null;
    title?: string;
    mode?: DocMode | null;
  }) => Promise<Doc>;
  duplicateDoc: (docId: string) => Promise<Doc | null>;
  updateDocMeta: (docId: string, patch: Partial<Doc>) => Promise<void>;
  updateDocContent: (
    docId: string,
    content: JSONContent,
    immediate?: boolean
  ) => void;
  flushAllDocSaves: () => Promise<void>;
  batchUpdateDocs: (updated: Doc[]) => Promise<void>;
  deleteDocWithUndo: (docId: string) => Promise<void>;
  forceEditorRefresh: (docId: string) => void;

  // Characters
  createCharacter: (partial?: Partial<Character>) => Promise<Character>;
  updateCharacter: (id: string, patch: Partial<Character>) => Promise<void>;
  deleteCharacter: (id: string, stripMentions?: boolean) => Promise<void>;

  // Places
  createPlace: (partial?: Partial<Place>) => Promise<Place>;
  updatePlace: (id: string, patch: Partial<Place>) => Promise<void>;
  deletePlace: (id: string, stripMentions?: boolean) => Promise<void>;

  // Timeline
  createEvent: (partial?: Partial<TimelineEvent>) => Promise<TimelineEvent>;
  updateEvent: (id: string, patch: Partial<TimelineEvent>) => Promise<void>;
  deleteEvent: (id: string, stripMentions?: boolean) => Promise<void>;
  updateLanes: (lanes: Lane[]) => Promise<void>;

  // Notes & Snapshots
  addNote: (docId: string, text: string, anchorText?: string, color?: NoteColor) => Promise<Note>;
  updateNote: (id: string, patch: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;

  saveSnapshot: (docId: string, label: string) => Promise<Snapshot | null>;
  restoreSnapshot: (snapshotId: string) => Promise<void>;
  deleteSnapshot: (snapshotId: string) => Promise<void>;

  // Sprints
  recordSprint: (sprint: Sprint) => Promise<void>;

  // UI
  openInspector: (target: InspectorTarget) => void;
  closeInspector: () => void;
  setFocusMode: (v: boolean) => void;
  setTypewriter: (v: boolean) => void;
  setSplitOpen: (v: boolean) => void;
  setSplitTarget: (target: Partial<SplitTarget>) => void;
  setBinderOpen: (v: boolean) => void;
  setPaletteOpen: (v: boolean) => void;
  setMarginaliaOpen: (v: boolean) => void;
  setSnapshotsOpen: (v: boolean) => void;
  setHighlightTerms: (terms: string[]) => void;
  toggleHighlightTerm: (term: string) => void;
  setSearch: (patch: Partial<SearchState>) => void;

  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  theme: 'giorno',
  binderWidth: 276,
  splitRatio: 0.5,
};

const pendingTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pendingDocs = new Map<string, Doc>();

function computeDocTotals(docs: Doc[]): number {
  return docs.reduce((sum, d) => (d.kind === 'scena' ? sum + (d.wordCount || 0) : sum), 0);
}

function starterContentForMode(mode: ProjectType): JSONContent {
  if (mode === 'sceneggiatura') {
    return {
      type: 'doc',
      content: [
        { type: 'sceneHeading', content: [{ type: 'text', text: 'INT. LUOGO — GIORNO' }] },
        { type: 'action' },
      ],
    };
  }
  return {
    type: 'doc',
    content: [{ type: 'paragraph' }],
  };
}

export const useStore = create<StoreState>((set, get) => {
  const markSaving = () => set({ saveState: 'saving' });
  const markSaved = () => set({ saveState: 'saved', lastSavedAt: Date.now() });

  const persistDailyStat = async (projectId: string, totalWords: number) => {
    const date = todayISO();
    const id = `${projectId}:${date}`;
    const existing = await getById('dailyStats', id);
    const stat: DailyStat = existing
      ? { ...existing, endWords: totalWords }
      : { id, projectId, date, startWords: totalWords, endWords: totalWords };
    await put('dailyStats', stat);
    set((s) => {
      const idx = s.allDailyStats.findIndex((d) => d.id === id);
      const next = [...s.allDailyStats];
      if (idx >= 0) next[idx] = stat;
      else next.push(stat);
      return {
        allDailyStats: next,
        projectWordTotals: { ...s.projectWordTotals, [projectId]: totalWords },
      };
    });
  };

  const commitDoc = async (doc: Doc) => {
    markSaving();
    await put('docs', doc);
    const state = get();
    if (state.project && state.project.id === doc.projectId) {
      const updatedProject: Project = { ...state.project, updatedAt: Date.now() };
      await put('projects', updatedProject);
      const totalWords = computeDocTotals(state.docs);
      await persistDailyStat(doc.projectId, totalWords);
      set((s) => ({
        project: updatedProject,
        projects: s.projects.map((p) => (p.id === updatedProject.id ? updatedProject : p)),
      }));
    }
    markSaved();
  };

  const applyMentionTransform = async (
    entityId: string,
    mode: 'rename' | 'remove',
    newLabel = ''
  ) => {
    const docs = get().docs;
    const changedDocs: Doc[] = [];
    const nextDocs = docs.map((d) => {
      const res =
        mode === 'rename'
          ? renameMentionsInJson(d.content, entityId, newLabel)
          : removeMentionsInJson(d.content, entityId);
      if (!res.changed) return d;
      const text = jsonToPlain(res.json);
      const updated: Doc = {
        ...d,
        content: res.json,
        text,
        wordCount: countWords(text),
        updatedAt: Date.now(),
      };
      changedDocs.push(updated);
      return updated;
    });
    if (changedDocs.length > 0) {
      markSaving();
      for (const d of changedDocs) {
        await put('docs', d);
        set((s) => ({
          externalContentNonce: {
            ...s.externalContentNonce,
            [d.id]: (s.externalContentNonce[d.id] ?? 0) + 1,
          },
        }));
      }
      set({ docs: nextDocs });
      markSaved();
    }
  };

  return {
    initialized: false,
    settings: DEFAULT_SETTINGS,
    projects: [],
    allDailyStats: [],
    projectWordTotals: {},

    activeProjectId: null,
    project: null,
    docs: [],
    characters: [],
    places: [],
    events: [],
    notes: [],
    snapshots: [],
    sprints: [],

    activeDocId: null,
    inspector: null,
    focusMode: false,
    typewriter: false,
    splitOpen: false,
    splitTarget: { tab: 'timeline' },
    binderOpen: true,
    paletteOpen: false,
    marginaliaOpen: false,
    snapshotsOpen: false,
    highlightTerms: [],
    search: { query: '', caseSensitive: false, wholeWord: false },
    externalContentNonce: {},

    saveState: 'idle',
    lastSavedAt: null,
    toasts: [],

    init: async () => {
      const savedSettings = await getById('settings', 'app');
      const settings = savedSettings ?? DEFAULT_SETTINGS;
      if (!savedSettings) await put('settings', settings);
      document.documentElement.dataset.theme = settings.theme;
      await get().refreshDashboard();
      set({ initialized: true, settings });
    },

    refreshDashboard: async () => {
      const [projects, allDocs, allDailyStats] = await Promise.all([
        getAll('projects'),
        getAll('docs'),
        getAll('dailyStats'),
      ]);
      projects.sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);
      const projectWordTotals: Record<string, number> = {};
      for (const p of projects) projectWordTotals[p.id] = 0;
      for (const d of allDocs) {
        if (d.kind === 'scena') {
          projectWordTotals[d.projectId] =
            (projectWordTotals[d.projectId] ?? 0) + (d.wordCount || 0);
        }
      }
      set({ projects, allDailyStats, projectWordTotals });
    },

    setTheme: async (theme) => {
      document.documentElement.dataset.theme = theme;
      const next = { ...get().settings, theme };
      set({ settings: next });
      await put('settings', next);
    },

    toggleTheme: async () => {
      const nextTheme = get().settings.theme === 'giorno' ? 'sera' : 'giorno';
      await get().setTheme(nextTheme);
    },

    updateSettings: async (patch) => {
      const next = { ...get().settings, ...patch };
      set({ settings: next });
      await put('settings', next);
    },

    loadProject: async (projectId) => {
      await get().flushAllDocSaves();
      const project = await getById('projects', projectId);
      if (!project) {
        set({ activeProjectId: null, project: null });
        return;
      }
      const openedProject: Project = { ...project, lastOpenedAt: Date.now() };
      await put('projects', openedProject);

      const [docs, characters, places, events, notes, snapshots, sprints] =
        await Promise.all([
          getAllByProject('docs', projectId),
          getAllByProject('characters', projectId),
          getAllByProject('places', projectId),
          getAllByProject('events', projectId),
          getAllByProject('notes', projectId),
          getAllByProject('snapshots', projectId),
          getAllByProject('sprints', projectId),
        ]);

      docs.sort((a, b) => a.order - b.order);
      characters.sort((a, b) => a.createdAt - b.createdAt);
      places.sort((a, b) => a.createdAt - b.createdAt);
      events.sort((a, b) => a.position - b.position);
      notes.sort((a, b) => b.createdAt - a.createdAt);
      snapshots.sort((a, b) => b.createdAt - a.createdAt);
      sprints.sort((a, b) => b.startedAt - a.startedAt);

      const firstScene =
        docs.find((d) => d.kind === 'scena') ?? docs[0] ?? null;

      set((s) => ({
        activeProjectId: projectId,
        project: openedProject,
        projects: s.projects.map((p) =>
          p.id === openedProject.id ? openedProject : p
        ),
        docs,
        characters,
        places,
        events,
        notes,
        snapshots,
        sprints,
        activeDocId: firstScene?.id ?? null,
        inspector: null,
        focusMode: false,
        snapshotsOpen: false,
        highlightTerms: [],
        search: { query: '', caseSensitive: false, wholeWord: false },
        saveState: 'saved',
        lastSavedAt: Date.now(),
      }));
    },

    unloadProject: () => {
      void get().flushAllDocSaves();
      set({
        activeProjectId: null,
        project: null,
        docs: [],
        characters: [],
        places: [],
        events: [],
        notes: [],
        snapshots: [],
        sprints: [],
        activeDocId: null,
        inspector: null,
        focusMode: false,
      });
    },

    createProject: async ({
      type,
      title,
      subtitle = '',
      author = '',
      wordGoal,
      dailyGoal,
    }) => {
      const now = Date.now();
      const projectId = crypto.randomUUID();
      const lanes: Lane[] = [
        { id: crypto.randomUUID(), name: 'Trama principale', color: 'terracotta' },
        { id: crypto.randomUUID(), name: 'Sottotrama', color: 'ottone' },
      ];
      const project: Project = {
        id: projectId,
        type,
        title: title.trim() || 'Nuovo manoscritto',
        subtitle: subtitle.trim(),
        author: author.trim(),
        wordGoal,
        dailyGoal,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: now,
        structureTemplate: type === 'poesia' ? 'libera' : 'tre-atti',
        lanes,
        dropCap: type === 'romanzo',
        poetryAlign: 'center',
      };

      const partId = crypto.randomUUID();
      const partTitle =
        type === 'romanzo'
          ? 'Parte prima'
          : type === 'sceneggiatura'
            ? 'Atto I'
            : 'Raccolta';
      const sceneTitle =
        type === 'romanzo'
          ? 'Capitolo 1'
          : type === 'sceneggiatura'
            ? 'Scena 1'
            : 'Senza titolo';

      const partDoc: Doc = {
        id: partId,
        projectId,
        parentId: null,
        kind: 'parte',
        order: 0,
        title: partTitle,
        status: 'bozza',
        label: null,
        povId: null,
        placeId: null,
        mode: null,
        synopsis: '',
        content: null,
        text: '',
        wordCount: 0,
        updatedAt: now,
      };

      const starter = starterContentForMode(type);
      const starterText = jsonToPlain(starter);
      const sceneDoc: Doc = {
        id: crypto.randomUUID(),
        projectId,
        parentId: partId,
        kind: 'scena',
        order: 0,
        title: sceneTitle,
        status: 'bozza',
        label: null,
        povId: null,
        placeId: null,
        mode: null,
        synopsis: '',
        content: starter,
        text: starterText,
        wordCount: countWords(starterText),
        updatedAt: now,
      };

      markSaving();
      await put('projects', project);
      await put('docs', partDoc);
      await put('docs', sceneDoc);
      await persistDailyStat(projectId, sceneDoc.wordCount);
      await get().refreshDashboard();
      markSaved();
      return projectId;
    },

    updateProject: async (patch) => {
      const cur = get().project;
      if (!cur) return;
      const updated: Project = { ...cur, ...patch, updatedAt: Date.now() };
      markSaving();
      set((s) => ({
        project: updated,
        projects: s.projects.map((p) => (p.id === updated.id ? updated : p)),
      }));
      await put('projects', updated);
      markSaved();
    },

    deleteProject: async (projectId) => {
      await deleteProjectCascade(projectId);
      if (get().activeProjectId === projectId) {
        get().unloadProject();
      }
      await get().refreshDashboard();
      get().pushToast({ message: 'Progetto eliminato definitivamente.' });
    },

    setActiveDoc: (docId) => {
      void get().flushAllDocSaves();
      set({ activeDocId: docId });
    },

    createDoc: async ({ kind, parentId = null, title, mode = null }) => {
      const project = get().project;
      if (!project) throw new Error('Nessun progetto attivo');
      const now = Date.now();
      const docs = get().docs;

      let resolvedParent = parentId;
      if (kind === 'scena' && resolvedParent === null) {
        const firstPart = docs.find((d) => d.kind === 'parte');
        resolvedParent = firstPart ? firstPart.id : null;
      }

      const siblings = docs.filter(
        (d) => d.kind === kind && (kind === 'parte' || d.parentId === resolvedParent)
      );
      const maxOrder = siblings.reduce((m, d) => Math.max(m, d.order), -1);

      const effectiveMode = mode ?? project.type;
      const content =
        kind === 'scena' ? starterContentForMode(effectiveMode) : null;
      const text = content ? jsonToPlain(content) : '';
      const defaultTitle =
        title ??
        (kind === 'parte'
          ? `Parte ${siblings.length + 1}`
          : effectiveMode === 'sceneggiatura'
            ? `Scena ${siblings.length + 1}`
            : effectiveMode === 'poesia'
              ? `Componimento ${siblings.length + 1}`
              : `Capitolo ${siblings.length + 1}`);

      const newDoc: Doc = {
        id: crypto.randomUUID(),
        projectId: project.id,
        parentId: kind === 'parte' ? null : resolvedParent,
        kind,
        order: maxOrder + 1,
        title: defaultTitle,
        status: 'idea',
        label: null,
        povId: null,
        placeId: null,
        mode,
        synopsis: '',
        content,
        text,
        wordCount: countWords(text),
        updatedAt: now,
      };

      markSaving();
      set((s) => ({
        docs: [...s.docs, newDoc],
        activeDocId: kind === 'scena' ? newDoc.id : s.activeDocId,
      }));
      await put('docs', newDoc);
      markSaved();
      return newDoc;
    },

    duplicateDoc: async (docId) => {
      const orig = get().docs.find((d) => d.id === docId);
      if (!orig || orig.kind !== 'scena') return null;
      const siblings = get().docs.filter(
        (d) => d.kind === 'scena' && d.parentId === orig.parentId
      );
      const copy: Doc = {
        ...orig,
        id: crypto.randomUUID(),
        title: `${orig.title} (copia)`,
        order: siblings.length,
        updatedAt: Date.now(),
      };
      markSaving();
      set((s) => ({ docs: [...s.docs, copy], activeDocId: copy.id }));
      await put('docs', copy);
      await persistDailyStat(copy.projectId, computeDocTotals(get().docs));
      markSaved();
      return copy;
    },

    updateDocMeta: async (docId, patch) => {
      const existing = get().docs.find((d) => d.id === docId);
      if (!existing) return;
      const updated: Doc = {
        ...existing,
        ...patch,
        updatedAt: Date.now(),
      };
      if (pendingDocs.has(docId)) {
        const pending = pendingDocs.get(docId)!;
        pendingDocs.set(docId, { ...pending, ...patch, updatedAt: Date.now() });
      }
      set((s) => ({
        docs: s.docs.map((d) => (d.id === docId ? updated : d)),
      }));
      await commitDoc(updated);
    },

    updateDocContent: (docId, content, immediate = false) => {
      const existing = get().docs.find((d) => d.id === docId);
      if (!existing) return;
      const text = jsonToPlain(content);
      const wordCount = countWords(text);
      const updated: Doc = {
        ...existing,
        content,
        text,
        wordCount,
        updatedAt: Date.now(),
      };
      set((s) => ({
        docs: s.docs.map((d) => (d.id === docId ? updated : d)),
        saveState: 'saving',
      }));

      pendingDocs.set(docId, updated);
      const prevTimer = pendingTimers.get(docId);
      if (prevTimer) clearTimeout(prevTimer);

      if (immediate) {
        pendingTimers.delete(docId);
        pendingDocs.delete(docId);
        void commitDoc(updated);
        return;
      }

      const timer = setTimeout(() => {
        pendingTimers.delete(docId);
        const docToSave = pendingDocs.get(docId);
        pendingDocs.delete(docId);
        if (docToSave) void commitDoc(docToSave);
      }, 500);
      pendingTimers.set(docId, timer);
    },

    flushAllDocSaves: async () => {
      const entries = Array.from(pendingDocs.entries());
      for (const [id, timer] of pendingTimers.entries()) {
        clearTimeout(timer);
        pendingTimers.delete(id);
      }
      pendingDocs.clear();
      for (const [, doc] of entries) {
        await commitDoc(doc);
      }
    },

    batchUpdateDocs: async (updated) => {
      if (updated.length === 0) return;
      const map = new Map(updated.map((d) => [d.id, d]));
      markSaving();
      set((s) => ({
        docs: s.docs.map((d) => map.get(d.id) ?? d),
      }));
      for (const d of updated) {
        await put('docs', d);
      }
      markSaved();
    },

    deleteDocWithUndo: async (docId) => {
      const docs = get().docs;
      const target = docs.find((d) => d.id === docId);
      if (!target) return;
      const toRemove =
        target.kind === 'parte'
          ? docs.filter((d) => d.id === docId || d.parentId === docId)
          : [target];
      const removeIds = new Set(toRemove.map((d) => d.id));
      const remaining = docs.filter((d) => !removeIds.has(d.id));
      const nextActive =
        get().activeDocId && removeIds.has(get().activeDocId!)
          ? remaining.find((d) => d.kind === 'scena')?.id ?? null
          : get().activeDocId;

      markSaving();
      set({ docs: remaining, activeDocId: nextActive });
      for (const d of toRemove) {
        await del('docs', d.id);
      }
      if (get().project) {
        await persistDailyStat(get().project!.id, computeDocTotals(remaining));
      }
      markSaved();

      get().pushToast({
        message: `Eliminato "${target.title}".`,
        undoLabel: 'Annulla',
        onUndo: async () => {
          markSaving();
          for (const d of toRemove) await put('docs', d);
          set((s) => ({
            docs: [...s.docs, ...toRemove].sort((a, b) => a.order - b.order),
            activeDocId: target.kind === 'scena' ? target.id : s.activeDocId,
          }));
          if (get().project) {
            await persistDailyStat(get().project!.id, computeDocTotals(get().docs));
          }
          markSaved();
        },
      });
    },

    forceEditorRefresh: (docId) => {
      set((s) => ({
        externalContentNonce: {
          ...s.externalContentNonce,
          [docId]: (s.externalContentNonce[docId] ?? 0) + 1,
        },
      }));
    },

    createCharacter: async (partial = {}) => {
      const project = get().project;
      if (!project) throw new Error('Nessun progetto attivo');
      const colors: LabelColor[] = [
        'terracotta',
        'ottone',
        'salvia',
        'blu-inchiostro',
        'rosa-antico',
        'tortora',
      ];
      const char: Character = {
        id: crypto.randomUUID(),
        projectId: project.id,
        name: partial.name?.trim() || 'Nuovo personaggio',
        role: partial.role ?? '',
        archetype: partial.archetype ?? '',
        desire: partial.desire ?? '',
        flaw: partial.flaw ?? '',
        arc: partial.arc ?? '',
        physical: partial.physical ?? '',
        psychology: partial.psychology ?? '',
        notes: partial.notes ?? '',
        portrait: partial.portrait ?? null,
        sigilColor:
          partial.sigilColor ??
          colors[get().characters.length % colors.length],
        relations: partial.relations ?? [],
        createdAt: Date.now(),
      };
      markSaving();
      set((s) => ({ characters: [...s.characters, char] }));
      await put('characters', char);
      markSaved();
      return char;
    },

    updateCharacter: async (id, patch) => {
      const prev = get().characters.find((c) => c.id === id);
      if (!prev) return;
      const next: Character = { ...prev, ...patch };
      markSaving();
      set((s) => ({
        characters: s.characters.map((c) => (c.id === id ? next : c)),
      }));
      await put('characters', next);
      if (patch.name !== undefined && patch.name !== prev.name) {
        await applyMentionTransform(id, 'rename', patch.name);
      }
      markSaved();
    },

    deleteCharacter: async (id, stripMentions = true) => {
      markSaving();
      set((s) => ({
        characters: s.characters
          .filter((c) => c.id !== id)
          .map((c) => ({
            ...c,
            relations: c.relations.filter((r) => r.targetId !== id),
          })),
        inspector: s.inspector?.id === id ? null : s.inspector,
      }));
      await del('characters', id);
      for (const c of get().characters) {
        await put('characters', c);
      }
      if (stripMentions) {
        await applyMentionTransform(id, 'remove');
      }
      markSaved();
    },

    createPlace: async (partial = {}) => {
      const project = get().project;
      if (!project) throw new Error('Nessun progetto attivo');
      const place: Place = {
        id: crypto.randomUUID(),
        projectId: project.id,
        name: partial.name?.trim() || 'Nuovo luogo',
        kind: partial.kind ?? 'Ambientazione',
        parentId: partial.parentId ?? null,
        sights: partial.sights ?? '',
        smells: partial.smells ?? '',
        sounds: partial.sounds ?? '',
        atmosphere: partial.atmosphere ?? '',
        climate: partial.climate ?? '',
        notes: partial.notes ?? '',
        image: partial.image ?? null,
        createdAt: Date.now(),
      };
      markSaving();
      set((s) => ({ places: [...s.places, place] }));
      await put('places', place);
      markSaved();
      return place;
    },

    updatePlace: async (id, patch) => {
      const prev = get().places.find((p) => p.id === id);
      if (!prev) return;
      const next: Place = { ...prev, ...patch };
      markSaving();
      set((s) => ({
        places: s.places.map((p) => (p.id === id ? next : p)),
      }));
      await put('places', next);
      if (patch.name !== undefined && patch.name !== prev.name) {
        await applyMentionTransform(id, 'rename', patch.name);
      }
      markSaved();
    },

    deletePlace: async (id, stripMentions = true) => {
      markSaving();
      const updatedPlaces: Place[] = [];
      set((s) => ({
        places: s.places
          .filter((p) => p.id !== id)
          .map((p) => {
            if (p.parentId === id) {
              const up = { ...p, parentId: null };
              updatedPlaces.push(up);
              return up;
            }
            return p;
          }),
        inspector: s.inspector?.id === id ? null : s.inspector,
      }));
      await del('places', id);
      for (const p of updatedPlaces) await put('places', p);
      if (stripMentions) await applyMentionTransform(id, 'remove');
      markSaved();
    },

    createEvent: async (partial = {}) => {
      const project = get().project;
      if (!project) throw new Error('Nessun progetto attivo');
      const defaultLane = project.lanes[0]?.id ?? 'main';
      const ev: TimelineEvent = {
        id: crypto.randomUUID(),
        projectId: project.id,
        laneId: partial.laneId ?? defaultLane,
        title: partial.title?.trim() || 'Nuovo evento',
        description: partial.description ?? '',
        dateLabel: partial.dateLabel ?? 'Giorno 1',
        position: partial.position ?? 120,
        duration: Math.max(10, partial.duration ?? 55),
        docIds: partial.docIds ?? [],
        characterIds: partial.characterIds ?? [],
        placeId: partial.placeId ?? null,
        color: partial.color ?? null,
      };
      markSaving();
      set((s) => ({
        events: [...s.events, ev].sort((a, b) => a.position - b.position),
      }));
      await put('events', ev);
      markSaved();
      return ev;
    },

    updateEvent: async (id, patch) => {
      const prev = get().events.find((e) => e.id === id);
      if (!prev) return;
      const next: TimelineEvent = {
        ...prev,
        ...patch,
        duration: Math.max(10, patch.duration ?? prev.duration),
      };
      markSaving();
      set((s) => ({
        events: s.events
          .map((e) => (e.id === id ? next : e))
          .sort((a, b) => a.position - b.position),
      }));
      await put('events', next);
      if (patch.title !== undefined && patch.title !== prev.title) {
        await applyMentionTransform(id, 'rename', patch.title);
      }
      markSaved();
    },

    deleteEvent: async (id, stripMentions = true) => {
      markSaving();
      set((s) => ({
        events: s.events.filter((e) => e.id !== id),
        inspector: s.inspector?.id === id ? null : s.inspector,
      }));
      await del('events', id);
      if (stripMentions) await applyMentionTransform(id, 'remove');
      markSaved();
    },

    updateLanes: async (lanes) => {
      await get().updateProject({ lanes });
    },

    addNote: async (docId, text, anchorText = '', color = 'ottone') => {
      const project = get().project;
      if (!project) throw new Error('Nessun progetto attivo');
      const note: Note = {
        id: crypto.randomUUID(),
        projectId: project.id,
        docId,
        text,
        anchorText,
        color,
        createdAt: Date.now(),
      };
      markSaving();
      set((s) => ({ notes: [note, ...s.notes] }));
      await put('notes', note);
      markSaved();
      return note;
    },

    updateNote: async (id, patch) => {
      const prev = get().notes.find((n) => n.id === id);
      if (!prev) return;
      const next = { ...prev, ...patch };
      markSaving();
      set((s) => ({ notes: s.notes.map((n) => (n.id === id ? next : n)) }));
      await put('notes', next);
      markSaved();
    },

    deleteNote: async (id) => {
      markSaving();
      set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
      await del('notes', id);
      markSaved();
    },

    saveSnapshot: async (docId, label) => {
      const doc = get().docs.find((d) => d.id === docId);
      if (!doc) return null;
      const snap: Snapshot = {
        id: crypto.randomUUID(),
        projectId: doc.projectId,
        docId,
        label: label.trim() || 'Istantanea',
        content: doc.content,
        text: doc.text,
        wordCount: doc.wordCount,
        createdAt: Date.now(),
      };
      markSaving();
      set((s) => ({ snapshots: [snap, ...s.snapshots] }));
      await put('snapshots', snap);
      markSaved();
      get().pushToast({ message: `Istantanea "${snap.label}" salvata.`, tone: 'ok' });
      return snap;
    },

    restoreSnapshot: async (snapshotId) => {
      const snap = get().snapshots.find((s) => s.id === snapshotId);
      if (!snap) return;
      const doc = get().docs.find((d) => d.id === snap.docId);
      if (!doc) return;

      // Auto-save current version before restoring
      const backupSnap: Snapshot = {
        id: crypto.randomUUID(),
        projectId: doc.projectId,
        docId: doc.id,
        label: 'Prima del ripristino',
        content: doc.content,
        text: doc.text,
        wordCount: doc.wordCount,
        createdAt: Date.now(),
      };
      markSaving();
      await put('snapshots', backupSnap);
      const updatedDoc: Doc = {
        ...doc,
        content: snap.content,
        text: snap.text,
        wordCount: snap.wordCount,
        updatedAt: Date.now(),
      };
      set((s) => ({
        snapshots: [backupSnap, ...s.snapshots],
        docs: s.docs.map((d) => (d.id === doc.id ? updatedDoc : d)),
        externalContentNonce: {
          ...s.externalContentNonce,
          [doc.id]: (s.externalContentNonce[doc.id] ?? 0) + 1,
        },
      }));
      await commitDoc(updatedDoc);
      get().pushToast({
        message: `Ripristinata istantanea "${snap.label}".`,
        tone: 'ok',
      });
    },

    deleteSnapshot: async (snapshotId) => {
      markSaving();
      set((s) => ({
        snapshots: s.snapshots.filter((sn) => sn.id !== snapshotId),
      }));
      await del('snapshots', snapshotId);
      markSaved();
    },

    recordSprint: async (sprint) => {
      markSaving();
      set((s) => ({ sprints: [sprint, ...s.sprints] }));
      await put('sprints', sprint);
      markSaved();
    },

    openInspector: (target) => set({ inspector: target }),
    closeInspector: () => set({ inspector: null }),
    setFocusMode: (v) => set({ focusMode: v }),
    setTypewriter: (v) => set({ typewriter: v }),
    setSplitOpen: (v) => set({ splitOpen: v }),
    setSplitTarget: (target) =>
      set((s) => ({ splitTarget: { ...s.splitTarget, ...target } })),
    setBinderOpen: (v) => set({ binderOpen: v }),
    setPaletteOpen: (v) => set({ paletteOpen: v }),
    setMarginaliaOpen: (v) => set({ marginaliaOpen: v }),
    setSnapshotsOpen: (v) => set({ snapshotsOpen: v }),
    setHighlightTerms: (terms) => set({ highlightTerms: terms }),
    toggleHighlightTerm: (term) =>
      set((s) => {
        const lower = term.toLowerCase();
        const exists = s.highlightTerms.some((t) => t.toLowerCase() === lower);
        return {
          highlightTerms: exists
            ? s.highlightTerms.filter((t) => t.toLowerCase() !== lower)
            : [...s.highlightTerms, term],
        };
      }),
    setSearch: (patch) => set((s) => ({ search: { ...s.search, ...patch } })),

    pushToast: (toast) => {
      const id = crypto.randomUUID();
      set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
      setTimeout(() => {
        get().dismissToast(id);
      }, 6500);
    },

    dismissToast: (id) =>
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  };
});
