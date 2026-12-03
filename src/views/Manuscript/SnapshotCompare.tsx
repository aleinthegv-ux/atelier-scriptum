import React, { useMemo, useState } from 'react';
import { diffWords } from 'diff';
import { RotateCcw } from 'lucide-react';
import type { Doc, Snapshot } from '../../types';
import { formatShortDateTime, formatNumber } from '../../lib/format';
import { Dialog } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';

export const SnapshotCompare: React.FC<{
  snapshot: Snapshot | null;
  doc: Doc | null;
  onClose: () => void;
  onRestore: (snapshotId: string) => void;
}> = ({ snapshot, doc, onClose, onRestore }) => {
  const [showDiff, setShowDiff] = useState(true);

  const parts = useMemo(() => {
    if (!snapshot || !doc) return [];
    return diffWords(snapshot.text || '', doc.text || '');
  }, [snapshot, doc]);

  if (!snapshot || !doc) return null;

  return (
    <Dialog
      open={Boolean(snapshot)}
      onClose={onClose}
      title={`Confronto: ${snapshot.label}`}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--line)]">
          <div className="text-xs text-ink-2 tnum">
            Istantanea del {formatShortDateTime(snapshot.createdAt)} (
            {formatNumber(snapshot.wordCount)} parole) · Versione attuale (
            {formatNumber(doc.wordCount)} parole)
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={showDiff}
                onChange={(e) => setShowDiff(e.target.checked)}
                className="rounded accent-[rgb(var(--accent))]"
              />
              Evidenzia differenze
            </label>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onRestore(snapshot.id);
                onClose();
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Ripristina questa istantanea
            </Button>
          </div>
        </div>

        {showDiff ? (
          <div className="p-5 rounded-xl bg-paper border border-[var(--line)] font-prose text-sm leading-relaxed whitespace-pre-wrap max-h-[60vh] overflow-y-auto">
            {parts.map((part, idx) => {
              if (part.removed) {
                return (
                  <span
                    key={idx}
                    className="bg-accent/20 text-accent-ink line-through decoration-accent px-0.5 rounded"
                  >
                    {part.value}
                  </span>
                );
              }
              if (part.added) {
                return (
                  <span
                    key={idx}
                    className="bg-sage/22 text-sage px-0.5 rounded font-medium"
                  >
                    {part.value}
                  </span>
                );
              }
              return <span key={idx}>{part.value}</span>;
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto">
            <div className="p-4 rounded-xl bg-paper border border-[var(--line)] space-y-2">
              <div className="text-xs font-semibold text-ink-2">
                Istantanea salvata
              </div>
              <div className="font-prose text-sm leading-relaxed whitespace-pre-wrap text-ink">
                {snapshot.text || 'Vuota'}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-paper border border-[var(--line)] space-y-2">
              <div className="text-xs font-semibold text-ink-2">
                Versione attuale
              </div>
              <div className="font-prose text-sm leading-relaxed whitespace-pre-wrap text-ink">
                {doc.text || 'Vuota'}
              </div>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
};
