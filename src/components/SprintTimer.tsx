import React, { useEffect } from 'react';
import { Pause, Play, Square, Timer } from 'lucide-react';
import { useSprintStore } from '../store/sprint';
import { useStore } from '../store/useStore';
import { Popover } from './ui/Popover';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SprintTimerChip: React.FC = () => {
  const active = useSprintStore((s) => s.active);
  const paused = useSprintStore((s) => s.paused);
  const remainingSec = useSprintStore((s) => s.remainingSec);
  const startWords = useSprintStore((s) => s.startWords);
  const startSprint = useSprintStore((s) => s.startSprint);
  const togglePause = useSprintStore((s) => s.togglePause);
  const stopSprint = useSprintStore((s) => s.stopSprint);
  const tick = useSprintStore((s) => s.tick);

  const projectId = useStore((s) => s.activeProjectId);
  const docs = useStore((s) => s.docs);

  const currentWords = docs.reduce(
    (sum, d) => (d.kind === 'scena' ? sum + d.wordCount : sum),
    0
  );
  const netWords = Math.max(0, currentWords - startWords);

  useEffect(() => {
    if (!active || paused) return;
    const id = setInterval(() => tick(), 1000);
    return () => clearInterval(id);
  }, [active, paused, tick]);

  if (!projectId) return null;

  if (active) {
    return (
      <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-accent/14 border border-accent/35 text-xs">
        <Timer className="w-3.5 h-3.5 text-accent-ink" />
        <span className="font-mono font-medium tnum text-ink">
          {formatClock(remainingSec)}
        </span>
        <span className="text-ink-2 hidden sm:inline tnum">
          · +{netWords} p.
        </span>
        <button
          type="button"
          onClick={togglePause}
          title={paused ? 'Riprendi sprint' : 'Metti in pausa'}
          aria-label={paused ? 'Riprendi sprint' : 'Metti in pausa'}
          className="p-1 rounded hover:bg-surface/80 text-ink"
        >
          {paused ? (
            <Play className="w-3 h-3" />
          ) : (
            <Pause className="w-3 h-3" />
          )}
        </button>
        <button
          type="button"
          onClick={() => void stopSprint(false)}
          title="Termina sprint"
          aria-label="Termina sprint"
          className="p-1 rounded hover:bg-surface/80 text-ink-2 hover:text-ink"
        >
          <Square className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <Popover
      align="right"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          title="Avvia Sprint di scrittura"
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-surface/80 hover:bg-surface-2 border border-[var(--line)] text-xs font-medium text-ink-2 hover:text-ink transition-transform duration-100 active:scale-[0.97]"
        >
          <Timer className="w-3.5 h-3.5 text-brass" />
          <span className="hidden md:inline">Sprint</span>
        </button>
      )}
    >
      {(close) => (
        <div className="p-1.5 space-y-1">
          <div className="px-2 py-1 text-[11px] font-medium text-ink-2">
            Avvia Sprint di scrittura
          </div>
          {[15, 25, 45].map((min) => (
            <button
              key={min}
              type="button"
              onClick={() => {
                startSprint(projectId, min, currentWords);
                close();
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-ink hover:bg-surface-2/70 transition-colors"
            >
              <span>Sessione da {min} minuti</span>
              <span className="font-mono text-ink-2 tnum">{min}:00</span>
            </button>
          ))}
        </div>
      )}
    </Popover>
  );
};
