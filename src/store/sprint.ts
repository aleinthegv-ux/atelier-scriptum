import { create } from 'zustand';
import type { Sprint } from '../types';
import { useStore } from './useStore';

interface SprintState {
  active: boolean;
  paused: boolean;
  projectId: string | null;
  startedAt: number | null;
  durationMin: number;
  remainingSec: number;
  startWords: number;
  startSprint: (projectId: string, durationMin: number, currentWords: number) => void;
  togglePause: () => void;
  stopSprint: (completed?: boolean) => Promise<void>;
  tick: () => void;
}

const STORAGE_KEY = 'atelier-scriptum-sprint';

function loadPersisted(): Partial<SprintState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && parsed.active && parsed.startedAt) {
      const elapsed = Math.floor((Date.now() - parsed.startedAt) / 1000);
      const remaining = Math.max(0, parsed.durationMin * 60 - elapsed);
      return {
        active: remaining > 0,
        paused: Boolean(parsed.paused),
        projectId: parsed.projectId ?? null,
        startedAt: parsed.startedAt,
        durationMin: parsed.durationMin ?? 25,
        remainingSec: parsed.paused ? parsed.remainingSec ?? remaining : remaining,
        startWords: parsed.startWords ?? 0,
      };
    }
  } catch {
    // ignore
  }
  return {};
}

function savePersisted(s: SprintState) {
  try {
    if (!s.active) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        active: s.active,
        paused: s.paused,
        projectId: s.projectId,
        startedAt: s.startedAt,
        durationMin: s.durationMin,
        remainingSec: s.remainingSec,
        startWords: s.startWords,
      })
    );
  } catch {
    // ignore
  }
}

export const useSprintStore = create<SprintState>((set, get) => {
  const initial = loadPersisted();

  return {
    active: false,
    paused: false,
    projectId: null,
    startedAt: null,
    durationMin: 25,
    remainingSec: 25 * 60,
    startWords: 0,
    ...initial,

    startSprint: (projectId, durationMin, currentWords) => {
      const next: SprintState = {
        ...get(),
        active: true,
        paused: false,
        projectId,
        startedAt: Date.now(),
        durationMin,
        remainingSec: durationMin * 60,
        startWords: currentWords,
      };
      set(next);
      savePersisted(next);
    },

    togglePause: () => {
      const cur = get();
      if (!cur.active) return;
      const next = { ...cur, paused: !cur.paused };
      set(next);
      savePersisted(next);
    },

    stopSprint: async (completed = false) => {
      const cur = get();
      if (!cur.active || !cur.projectId || !cur.startedAt) return;
      const appState = useStore.getState();
      const totalNow = appState.docs.reduce(
        (sum, d) => (d.kind === 'scena' ? sum + d.wordCount : sum),
        0
      );
      const netWords = Math.max(0, totalNow - cur.startWords);
      const sprint: Sprint = {
        id: crypto.randomUUID(),
        projectId: cur.projectId,
        startedAt: cur.startedAt,
        durationMin: cur.durationMin,
        netWords,
        completed,
      };
      const reset: SprintState = {
        ...cur,
        active: false,
        paused: false,
        startedAt: null,
        remainingSec: cur.durationMin * 60,
      };
      set(reset);
      savePersisted(reset);
      await appState.recordSprint(sprint);
      appState.pushToast({
        message: completed
          ? `Sprint completato · ${netWords} parole nette`
          : `Sprint terminato · ${netWords} parole nette`,
        tone: completed ? 'ok' : 'info',
      });
    },

    tick: () => {
      const cur = get();
      if (!cur.active || cur.paused) return;
      if (cur.remainingSec <= 1) {
        void get().stopSprint(true);
      } else {
        const next = { ...cur, remainingSec: cur.remainingSec - 1 };
        set(next);
        savePersisted(next);
      }
    },
  };
});
