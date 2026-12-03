import React, { useRef, useState } from 'react';
import { ArrowLeft, Trash2, Upload, X } from 'lucide-react';
import {
  LABEL_COLORS,
  type Character,
  type LabelColor,
} from '../../types';
import { useStore } from '../../store/useStore';
import { resizeImageToDataUrl } from '../../lib/image';
import { Button } from '../../components/ui/Button';
import { FieldLabel, Input, TextArea } from '../../components/ui/Field';
import { MonogramSeal } from '../../components/ui/Monogram';
import { Dialog } from '../../components/ui/Dialog';
import { CharacterRelationsList } from './RelationsMatrix';
import { BacklinksList } from './Backlinks';

const ARCHETYPES = [
  'Eroe',
  'Mentore',
  'Guardiano della soglia',
  'Araldo',
  'Mutaforma',
  'Ombra',
  'Imbroglione',
  'Alleato',
];

export const CharacterSheet: React.FC<{
  character: Character;
  onBack: () => void;
}> = ({ character, onBack }) => {
  const updateCharacter = useStore((s) => s.updateCharacter);
  const deleteCharacter = useStore((s) => s.deleteCharacter);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await resizeImageToDataUrl(file, 720, 0.85);
    await updateCharacter(character.id, { portrait: dataUrl });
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
          Tutti i personaggi
        </button>

        <Button
          variant="danger"
          size="sm"
          onClick={() => setConfirmDel(true)}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Elimina personaggio
        </Button>
      </div>

      {/* Portrait + identity header */}
      <div className="p-5 sm:p-6 rounded-2xl bg-paper border border-[var(--line)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex flex-col items-center gap-2 shrink-0">
            <MonogramSeal
              name={character.name}
              color={character.sigilColor}
              portrait={character.portrait}
              size="lg"
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1 text-[11px] text-accent-ink hover:underline"
              >
                <Upload className="w-3 h-3" />
                Ritratto
              </button>
              {character.portrait && (
                <button
                  type="button"
                  onClick={() =>
                    void updateCharacter(character.id, { portrait: null })
                  }
                  className="text-[11px] text-ink-2 hover:text-[#8A382C]"
                  title="Rimuovi immagine"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1">
              {(Object.keys(LABEL_COLORS) as LabelColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  title={LABEL_COLORS[c].name}
                  onClick={() =>
                    void updateCharacter(character.id, { sigilColor: c })
                  }
                  className={`w-3.5 h-3.5 rounded-full transition-transform ${
                    character.sigilColor === c
                      ? 'scale-125 ring-2 ring-accent/60'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: LABEL_COLORS[c].hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <FieldLabel label="Nome completo">
                <Input
                  value={character.name}
                  onChange={(e) =>
                    void updateCharacter(character.id, { name: e.target.value })
                  }
                  className="font-display text-xl font-semibold"
                />
              </FieldLabel>
            </div>
            <FieldLabel label="Ruolo nella storia">
              <Input
                value={character.role}
                onChange={(e) =>
                  void updateCharacter(character.id, { role: e.target.value })
                }
                placeholder="Es. Protagonista, Archivista…"
              />
            </FieldLabel>
            <FieldLabel label="Archetipo">
              <Input
                list="archetypes-list"
                value={character.archetype}
                onChange={(e) =>
                  void updateCharacter(character.id, {
                    archetype: e.target.value,
                  })
                }
                placeholder="Es. Mentore, Ombra…"
              />
              <datalist id="archetypes-list">
                {ARCHETYPES.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </FieldLabel>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <FieldLabel label="Desiderio principale">
            <TextArea
              value={character.desire}
              onChange={(e) =>
                void updateCharacter(character.id, { desire: e.target.value })
              }
            />
          </FieldLabel>
          <FieldLabel label="Difetto fatale">
            <TextArea
              value={character.flaw}
              onChange={(e) =>
                void updateCharacter(character.id, { flaw: e.target.value })
              }
            />
          </FieldLabel>
          <div className="md:col-span-2">
            <FieldLabel label="Arco di trasformazione">
              <TextArea
                value={character.arc}
                onChange={(e) =>
                  void updateCharacter(character.id, { arc: e.target.value })
                }
              />
            </FieldLabel>
          </div>
          <FieldLabel label="Tratti fisici">
            <TextArea
              value={character.physical}
              onChange={(e) =>
                void updateCharacter(character.id, { physical: e.target.value })
              }
            />
          </FieldLabel>
          <FieldLabel label="Tratti psicologici">
            <TextArea
              value={character.psychology}
              onChange={(e) =>
                void updateCharacter(character.id, {
                  psychology: e.target.value,
                })
              }
            />
          </FieldLabel>
          <div className="md:col-span-2">
            <FieldLabel label="Note libere">
              <TextArea
                value={character.notes}
                onChange={(e) =>
                  void updateCharacter(character.id, { notes: e.target.value })
                }
              />
            </FieldLabel>
          </div>
        </div>

        <CharacterRelationsList character={character} />
        <BacklinksList entityId={character.id} />
      </div>

      <Dialog
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title="Elimina personaggio"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-2 leading-relaxed">
            Vuoi eliminare <strong className="text-ink">{character.name}</strong>
            ? Le menzioni <code>@</code> presenti nel manoscritto verranno
            convertite in testo semplice.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDel(false)}>
              Annulla
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                void deleteCharacter(character.id, true);
                setConfirmDel(false);
                onBack();
              }}
            >
              Elimina e rimuovi riferimenti
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
