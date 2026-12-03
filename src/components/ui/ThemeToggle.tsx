import React from 'react';
import { LampDesk, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../../store/useStore';

export const ThemeToggle: React.FC = () => {
  const theme = useStore((s) => s.settings.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const isEvening = theme === 'sera';

  return (
    <button
      type="button"
      onClick={() => void toggleTheme()}
      title={isEvening ? 'Passa a Carta diurna' : 'Passa a Studio Serale'}
      aria-label={isEvening ? 'Passa a Carta diurna' : 'Passa a Studio Serale'}
      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-surface/80 hover:bg-surface-2 border border-[var(--line)] text-xs font-medium text-ink transition-transform duration-100 active:scale-[0.97]"
    >
      <motion.span
        key={theme}
        initial={{ rotate: -20, opacity: 0.4, scale: 0.85 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
        className="inline-flex items-center text-brass"
      >
        {isEvening ? (
          <LampDesk className="w-3.5 h-3.5" />
        ) : (
          <Sun className="w-3.5 h-3.5" />
        )}
      </motion.span>
      <span className="hidden md:inline">
        {isEvening ? 'Studio Serale' : 'Carta Diurna'}
      </span>
    </button>
  );
};
