import React, { useEffect, useMemo, useState } from 'react';
import { Grid, Plus, Search, Users } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { navigate } from '../../lib/router';
import { Spotlight } from '../../components/ui/Spotlight';
import { Button } from '../../components/ui/Button';
import { MonogramSeal } from '../../components/ui/Monogram';
import { CharacterSheet } from './CharacterSheet';
import { RelationsMatrix } from './RelationsMatrix';

export const CharactersView: React.FC<{ itemId?: string }> = ({ itemId }) => {
  const project = useStore((s) => s.project);
  const characters = useStore((s) => s.characters);
  const createCharacter = useStore((s) => s.createCharacter);

  const [tab, setTab] = useState<'schede' | 'matrice'>('schede');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(itemId ?? null);

  useEffect(() => {
    setSelectedId(itemId ?? null);
  }, [itemId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return characters;
    return characters.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.archetype.toLowerCase().includes(q)
    );
  }, [characters, query]);

  if (!project) return null;

  const selected = selectedId
    ? characters.find((c) => c.id === selectedId) ?? null
    : null;

  if (selected) {
    return (
      <div className="h-full overflow-y-auto">
        <CharacterSheet
          character={selected}
          onBack={() => {
            setSelectedId(null);
            navigate({
              view: 'project',
              projectId: project.id,
              section: 'personaggi',
            });
          }}
        />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 pb-28 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
              Dramatis Personae
            </h1>
            <p className="text-xs text-ink-2 mt-0.5">
              Schede personaggio, relazioni e presenze automatiche nel testo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-surface p-1 border border-[var(--line)] text-xs">
              <button
                type="button"
                onClick={() => setTab('schede')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  tab === 'schede'
                    ? 'bg-paper text-ink font-semibold shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Schede ({characters.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('matrice')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  tab === 'matrice'
                    ? 'bg-paper text-ink font-semibold shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                Matrice relazioni
              </button>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                void createCharacter().then((c) => setSelectedId(c.id))
              }
            >
              <Plus className="w-4 h-4" />
              Personaggio
            </Button>
          </div>
        </div>

        {tab === 'matrice' ? (
          <RelationsMatrix />
        ) : (
          <>
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-ink-2 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtra per nome, ruolo o archetipo…"
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-paper/85 border border-[var(--line)] text-sm text-ink placeholder:text-ink-2/60 focus:outline-none focus:border-accent/55"
              />
            </div>

            {filtered.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <p className="font-display text-2xl text-ink">
                  Nessun personaggio
                </p>
                <p className="text-xs text-ink-2">
                  Aggiungi il primo personaggio per richiamarlo nel testo con @.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((c) => (
                  <Spotlight
                    key={c.id}
                    as="article"
                    onClick={() => setSelectedId(c.id)}
                    className="cursor-pointer rounded-2xl bg-paper border border-[var(--line)] hover:border-[var(--line-strong)] p-5 space-y-3 transition-all hover:-translate-y-0.5"
                  >
                    <div className="relative z-10 flex items-center gap-3.5">
                      <MonogramSeal
                        name={c.name}
                        color={c.sigilColor}
                        portrait={c.portrait}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h3 className="font-display text-xl font-semibold text-ink truncate">
                          {c.name}
                        </h3>
                        <p className="text-xs text-ink-2 truncate">
                          {[c.role, c.archetype].filter(Boolean).join(' · ') ||
                            'Senza ruolo'}
                        </p>
                      </div>
                    </div>
                    {c.desire && (
                      <p className="relative z-10 text-xs text-ink-2 line-clamp-2 leading-relaxed">
                        {c.desire}
                      </p>
                    )}
                    <div className="relative z-10 flex items-center justify-between pt-2 border-t border-[var(--line)] text-[11px] text-ink-2 tnum">
                      <span>{c.relations.length} legami</span>
                      <span className="text-accent-ink font-medium">
                        Apri scheda →
                      </span>
                    </div>
                  </Spotlight>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
