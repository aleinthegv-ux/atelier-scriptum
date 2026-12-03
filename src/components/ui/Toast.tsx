import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Info, AlertTriangle, X } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const ToastStack: React.FC = () => {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 right-4 z-[60] flex flex-col gap-2 max-w-sm pointer-events-none no-print"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
            className="pointer-events-auto glass rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-ink"
          >
            {t.tone === 'ok' ? (
              <Check className="w-4 h-4 text-sage shrink-0" />
            ) : t.tone === 'warn' ? (
              <AlertTriangle className="w-4 h-4 text-accent shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-brass shrink-0" />
            )}
            <span className="flex-1 leading-snug">{t.message}</span>
            {t.undoLabel && t.onUndo && (
              <button
                type="button"
                onClick={() => {
                  t.onUndo?.();
                  dismiss(t.id);
                }}
                className="text-xs font-semibold text-accent-ink hover:underline px-1.5 py-0.5 rounded"
              >
                {t.undoLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Chiudi avviso"
              className="text-ink-2 hover:text-ink p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
