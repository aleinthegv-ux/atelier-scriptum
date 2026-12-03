import React, { useEffect, useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { navigate } from '../../lib/router';
import { Spotlight } from '../../components/ui/Spotlight';
import { Button } from '../../components/ui/Button';
import { PlaceSheet } from './PlaceSheet';

export const PlacesView: React.FC<{ itemId?: string }> = ({ itemId }) => {
  const project = useStore((s) => s.project);
  const places = useStore((s) => s.places);
  const createPlace = useStore((s) => s.createPlace);

  const [selectedId, setSelectedId] = useState<string | null>(itemId ?? null);

  useEffect(() => {
    setSelectedId(itemId ?? null);
  }, [itemId]);

  if (!project) return null;

  const selected = selectedId
    ? places.find((p) => p.id === selectedId) ?? null
    : null;

  if (selected) {
    return (
      <div className="h-full overflow-y-auto">
        <PlaceSheet
          place={selected}
          onSelectPlace={(id) => setSelectedId(id)}
          onBack={() => {
            setSelectedId(null);
            navigate({
              view: 'project',
              projectId: project.id,
              section: 'luoghi',
            });
          }}
        />
      </div>
    );
  }

  const roots = places.filter(
    (p) => !p.parentId || !places.some((parent) => parent.id === p.parentId)
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 pb-28 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
              Atlante delle Ambientazioni
            </h1>
            <p className="text-xs text-ink-2 mt-0.5">
              Luoghi, mappe sensoriali e sottoluoghi collegati alle scene
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void createPlace().then((p) => setSelectedId(p.id))}
          >
            <Plus className="w-4 h-4" />
            Nuovo luogo
          </Button>
        </div>

        {places.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="font-display text-2xl text-ink">
              Nessuna ambientazione registrata
            </p>
            <p className="text-xs text-ink-2">
              Crea un luogo per descrivere vista, suoni e odori e collegarlo
              alle tue scene.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roots.map((pl) => {
              const children = places.filter((c) => c.parentId === pl.id);
              return (
                <Spotlight
                  key={pl.id}
                  as="article"
                  onClick={() => setSelectedId(pl.id)}
                  className="cursor-pointer rounded-2xl bg-paper border border-[var(--line)] hover:border-[var(--line-strong)] overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-0.5"
                >
                  {pl.image && (
                    <img
                      src={pl.image}
                      alt={pl.name}
                      className="w-full h-36 object-cover border-b border-[var(--line)]"
                    />
                  )}
                  <div className="relative z-10 p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-sage shrink-0" />
                        <h3 className="font-display text-xl font-semibold text-ink truncate">
                          {pl.name}
                        </h3>
                      </div>
                      {pl.kind && (
                        <p className="text-xs text-ink-2">{pl.kind}</p>
                      )}
                      {(pl.atmosphere || pl.sights) && (
                        <p className="text-xs text-ink-2 line-clamp-2 leading-relaxed pt-1">
                          {pl.atmosphere || pl.sights}
                        </p>
                      )}
                    </div>

                    {children.length > 0 && (
                      <div className="pt-2 border-t border-[var(--line)] flex flex-wrap gap-1.5">
                        {children.map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(ch.id);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-surface hover:bg-surface-2 text-[11px] font-medium text-ink border border-[var(--line)]"
                          >
                            ↳ {ch.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </Spotlight>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
