import React, { useRef, useState } from 'react';
import { Download, FileJson, HardDrive, Upload } from 'lucide-react';
import { exportBackup, exportProjectJson, importBackup } from '../../db/backup';
import { useStore } from '../../store/useStore';
import { Sheet } from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';

export const ArchivePanel: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const projects = useStore((s) => s.projects);
  const refreshDashboard = useStore((s) => s.refreshDashboard);
  const pushToast = useStore((s) => s.pushToast);

  const fileRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'unisci' | 'sostituisci'>('unisci');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const res = await importBackup(file, importMode);
      await refreshDashboard();
      pushToast({
        message: `Backup ripristinato (${res.projectsImported} progetti).`,
        tone: 'ok',
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Errore durante l’importazione del backup.'
      );
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Archivio e Backup"
      subtitle="Salvataggio locale e portabilità dei manoscritti"
      modal
      widthClass="w-full sm:w-[440px]"
    >
      <div className="space-y-6">
        <div className="p-3.5 rounded-xl bg-paper/75 border border-[var(--line)] flex items-start gap-3">
          <HardDrive className="w-4 h-4 text-sage mt-0.5 shrink-0" />
          <p className="text-xs text-ink-2 leading-relaxed">
            I dati restano in questo browser (IndexedDB), senza server esterni né
            analisi automatiche. Esporta regolarmente una copia completa in{' '}
            <code className="font-mono text-ink">.json</code> per conservarla
            sul tuo disco.
          </p>
        </div>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-ink-2">
            Backup completo dello scrittoio
          </h3>
          <Button
            variant="primary"
            className="w-full justify-between"
            onClick={() => void exportBackup()}
          >
            <span className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              Esporta Backup completo (.json)
            </span>
            <span className="text-xs opacity-80 tnum">
              {projects.length} {projects.length === 1 ? 'opera' : 'opere'}
            </span>
          </Button>
        </section>

        <section className="space-y-3 pt-2 border-t border-[var(--line)]">
          <h3 className="text-xs font-semibold text-ink-2">
            Importa o ripristina Backup (.json)
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setImportMode('unisci')}
              className={`p-2.5 rounded-xl border text-left text-xs transition-colors ${
                importMode === 'unisci'
                  ? 'bg-accent/14 border-accent/50 text-ink'
                  : 'bg-paper/65 border-[var(--line)] text-ink-2'
              }`}
            >
              <div className="font-semibold text-ink">Unisci ai presenti</div>
              <div className="mt-0.5 opacity-85">
                Aggiunge o aggiorna i progetti senza cancellare gli altri.
              </div>
            </button>
            <button
              type="button"
              onClick={() => setImportMode('sostituisci')}
              className={`p-2.5 rounded-xl border text-left text-xs transition-colors ${
                importMode === 'sostituisci'
                  ? 'bg-[rgba(138,56,44,0.12)] border-[rgba(138,56,44,0.45)] text-ink'
                  : 'bg-paper/65 border-[var(--line)] text-ink-2'
              }`}
            >
              <div className="font-semibold text-ink">Sostituisci tutto</div>
              <div className="mt-0.5 opacity-85">
                Svuota l’archivio attuale e ripristina il file scelto.
              </div>
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <Button
            variant="secondary"
            className="w-full"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="w-4 h-4" />
            {busy ? 'Ripristino in corso…' : 'Scegli file .json da importare'}
          </Button>

          {error && (
            <p className="text-xs text-[#8A382C] bg-[rgba(138,56,44,0.1)] border border-[rgba(138,56,44,0.28)] rounded-xl px-3 py-2">
              {error}
            </p>
          )}
        </section>

        {projects.length > 0 && (
          <section className="space-y-2 pt-2 border-t border-[var(--line)]">
            <h3 className="text-xs font-semibold text-ink-2">
              Esporta singolo progetto (.json)
            </h3>
            <div className="space-y-1.5">
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void exportProjectJson(p.id)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-paper/70 hover:bg-surface-2/80 border border-[var(--line)] text-xs text-ink"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FileJson className="w-3.5 h-3.5 text-brass shrink-0" />
                    <span className="truncate font-medium">{p.title}</span>
                  </span>
                  <span className="text-ink-2 shrink-0">Scarica</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </Sheet>
  );
};
