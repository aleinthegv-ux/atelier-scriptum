import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  RELATION_META,
  type Character,
  type Relation,
  type RelationType,
} from '../../types';
import { useStore } from '../../store/useStore';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { Dialog } from '../../components/ui/Dialog';
import { MonogramSeal } from '../../components/ui/Monogram';

export const CharacterRelationsList: React.FC<{
  character: Character;
}> = ({ character }) => {
  const characters = useStore((s) => s.characters);
  const updateCharacter = useStore((s) => s.updateCharacter);

  const others = characters.filter((c) => c.id !== character.id);
  const [targetId, setTargetId] = useState(others[0]?.id ?? '');
  const [relType, setRelType] = useState<RelationType>('alleato');
  const [note, setNote] = useState('');
  const [reciprocal, setReciprocal] = useState(true);

  const addRelation = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenTarget = targetId || others[0]?.id;
    if (!chosenTarget) return;
    const newRel: Relation = {
      targetId: chosenTarget,
      type: relType,
      note: note.trim(),
    };
    const nextRels = [
      ...character.relations.filter((r) => r.targetId !== chosenTarget),
      newRel,
    ];
    await updateCharacter(character.id, { relations: nextRels });

    if (reciprocal) {
      const targetChar = characters.find((c) => c.id === chosenTarget);
      if (targetChar) {
        const inverseType: RelationType =
          relType === 'mentore' ? 'alleato' : relType;
        const targetNext = [
          ...targetChar.relations.filter((r) => r.targetId !== character.id),
          {
            targetId: character.id,
            type: inverseType,
            note: note.trim(),
          },
        ];
        await updateCharacter(targetChar.id, { relations: targetNext });
      }
    }
    setNote('');
  };

  const removeRelation = async (tid: string) => {
    await updateCharacter(character.id, {
      relations: character.relations.filter((r) => r.targetId !== tid),
    });
  };

  return (
    <div className="space-y-3 pt-4 border-t border-[var(--line)]">
      <h3 className="text-xs font-semibold text-ink-2">
        Legami e Relazioni ({character.relations.length})
      </h3>

      {character.relations.length > 0 && (
        <div className="space-y-2">
          {character.relations.map((rel) => {
            const target = characters.find((c) => c.id === rel.targetId);
            if (!target) return null;
            const meta = RELATION_META[rel.type];
            return (
              <div
                key={rel.targetId}
                className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-paper/75 border border-[var(--line)]"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <MonogramSeal
                    name={target.name}
                    color={target.sigilColor}
                    portrait={target.portrait}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-ink">
                        {target.name}
                      </span>
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `${meta.color}20`,
                          color: meta.color,
                        }}
                      >
                        {meta.label}
                      </span>
                    </div>
                    {rel.note && (
                      <p className="text-xs text-ink-2 mt-0.5">{rel.note}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void removeRelation(rel.targetId)}
                  aria-label="Rimuovi relazione"
                  className="text-ink-2 hover:text-[#8A382C] p-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {others.length > 0 && (
        <form
          onSubmit={addRelation}
          className="p-3 rounded-xl bg-surface/65 border border-[var(--line)] space-y-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Select
              value={targetId || others[0]?.id || ''}
              onChange={(e) => setTargetId(e.target.value)}
            >
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </Select>
            <Select
              value={relType}
              onChange={(e) => setRelType(e.target.value as RelationType)}
            >
              {(Object.keys(RELATION_META) as RelationType[]).map((k) => (
                <option key={k} value={k}>
                  {RELATION_META[k].label}
                </option>
              ))}
            </Select>
          </div>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota sul legame (opzionale)…"
          />
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-ink-2 cursor-pointer">
              <input
                type="checkbox"
                checked={reciprocal}
                onChange={(e) => setReciprocal(e.target.checked)}
                className="accent-[rgb(var(--accent))]"
              />
              Aggiungi legame reciproco
            </label>
            <Button type="submit" size="sm" variant="secondary">
              <Plus className="w-3.5 h-3.5" />
              Collega
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};

export const RelationsMatrix: React.FC = () => {
  const characters = useStore((s) => s.characters);
  const updateCharacter = useStore((s) => s.updateCharacter);
  const [editing, setEditing] = useState<{
    from: Character;
    to: Character;
  } | null>(null);
  const [relType, setRelType] = useState<RelationType>('alleato');
  const [note, setNote] = useState('');

  if (characters.length < 2) {
    return (
      <div className="py-16 text-center text-sm text-ink-2">
        Crea almeno due personaggi per visualizzare la matrice delle relazioni.
      </div>
    );
  }

  const openCell = (from: Character, to: Character) => {
    const existing = from.relations.find((r) => r.targetId === to.id);
    setRelType(existing?.type ?? 'alleato');
    setNote(existing?.note ?? '');
    setEditing({ from, to });
  };

  const saveCell = async () => {
    if (!editing) return;
    const { from, to } = editing;
    const next = [
      ...from.relations.filter((r) => r.targetId !== to.id),
      { targetId: to.id, type: relType, note: note.trim() },
    ];
    await updateCharacter(from.id, { relations: next });
    setEditing(null);
  };

  const deleteCell = async () => {
    if (!editing) return;
    const { from, to } = editing;
    await updateCharacter(from.id, {
      relations: from.relations.filter((r) => r.targetId !== to.id),
    });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-ink-2">
        Ogni cella mostra il legame dal personaggio di riga verso quello di
        colonna. Clicca su una casella per definirlo o modificarlo.
      </p>

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-paper/80">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--line)] bg-surface/65">
              <th className="p-3 text-left font-semibold text-ink-2 min-w-[150px]">
                Da \ Verso
              </th>
              {characters.map((c) => (
                <th
                  key={c.id}
                  className="p-3 text-center font-semibold text-ink min-w-[120px]"
                >
                  <div className="flex flex-col items-center gap-1">
                    <MonogramSeal
                      name={c.name}
                      color={c.sigilColor}
                      portrait={c.portrait}
                      size="sm"
                    />
                    <span className="truncate max-w-[110px]">{c.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {characters.map((row) => (
              <tr key={row.id} className="border-b border-[var(--line)] last:border-b-0">
                <th className="p-3 text-left font-semibold text-ink bg-surface/45">
                  <div className="flex items-center gap-2">
                    <MonogramSeal
                      name={row.name}
                      color={row.sigilColor}
                      portrait={row.portrait}
                      size="xs"
                    />
                    <span className="truncate max-w-[130px]">{row.name}</span>
                  </div>
                </th>
                {characters.map((col) => {
                  if (row.id === col.id) {
                    return (
                      <td
                        key={col.id}
                        className="p-2 text-center bg-surface-2/35 text-ink-2/40"
                      >
                        —
                      </td>
                    );
                  }
                  const rel = row.relations.find((r) => r.targetId === col.id);
                  const meta = rel ? RELATION_META[rel.type] : null;
                  return (
                    <td key={col.id} className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => openCell(row, col)}
                        className="w-full min-h-[40px] rounded-xl px-2 py-1 hover:bg-surface-2/65 transition-colors flex flex-col items-center justify-center gap-0.5"
                      >
                        {meta ? (
                          <span
                            className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                            style={{
                              backgroundColor: `${meta.color}22`,
                              color: meta.color,
                            }}
                          >
                            {meta.label}
                          </span>
                        ) : (
                          <span className="text-[11px] text-ink-2/45">+</span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={
          editing ? `${editing.from.name} → ${editing.to.name}` : 'Relazione'
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <Select
            value={relType}
            onChange={(e) => setRelType(e.target.value as RelationType)}
          >
            {(Object.keys(RELATION_META) as RelationType[]).map((k) => (
              <option key={k} value={k}>
                {RELATION_META[k].label}
              </option>
            ))}
          </Select>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Dettaglio o segreto condiviso…"
          />
          <div className="flex items-center justify-between pt-1">
            <Button
              variant="danger"
              size="sm"
              onClick={() => void deleteCell()}
            >
              Rimuovi legame
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Annulla
              </Button>
              <Button variant="primary" onClick={() => void saveCell()}>
                Salva
              </Button>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
