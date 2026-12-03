import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  MapPin,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import {
  LABEL_COLORS,
  type LabelColor,
  type StructureTemplate,
  type TimelineEvent,
} from '../../types';
import { TEMPLATE_LABELS } from '../../lib/templates';
import { StructureOverlay } from './StructureOverlay';
import { EventEditor } from './EventEditor';
import { Button, IconButton } from '../../components/ui/Button';
import { MonogramSeal } from '../../components/ui/Monogram';

const LANE_HEIGHT = 112;

export const TimelineView: React.FC<{ itemId?: string }> = ({ itemId }) => {
  const project = useStore((s) => s.project);
  const events = useStore((s) => s.events);
  const characters = useStore((s) => s.characters);
  const places = useStore((s) => s.places);
  const updateProject = useStore((s) => s.updateProject);
  const updateLanes = useStore((s) => s.updateLanes);
  const createEvent = useStore((s) => s.createEvent);
  const updateEvent = useStore((s) => s.updateEvent);

  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(itemId ?? null);
  const [dragPreview, setDragPreview] = useState<{
    id: string;
    position: number;
    duration: number;
    laneId: string;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const tracksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (itemId) setSelectedId(itemId);
  }, [itemId]);

  if (!project) return null;

  const pxPerUnit = 2.4 * zoom;
  const totalWidth = Math.round(1000 * pxPerUnit);
  const lanes = project.lanes;

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const scroller = scrollRef.current;
    if (!scroller) return;
    const rect = scroller.getBoundingClientRect();
    const pointerX = e.clientX - rect.left + scroller.scrollLeft;
    const unitUnderPointer = pointerX / pxPerUnit;

    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    const nextZoom = Math.max(0.5, Math.min(4, Number((zoom * factor).toFixed(2))));
    setZoom(nextZoom);

    requestAnimationFrame(() => {
      const newPx = 2.4 * nextZoom;
      scroller.scrollLeft = unitUnderPointer * newPx - (e.clientX - rect.left);
    });
  };

  const addLane = () => {
    const colors: LabelColor[] = [
      'terracotta',
      'ottone',
      'salvia',
      'blu-inchiostro',
      'rosa-antico',
      'tortora',
    ];
    void updateLanes([
      ...lanes,
      {
        id: crypto.randomUUID(),
        name: `Traccia ${lanes.length + 1}`,
        color: colors[lanes.length % colors.length],
      },
    ]);
  };

  const moveLane = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= lanes.length) return;
    const next = [...lanes];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    void updateLanes(next);
  };

  const selectedEvent = events.find((e) => e.id === selectedId) ?? null;

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Toolbar */}
      <div className="shrink-0 px-4 sm:px-6 py-2.5 border-b border-[var(--line)] bg-surface/65 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Modello strutturale"
            value={project.structureTemplate}
            onChange={(e) =>
              void updateProject({
                structureTemplate: e.target.value as StructureTemplate,
              })
            }
            className="h-8 px-2.5 rounded-xl bg-paper/85 border border-[var(--line)] text-xs font-medium text-ink"
          >
            {(Object.keys(TEMPLATE_LABELS) as StructureTemplate[]).map((k) => (
              <option key={k} value={k}>
                {TEMPLATE_LABELS[k]}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 bg-paper/75 border border-[var(--line)] rounded-xl px-1.5 h-8">
            <IconButton
              size="sm"
              label="Riduci zoom"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </IconButton>
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Livello zoom"
              className="w-20 accent-[rgb(var(--accent))]"
            />
            <IconButton
              size="sm"
              label="Aumenta zoom"
              onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </IconButton>
            <span className="text-[11px] font-mono text-ink-2 tnum pr-1">
              {zoom.toFixed(1)}×
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={addLane}>
            <Plus className="w-3.5 h-3.5" />
            Traccia
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() =>
              void createEvent({
                laneId: lanes[0]?.id,
                position: Math.min(
                  900,
                  Math.max(40, (events[events.length - 1]?.position ?? 40) + 75)
                ),
              }).then((ev) => setSelectedId(ev.id))
            }
          >
            <Plus className="w-3.5 h-3.5" />
            Evento
          </Button>
        </div>
      </div>

      {/* Scrollable Timeline Canvas */}
      <div
        ref={scrollRef}
        onWheel={handleWheel}
        className="flex-1 overflow-auto relative pb-20"
      >
        <div className="inline-flex min-w-full">
          {/* Sticky left lane labels */}
          <div className="sticky left-0 z-20 w-[120px] sm:w-[220px] shrink-0 bg-surface border-r border-[var(--line)]">
            <div className="h-7 border-b border-[var(--line)] px-3 flex items-center text-[10px] font-semibold uppercase tracking-wider text-ink-2">
              Tracce
            </div>
            {project.structureTemplate !== 'libera' && (
              <div className="h-14 border-b border-[var(--line)] px-3 flex items-center text-[11px] font-medium text-brass bg-surface/90">
                {TEMPLATE_LABELS[project.structureTemplate]}
              </div>
            )}
            {lanes.map((lane, idx) => (
              <div
                key={lane.id}
                style={{ height: LANE_HEIGHT }}
                className="border-b border-[var(--line)] px-2 sm:px-3 py-2 flex flex-col justify-between group"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: LABEL_COLORS[lane.color]?.hex }}
                  />
                  <input
                    value={lane.name}
                    onChange={(e) => {
                      const next = lanes.map((l) =>
                        l.id === lane.id ? { ...l, name: e.target.value } : l
                      );
                      void updateLanes(next);
                    }}
                    className="bg-transparent text-xs font-semibold text-ink w-full min-w-0 focus:outline-none focus:bg-paper/70 rounded px-1"
                  />
                </div>
                <div className="flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveLane(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 text-ink-2 hover:text-ink disabled:opacity-30"
                      aria-label="Sposta traccia su"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLane(idx, 1)}
                      disabled={idx === lanes.length - 1}
                      className="p-1 text-ink-2 hover:text-ink disabled:opacity-30"
                      aria-label="Sposta traccia giù"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                  {lanes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        void updateLanes(lanes.filter((l) => l.id !== lane.id));
                      }}
                      className="p-1 text-ink-2 hover:text-[#8A382C]"
                      aria-label="Elimina traccia"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Right horizontal timeline */}
          <div style={{ width: totalWidth }} className="relative shrink-0">
            {/* Ruler */}
            <div className="h-7 border-b border-[var(--line)] relative bg-surface/35 select-none">
              {Array.from({ length: 11 }).map((_, i) => {
                const unit = i * 100;
                return (
                  <div
                    key={unit}
                    style={{ left: unit * pxPerUnit }}
                    className="absolute top-0 bottom-0 border-l border-[var(--line)] pl-1.5 flex items-center text-[10px] font-mono text-ink-2 tnum"
                  >
                    {i * 10}%
                  </div>
                );
              })}
            </div>

            <StructureOverlay
              template={project.structureTemplate}
              pxPerUnit={pxPerUnit}
            />

            {/* Lanes grid & Event Cards */}
            <div ref={tracksRef} className="relative">
              {lanes.map((lane) => {
                const laneEvents = events.filter((ev) => {
                  const activeLane =
                    dragPreview?.id === ev.id ? dragPreview.laneId : ev.laneId;
                  return activeLane === lane.id;
                });
                return (
                  <div
                    key={lane.id}
                    style={{ height: LANE_HEIGHT }}
                    className="relative border-b border-[var(--line)] bg-paper/25"
                  >
                    {laneEvents.map((ev) => {
                      const pos =
                        dragPreview?.id === ev.id
                          ? dragPreview.position
                          : ev.position;
                      const dur =
                        dragPreview?.id === ev.id
                          ? dragPreview.duration
                          : ev.duration;
                      const colorKey = ev.color ?? lane.color;
                      const colorMeta =
                        LABEL_COLORS[colorKey] ?? LABEL_COLORS.ottone;

                      return (
                        <TimelineCard
                          key={ev.id}
                          event={ev}
                          position={pos}
                          duration={dur}
                          pxPerUnit={pxPerUnit}
                          colorHex={colorMeta.hex}
                          selected={ev.id === selectedId}
                          lanes={lanes}
                          tracksRef={tracksRef}
                          characters={characters}
                          places={places}
                          onSelect={() => setSelectedId(ev.id)}
                          onPreview={(next) => setDragPreview(next)}
                          onCommit={(next) => {
                            setDragPreview(null);
                            void updateEvent(ev.id, next);
                          }}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <EventEditor
        event={selectedEvent}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
};

const TimelineCard: React.FC<{
  event: TimelineEvent;
  position: number;
  duration: number;
  pxPerUnit: number;
  colorHex: string;
  selected: boolean;
  lanes: Array<{ id: string }>;
  tracksRef: React.RefObject<HTMLDivElement>;
  characters: Array<{ id: string; name: string; sigilColor: LabelColor }>;
  places: Array<{ id: string; name: string }>;
  onSelect: () => void;
  onPreview: (p: {
    id: string;
    position: number;
    duration: number;
    laneId: string;
  }) => void;
  onCommit: (patch: Partial<TimelineEvent>) => void;
}> = ({
  event,
  position,
  duration,
  pxPerUnit,
  colorHex,
  selected,
  lanes,
  tracksRef,
  characters,
  places,
  onSelect,
  onPreview,
  onCommit,
}) => {
  const modeRef = useRef<'move' | 'resize' | null>(null);
  const startRef = useRef({
    clientX: 0,
    clientY: 0,
    origPos: position,
    origDur: duration,
    origLane: event.laneId,
    moved: false,
  });

  const left = position * pxPerUnit;
  const width = Math.max(120, duration * pxPerUnit);
  const place = event.placeId
    ? places.find((p) => p.id === event.placeId)
    : null;

  const laneIndexFromClientY = (clientY: number): string => {
    const rect = tracksRef.current?.getBoundingClientRect();
    if (!rect) return event.laneId;
    const relY = clientY - rect.top;
    const idx = Math.max(
      0,
      Math.min(lanes.length - 1, Math.floor(relY / LANE_HEIGHT))
    );
    return lanes[idx]?.id ?? event.laneId;
  };

  return (
    <motion.div
      layout="position"
      transition={{ type: 'spring', bounce: 0.15, duration: 0.3 }}
      style={{
        left,
        width,
        top: 10,
        height: LANE_HEIGHT - 20,
      }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).dataset.resize) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        modeRef.current = 'move';
        startRef.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          origPos: event.position,
          origDur: event.duration,
          origLane: event.laneId,
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        if (!modeRef.current) return;
        const dx = e.clientX - startRef.current.clientX;
        const dy = e.clientY - startRef.current.clientY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          startRef.current.moved = true;
        }
        if (modeRef.current === 'move') {
          const nextPos = Math.max(
            0,
            Math.min(960, Math.round(startRef.current.origPos + dx / pxPerUnit))
          );
          const nextLane = laneIndexFromClientY(e.clientY);
          onPreview({
            id: event.id,
            position: nextPos,
            duration: event.duration,
            laneId: nextLane,
          });
        } else if (modeRef.current === 'resize') {
          const nextDur = Math.max(
            20,
            Math.min(350, Math.round(startRef.current.origDur + dx / pxPerUnit))
          );
          onPreview({
            id: event.id,
            position: event.position,
            duration: nextDur,
            laneId: event.laneId,
          });
        }
      }}
      onPointerUp={(e) => {
        if (!modeRef.current) return;
        const wasMove = modeRef.current === 'move';
        const moved = startRef.current.moved;
        const dx = e.clientX - startRef.current.clientX;
        modeRef.current = null;
        if (!moved) {
          onCommit({});
          onSelect();
          return;
        }
        if (wasMove) {
          const nextPos = Math.max(
            0,
            Math.min(960, Math.round(startRef.current.origPos + dx / pxPerUnit))
          );
          const nextLane = laneIndexFromClientY(e.clientY);
          onCommit({ position: nextPos, laneId: nextLane });
        } else {
          const nextDur = Math.max(
            20,
            Math.min(350, Math.round(startRef.current.origDur + dx / pxPerUnit))
          );
          onCommit({ duration: nextDur });
        }
      }}
      className={`absolute rounded-xl bg-paper border p-2.5 flex flex-col justify-between cursor-grab active:cursor-grabbing select-none touch-none shadow-sm ${
        selected
          ? 'border-accent ring-2 ring-accent/25 z-10'
          : 'border-[var(--line-strong)] hover:border-brass/70'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: colorHex }}
          />
          <span className="text-xs font-semibold text-ink truncate">
            {event.title}
          </span>
        </div>
        {event.dateLabel && (
          <div className="text-[10px] text-ink-2 truncate mt-0.5">
            {event.dateLabel}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-1 pt-1">
        <div className="flex items-center -space-x-1">
          {event.characterIds.slice(0, 3).map((cid) => {
            const c = characters.find((x) => x.id === cid);
            if (!c) return null;
            return (
              <MonogramSeal
                key={cid}
                name={c.name}
                color={c.sigilColor}
                size="xs"
              />
            );
          })}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-ink-2 min-w-0">
          {place && (
            <span className="inline-flex items-center gap-0.5 truncate max-w-[75px]">
              <MapPin className="w-2.5 h-2.5 text-sage shrink-0" />
              <span className="truncate">{place.name}</span>
            </span>
          )}
          {event.docIds.length > 0 && (
            <span className="inline-flex items-center gap-0.5 tnum shrink-0">
              <FileText className="w-2.5 h-2.5" />
              {event.docIds.length}
            </span>
          )}
        </div>
      </div>

      {/* Resize handle */}
      <div
        data-resize="true"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          modeRef.current = 'resize';
          startRef.current = {
            clientX: e.clientX,
            clientY: e.clientY,
            origPos: event.position,
            origDur: event.duration,
            origLane: event.laneId,
            moved: false,
          };
        }}
        title="Trascina per regolare durata"
        className="absolute right-0 top-2 bottom-2 w-2 cursor-ew-resize hover:bg-accent/30 rounded-r"
      />
    </motion.div>
  );
};
