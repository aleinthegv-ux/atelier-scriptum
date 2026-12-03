import React, { useState } from 'react';
import { LayoutGrid, Network } from 'lucide-react';
import { Corkboard } from './Corkboard';
import { ConnectionsGraph } from './Graph';

export const BoardView: React.FC = () => {
  const [tab, setTab] = useState<'corkboard' | 'grafo'>('corkboard');

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 pb-28 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
              Bacheca e Mappa delle Connessioni
            </h1>
            <p className="text-xs text-ink-2 mt-0.5">
              Riordina i cartoncini delle scene o esplora i legami generati da
              menzioni, relazioni ed eventi
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-surface p-1 border border-[var(--line)] text-xs">
            <button
              type="button"
              onClick={() => setTab('corkboard')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                tab === 'corkboard'
                  ? 'bg-paper text-ink font-semibold shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Bacheca Indice
            </button>
            <button
              type="button"
              onClick={() => setTab('grafo')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                tab === 'grafo'
                  ? 'bg-paper text-ink font-semibold shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              Grafo Interconnessioni
            </button>
          </div>
        </div>

        {tab === 'corkboard' ? <Corkboard /> : <ConnectionsGraph />}
      </div>
    </div>
  );
};
