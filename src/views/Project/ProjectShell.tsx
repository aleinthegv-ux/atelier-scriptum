import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Download,
  FileJson,
  FileText,
  Printer,
  Search,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { navigate } from '../../lib/router';
import { download, toMarkdown, toTxt } from '../../lib/export';
import { exportProjectJson } from '../../db/backup';
import { SaveIndicator } from '../../components/ui/SaveIndicator';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { Popover } from '../../components/ui/Popover';
import { SprintTimerChip } from '../../components/SprintTimer';
import { Dock, SECTIONS } from '../../components/Dock';
import { CommandPalette } from '../../components/CommandPalette';
import { Inspector } from '../../components/Inspector';
import type { Section } from '../../types';

interface ProjectShellProps {
  projectId: string;
  section: Section;
  itemId?: string;
  children: React.ReactNode;
}

export const ProjectShell: React.FC<ProjectShellProps> = ({
  projectId,
  section,
  children,
}) => {
  const loadProject = useStore((s) => s.loadProject);
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const focusMode = useStore((s) => s.focusMode);
  const setFocusMode = useStore((s) => s.setFocusMode);
  const setPaletteOpen = useStore((s) => s.setPaletteOpen);

  useEffect(() => {
    void loadProject(projectId);
  }, [projectId, loadProject]);

  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode, setFocusMode]);

  if (!project || project.id !== projectId) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 text-sm text-ink-2">
        <p>Apertura del progetto…</p>
        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard' })}
          className="text-xs text-accent-ink hover:underline"
        >
          Torna alla Scrivania
        </button>
      </div>
    );
  }

  const sectionLabel =
    SECTIONS.find((s) => s.id === section)?.label ?? 'Manoscritto';

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-bg text-ink">
      {!focusMode && (
        <header className="h-13 shrink-0 glass border-x-0 border-t-0 z-20 no-print">
          <div className="h-13 px-3 sm:px-5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigate({ view: 'dashboard' })}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-xs font-medium text-ink-2 hover:text-ink hover:bg-surface/80 transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Scrivania</span>
              </button>
              <span className="w-[1px] h-4 bg-[var(--line)] hidden sm:inline-block" />
              <span className="font-display text-lg sm:text-xl font-semibold text-ink truncate">
                {project.title}
              </span>
              <span className="hidden md:inline text-xs text-ink-2 shrink-0">
                / {sectionLabel}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <SaveIndicator />
              <SprintTimerChip />

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title="Palette comandi (Ctrl+K)"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-surface/80 hover:bg-surface-2 border border-[var(--line)] text-xs text-ink-2 hover:text-ink"
              >
                <Search className="w-3.5 h-3.5" />
                <kbd className="hidden lg:inline font-mono text-[10px]">
                  Ctrl K
                </kbd>
              </button>

              <Popover
                align="right"
                trigger={(props) => (
                  <button
                    type="button"
                    {...props}
                    title="Esporta e Stampa"
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-surface/80 hover:bg-surface-2 border border-[var(--line)] text-xs font-medium text-ink-2 hover:text-ink"
                  >
                    <Download className="w-3.5 h-3.5 text-brass" />
                    <span className="hidden md:inline">Esporta</span>
                  </button>
                )}
              >
                {(close) => (
                  <div className="p-1 space-y-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        download(
                          `${project.title}.md`,
                          toMarkdown(project, docs),
                          'text/markdown'
                        );
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink text-left"
                    >
                      <FileText className="w-3.5 h-3.5 text-ink-2" />
                      Esporta Markdown (.md)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        download(
                          `${project.title}.txt`,
                          toTxt(project, docs),
                          'text/plain'
                        );
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink text-left"
                    >
                      <FileText className="w-3.5 h-3.5 text-ink-2" />
                      Esporta Testo semplice (.txt)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        void exportProjectJson(project.id);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink text-left"
                    >
                      <FileJson className="w-3.5 h-3.5 text-brass" />
                      Esporta Progetto (.json)
                    </button>
                    <div className="my-1 border-t border-[var(--line)]" />
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        navigate({
                          view: 'print',
                          projectId: project.id,
                          format: 'libro',
                        });
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink text-left"
                    >
                      <Printer className="w-3.5 h-3.5 text-accent-ink" />
                      Anteprima di stampa · Libro
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        navigate({
                          view: 'print',
                          projectId: project.id,
                          format: 'copione',
                        });
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-surface-2/80 text-ink text-left"
                    >
                      <Printer className="w-3.5 h-3.5 text-accent-ink" />
                      Anteprima di stampa · Copione
                    </button>
                  </div>
                )}
              </Popover>

              <ThemeToggle />
            </div>
          </div>
        </header>
      )}

      <main className="flex-1 min-h-0 overflow-hidden relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={section}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <Dock
        activeSection={section}
        focusHidden={focusMode}
        onSelect={(sec) =>
          navigate({ view: 'project', projectId: project.id, section: sec })
        }
      />

      <Inspector />
      <CommandPalette />
    </div>
  );
};
