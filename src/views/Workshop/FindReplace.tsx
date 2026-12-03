import React, { useMemo, useState } from 'react';
import type { JSONContent } from '@tiptap/react';
import { ArrowUpRight, Replace, Search } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { countWords, jsonToPlain } from '../../lib/text';
import { navigate } from '../../lib/router';
import type { Doc } from '../../types';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceInJsonTextNodes(
  node: JSONContent | null,
  rx: RegExp,
  replacement: string
): { json: JSONContent | null; count: number } {
  if (!node) return { json: node, count: 0 };
  let total = 0;

  const walk = (n: JSONContent): JSONContent => {
    if (n.type === 'mention') return n;
    if (n.type === 'text' && typeof n.text === 'string') {
      let localCount = 0;
      const nextText = n.text.replace(rx, () => {
        localCount++;
        return replacement;
      });
      if (localCount > 0) {
        total += localCount;
        return { ...n, text: nextText };
      }
      return n;
    }
    if (!n.content) return n;
    return { ...n, content: n.content.map(walk) };
  };

  return { json: walk(node), count: total };
}

export const FindReplace: React.FC = () => {
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const activeDocId = useStore((s) => s.activeDocId);
  const batchUpdateDocs = useStore((s) => s.batchUpdateDocs);
  const forceEditorRefresh = useStore((s) => s.forceEditorRefresh);
  const setSearch = useStore((s) => s.setSearch);
  const setActiveDoc = useStore((s) => s.setActiveDoc);
  const pushToast = useStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [scope, setScope] = useState<'all' | 'active'>('all');

  const scenes = useMemo(
    () =>
      docs
        .filter((d) => d.kind === 'scena')
        .sort((a, b) => a.order - b.order),
    [docs]
  );

  const targetScenes = useMemo(() => {
    if (scope === 'active') {
      const a = scenes.find((s) => s.id === activeDocId) ?? scenes[0];
      return a ? [a] : [];
    }
    return scenes;
  }, [scope, scenes, activeDocId]);

  const regex = useMemo(() => {
    const q = query.trim();
    if (!q) return null;
    const pattern = wholeWord ? `\\b${escapeRegExp(q)}\\b` : escapeRegExp(q);
    return new RegExp(pattern, caseSensitive ? 'gu' : 'giu');
  }, [query, caseSensitive, wholeWord]);

  const matchesByDoc = useMemo(() => {
    if (!regex) return [];
    const results: Array<{ doc: Doc; snippets: string[]; count: number }> = [];
    for (const d of targetScenes) {
      const txt = d.text || jsonToPlain(d.content);
      const snippets: string[] = [];
      let count = 0;
      regex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = regex.exec(txt)) !== null) {
        count++;
        if (snippets.length < 4) {
          const start = Math.max(0, m.index - 36);
          const end = Math.min(txt.length, m.index + m[0].length + 46);
          snippets.push(
            `${start > 0 ? '…' : ''}${txt.slice(start, end)}${
              end < txt.length ? '…' : ''
            }`
          );
        }
        if (m[0].length === 0) break;
      }
      if (count > 0) results.push({ doc: d, snippets, count });
    }
    return results;
  }, [regex, targetScenes]);

  const totalMatches = matchesByDoc.reduce((s, r) => s + r.count, 0);

  const handleReplaceAll = async () => {
    if (!regex || totalMatches === 0) return;
    const backups: Doc[] = [];
    const updated: Doc[] = [];
    let replacedTotal = 0;

    for (const d of targetScenes) {
      const res = replaceInJsonTextNodes(d.content, regex, replacement);
      if (res.count > 0) {
        backups.push(d);
        const text = jsonToPlain(res.json);
        updated.push({
          ...d,
          content: res.json,
          text,
          wordCount: countWords(text),
          updatedAt: Date.now(),
        });
        replacedTotal += res.count;
      }
    }

    if (updated.length === 0) return;
    await batchUpdateDocs(updated);
    updated.forEach((u) => forceEditorRefresh(u.id));

    pushToast({
      message: `Sostituite ${replacedTotal} occorrenze in ${updated.length} scene.`,
      tone: 'ok',
      undoLabel: 'Annulla',
      onUndo: () => {
        void batchUpdateDocs(backups).then(() => {
          backups.forEach((b) => forceEditorRefresh(b.id));
        });
      },
    });
  };

  if (!project) return null;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">
          Trova e Sostituisci
        </h2>
        <p className="text-xs text-ink-2">
          Cerca e sostituisci su una singola scena o sull’intero manoscritto
          preservando le menzioni @.
        </p>
      </div>

      <div className="rounded-2xl bg-paper border border-[var(--line)] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-2 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearch({ query: e.target.value });
              }}
              placeholder="Cerca testo…"
              className="pl-9"
            />
          </div>
          <Input
            value={replacement}
            onChange={(e) => setReplacement(e.target.value)}
            placeholder="Sostituisci con…"
          />
          <Select
            value={scope}
            onChange={(e) => setScope(e.target.value as 'all' | 'active')}
          >
            <option value="all">Tutto il manoscritto</option>
            <option value="active">Solo scena attiva</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-2">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => {
                  setCaseSensitive(e.target.checked);
                  setSearch({ caseSensitive: e.target.checked });
                }}
                className="accent-[rgb(var(--accent))]"
              />
              Maiuscole / minuscole
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={wholeWord}
                onChange={(e) => {
                  setWholeWord(e.target.checked);
                  setSearch({ wholeWord: e.target.checked });
                }}
                className="accent-[rgb(var(--accent))]"
              />
              Parola intera
            </label>
          </div>

          <div className="flex items-center gap-3">
            {query.trim() && (
              <span className="text-xs text-ink-2 tnum">
                {totalMatches} {totalMatches === 1 ? 'risultato' : 'risultati'}
              </span>
            )}
            <Button
              variant="primary"
              size="sm"
              disabled={!query.trim() || totalMatches === 0}
              onClick={() => void handleReplaceAll()}
            >
              <Replace className="w-3.5 h-3.5" />
              Sostituisci tutto
            </Button>
          </div>
        </div>
      </div>

      {query.trim() && (
        <div className="space-y-2.5">
          {matchesByDoc.length === 0 ? (
            <p className="text-xs text-ink-2 py-4">
              Nessuna corrispondenza trovata per «{query}».
            </p>
          ) : (
            matchesByDoc.map(({ doc, snippets, count }) => (
              <div
                key={doc.id}
                className="rounded-xl bg-paper border border-[var(--line)] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSearch({ query });
                      setActiveDoc(doc.id);
                      navigate({
                        view: 'project',
                        projectId: project.id,
                        section: 'manoscritto',
                        itemId: doc.id,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent-ink"
                  >
                    {doc.title}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-mono text-ink-2 tnum">
                    {count} {count === 1 ? 'occorrenza' : 'occorrenze'}
                  </span>
                </div>
                <div className="space-y-1">
                  {snippets.map((sn, i) => (
                    <p
                      key={i}
                      className="text-xs text-ink-2 bg-surface/50 px-2.5 py-1.5 rounded-lg"
                    >
                      {sn}
                    </p>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
