import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CloudSun,
  Ear,
  Eye,
  MapPin,
  Plus,
  Trash2,
  Upload,
  Wind,
  X,
} from 'lucide-react';
import type { Place } from '../../types';
import { useStore } from '../../store/useStore';
import { resizeImageToDataUrl } from '../../lib/image';
import { Button } from '../../components/ui/Button';
import { FieldLabel, Input, Select, TextArea } from '../../components/ui/Field';
import { Dialog } from '../../components/ui/Dialog';
import { BacklinksList } from '../Characters/Backlinks';

export const PlaceSheet: React.FC<{
  place: Place;
  onBack: () => void;
  onSelectPlace: (id: string) => void;
}> = ({ place, onBack, onSelectPlace }) => {
  const places = useStore((s) => s.places);
  const updatePlace = useStore((s) => s.updatePlace);
  const deletePlace = useStore((s) => s.deletePlace);
  const createPlace = useStore((s) => s.createPlace);

  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  // Prevent circular parent assignment
  const invalidParentIds = useMemo(() => {
    const blocked = new Set<string>([place.id]);
    let added = true;
    while (added) {
      added = false;
      for (const p of places) {
        if (p.parentId && blocked.has(p.parentId) && !blocked.has(p.id)) {
          blocked.add(p.id);
          added = true;
        }
      }
    }
    return blocked;
  }, [places, place.id]);

  const subPlaces = places.filter((p) => p.parentId === place.id);

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await resizeImageToDataUrl(file, 900, 0.85);
    await updatePlace(place.id, { image: dataUrl });
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 pb-28 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink px-2.5 py-1.5 rounded-xl hover:bg-surface/80"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Tutti i luoghi
        </button>

        <Button
          variant="danger"
          size="sm"
          onClick={() => setConfirmDel(true)}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Elimina luogo
        </Button>
      </div>

      <div className="p-5 sm:p-6 rounded-2xl bg-paper border border-[var(--line)] space-y-6">
        {/* Moodboard image */}
        <div className="space-y-2">
          {place.image ? (
            <div className="relative rounded-xl overflow-hidden border border-[var(--line)]">
              <img
                src={place.image}
                alt={place.name}
                className="w-full h-56 object-cover"
              />
              <button
                type="button"
                onClick={() => void updatePlace(place.id, { image: null })}
                aria-label="Rimuovi immagine moodboard"
                className="absolute top-2 right-2 p-1.5 rounded-lg glass text-ink hover:text-[#8A382C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface/55 border border-dashed border-[var(--line-strong)]">
              <span className="text-xs text-ink-2">
                Immagine moodboard o riferimento visivo dell’ambientazione
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5" />
                Carica immagine
              </Button>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleImage}
            className="hidden"
          />
        </div>

        {/* Name, Kind, Parent */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-1">
            <FieldLabel label="Nome del luogo">
              <Input
                value={place.name}
                onChange={(e) =>
                  void updatePlace(place.id, { name: e.target.value })
                }
                className="font-display text-lg font-semibold"
              />
            </FieldLabel>
          </div>
          <FieldLabel label="Tipologia">
            <Input
              value={place.kind}
              onChange={(e) =>
                void updatePlace(place.id, { kind: e.target.value })
              }
              placeholder="Es. Città, Taverna, Bosco…"
            />
          </FieldLabel>
          <FieldLabel label="Si trova dentro (luogo padre)">
            <Select
              value={place.parentId ?? ''}
              onChange={(e) =>
                void updatePlace(place.id, { parentId: e.target.value || null })
              }
            >
              <option value="">Luogo principale</option>
              {places
                .filter((p) => !invalidParentIds.has(p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </Select>
          </FieldLabel>
        </div>

        {/* Mappa sensoriale 2x2 */}
        <div className="space-y-2.5 pt-2">
          <h3 className="text-xs font-semibold text-ink-2">
            Mappa Sensoriale
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl bg-surface/55 border border-[var(--line)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Eye className="w-3.5 h-3.5 text-accent-ink" />
                Cosa si vede
              </div>
              <TextArea
                rows={3}
                value={place.sights}
                onChange={(e) =>
                  void updatePlace(place.id, { sights: e.target.value })
                }
                placeholder="Colori, architetture, luci e dettagli visivi…"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-surface/55 border border-[var(--line)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Wind className="w-3.5 h-3.5 text-sage" />
                Odori e profumi
              </div>
              <TextArea
                rows={3}
                value={place.smells}
                onChange={(e) =>
                  void updatePlace(place.id, { smells: e.target.value })
                }
                placeholder="Salsedine, legna, spezie, carta vecchia…"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-surface/55 border border-[var(--line)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Ear className="w-3.5 h-3.5 text-brass" />
                Suoni e rumori
              </div>
              <TextArea
                rows={3}
                value={place.sounds}
                onChange={(e) =>
                  void updatePlace(place.id, { sounds: e.target.value })
                }
                placeholder="Campane, passi sul selciato, vento, silenzio…"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-surface/55 border border-[var(--line)] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <CloudSun className="w-3.5 h-3.5 text-ink-2" />
                Atmosfera e clima
              </div>
              <Input
                value={place.atmosphere}
                onChange={(e) =>
                  void updatePlace(place.id, { atmosphere: e.target.value })
                }
                placeholder="Tono emotivo o sensazione dominante…"
              />
              <TextArea
                rows={2}
                value={place.climate}
                onChange={(e) =>
                  void updatePlace(place.id, { climate: e.target.value })
                }
                placeholder="Temperatura, stagione, vento…"
                className="min-h-[56px]"
              />
            </div>
          </div>
        </div>

        <FieldLabel label="Note storiche o narrative">
          <TextArea
            value={place.notes}
            onChange={(e) =>
              void updatePlace(place.id, { notes: e.target.value })
            }
          />
        </FieldLabel>

        {/* Subplaces */}
        <div className="space-y-2.5 pt-4 border-t border-[var(--line)]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-ink-2">
              Sottoluoghi collegati ({subPlaces.length})
            </h3>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                void createPlace({
                  parentId: place.id,
                  name: 'Nuovo sottoluogo',
                }).then((p) => onSelectPlace(p.id))
              }
            >
              <Plus className="w-3.5 h-3.5" />
              Sottoluogo
            </Button>
          </div>
          {subPlaces.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {subPlaces.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => onSelectPlace(sp.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-2 border border-[var(--line)] text-xs font-medium text-ink"
                >
                  <MapPin className="w-3.5 h-3.5 text-sage" />
                  {sp.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <BacklinksList entityId={place.id} />
      </div>

      <Dialog
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title="Elimina luogo"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-2 leading-relaxed">
            Vuoi eliminare <strong className="text-ink">{place.name}</strong>?
            Eventuali sottoluoghi diventeranno luoghi principali e le menzioni @
            verranno convertite in testo.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDel(false)}>
              Annulla
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                void deletePlace(place.id, true);
                setConfirmDel(false);
                onBack();
              }}
            >
              Elimina luogo
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
