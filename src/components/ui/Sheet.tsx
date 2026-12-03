import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { IconButton } from './Button';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  modal?: boolean;
  widthClass?: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const Sheet: React.FC<SheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  modal = false,
  widthClass = 'w-full sm:w-[400px]',
  headerExtra,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {modal && (
            <motion.div
              key="sheet-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]"
            />
          )}
          <motion.aside
            key="sheet-panel"
            initial={{ x: '100%', opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.7 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
            role="dialog"
            aria-label={title}
            className={`fixed right-0 top-0 bottom-0 z-50 ${widthClass} glass flex flex-col rounded-none sm:rounded-l-2xl border-r-0`}
          >
            <header className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--line)]">
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold leading-tight text-ink truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-ink-2 mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {headerExtra}
                <IconButton label="Chiudi pannello" onClick={onClose}>
                  <X className="w-4 h-4" />
                </IconButton>
              </div>
            </header>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
