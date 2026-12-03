import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { analyzeDocs } from '../../lib/analysis';
import { formatDecimal, formatNumber } from '../../lib/format';
import { navigate } from '../../lib/router';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Field';

export const StyleAnalysis: React.FC = () => {
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const activeDocId = useStore((s) => s.activeDocId);
  const highlightTerms = useStore((s) => s.highlightTerms);
  const toggleHighlightTerm = useStore((s) => s.toggleHighlightTerm);
  const setHighlightTerms = useStore((s) => s.setHighlightTerms);
  const setActiveDoc = useStore((s) => s.setActiveDoc);

  const scenes = useMemo(
    () =>
      docs
        .filter((d) => d.kind === 'scena')
        .sort((a, b) => a.order - b.order),
    [docs]
  );

  const [scope, setScope] = useState<string>('all');

  const targetDocs = useMemo(() => {
    if (scope === 'all') return scenes;
    if (scope === 'active') {
      const active = scenes.find((s) => s.id === activeDocId) ?? scenes[0];
      return active ? [active] : [];
    }
    const found = scenes.find((s) => s.id === scope);
    return found ? [found] : [];
  }, [scope, scenes, activeDocId]);

  const stats = useMemo(() => analyzeDocs(targetDocs), [targetDocs]);

  if (!project) return null;

  const maxRep = stats.topRepeated[0]?.count ?? 1;

  const openInText = (word: string) => {
    setHighlightTerms([word]);
    const targetDoc = targetDocs[0] ?? scenes[0];
    if (targetDoc) setActiveDoc(targetDoc.id);
    navigate({
      view: 'project',
      projectId: project.id,
      section: 'manoscritto',
      itemId: targetDoc?.id,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            Analisi Stilistica Deterministica
          </h2>
          <p className="text-xs text-ink-2">
            Conteggi puri su testo, frasi, dialoghi e ripetizioni — nessuna AI.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {highlightTerms.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              className="whitespace-nowrap shrink-0"
              onClick={() => setHighlightTerms([])}
            >
              Pulisci evidenziazioni ({highlightTerms.length})
            </Button>
          )}
          <Select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="w-56"
          >
            <option value="all">Intero manoscritto ({scenes.length} scene)</option>
            <option value="active">Scena attiva nell’editor</option>
            {scenes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Typographic metric rows + Dialoghi/Narrazione bar */}
      <div className="rounded-2xl bg-paper border border-[var(--line)] p-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 text-sm">
          <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-2">
            <span className="text-ink-2">Parole e caratteri</span>
            <span className="font-mono font-medium text-ink tnum">
              {formatNumber(stats.words)} p. · {formatNumber(stats.chars)} car.
            </span>
          </div>
          <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-2">
            <span className="text-ink-2">Tempo di lettura (230 p/m)</span>
            <span className="font-mono font-medium text-ink tnum">
              ≈ {formatDecimal(stats.readingMin)} min
            </span>
          </div>
          <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-2">
            <span className="text-ink-2">Tempo di declamazione</span>
            <span className="font-mono font-medium text-ink tnum">
              ≈ {formatDecimal(stats.declamationMin)} min
            </span>
          </div>
          <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-2">
            <span className="text-ink-2">Lunghezza media frasi</span>
            <span className="font-mono font-medium text-ink tnum">
              {formatDecimal(stats.avgSentenceLen)} parole
            </span>
          </div>
          <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-2">
            <span className="text-ink-2">Frasi lunghe (&gt;40 parole)</span>
            <span className="font-mono font-medium text-ink tnum">
              {stats.longSentences}
            </span>
          </div>
          <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-2">
            <span className="text-ink-2">Avverbi in -mente</span>
            <span className="font-mono font-medium text-ink tnum">
              {stats.menteAdverbs}
            </span>
          </div>
        </div>

        {/* Ratio bar */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs text-ink-2 tnum">
            <span>
              Dialoghi:{' '}
              <strong className="text-accent-ink">{stats.dialoguePct}%</strong>
            </span>
            <span>
              Narrazione:{' '}
              <strong className="text-sage">{stats.narrationPct}%</strong>
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-surface-2">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${stats.dialoguePct}%` }}
            />
            <div
              className="h-full bg-sage transition-all duration-300"
              style={{ width: `${stats.narrationPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Repeated words & Tic linguistici */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-paper border border-[var(--line)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold text-ink">
              Parole più ripetute
            </h3>
            <span className="text-[11px] text-ink-2">
              Clicca per evidenziare
            </span>
          </div>
          {stats.topRepeated.length === 0 ? (
            <p className="text-xs text-ink-2 py-4">
              Nessuna ripetizione significativa rilevata.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
              {stats.topRepeated.map((item) => {
                const active = highlightTerms.some(
                  (t) => t.toLowerCase() === item.word.toLowerCase()
                );
                const pct = Math.round((item.count / maxRep) * 100);
                return (
                  <div
                    key={item.word}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors ${
                      active
                        ? 'bg-brass/18 border-brass/50'
                        : 'bg-surface/40 border-transparent hover:bg-surface/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleHighlightTerm(item.word)}
                      className="flex-1 flex items-center gap-3 text-left min-w-0"
                    >
                      <span className="text-xs font-medium text-ink w-28 truncate">
                        {item.word}
                      </span>
                      <span className="flex-1 h-1.5 rounded-full bg-surface-2 overflow-hidden">
                        <span
                          className="block h-full bg-brass rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="text-xs font-mono text-ink-2 tnum w-8 text-right">
                        {item.count}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openInText(item.word)}
                      title="Mostra nel testo"
                      className="text-[11px] text-accent-ink hover:underline inline-flex items-center gap-0.5 shrink-0"
                    >
                      Mostra
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-paper border border-[var(--line)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold text-ink">
              Rilevatore di Tic Linguistici
            </h3>
            <Sparkles className="w-4 h-4 text-brass" />
          </div>
          <p className="text-xs text-ink-2">
            Formule ricorrenti («molto», «davvero», «improvvisamente», «poi»,
            «quasi», «sembrava»…) utili da sfoltire in revisione.
          </p>
          {stats.tics.length === 0 ? (
            <p className="text-xs text-ink-2 py-4">
              Nessun tic linguistico rilevato in questa selezione.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
              {stats.tics.map((item) => {
                const active = highlightTerms.some(
                  (t) => t.toLowerCase() === item.word.toLowerCase()
                );
                return (
                  <div
                    key={item.word}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border ${
                      active
                        ? 'bg-accent/15 border-accent/45'
                        : 'bg-surface/40 border-transparent hover:bg-surface/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleHighlightTerm(item.word)}
                      className="flex-1 flex items-center justify-between text-left text-xs"
                    >
                      <span className="font-medium text-ink">{item.word}</span>
                      <span className="font-mono text-ink-2 tnum">
                        {item.count} {item.count === 1 ? 'volta' : 'volte'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openInText(item.word)}
                      className="text-[11px] text-accent-ink hover:underline inline-flex items-center gap-0.5 shrink-0 ml-2"
                    >
                      Mostra
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
