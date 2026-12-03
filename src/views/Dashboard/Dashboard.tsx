import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Clapperboard,
  Download,
  Feather,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { navigate } from '../../lib/router';
import { loadDemoProjects } from '../../lib/demo';
import { put } from '../../db/db';
import {
  formatItalianDateHeader,
  formatNumber,
  formatRelativeTime,
  todayISO,
} from '../../lib/format';
import { exportProjectJson } from '../../db/backup';
import { Spotlight } from '../../components/ui/Spotlight';
import { Button, IconButton } from '../../components/ui/Button';
import { SaveIndicator } from '../../components/ui/SaveIndicator';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { Popover } from '../../components/ui/Popover';
import { Dialog } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/Field';
import { NewProjectSheet } from './NewProjectSheet';
import { ArchivePanel } from './ArchivePanel';
import { CommandPalette } from '../../components/CommandPalette';
import type { Project, ProjectType } from '../../types';

const SHELVES: Array<{
  type: ProjectType;
  heading: string;
  emptyNote: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    type: 'romanzo',
    heading: 'Romanzi',
    emptyNote: 'Nessun romanzo sullo scrittoio.',
    icon: BookOpen,
  },
  {
    type: 'sceneggiatura',
    heading: 'Sceneggiature',
    emptyNote: 'Nessun copione in lavorazione.',
    icon: Clapperboard,
  },
  {
    type: 'poesia',
    heading: 'Componimenti e raccolte',
    emptyNote: 'Nessun quaderno di versi.',
    icon: Feather,
  },
];

