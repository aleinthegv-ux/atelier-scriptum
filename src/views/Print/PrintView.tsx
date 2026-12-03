import React, { useEffect, useState } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { navigate } from '../../lib/router';
import { jsonToPlain } from '../../lib/text';
import type { Doc } from '../../types';
import { Button } from '../../components/ui/Button';

export const PrintView: React.FC<{
  projectId: string;
  initialFormat: 'libro' | 'copione';
}> = ({ projectId, initialFormat }) => {
  const loadProject = useStore((s) => s.loadProject);
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const [format, setFormat] = useState<'libro' | 'copione'>(initialFormat);

  useEffect(() => {
    void loadProject(projectId);
  }, [projectId, loadProject]);

  if (!project || project.id !== projectId) {
    return (
      <div className="h-screen flex items-center justify-center text-sm text-ink-2">
        Preparazione impaginazione…
      </div>
    );
  }

  const parts = docs
    .filter((d) => d.kind === 'parte')
    .sort((a, b) => a.order - b.order);
  const scenes = docs
    .filter((d) => d.kind === 'scena')
    .sort((a, b) => a.order - b.order);

  const orphanScenes = scenes.filter((s) => !s.parentId);

  const renderDocBody = (doc: Doc) => {
    const nodes = doc.content?.content ?? [];
    if (nodes.length === 0) {
      return <p>{doc.text}</p>;
    }

    if (format === 'copione') {
      return (
        <div className="space-y-3 font-script text-[12pt] leading-[1.25] text-black">
          {nodes.map((n, idx) => {
            const text = jsonToPlain(n);
            if (!text.trim()) return <div key={idx} className="h-3" />;
            if (n.type === 'sceneHeading') {
              return (
                <p key={idx} className="uppercase font-bold pt-4 pb-1">
                  {text}
                </p>
              );
            }
            if (n.type === 'character') {
              return (
                <p key={idx} className="uppercase pl-[36%] pt-2">
                  {text}
                </p>
              );
            }
            if (n.type === 'parenthetical') {
              return (
                <p key={idx} className="pl-[28%] pr-[22%]">
                  ({text.replace(/^\(|\)$/g, '')})
                </p>
              );
            }
            if (n.type === 'dialogue') {
              return (
                <p key={idx} className="pl-[20%] pr-[18%]">
                  {text}
                </p>
              );
            }
            if (n.type === 'transition') {
              return (
                <p key={idx} className="uppercase text-right py-2">
                  {text}
                </p>
              );
            }
            return <p key={idx}>{text}</p>;
          })}
        </div>
      );
    }

    // Book format
    const isPoetry = (doc.mode ?? project.type) === 'poesia';
    if (isPoetry) {
      return (
        <div className="font-prose text-[11pt] leading-[1.8] text-black space-y-1">
          {nodes.map((n, idx) => {
            const txt = jsonToPlain(n);
            return txt.trim() ? (
              <p key={idx} className="text-center">
                {txt}
              </p>
            ) : (
              <div key={idx} className="h-4" />
            );
          })}
        </div>
      );
    }

    return (
      <div className="font-prose text-[11pt] leading-[1.7] text-black text-justify hyphens-auto">
        {nodes.map((n, idx) => {
          if (n.type === 'horizontalRule') {
            return (
              <p key={idx} className="text-center my-5 tracking-[0.5em]">
                * * *
              </p>
            );
          }
          const txt = jsonToPlain(n);
          if (!txt.trim()) return null;
          if (n.type === 'heading') {
            return (
              <h4
                key={idx}
                className="font-display text-xl font-semibold mt-6 mb-2 text-left"
              >
                {txt}
              </h4>
            );
          }
          if (n.type === 'blockquote') {
            return (
              <blockquote
                key={idx}
                className="border-l-2 border-neutral-400 pl-4 italic my-4"
              >
                {txt}
              </blockquote>
            );
          }
          return (
            <p
              key={idx}
              className={
                idx === 0 && project.dropCap
                  ? 'mb-2 first-letter:font-display first-letter:text-5xl first-letter:float-left first-letter:mr-2 first-letter:leading-[0.85]'
                  : 'indent-5 mb-1.5'
              }
            >
              {txt}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-surface-2/60">
      {/* Top Bar hidden in print */}
      <header className="no-print sticky top-0 z-20 glass border-x-0 border-t-0 px-4 sm:px-8 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              navigate({
                view: 'project',
                projectId: project.id,
                section: 'manoscritto',
              })
            }
          >
            <ArrowLeft className="w-4 h-4" />
            Torna al manoscritto
          </Button>
          <span className="text-xs text-ink-2 hidden sm:inline">
            Anteprima di stampa
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-surface p-0.5 border border-[var(--line)] text-xs">
            <button
              type="button"
              onClick={() => setFormat('libro')}
              className={`px-3 py-1 rounded-lg ${
                format === 'libro'
                  ? 'bg-paper text-ink font-semibold'
                  : 'text-ink-2'
              }`}
            >
              Formato Libro
            </button>
            <button
              type="button"
              onClick={() => setFormat('copione')}
              className={`px-3 py-1 rounded-lg ${
                format === 'copione'
                  ? 'bg-paper text-ink font-semibold'
                  : 'text-ink-2'
              }`}
            >
              Formato Copione
            </button>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="w-4 h-4" />
            Stampa / Salva PDF
          </Button>
        </div>
      </header>

      {/* Printable sheet */}
      <div className="py-8 px-4">
        <article
          className={`print-sheet mx-auto bg-white text-black shadow-xl border border-black/10 ${
            format === 'copione'
              ? 'max-w-[210mm] px-10 sm:px-16 py-16'
              : 'max-w-[168mm] px-8 sm:px-14 py-16'
          }`}
        >
          {/* Title Page */}
          <section className="min-h-[65vh] flex flex-col items-center justify-center text-center pb-16 border-b border-neutral-200 mb-14">
            <h1
              className={
                format === 'copione'
                  ? 'font-script text-3xl uppercase font-bold tracking-wide'
                  : 'font-display text-5xl font-semibold tracking-tight'
              }
            >
              {project.title}
            </h1>
            {project.subtitle && (
              <p className="mt-3 text-base text-neutral-600 italic font-prose">
                {project.subtitle}
              </p>
            )}
            {project.author && (
              <p className="mt-10 text-sm uppercase tracking-widest text-neutral-700">
                {project.author}
              </p>
            )}
          </section>

          {orphanScenes.map((sc) => (
            <section key={sc.id} className="mb-12 break-before-page">
              <h3
                className={
                  format === 'copione'
                    ? 'font-script text-sm uppercase text-neutral-500 mb-4'
                    : 'font-display text-2xl font-semibold text-center mb-6'
                }
              >
                {sc.title}
              </h3>
              {renderDocBody(sc)}
            </section>
          ))}

          {parts.map((part) => {
            const children = scenes.filter((s) => s.parentId === part.id);
            return (
              <div key={part.id} className="break-before-page">
                <h2
                  className={
                    format === 'copione'
                      ? 'font-script text-lg uppercase font-bold text-center my-10'
                      : 'font-display text-3xl font-semibold text-center my-12 pb-3 border-b border-neutral-200'
                  }
                >
                  {part.title}
                </h2>
                {children.map((sc) => (
                  <section key={sc.id} className="mb-12">
                    <h3
                      className={
                        format === 'copione'
                          ? 'font-script text-sm uppercase text-neutral-500 mb-4'
                          : 'font-display text-2xl font-semibold text-center mb-6'
                      }
                    >
                      {sc.title}
                    </h3>
                    {renderDocBody(sc)}
                  </section>
                ))}
              </div>
            );
          })}
        </article>
      </div>
    </div>
  );
};
