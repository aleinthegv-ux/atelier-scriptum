import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  CalendarClock,
  FileText,
  MapPin,
  Plus,
  Printer,
  Search,
  Sparkles,
  Timer,
  User,
  Wrench,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { useSprintStore } from '../store/sprint';
import { fuzzyScore } from '../lib/fuzzy';
import { navigate } from '../lib/router';
import { download, toMarkdown } from '../lib/export';
import { SECTIONS } from './Dock';
import type { Section } from '../types';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC<{
  onNewProject?: () => void;
}> = ({ onNewProject }) => {
  const open = useStore((s) => s.paletteOpen);
  const setOpen = useStore((s) => s.setPaletteOpen);
  const projects = useStore((s) => s.projects);
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const characters = useStore((s) => s.characters);
  const places = useStore((s) => s.places);
  const events = useStore((s) => s.events);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const setFocusMode = useStore((s) => s.setFocusMode);
  const setTypewriter = useStore((s) => s.setTypewriter);
  const setSplitOpen = useStore((s) => s.setSplitOpen);
  const focusMode = useStore((s) => s.focusMode);
  const typewriter = useStore((s) => s.typewriter);
  const splitOpen = useStore((s) => s.splitOpen);
  const createDoc = useStore((s) => s.createDoc);
  const saveSnapshot = useStore((s) => s.saveSnapshot);
  const activeDocId = useStore((s) => s.activeDocId);
  const setActiveDoc = useStore((s) => s.setActiveDoc);
  const startSprint = useSprintStore((s) => s.startSprint);

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useStore.getState().paletteOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [];

    if (!project) {
      for (const p of projects) {
        list.push({
          id: `proj-${p.id}`,
          group: 'Progetti',
          label: p.title,
          hint: p.type,
          icon: <BookOpen className="w-4 h-4 text-accent-ink" />,
          run: () => navigate({ view: 'project', projectId: p.id, section: 'manoscritto' }),
        });
      }
      if (onNewProject) {
        list.push({
          id: 'new-project',
          group: 'Azioni',
          label: 'Nuovo progetto',
          icon: <Plus className="w-4 h-4 text-accent-ink" />,
          run: onNewProject,
        });
      }
      list.push({
        id: 'theme',
        group: 'Aspetto',
        label: 'Cambia tema (Carta Diurna / Studio Serale)',
        icon: <Sparkles className="w-4 h-4 text-brass" />,
        run: () => void toggleTheme(),
      });
      return list;
    }

    const totalWords = docs.reduce(
      (s, d) => (d.kind === 'scena' ? s + d.wordCount : s),
      0
    );

    for (const d of docs) {
      if (d.kind !== 'scena') continue;
      list.push({
        id: `doc-${d.id}`,
        group: 'Capitoli e Scene',
        label: d.title,
        hint: `${d.wordCount} parole`,
        icon: <FileText className="w-4 h-4 text-ink-2" />,
        run: () => {
          setActiveDoc(d.id);
          navigate({
            view: 'project',
            projectId: project.id,
            section: 'manoscritto',
            itemId: d.id,
          });
        },
      });
    }

    for (const c of characters) {
      list.push({
        id: `char-${c.id}`,
        group: 'Personaggi',
        label: c.name,
        hint: c.role || undefined,
        icon: <User className="w-4 h-4 text-accent-ink" />,
        run: () =>
          navigate({
            view: 'project',
            projectId: project.id,
            section: 'personaggi',
            itemId: c.id,
          }),
      });
    }

    for (const p of places) {
      list.push({
        id: `place-${p.id}`,
        group: 'Luoghi',
        label: p.name,
        hint: p.kind || undefined,
        icon: <MapPin className="w-4 h-4 text-sage" />,
        run: () =>
          navigate({
            view: 'project',
            projectId: project.id,
            section: 'luoghi',
            itemId: p.id,
          }),
      });
    }

    for (const ev of events) {
      list.push({
        id: `ev-${ev.id}`,
        group: 'Timeline',
        label: ev.title,
        hint: ev.dateLabel || undefined,
        icon: <CalendarClock className="w-4 h-4 text-brass" />,
        run: () =>
          navigate({
            view: 'project',
            projectId: project.id,
            section: 'timeline',
            itemId: ev.id,
          }),
      });
    }

    for (const sec of SECTIONS) {
      const Icon = sec.icon;
      list.push({
        id: `sec-${sec.id}`,
        group: 'Sezioni',
        label: `Vai a ${sec.label}`,
        icon: <Icon className="w-4 h-4 text-ink-2" />,
        run: () =>
          navigate({
            view: 'project',
            projectId: project.id,
            section: sec.id as Section,
          }),
      });
    }

    list.push(
      {
        id: 'tool-sprint',
        group: 'Strumenti',
        label: 'Avvia sprint 25 min',
        icon: <Timer className="w-4 h-4 text-brass" />,
        run: () => startSprint(project.id, 25, totalWords),
      },
      {
        id: 'tool-focus',
        group: 'Strumenti',
        label: focusMode ? 'Esci da Modalità Focus' : 'Attiva Modalità Focus',
        icon: <Wrench className="w-4 h-4 text-ink-2" />,
        run: () => setFocusMode(!focusMode),
      },
      {
        id: 'tool-typewriter',
        group: 'Strumenti',
        label: typewriter
          ? 'Disattiva Macchina da scrivere'
          : 'Attiva Macchina da scrivere',
        icon: <Wrench className="w-4 h-4 text-ink-2" />,
        run: () => setTypewriter(!typewriter),
      },
      {
        id: 'tool-split',
        group: 'Strumenti',
        label: splitOpen ? 'Chiudi Vista affiancata' : 'Apri Vista affiancata',
        icon: <Wrench className="w-4 h-4 text-ink-2" />,
        run: () => setSplitOpen(!splitOpen),
      },
      {
        id: 'tool-theme',
        group: 'Strumenti',
        label: 'Cambia tema (Carta Diurna / Studio Serale)',
        icon: <Sparkles className="w-4 h-4 text-brass" />,
        run: () => void toggleTheme(),
      },
      {
        id: 'tool-new-scene',
        group: 'Strumenti',
        label: 'Nuova scena nel manoscritto',
        icon: <Plus className="w-4 h-4 text-accent-ink" />,
        run: () => {
          void createDoc({ kind: 'scena' }).then((d) =>
            navigate({
              view: 'project',
              projectId: project.id,
              section: 'manoscritto',
              itemId: d.id,
            })
          );
        },
      },
      {
        id: 'tool-snapshot',
        group: 'Strumenti',
        label: 'Salva istantanea della scena attiva',
        icon: <FileText className="w-4 h-4 text-ink-2" />,
        run: () => {
          if (activeDocId) {
            void saveSnapshot(activeDocId, 'Istantanea rapida');
          }
        },
      },
      {
        id: 'tool-md',
        group: 'Strumenti',
        label: 'Esporta Markdown (.md)',
        icon: <FileText className="w-4 h-4 text-ink-2" />,
        run: () => {
          const md = toMarkdown(project, docs);
          download(`${project.title || 'manoscritto'}.md`, md, 'text/markdown');
        },
      },
      {
        id: 'tool-print',
        group: 'Strumenti',
        label: 'Anteprima di stampa',
        icon: <Printer className="w-4 h-4 text-ink-2" />,
        run: () =>
          navigate({
            view: 'print',
            projectId: project.id,
            format: project.type === 'sceneggiatura' ? 'copione' : 'libro',
          }),
      }
    );

    return list;
  }, [
    project,
    projects,
    docs,
    characters,
    places,
    events,
    focusMode,
    typewriter,
    splitOpen,
    activeDocId,
    onNewProject,
    toggleTheme,
    setActiveDoc,
    startSprint,
    setFocusMode,
    setTypewriter,
    setSplitOpen,
    createDoc,
    saveSnapshot,
  ]);

  const filtered = useMemo(() => {
    if (!query.trim()) return items.slice(0, 18);
    return items
      .map((item) => ({
        item,
        score: Math.max(
          fuzzyScore(query, item.label),
          item.hint ? fuzzyScore(query, item.hint) * 0.7 : -1
        ),
      }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map((x) => x.item);
  }, [items, query]);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  const execute = (item: PaletteItem | undefined) => {
    if (!item) return;
    setOpen(false);
    item.run();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/30 backdrop-blur-[3px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.97, y: -6, filter: 'blur(4px)' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.26 }}
            role="dialog"
            aria-modal="true"
            aria-label="Palette comandi"
            className="relative z-10 w-full max-w-xl glass rounded-2xl overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--line)]">
              <Search className="w-4 h-4 text-ink-2 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    setOpen(false);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSelected((i) =>
                      filtered.length ? (i + 1) % filtered.length : 0
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSelected((i) =>
                      filtered.length
                        ? (i - 1 + filtered.length) % filtered.length
                        : 0
                    );
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    execute(filtered[selected]);
                  }
                }}
                placeholder="Cerca capitolo, personaggio, luogo, evento o comando…"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-2/65 focus:outline-none"
              />
              <kbd className="text-[11px] font-mono text-ink-2 px-1.5 py-0.5 rounded bg-surface-2/70">
                ESC
              </kbd>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-sm text-ink-2">
                  Nessun risultato per «{query}».
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
                  const showHeader = item.group !== prevGroup;
                  const active = idx === selected;
                  return (
                    <React.Fragment key={item.id}>
                      {showHeader && (
                        <div className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-ink-2">
                          {item.group}
                        </div>
                      )}
                      <button
                        type="button"
                        onMouseEnter={() => setSelected(idx)}
                        onClick={() => execute(item)}
                        className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl text-left text-sm transition-colors ${
                          active
                            ? 'bg-accent/15 text-ink'
                            : 'text-ink hover:bg-surface/70'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="shrink-0">{item.icon}</span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.hint && (
                          <span className="text-xs text-ink-2 shrink-0 truncate max-w-[160px]">
                            {item.hint}
                          </span>
                        )}
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
