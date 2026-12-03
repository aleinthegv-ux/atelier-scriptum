import React, { useState } from 'react';
import { Camera, GitCompare, RotateCcw, Trash2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { formatNumber, formatShortDateTime } from '../../lib/format';
import type { Doc, Snapshot } from '../../types';
import { Sheet } from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';
import { SnapshotCompare } from './SnapshotCompare';

export const SnapshotsPanel: React.FC<{
  doc: Doc;
  open: boolean;
  onClose: () => void;
}> = ({ doc, open, onClose }) => {
  const snapshots = useStore((s) => s.snapshots);
  const saveSnapshot = useStore((s) => s.saveSnapshot);
  const restoreSnapshot = useStore((s) => s.restoreSnapshot);
  const deleteSnapshot = useStore((s) => s.deleteSnapshot);

  const [label, setLabel] = useState('');
  const [compareSnap, setCompareSnap] = useState<Snapshot | null>(null);

  const docSnaps = snapshots.filter((s) => s.docId === doc.id);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const defaultLabel = `Istantanea del ${formatShortDateTime(Date.now())}`;
    await saveSnapshot(doc.id, label.trim() || defaultLabel);
    setLabel('');
  };

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title="Istantanee"
        subtitle={doc.title}
        modal={false}
        widthClass="w-full sm:w-[400px]"
      >
        <div className="space-y-5">
          <form onSubmit={handleSave} className="space-y-2.5">
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={`Etichetta (es. Prima della revisione)…`}
            />
            <Button type="submit" variant="primary" className="w-full">
              <Camera className="w-4 h-4" />
              Salva istantanea ora
            </Button>
          </form>

          <div className="space-y-2.5">
            {docSnaps.length === 0 ? (
              <p className="text-xs text-ink-2 text-center py-6 leading-relaxed">
                Nessuna istantanea salvata per questa scena. Congela una
                versione prima di fare tagli importanti.
              </p>
            ) : (
              docSnaps.map((sn) => (
                <div
                  key={sn.id}
                  className="p-3.5 rounded-xl bg-paper/80 border border-[var(--line)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-ink">
                        {sn.label}
                      </div>
                      <div className="text-[11px] text-ink-2 tnum">
                        {formatShortDateTime(sn.createdAt)} ·{' '}
                        {formatNumber(sn.wordCount)} parole
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-ink-2 line-clamp-2 leading-relaxed">
                    {sn.text || 'Testo vuoto'}
                  </p>

                  <div className="flex items-center gap-1.5 pt-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setCompareSnap(sn)}
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      Confronta
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void restoreSnapshot(sn.id)}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Ripristina
                    </Button>
                    <button
                      type="button"
                      onClick={() => void deleteSnapshot(sn.id)}
                      aria-label="Elimina istantanea"
                      className="ml-auto p-1.5 rounded-lg text-ink-2 hover:text-[#8A382C] hover:bg-[rgba(138,56,44,0.1)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Sheet>

      <SnapshotCompare
        snapshot={compareSnap}
        doc={doc}
        onClose={() => setCompareSnap(null)}
        onRestore={(id) => void restoreSnapshot(id)}
      />
    </>
  );
};
