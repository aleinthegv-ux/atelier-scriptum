import React, { useState } from 'react';
import { BookOpen, Clapperboard, Feather } from 'lucide-react';
import type { ProjectType } from '../../types';
import { useStore } from '../../store/useStore';
import { navigate } from '../../lib/router';
import { Sheet } from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { FieldLabel, Input } from '../../components/ui/Field';

const TYPES: Array<{
  id: ProjectType;
  label: string;
  desc: string;
  wordDefault: number;
  dailyDefault: number;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'romanzo',
    label: 'Romanzo',
    desc: 'Capitoli, parti, capolettera e prosa letteraria.',
    wordDefault: 80000,
    dailyDefault: 500,
    icon: BookOpen,
  },
  {
    id: 'sceneggiatura',
    label: 'Sceneggiatura',
    desc: 'Formattazione cinematografica e stima pagine/minuti.',
    wordDefault: 25000,
    dailyDefault: 500,
    icon: Clapperboard,
  },
  {
    id: 'poesia',
    label: 'Componimento / Raccolta',
    desc: 'Versi, strofe, conteggio sillabe e rime.',
    wordDefault: 5000,
    dailyDefault: 150,
    icon: Feather,
  },
];

export const NewProjectSheet: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const createProject = useStore((s) => s.createProject);
  const [type, setType] = useState<ProjectType>('romanzo');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [author, setAuthor] = useState('');
  const [wordGoal, setWordGoal] = useState('80000');
  const [dailyGoal, setDailyGoal] = useState('500');
  const [submitting, setSubmitting] = useState(false);

  const selectType = (t: ProjectType) => {
    setType(t);
    const meta = TYPES.find((x) => x.id === t)!;
    setWordGoal(String(meta.wordDefault));
    setDailyGoal(String(meta.dailyDefault));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const id = await createProject({
        type,
        title,
        subtitle,
        author,
        wordGoal: Math.max(100, Number(wordGoal) || 5000),
        dailyGoal: Math.max(50, Number(dailyGoal) || 500),
      });
      setTitle('');
      setSubtitle('');
      onClose();
      navigate({ view: 'project', projectId: id, section: 'manoscritto' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Nuovo progetto"
      subtitle="Scegli il formato e avvia la stesura"
      modal
      widthClass="w-full sm:w-[460px]"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <span className="text-xs font-medium text-ink-2 block">
            Tipologia d’opera
          </span>
          <div className="grid grid-cols-1 gap-2">
            {TYPES.map((t) => {
              const Icon = t.icon;
              const active = t.id === type;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectType(t.id)}
                  className={`flex items-start gap-3 p-3 rounded-xl text-left border transition-colors ${
                    active
                      ? 'bg-accent/12 border-accent/55 text-ink'
                      : 'bg-paper/65 border-[var(--line)] hover:bg-surface-2/50 text-ink'
                  }`}
                >
                  <span
                    className={`mt-0.5 p-2 rounded-lg ${
                      active
                        ? 'bg-accent-strong text-[rgb(var(--on-accent))]'
                        : 'bg-surface-2 text-ink-2'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">
                      {t.label}
                    </span>
                    <span className="block text-xs text-ink-2 mt-0.5">
                      {t.desc}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <FieldLabel label="Titolo" hint="Obbligatorio">
          <Input
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Es. L’inverno delle carte"
          />
        </FieldLabel>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldLabel label="Sottotitolo">
            <Input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Opzionale"
            />
          </FieldLabel>
          <FieldLabel label="Autore">
            <Input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Il tuo nome"
            />
          </FieldLabel>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FieldLabel label="Obiettivo parole">
            <Input
              type="number"
              min={100}
              step={100}
              value={wordGoal}
              onChange={(e) => setWordGoal(e.target.value)}
              className="font-mono tnum"
            />
          </FieldLabel>
          <FieldLabel label="Obiettivo giornaliero">
            <Input
              type="number"
              min={50}
              step={50}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
              className="font-mono tnum"
            />
          </FieldLabel>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Annulla
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!title.trim() || submitting}
          >
            Crea nello scrittoio
          </Button>
        </div>
      </form>
    </Sheet>
  );
};
