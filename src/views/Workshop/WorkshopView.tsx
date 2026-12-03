import React, { useState } from 'react';
import { BarChart3, Replace, Timer } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useSprintStore } from '../../store/sprint';
import { formatNumber, formatShortDateTime, todayISO } from '../../lib/format';
import { StyleAnalysis } from './StyleAnalysis';
import { FindReplace } from './FindReplace';
import { Button } from '../../components/ui/Button';

export const WorkshopView: React.FC = () => {
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const sprints = useStore((s) => s.sprints);
  const allDailyStats = useStore((s) => s.allDailyStats);

  const sprintActive = useSprintStore((s) => s.active);
  const remainingSec = useSprintStore((s) => s.remainingSec);
  const startWords = useSprintStore((s) => s.startWords);
  const startSprint = useSprintStore((s) => s.startSprint);
  const stopSprint = useSprintStore((s) => s.stopSprint);

  const [tab, setTab] = useState<'analisi' | 'cerca' | 'sprint'>('analisi');

  if (!project) return null;

  const totalWords = docs.reduce(
    (sum, d) => (d.kind === 'scena' ? sum + d.wordCount : sum),
    0
  );
  const netWords = Math.max(0, totalWords - startWords);
  const today = todayISO();
  const todayStat = allDailyStats.find(
    (d) => d.projectId === project.id && d.date === today
  );
  const todayWords = todayStat
    ? Math.max(0, todayStat.endWords - todayStat.startWords)
    : 0;

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 pb-28 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
              Officina dello Scrittore
            </h1>
            <p className="text-xs text-ink-2 mt-0.5">
              Strumenti pratici e deterministici per la stesura e la revisione
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-surface p-1 border border-[var(--line)] text-xs">
            <button
              type="button"
              onClick={() => setTab('analisi')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                tab === 'analisi'
                  ? 'bg-paper text-ink font-semibold shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Analisi stilistica
            </button>
            <button
              type="button"
              onClick={() => setTab('cerca')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                tab === 'cerca'
                  ? 'bg-paper text-ink font-semibold shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Replace className="w-3.5 h-3.5" />
              Trova e sostituisci
            </button>
            <button
              type="button"
              onClick={() => setTab('sprint')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                tab === 'sprint'
                  ? 'bg-paper text-ink font-semibold shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              Sprint e Obiettivi
            </button>
          </div>
        </div>

        {tab === 'analisi' && <StyleAnalysis />}
        {tab === 'cerca' && <FindReplace />}
        {tab === 'sprint' && (
          <div className="space-y-6">
            <div className="rounded-2xl bg-paper border border-[var(--line)] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Timer Sprint di scrittura
                  </h2>
                  <p className="text-xs text-ink-2 mt-0.5">
                    Traccia le parole nette aggiunte durante la sessione.
                    Oggi: {formatNumber(todayWords)} /{' '}
                    {formatNumber(project.dailyGoal)} parole.
                  </p>
                </div>

                {sprintActive ? (
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-2xl font-semibold text-accent-ink tnum">
                      {String(Math.floor(remainingSec / 60)).padStart(2, '0')}:
                      {String(remainingSec % 60).padStart(2, '0')}
                    </span>
                    <span className="text-xs text-ink-2 tnum">
                      +{netWords} parole nette
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void stopSprint(false)}
                    >
                      Termina
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {[15, 25, 45].map((min) => (
                      <Button
                        key={min}
                        variant={min === 25 ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => startSprint(project.id, min, totalWords)}
                      >
                        <Timer className="w-3.5 h-3.5" />
                        Avvia {min} min
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-paper border border-[var(--line)] p-5 space-y-3">
              <h3 className="font-display text-xl font-semibold text-ink">
                Ultime sessioni registrate
              </h3>
              {sprints.length === 0 ? (
                <p className="text-xs text-ink-2 py-4">
                  Nessuno sprint completato per questo progetto.
                </p>
              ) : (
                <div className="divide-y divide-[var(--line)]">
                  {sprints.slice(0, 12).map((sp) => (
                    <div
                      key={sp.id}
                      className="py-2.5 flex items-center justify-between text-xs"
                    >
                      <span className="text-ink-2">
                        {formatShortDateTime(sp.startedAt)} · {sp.durationMin}{' '}
                        min
                      </span>
                      <span className="font-mono font-semibold text-ink tnum">
                        +{formatNumber(sp.netWords)} parole
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
