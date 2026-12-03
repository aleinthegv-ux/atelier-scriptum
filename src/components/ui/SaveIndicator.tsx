import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { formatTimeHM } from '../../lib/format';

export const SaveIndicator: React.FC = () => {
  const saveState = useStore((s) => s.saveState);
  const lastSavedAt = useStore((s) => s.lastSavedAt);
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 15000);
    return () => clearInterval(id);
  }, []);

  let text = 'Archivio locale pronto';
  if (saveState === 'saving') {
    text = 'Salvataggio…';
  } else if (lastSavedAt) {
    const diff = Date.now() - lastSavedAt;
    text =
      diff < 60000
        ? 'Salvato ora'
        : `Salvato alle ${formatTimeHM(lastSavedAt)}`;
  }

  return (
    <span
      aria-live="polite"
      className="inline-flex items-center gap-1.5 text-xs text-ink-2 select-none tnum"
    >
      <span
        className={`w-1.5 h-1.5 rounded-full transition-colors ${
          saveState === 'saving'
            ? 'bg-accent animate-pulse'
            : 'bg-sage'
        }`}
      />
      <span className="hidden sm:inline">{text}</span>
    </span>
  );
};