export const Dashboard: React.FC = () => {
  const projects = useStore((s) => s.projects);
  const projectWordTotals = useStore((s) => s.projectWordTotals);
  const allDailyStats = useStore((s) => s.allDailyStats);
  const refreshDashboard = useStore((s) => s.refreshDashboard);
  const deleteProject = useStore((s) => s.deleteProject);
  const setPaletteOpen = useStore((s) => s.setPaletteOpen);
  const pushToast = useStore((s) => s.pushToast);

  const [newOpen, setNewOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);
  const [renameTarget, setRenameTarget] = useState<Project | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const updateProjectDirect = async (p: Project, newTitle: string) => {
    await put('projects', {
      ...p,
      title: newTitle.trim() || p.title,
      updatedAt: Date.now(),
    });
    await refreshDashboard();
  };

  const today = todayISO();
  const todayStats = useMemo(() => {
    let written = 0;
    let goalSum = 0;
    const byProject = new Map<string, number>();
    for (const st of allDailyStats) {
      if (st.date === today) {
        const delta = Math.max(0, st.endWords - st.startWords);
        byProject.set(st.projectId, delta);
        written += delta;
      }
    }
    for (const p of projects) {
      goalSum += p.dailyGoal || 0;
    }
    return { written, goalSum, byProject };
  }, [allDailyStats, projects, today]);

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    try {
      await loadDemoProjects();
      await refreshDashboard();
      pushToast({
        message: 'Progetti dimostrativi caricati nello scrittoio.',
        tone: 'ok',
      });
    } finally {
      setLoadingDemo(false);
    }
  };

  const todayPct =
    todayStats.goalSum > 0
      ? Math.min(100, Math.round((todayStats.written / todayStats.goalSum) * 100))
      : 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 glass border-x-0 border-t-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-ink whitespace-nowrap">
              Atelier Scriptum
            </span>
            <span className="hidden sm:inline-block w-6 h-[1px] bg-brass/55" />
            <span className="hidden sm:inline text-xs text-ink-2 capitalize truncate">
              {formatItalianDateHeader()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <SaveIndicator />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 h-8 px-2.5 rounded-xl bg-surface/80 hover:bg-surface-2 border border-[var(--line)] text-xs text-ink-2 hover:text-ink"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Cerca</span>
              <kbd className="font-mono text-[10px] px-1 py-0.5 rounded bg-surface-2/80">
                Ctrl K
              </kbd>
            </button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setArchiveOpen(true)}
            >
              <Archive className="w-4 h-4 text-brass" />
              <span className="hidden sm:inline">Archivio</span>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main desk */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
        {/* Top bar: Desk summary & primary action */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[var(--line)]">
          <div className="space-y-2 max-w-xl">
            <h1 className="font-display-tight text-4xl sm:text-5xl font-semibold text-ink leading-[1.06]">
              Scrivania Personale
            </h1>
            {projects.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                <p className="text-sm text-ink-2 tnum">
                  Oggi hai scritto{' '}
                  <span className="font-semibold text-ink">
                    {formatNumber(todayStats.written)}
                  </span>{' '}
                  {todayStats.written === 1 ? 'parola' : 'parole'} su un
                  obiettivo complessivo di{' '}
                  <span className="font-medium text-ink">
                    {formatNumber(todayStats.goalSum)}
                  </span>
                  .
                </p>
                <div className="w-full max-w-sm h-1.5 rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className="h-full bg-brass transition-all duration-300 rounded-full"
                    style={{ width: `${todayPct}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-2">
                Uno studio riservato per romanzi, copioni e raccolte di versi.
                Ogni parola resta sul tuo dispositivo.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={loadingDemo}
              onClick={() => void handleLoadDemo()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-accent-ink px-2.5 py-2 rounded-xl hover:bg-surface/70 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-brass" />
              {loadingDemo
                ? 'Preparazione…'
                : 'Carica Progetto Dimostrativo'}
            </button>
            <Button
              variant="primary"
              size="lg"
              onClick={() => setNewOpen(true)}
            >
              <Plus className="w-4 h-4" />
              Nuovo Progetto
            </Button>
          </div>
        </section>

        {/* Empty state or shelves */}
        {projects.length === 0 ? (
          <section className="py-10 sm:py-16 flex flex-col items-center text-center max-w-lg mx-auto space-y-5">
            <svg
              viewBox="0 0 220 120"
              className="w-52 h-28 text-brass"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M24 92 C60 84, 86 86, 110 98 C134 86, 160 84, 196 92 L196 28 C160 20, 134 22, 110 34 C86 22, 60 20, 24 28 Z"
                stroke="currentColor"
                strokeWidth="1.4"
                fill="rgb(var(--paper))"
              />
              <path
                d="M110 34 L110 98"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />
              <path
                d="M42 42 L92 40 M42 54 L90 52 M42 66 L88 64 M128 40 L178 42 M128 52 L176 54 M128 64 L172 66"
                stroke="currentColor"
                strokeWidth="0.9"
                strokeOpacity="0.45"
                strokeLinecap="round"
              />
              <path
                d="M158 14 L132 76 L136 78 L166 20 Z"
                fill="rgb(var(--accent) / 0.25)"
                stroke="rgb(var(--accent))"
                strokeWidth="1.1"
              />
            </svg>
            <div className="space-y-2">
              <h2 className="font-display text-3xl font-semibold text-ink">
                Il tavolo è sgombro
              </h2>
              <p className="text-sm text-ink-2 leading-relaxed">
                Apri un nuovo manoscritto oppure carica i tre progetti
                dimostrativi per provare editor, timeline, relazioni tra
                personaggi, conteggio sillabico e grafo delle connessioni.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button variant="primary" onClick={() => setNewOpen(true)}>
                <Plus className="w-4 h-4" />
                Inizia un’opera
              </Button>
              <Button
                variant="secondary"
                disabled={loadingDemo}
                onClick={() => void handleLoadDemo()}
              >
                Carica Progetto Dimostrativo
              </Button>
            </div>
          </section>
        ) : (
          <div className="space-y-11">
            {SHELVES.map((shelf) => {
              const items = projects.filter((p) => p.type === shelf.type);
              if (items.length === 0) return null;
              const Icon = shelf.icon;
              return (
                <section key={shelf.type} className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-brass" />
                    <h2 className="font-display text-2xl font-semibold text-ink">
                      {shelf.heading}
                    </h2>
                    <span className="text-xs font-mono text-ink-2 tnum">
                      ({items.length})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {items.map((p) => {
                      const words = projectWordTotals[p.id] ?? 0;
                      const pct = p.wordGoal
                        ? Math.min(100, Math.round((words / p.wordGoal) * 100))
                        : 0;
                      const todayCount = todayStats.byProject.get(p.id) ?? 0;
                      return (
                        <ProjectCard
                          key={p.id}
                          project={p}
                          words={words}
                          pct={pct}
                          todayCount={todayCount}
                          onOpen={() =>
                            navigate({
                              view: 'project',
                              projectId: p.id,
                              section: 'manoscritto',
                            })
                          }
                          onRename={() => {
                            setRenameTarget(p);
                            setRenameValue(p.title);
                          }}
                          onExport={() => void exportProjectJson(p.id)}
                          onDelete={() => setConfirmDelete(p)}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      <NewProjectSheet open={newOpen} onClose={() => setNewOpen(false)} />
      <ArchivePanel open={archiveOpen} onClose={() => setArchiveOpen(false)} />
      <CommandPalette onNewProject={() => setNewOpen(true)} />

      {/* Rename modal */}
      <Dialog
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rinomina progetto"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (renameTarget) {
              void updateProjectDirect(renameTarget, renameValue).then(() =>
                setRenameTarget(null)
              );
            }
          }}
          className="space-y-4"
        >
          <Input
            autoFocus
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRenameTarget(null)}>
              Annulla
            </Button>
            <Button type="submit" variant="primary">
              Salva titolo
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirm delete */}
      <Dialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Elimina progetto"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-2 leading-relaxed">
            Vuoi eliminare definitivamente{' '}
            <strong className="text-ink">«{confirmDelete?.title}»</strong> con
            tutti i capitoli, personaggi, luoghi e istantanee? L’operazione non
            è reversibile.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
              Annulla
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirmDelete) {
                  void deleteProject(confirmDelete.id);
                  setConfirmDelete(null);
                }
              }}
            >
              <Trash2 className="w-4 h-4" />
              Elimina definitivamente
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

const ProjectCard: React.FC<{
  project: Project;
  words: number;
  pct: number;
  todayCount: number;
  onOpen: () => void;
  onRename: () => void;
  onExport: () => void;
  onDelete: () => void;
}> = ({
  project,
  words,
  pct,
  todayCount,
  onOpen,
  onRename,
  onExport,
  onDelete,
}) => {
  const isNovel = project.type === 'romanzo';
  const isScript = project.type === 'sceneggiatura';
  const isPoetry = project.type === 'poesia';

  const cardSurface = isNovel
    ? 'bg-surface linen-texture border-[var(--line-strong)]'
    : isScript
      ? 'bg-paper border-[var(--line-strong)]'
      : 'bg-surface/70 border-[var(--line)]';

  return (
    <Spotlight
      as="article"
      className={`rounded-2xl border p-5 flex flex-col justify-between min-h-[210px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${cardSurface}`}
    >
      {/* Top object-specific motif + menu */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        {isScript ? (
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 28 10" className="w-7 h-2.5 text-brass">
              <circle cx="5" cy="5" r="3.2" fill="currentColor" fillOpacity="0.8" />
              <circle cx="23" cy="5" r="3.2" fill="currentColor" fillOpacity="0.8" />
            </svg>
            <span className="font-script text-[11px] uppercase tracking-wider text-ink-2">
              Copione
            </span>
          </div>
        ) : isPoetry ? (
          <span className="text-[11px] italic font-prose text-ink-2">
            Quaderno di versi
          </span>
        ) : (
          <span className="text-[11px] font-medium text-ink-2">
            Volume · Romanzo
          </span>
        )}

        <Popover
          align="right"
          trigger={(props) => (
            <IconButton
              {...props}
              size="sm"
              label={`Azioni per ${project.title}`}
              onClick={(e) => {
                e.stopPropagation();
                props.onClick();
              }}
            >
              <MoreHorizontal className="w-4 h-4" />
            </IconButton>
          )}
        >
          {(close) => (
            <div className="space-y-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  close();
                  onRename();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink"
              >
                Rinomina titolo
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  onExport();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5 text-ink-2" />
                Esporta JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  onDelete();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[rgba(138,56,44,0.12)] text-[#8A382C]"
              >
                Elimina progetto
              </button>
            </div>
          )}
        </Popover>
      </div>

      {/* Main clickable title area */}
      <button
        type="button"
        onClick={onOpen}
        className={`relative z-10 text-left my-4 focus:outline-none group ${
          isPoetry ? 'text-center' : ''
        }`}
      >
        <h3
          className={`leading-tight text-ink group-hover:text-accent-ink transition-colors ${
            isScript
              ? 'font-script text-xl font-bold uppercase tracking-tight'
              : isPoetry
                ? 'font-display text-2xl italic font-semibold'
                : 'font-display text-[1.65rem] font-semibold'
          }`}
        >
          {project.title}
        </h3>
        {project.subtitle && (
          <p className="text-xs text-ink-2 mt-1 line-clamp-2">
            {project.subtitle}
          </p>
        )}
      </button>

      {/* Progress & metadata footer */}
      <div className="relative z-10 space-y-2 pt-3 border-t border-[var(--line)]">
        <div className="w-full h-1 rounded-full bg-surface-2/90 overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-ink-2 tnum">
          <span>
            <strong className="font-semibold text-ink">
              {formatNumber(words)}
            </strong>{' '}
            / {formatNumber(project.wordGoal)} parole
          </span>
          <span>Oggi {formatNumber(todayCount)}/{formatNumber(project.dailyGoal)}</span>
        </div>
        <div className="text-[11px] text-ink-2/85">
          Ultimo accesso: {formatRelativeTime(project.lastOpenedAt)}
        </div>
      </div>
    </Spotlight>
  );
};
