import React, { useEffect, useState } from 'react';
import { PanelLeft, Plus } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { BinderTree } from './BinderTree';
import { DocMetaBar } from './DocMetaBar';
import { Marginalia } from './Marginalia';
import { SplitPane } from './SplitPane';
import { SnapshotsPanel } from './SnapshotsPanel';
import { ManuscriptEditor } from '../../editor/ManuscriptEditor';
import { Splitter } from '../../components/ui/Splitter';
import { Sheet } from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';

export const ManuscriptView: React.FC<{ itemId?: string }> = ({ itemId }) => {
  const docs = useStore((s) => s.docs);
  const activeDocId = useStore((s) => s.activeDocId);
  const setActiveDoc = useStore((s) => s.setActiveDoc);
  const createDoc = useStore((s) => s.createDoc);
  const focusMode = useStore((s) => s.focusMode);
  const binderOpen = useStore((s) => s.binderOpen);
  const setBinderOpen = useStore((s) => s.setBinderOpen);
  const splitOpen = useStore((s) => s.splitOpen);
  const marginaliaOpen = useStore((s) => s.marginaliaOpen);
  const setMarginaliaOpen = useStore((s) => s.setMarginaliaOpen);
  const snapshotsOpen = useStore((s) => s.snapshotsOpen);
  const setSnapshotsOpen = useStore((s) => s.setSnapshotsOpen);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);

  const [binderW, setBinderW] = useState(settings.binderWidth || 276);
  const [splitRatio, setSplitRatio] = useState(settings.splitRatio || 0.5);
  const [capturedSelection, setCapturedSelection] = useState('');
  const [mobileBinderOpen, setMobileBinderOpen] = useState(false);

  useEffect(() => {
    if (itemId && docs.some((d) => d.id === itemId && d.kind === 'scena')) {
      setActiveDoc(itemId);
    }
  }, [itemId, docs, setActiveDoc]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        setBinderOpen(!useStore.getState().binderOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setBinderOpen]);

  const activeDoc =
    docs.find((d) => d.id === activeDocId && d.kind === 'scena') ??
    docs.find((d) => d.kind === 'scena') ??
    null;

  return (
    <div className="h-full flex min-h-0 overflow-hidden relative">
      {/* Desktop Binder */}
      {!focusMode && binderOpen && (
        <div
          style={{ width: binderW }}
          className="hidden lg:block shrink-0 h-full min-h-0"
        >
          <BinderTree />
        </div>
      )}
      {!focusMode && binderOpen && (
        <div className="hidden lg:flex h-full">
          <Splitter
            label="Ridimensiona struttura"
            onDelta={(dx) =>
              setBinderW((w) => Math.max(220, Math.min(420, w + dx)))
            }
            onCommit={() => void updateSettings({ binderWidth: binderW })}
          />
        </div>
      )}

      {/* Center workspace (Editor + optional SplitPane) */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        {!focusMode && (
          <div className="lg:hidden px-3 py-1.5 border-b border-[var(--line)] bg-surface/70 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMobileBinderOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink"
            >
              <PanelLeft className="w-4 h-4 text-accent-ink" />
              Struttura capitoli
            </button>
          </div>
        )}

        {activeDoc ? (
          <div className="flex-1 min-h-0 flex">
            <div
              style={
                splitOpen
                  ? { width: `${Math.round(splitRatio * 100)}%` }
                  : undefined
              }
              className={`${
                splitOpen ? 'hidden lg:flex' : 'flex'
              } flex-col flex-1 min-w-0 min-h-0`}
            >
              {!focusMode && <DocMetaBar doc={activeDoc} />}
              <div className="flex-1 min-h-0">
                <ManuscriptEditor
                  doc={activeDoc}
                  onCaptureSelection={setCapturedSelection}
                  onOpenSnapshots={() => setSnapshotsOpen(true)}
                />
              </div>
            </div>

            {!focusMode && splitOpen && (
              <>
                <div className="hidden lg:flex h-full">
                  <Splitter
                    label="Ridimensiona vista affiancata"
                    onDelta={(dx) => {
                      const avail = Math.max(
                        500,
                        window.innerWidth - (binderOpen ? binderW : 0)
                      );
                      setSplitRatio((r) =>
                        Math.max(0.3, Math.min(0.7, r + dx / avail))
                      );
                    }}
                    onCommit={() => void updateSettings({ splitRatio })}
                  />
                </div>
                <div
                  style={{ width: `${Math.round((1 - splitRatio) * 100)}%` }}
                  className="hidden lg:flex flex-col min-w-0 min-h-0"
                >
                  <SplitPane />
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <p className="font-display text-2xl text-ink">
              Nessuna scena selezionata
            </p>
            <p className="text-xs text-ink-2 max-w-sm">
              Crea una nuova scena nella struttura a sinistra per iniziare a
              scrivere.
            </p>
            <Button
              variant="primary"
              onClick={() => void createDoc({ kind: 'scena' })}
            >
              <Plus className="w-4 h-4" />
              Nuova scena
            </Button>
          </div>
        )}
      </div>

      {/* Desktop Marginalia (>=1280px) */}
      {!focusMode && activeDoc && !splitOpen && (
        <aside className="hidden xl:block w-72 shrink-0 h-full min-h-0">
          <Marginalia
            docId={activeDoc.id}
            capturedSelection={capturedSelection}
          />
        </aside>
      )}

      {/* Drawer Marginalia for <1280px */}
      {activeDoc && (
        <Sheet
          open={marginaliaOpen}
          onClose={() => setMarginaliaOpen(false)}
          title="Note a margine"
          subtitle={activeDoc.title}
        >
          <div className="-mx-5 -my-4 h-[calc(100vh-80px)]">
            <Marginalia
              docId={activeDoc.id}
              capturedSelection={capturedSelection}
            />
          </div>
        </Sheet>
      )}

      {/* Mobile / Tablet Binder Drawer */}
      <Sheet
        open={mobileBinderOpen}
        onClose={() => setMobileBinderOpen(false)}
        title="Struttura del manoscritto"
        modal
      >
        <div className="-mx-5 -my-4 h-[calc(100vh-80px)]">
          <BinderTree onSelectScene={() => setMobileBinderOpen(false)} />
        </div>
      </Sheet>

      {/* Snapshots panel */}
      {activeDoc && (
        <SnapshotsPanel
          doc={activeDoc}
          open={snapshotsOpen}
          onClose={() => setSnapshotsOpen(false)}
        />
      )}
    </div>
  );
};
