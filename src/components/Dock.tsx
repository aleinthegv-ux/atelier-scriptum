import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  GanttChart,
  LayoutGrid,
  Map as MapIcon,
  PenLine,
  Users,
  Wrench,
} from 'lucide-react';
import type { Section } from '../types';

export const SECTIONS: Array<{
  id: Section;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'manoscritto', label: 'Manoscritto', mobileLabel: 'Testo', icon: PenLine },
  { id: 'timeline', label: 'Timeline', mobileLabel: 'Timeline', icon: GanttChart },
  { id: 'personaggi', label: 'Personaggi', mobileLabel: 'Cast', icon: Users },
  { id: 'luoghi', label: 'Luoghi', mobileLabel: 'Luoghi', icon: MapIcon },
  { id: 'bacheca', label: 'Bacheca e Grafo', mobileLabel: 'Bacheca', icon: LayoutGrid },
  { id: 'officina', label: 'Officina', mobileLabel: 'Officina', icon: Wrench },
];

interface DockProps {
  activeSection: Section;
  onSelect: (section: Section) => void;
  focusHidden?: boolean;
}

export const Dock: React.FC<DockProps> = ({
  activeSection,
  onSelect,
  focusHidden = false,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  if (focusHidden) return null;

  if (collapsed) {
    return (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 no-print">
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => setCollapsed(false)}
          className="glass rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-2 hover:text-ink inline-flex items-center gap-1.5"
        >
          <span>Apri barra studio</span>
          <ChevronUp className="w-3.5 h-3.5" />
        </motion.button>
      </div>
    );
  }

  return (
    <nav
      aria-label="Aree del progetto"
      className="fixed bottom-0 inset-x-0 md:inset-x-auto md:bottom-4 md:left-1/2 md:-translate-x-1/2 z-30 no-print"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
        className="glass md:rounded-2xl px-1 md:px-2 py-1.5 flex items-center justify-around md:justify-center gap-0 md:gap-1 border-b-0 md:border-b"
      >
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const active = sec.id === activeSection;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSelect(sec.id)}
              title={sec.label}
              aria-label={sec.label}
              aria-current={active ? 'page' : undefined}
              className={`relative group flex-1 md:flex-initial min-w-0 flex flex-col md:flex-row items-center gap-0.5 md:gap-1.5 px-1 md:px-3 py-1.5 rounded-xl text-[11px] md:text-xs font-medium transition-colors ${
                active ? 'text-ink' : 'text-ink-2 hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="dock-active-pill"
                  transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
                  className="absolute inset-0 rounded-xl bg-accent/15 border border-accent/30"
                />
              )}
              <motion.span
                whileHover={{ scale: 1.12 }}
                transition={{ type: 'spring', bounce: 0, duration: 0.2 }}
                className="relative z-10 inline-flex"
              >
                <Icon
                  className={`w-4 h-4 ${active ? 'text-accent-ink' : ''}`}
                />
              </motion.span>
              <span className="relative z-10 hidden lg:inline">
                {sec.label}
              </span>
              <span className="relative z-10 md:hidden text-[10px] leading-none truncate max-w-full">
                {sec.mobileLabel}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Riduci barra"
          aria-label="Riduci barra"
          className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded-lg text-ink-2 hover:text-ink hover:bg-surface-2/60 ml-0.5"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </motion.div>
    </nav>
  );
};
