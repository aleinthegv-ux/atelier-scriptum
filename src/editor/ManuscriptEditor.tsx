import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import {
  AlignCenter,
  AlignLeft,
  Bold,
  Camera,
  Columns2,
  Eye,
  Heading2,
  Italic,
  Keyboard,
  Maximize2,
  Minimize2,
  Minus,
  Quote,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import type { Doc, DocMode } from '../types';
import { useStore } from '../store/useStore';
import { estimatePages } from '../lib/screenplay';
import { formatNumber } from '../lib/format';
import { EntityMention } from './extensions/mention';
import {
  ActionNode,
  CharacterNode,
  DialogueNode,
  ParentheticalNode,
  SCREENPLAY_LABELS,
  SceneHeadingNode,
  ScreenplayDocument,
  ScreenplayKeymap,
  TransitionNode,
  convertContentForMode,
  getActiveScreenplayType,
  setScreenplayBlockType,
  type ScreenplayBlockType,
} from './extensions/screenplay';
import {
  PoetryMetrics,
  poetryPluginKey,
  type PoetryOptionsState,
} from './extensions/poetry';
import {
  HighlightTerms,
  highlightTermsKey,
} from './extensions/highlight-terms';
import { Typewriter } from './extensions/typewriter';
import { ScreenplayAutocomplete } from './ScreenplayAutocomplete';
import { IconButton } from '../components/ui/Button';

interface InnerEditorProps {
  doc: Doc;
  mode: DocMode;
  readOnly?: boolean;
  onCaptureSelection?: (text: string) => void;
  onOpenSnapshots?: () => void;
}

const InnerEditor: React.FC<InnerEditorProps> = ({
  doc,
  mode,
  readOnly = false,
  onCaptureSelection,
  onOpenSnapshots,
}) => {
  const project = useStore((s) => s.project);
  const updateProject = useStore((s) => s.updateProject);
  const updateDocContent = useStore((s) => s.updateDocContent);
  const updateDocMeta = useStore((s) => s.updateDocMeta);
  const openInspector = useStore((s) => s.openInspector);
  const typewriter = useStore((s) => s.typewriter);
  const setTypewriter = useStore((s) => s.setTypewriter);
  const focusMode = useStore((s) => s.focusMode);
  const setFocusMode = useStore((s) => s.setFocusMode);
  const splitOpen = useStore((s) => s.splitOpen);
  const setSplitOpen = useStore((s) => s.setSplitOpen);
  const marginaliaOpen = useStore((s) => s.marginaliaOpen);
  const setMarginaliaOpen = useStore((s) => s.setMarginaliaOpen);
  const highlightTerms = useStore((s) => s.highlightTerms);
  const setHighlightTerms = useStore((s) => s.setHighlightTerms);
  const search = useStore((s) => s.search);
  const externalNonce = useStore((s) => s.externalContentNonce[doc.id] ?? 0);

  const [poetryOpts, setPoetryOpts] = useState<PoetryOptionsState>({
    rhymeHighlight: true,
    repHighlight: false,
  });
  const poetryOptsRef = useRef(poetryOpts);
  poetryOptsRef.current = poetryOpts;

  const [, setSelTick] = useState(0);
  const lastAppliedNonce = useRef(externalNonce);

  const extensions = useMemo(() => {
    const basePlaceholder =
      mode === 'sceneggiatura'
        ? 'INT. LUOGO — GIORNO…'
        : mode === 'poesia'
          ? 'Scrivi il primo verso… (Invio per un nuovo verso, doppio Invio per una strofa)'
          : 'Inizia a scrivere il capitolo… Usa @ per collegare personaggi, luoghi o eventi.';

    if (mode === 'sceneggiatura') {
      return [
        ScreenplayDocument,
        StarterKit.configure({
          document: false,
          paragraph: false,
          heading: false,
          blockquote: false,
          bulletList: false,
          orderedList: false,
          listItem: false,
          codeBlock: false,
          horizontalRule: false,
        }),
        SceneHeadingNode,
        ActionNode,
        CharacterNode,
        ParentheticalNode,
        DialogueNode,
        TransitionNode,
        ScreenplayKeymap,
        Placeholder.configure({ placeholder: basePlaceholder }),
        EntityMention,
        HighlightTerms,
        Typewriter,
      ];
    }

    const common = [
      StarterKit,
      Placeholder.configure({ placeholder: basePlaceholder }),
      EntityMention,
      HighlightTerms,
      Typewriter,
    ];

    if (mode === 'poesia') {
      return [
        ...common,
        PoetryMetrics.configure({
          getOptions: () => poetryOptsRef.current,
        }),
      ];
    }

    return common;
  }, [mode]);

  const initialContent = useMemo(
    () => convertContentForMode(doc.content, mode),
    // intentionally keyed by mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc.id, mode]
  );

  const editor = useEditor(
    {
      extensions,
      content: initialContent,
      editable: !readOnly,
      editorProps: {
        handleClick: (_view, _pos, event) => {
          const target = (event.target as HTMLElement | null)?.closest?.(
            '.mention'
          ) as HTMLElement | null;
          if (target) {
            const id = target.getAttribute('data-id');
            const kind = (target.getAttribute('data-kind') ?? 'character') as
              | 'character'
              | 'place'
              | 'event';
            if (id) {
              openInspector({ kind, id });
              return true;
            }
          }
          return false;
        },
      },
      onUpdate: ({ editor: ed }) => {
        if (readOnly) return;
        updateDocContent(doc.id, ed.getJSON());
      },
      onSelectionUpdate: ({ editor: ed }) => {
        setSelTick((n) => n + 1);
        if (onCaptureSelection) {
          const { from, to } = ed.state.selection;
          if (to > from) {
            onCaptureSelection(
              ed.state.doc.textBetween(from, to, ' ').slice(0, 120)
            );
          }
        }
      },
    },
    [doc.id, mode, readOnly]
  );

  // Sync external updates (snapshot restore, find & replace, entity rename)
  useEffect(() => {
    if (!editor || externalNonce === lastAppliedNonce.current) return;
    lastAppliedNonce.current = externalNonce;
    const latestDoc = useStore.getState().docs.find((d) => d.id === doc.id);
    if (latestDoc) {
      editor.commands.setContent(
        convertContentForMode(latestDoc.content, mode),
        false
      );
    }
  }, [editor, externalNonce, doc.id, mode]);

  // Refresh highlight decorations when store highlightTerms / search change
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.view.dispatch(editor.state.tr.setMeta(highlightTermsKey, true));
  }, [editor, highlightTerms, search]);

  // Refresh poetry decorations when toggles change
  useEffect(() => {
    if (!editor || editor.isDestroyed || mode !== 'poesia') return;
    editor.view.dispatch(editor.state.tr.setMeta(poetryPluginKey, true));
  }, [editor, poetryOpts, mode]);

  // Editable prop sync for split read-only toggle
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  const handleModeChange = async (nextVal: string) => {
    const nextMode: DocMode | null =
      nextVal === 'inherit' ? null : (nextVal as DocMode);
    const targetMode = nextMode ?? project?.type ?? 'romanzo';
    if (editor) {
      const converted = convertContentForMode(editor.getJSON(), targetMode);
      updateDocContent(doc.id, converted, true);
    }
    await updateDocMeta(doc.id, { mode: nextMode });
  };

  const activeSpType: ScreenplayBlockType =
    editor && mode === 'sceneggiatura'
      ? getActiveScreenplayType(editor)
      : 'action';

  const scriptEst =
    mode === 'sceneggiatura' ? estimatePages(doc.content) : null;

  const poetryAlign = project?.poetryAlign ?? 'center';

  const wrapperClass =
    mode === 'sceneggiatura'
      ? 'prose-script'
      : mode === 'poesia'
        ? `prose-poetry ${poetryAlign === 'center' ? 'poetry-center' : ''}`
        : `prose-novel ${project?.dropCap ? 'has-dropcap' : ''}`;

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Editor Toolbar */}
      {!focusMode && !readOnly && (
        <div className="shrink-0 glass-sm border-x-0 border-t-0 px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1 shrink-0">
            <select
              aria-label="Modalità documento"
              value={doc.mode ?? 'inherit'}
              onChange={(e) => void handleModeChange(e.target.value)}
              className="h-7 px-2 rounded-lg bg-paper/80 border border-[var(--line)] text-xs text-ink focus:outline-none"
            >
              <option value="inherit">
                Eredita ({project?.type === 'sceneggiatura' ? 'Sceneggiatura' : project?.type === 'poesia' ? 'Poesia' : 'Romanzo'})
              </option>
              <option value="romanzo">Romanzo</option>
              <option value="sceneggiatura">Sceneggiatura</option>
              <option value="poesia">Poesia</option>
            </select>

            <span className="w-[1px] h-4 bg-[var(--line)] mx-1" />

            {mode === 'sceneggiatura' ? (
              <select
                aria-label="Elemento sceneggiatura"
                value={activeSpType}
                onChange={(e) => {
                  if (editor) {
                    setScreenplayBlockType(
                      editor,
                      e.target.value as ScreenplayBlockType
                    );
                  }
                }}
                className="h-7 px-2 rounded-lg bg-paper/80 border border-[var(--line)] text-xs font-script text-ink focus:outline-none"
              >
                {(
                  Object.keys(SCREENPLAY_LABELS) as ScreenplayBlockType[]
                ).map((k) => (
                  <option key={k} value={k}>
                    {SCREENPLAY_LABELS[k]}
                  </option>
                ))}
              </select>
            ) : (
              <>
                <IconButton
                  size="sm"
                  label="Grassetto"
                  active={editor?.isActive('bold')}
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                >
                  <Bold className="w-3.5 h-3.5" />
                </IconButton>
                <IconButton
                  size="sm"
                  label="Corsivo"
                  active={editor?.isActive('italic')}
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                >
                  <Italic className="w-3.5 h-3.5" />
                </IconButton>
                {mode === 'romanzo' && (
                  <>
                    <IconButton
                      size="sm"
                      label="Titolo sezione"
                      active={editor?.isActive('heading', { level: 2 })}
                      onClick={() =>
                        editor?.chain().focus().toggleHeading({ level: 2 }).run()
                      }
                    >
                      <Heading2 className="w-3.5 h-3.5" />
                    </IconButton>
                    <IconButton
                      size="sm"
                      label="Citazione"
                      active={editor?.isActive('blockquote')}
                      onClick={() =>
                        editor?.chain().focus().toggleBlockquote().run()
                      }
                    >
                      <Quote className="w-3.5 h-3.5" />
                    </IconButton>
                    <IconButton
                      size="sm"
                      label="Separatore di scena"
                      onClick={() =>
                        editor?.chain().focus().setHorizontalRule().run()
                      }
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </IconButton>
                    <button
                      type="button"
                      onClick={() =>
                        void updateProject({ dropCap: !project?.dropCap })
                      }
                      title="Capolettera iniziale"
                      className={`h-7 px-2 rounded-lg text-xs font-display font-semibold border transition-colors ${
                        project?.dropCap
                          ? 'bg-accent/15 border-accent/40 text-accent-ink'
                          : 'border-transparent text-ink-2 hover:text-ink'
                      }`}
                    >
                      A
                    </button>
                  </>
                )}
                {mode === 'poesia' && (
                  <>
                    <IconButton
                      size="sm"
                      label="Centra versi"
                      active={poetryAlign === 'center'}
                      onClick={() =>
                        void updateProject({
                          poetryAlign:
                            poetryAlign === 'center' ? 'left' : 'center',
                        })
                      }
                    >
                      {poetryAlign === 'center' ? (
                        <AlignCenter className="w-3.5 h-3.5" />
                      ) : (
                        <AlignLeft className="w-3.5 h-3.5" />
                      )}
                    </IconButton>
                    <button
                      type="button"
                      onClick={() =>
                        setPoetryOpts((o) => ({
                          ...o,
                          rhymeHighlight: !o.rhymeHighlight,
                        }))
                      }
                      className={`h-7 px-2 rounded-lg text-xs border transition-colors ${
                        poetryOpts.rhymeHighlight
                          ? 'bg-accent/15 border-accent/40 text-accent-ink'
                          : 'border-transparent text-ink-2 hover:text-ink'
                      }`}
                    >
                      Rime
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPoetryOpts((o) => ({
                          ...o,
                          repHighlight: !o.repHighlight,
                        }))
                      }
                      className={`h-7 px-2 rounded-lg text-xs border transition-colors ${
                        poetryOpts.repHighlight
                          ? 'bg-brass/18 border-brass/45 text-ink'
                          : 'border-transparent text-ink-2 hover:text-ink'
                      }`}
                    >
                      Ripetizioni
                    </button>
                  </>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {highlightTerms.length > 0 && (
              <button
                type="button"
                onClick={() => setHighlightTerms([])}
                className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-brass/20 text-xs text-ink mr-1"
              >
                <Sparkles className="w-3 h-3 text-brass" />
                <span>Evidenziazione ({highlightTerms.length})</span>
                <X className="w-3 h-3" />
              </button>
            )}
            <IconButton
              size="sm"
              label="Macchina da scrivere"
              active={typewriter}
              onClick={() => setTypewriter(!typewriter)}
            >
              <Keyboard className="w-3.5 h-3.5" />
            </IconButton>
            <IconButton
              size="sm"
              label="Modalità Focus / Zen"
              active={focusMode}
              onClick={() => setFocusMode(!focusMode)}
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </IconButton>
            <span className="hidden lg:inline-flex">
              <IconButton
                size="sm"
                label="Vista affiancata"
                active={splitOpen}
                onClick={() => setSplitOpen(!splitOpen)}
              >
                <Columns2 className="w-3.5 h-3.5" />
              </IconButton>
            </span>
            {onOpenSnapshots && (
              <IconButton
                size="sm"
                label="Istantanee"
                onClick={onOpenSnapshots}
              >
                <Camera className="w-3.5 h-3.5" />
              </IconButton>
            )}
            <IconButton
              size="sm"
              label="Note a margine"
              active={marginaliaOpen}
              onClick={() => setMarginaliaOpen(!marginaliaOpen)}
              className="xl:hidden"
            >
              <StickyNote className="w-3.5 h-3.5" />
            </IconButton>
          </div>
        </div>
      )}

      {/* Paper scroll surface */}
      <div
        className={`flex-1 overflow-y-auto editor-scroll-container px-3 sm:px-6 lg:px-10 py-6 pb-24 ${
          typewriter ? 'typewriter-pad' : ''
        }`}
      >
        <div
          className={`mx-auto max-w-[780px] rounded-2xl bg-paper border border-[var(--line)] px-6 sm:px-12 py-10 sm:py-14 ${wrapperClass}`}
          style={{ boxShadow: 'var(--paper-shadow)' }}
        >
          {focusMode && (
            <>
              <div className="mb-8 pb-3 border-b border-[var(--line)]">
                <span className="font-display text-lg text-ink">{doc.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setFocusMode(false)}
                className="fixed top-4 right-4 z-30 glass rounded-full inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink hover:text-accent-ink transition-colors"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                Esci da Focus (Esc)
              </button>
            </>
          )}

          <EditorContent editor={editor} />

          {mode === 'sceneggiatura' && !readOnly && (
            <ScreenplayAutocomplete editor={editor} />
          )}
        </div>
      </div>

      {/* Footer status bar */}
      <div
        className={`shrink-0 px-4 py-1.5 border-t border-[var(--line)] bg-surface/50 flex items-center justify-between text-[11px] text-ink-2 tnum ${
          focusMode || readOnly ? '' : 'pb-14 md:pb-2 md:mb-16'
        }`}
      >
        <div className="flex items-center gap-3">
          <span>
            <strong className="font-medium text-ink">
              {formatNumber(doc.wordCount)}
            </strong>{' '}
            parole
          </span>
          {scriptEst && <span>{scriptEst.label}</span>}
          {mode === 'sceneggiatura' && !readOnly && (
            <span className="hidden md:inline opacity-80">
              Tab cambia elemento · Invio prosegue · @ collega
            </span>
          )}
          {mode !== 'sceneggiatura' && !readOnly && (
            <span className="hidden md:inline opacity-80">
              Digita @ per menzionare personaggi, luoghi o eventi
            </span>
          )}
        </div>
        {readOnly && (
          <span className="inline-flex items-center gap-1 text-ink-2">
            <Eye className="w-3 h-3" /> Sola lettura
          </span>
        )}
      </div>
    </div>
  );
};

export const ManuscriptEditor: React.FC<Omit<InnerEditorProps, 'mode'>> = (
  props
) => {
  const projectType = useStore((s) => s.project?.type ?? 'romanzo');
  const effectiveMode: DocMode = props.doc.mode ?? projectType;
  return (
    <InnerEditor
      key={`${props.doc.id}-${effectiveMode}`}
      {...props}
      mode={effectiveMode}
    />
  );
};
