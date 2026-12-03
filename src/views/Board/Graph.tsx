import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import { useStore } from '../../store/useStore';
import { extractMentions } from '../../lib/mentions';
import { navigate } from '../../lib/router';
import { RELATION_META } from '../../types';

type NodeKind = 'character' | 'place' | 'scene' | 'event';

interface GraphNode extends SimulationNodeDatum {
  id: string;
  rawId: string;
  kind: NodeKind;
  label: string;
}

interface GraphEdge extends SimulationLinkDatum<GraphNode> {
  id: string;
  source: string | GraphNode;
  target: string | GraphNode;
  weight: number;
  dashed?: boolean;
  label?: string;
}

const NODE_COLORS: Record<NodeKind, { fill: string; stroke: string; label: string }> = {
  character: { fill: '#B56733', stroke: '#8E4A1F', label: 'Personaggi' },
  place: { fill: '#4F6554', stroke: '#3A4C3E', label: 'Luoghi' },
  scene: { fill: '#6E6256', stroke: '#4A4138', label: 'Scene' },
  event: { fill: '#9A7B3E', stroke: '#785E2B', label: 'Eventi' },
};

export const ConnectionsGraph: React.FC = () => {
  const project = useStore((s) => s.project);
  const docs = useStore((s) => s.docs);
  const characters = useStore((s) => s.characters);
  const places = useStore((s) => s.places);
  const events = useStore((s) => s.events);
  const openInspector = useStore((s) => s.openInspector);
  const setActiveDoc = useStore((s) => s.setActiveDoc);

  const [visibleKinds, setVisibleKinds] = useState<Record<NodeKind, boolean>>({
    character: true,
    place: true,
    scene: true,
    event: true,
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pan, setPan] = useState({ x: 460, y: 280 });
  const [zoom, setZoom] = useState(1);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});

  const svgRef = useRef<SVGSVGElement>(null);
  const panDrag = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const nodeDrag = useRef<{ id: string; moved: boolean } | null>(null);

  const graphData = useMemo(() => {
    const nodes: GraphNode[] = [];
    const nodeMap = new Map<string, GraphNode>();

    const addNode = (rawId: string, kind: NodeKind, label: string) => {
      if (!visibleKinds[kind]) return;
      const id = `${kind}:${rawId}`;
      const n: GraphNode = { id, rawId, kind, label };
      nodes.push(n);
      nodeMap.set(id, n);
    };

    characters.forEach((c) => addNode(c.id, 'character', c.name));
    places.forEach((p) => addNode(p.id, 'place', p.name));
    docs
      .filter((d) => d.kind === 'scena')
      .forEach((d) => addNode(d.id, 'scene', d.title));
    events.forEach((e) => addNode(e.id, 'event', e.title));

    const edges: GraphEdge[] = [];
    const pushEdge = (
      sourceId: string,
      targetId: string,
      weight = 1,
      dashed = false,
      label?: string
    ) => {
      if (nodeMap.has(sourceId) && nodeMap.has(targetId) && sourceId !== targetId) {
        edges.push({
          id: `${sourceId}->${targetId}-${edges.length}`,
          source: sourceId,
          target: targetId,
          weight,
          dashed,
          label,
        });
      }
    };

    // Scene mentions, POV, Place
    for (const d of docs) {
      if (d.kind !== 'scena') continue;
      const sKey = `scene:${d.id}`;
      if (d.povId) pushEdge(sKey, `character:${d.povId}`, 1.8, false, 'POV');
      if (d.placeId) pushEdge(sKey, `place:${d.placeId}`, 1.6, false, 'Luogo');

      const mentions = extractMentions(d.content);
      const counts = new Map<string, number>();
      for (const m of mentions) {
        const key = `${m.kind}:${m.id}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      for (const [targetKey, c] of counts.entries()) {
        pushEdge(sKey, targetKey, Math.min(3.5, 1 + c * 0.5));
      }
    }

    // Character relations
    for (const c of characters) {
      for (const rel of c.relations) {
        pushEdge(
          `character:${c.id}`,
          `character:${rel.targetId}`,
          1.4,
          true,
          RELATION_META[rel.type]?.label
        );
      }
    }

    // Place parent
    for (const p of places) {
      if (p.parentId) {
        pushEdge(`place:${p.id}`, `place:${p.parentId}`, 1.2, true, 'Parte di');
      }
    }

    // Events
    for (const ev of events) {
      const eKey = `event:${ev.id}`;
      ev.docIds.forEach((did) => pushEdge(eKey, `scene:${did}`, 1.2));
      ev.characterIds.forEach((cid) => pushEdge(eKey, `character:${cid}`, 1.2));
      if (ev.placeId) pushEdge(eKey, `place:${ev.placeId}`, 1.2);
    }

    // Run deterministic force simulation synchronously (~300 ticks)
    const sim = forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        forceLink<GraphNode, GraphEdge>(edges)
          .id((d) => d.id)
          .distance(115)
      )
      .force('charge', forceManyBody().strength(-240))
      .force('center', forceCenter(0, 0))
      .force('collide', forceCollide(36))
      .stop();

    for (let i = 0; i < 300; i++) sim.tick();

    const pos: Record<string, { x: number; y: number }> = {};
    for (const n of nodes) {
      pos[n.id] = { x: n.x ?? 0, y: n.y ?? 0 };
    }

    return { nodes, edges, initialPositions: pos };
  }, [characters, places, docs, events, visibleKinds]);

  const fitToView = useCallback(
    (posMap: Record<string, { x: number; y: number }>) => {
      const vals = Object.values(posMap);
      const rect = svgRef.current?.getBoundingClientRect();
      if (vals.length === 0 || !rect || rect.width === 0 || rect.height === 0) {
        return;
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of vals) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const pad = 64;
      const bboxW = Math.max(120, maxX - minX + pad * 2);
      const bboxH = Math.max(120, maxY - minY + pad * 2);
      const nextZoom = Math.max(
        0.35,
        Math.min(1.2, 0.9 * Math.min(rect.width / bboxW, rect.height / bboxH))
      );
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      setZoom(Number(nextZoom.toFixed(2)));
      setPan({
        x: rect.width / 2 - cx * nextZoom,
        y: rect.height / 2 - cy * nextZoom,
      });
    },
    []
  );

  useLayoutEffect(() => {
    setPositions(graphData.initialPositions);
    fitToView(graphData.initialPositions);
  }, [graphData, fitToView]);

  const neighbourSet = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    for (const e of graphData.edges) {
      const s = typeof e.source === 'string' ? e.source : e.source.id;
      const t = typeof e.target === 'string' ? e.target : e.target.id;
      if (s === hoveredId) set.add(t);
      if (t === hoveredId) set.add(s);
    }
    return set;
  }, [hoveredId, graphData.edges]);

  if (!project) return null;

  const clientToWorld = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  const openFullNode = (node: GraphNode) => {
    if (node.kind === 'scene') {
      setActiveDoc(node.rawId);
      navigate({
        view: 'project',
        projectId: project.id,
        section: 'manoscritto',
        itemId: node.rawId,
      });
    } else if (node.kind === 'character') {
      navigate({
        view: 'project',
        projectId: project.id,
        section: 'personaggi',
        itemId: node.rawId,
      });
    } else if (node.kind === 'place') {
      navigate({
        view: 'project',
        projectId: project.id,
        section: 'luoghi',
        itemId: node.rawId,
      });
    } else {
      navigate({
        view: 'project',
        projectId: project.id,
        section: 'timeline',
        itemId: node.rawId,
      });
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-210px)] min-h-[420px] rounded-2xl border border-[var(--line)] bg-paper/75 overflow-hidden relative">
      {/* Legend & Filter controls */}
      <div className="px-3.5 py-2.5 border-b border-[var(--line)] bg-surface/75 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(NODE_COLORS) as NodeKind[]).map((kind) => {
            const meta = NODE_COLORS[kind];
            const active = visibleKinds[kind];
            return (
              <button
                key={kind}
                type="button"
                onClick={() =>
                  setVisibleKinds((v) => ({ ...v, [kind]: !v[kind] }))
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-opacity ${
                  active
                    ? 'bg-paper border-[var(--line-strong)] text-ink font-medium'
                    : 'bg-surface/40 border-transparent text-ink-2 opacity-50'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: meta.fill }}
                />
                {meta.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-ink-2 hidden sm:inline">
            Trascina per spostare · Rotellina per zoom · Clic ispeziona · Doppio
            clic apre
          </span>
          <button
            type="button"
            onClick={() => fitToView(positions)}
            className="px-2.5 py-1 rounded-lg bg-paper border border-[var(--line)] hover:bg-surface-2 text-xs font-medium text-ink"
          >
            Adatta
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <svg
        ref={svgRef}
        className="flex-1 w-full h-full touch-none cursor-grab active:cursor-grabbing select-none"
        onWheel={(e) => {
          e.preventDefault();
          const factor = e.deltaY < 0 ? 1.12 : 0.89;
          setZoom((z) => Math.max(0.3, Math.min(3, Number((z * factor).toFixed(2)))));
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('[data-node]')) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          panDrag.current = {
            x: e.clientX,
            y: e.clientY,
            origX: pan.x,
            origY: pan.y,
          };
        }}
        onPointerMove={(e) => {
          if (nodeDrag.current) {
            nodeDrag.current.moved = true;
            const world = clientToWorld(e.clientX, e.clientY);
            const id = nodeDrag.current.id;
            setPositions((prev) => ({ ...prev, [id]: world }));
            return;
          }
          if (panDrag.current) {
            setPan({
              x: panDrag.current.origX + (e.clientX - panDrag.current.x),
              y: panDrag.current.origY + (e.clientY - panDrag.current.y),
            });
          }
        }}
        onPointerUp={() => {
          panDrag.current = null;
          nodeDrag.current = null;
        }}
      >
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Edges */}
          {graphData.edges.map((e) => {
            const sId = typeof e.source === 'string' ? e.source : e.source.id;
            const tId = typeof e.target === 'string' ? e.target : e.target.id;
            const p1 = positions[sId];
            const p2 = positions[tId];
            if (!p1 || !p2) return null;

            const isFocused =
              !hoveredId || sId === hoveredId || tId === hoveredId;

            return (
              <g key={e.id} opacity={isFocused ? 0.72 : 0.14}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="rgb(var(--ink-2))"
                  strokeWidth={e.weight}
                  strokeDasharray={e.dashed ? '4 3' : undefined}
                />
                {hoveredId && isFocused && e.label && (
                  <text
                    x={(p1.x + p2.x) / 2}
                    y={(p1.y + p2.y) / 2 - 4}
                    textAnchor="middle"
                    className="fill-ink-2 text-[9px] font-ui pointer-events-none"
                  >
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {graphData.nodes.map((node) => {
            const p = positions[node.id];
            if (!p) return null;
            const meta = NODE_COLORS[node.kind];
            const dimmed = neighbourSet && !neighbourSet.has(node.id);

            return (
              <g
                key={node.id}
                data-node={node.id}
                transform={`translate(${p.x}, ${p.y})`}
                opacity={dimmed ? 0.22 : 1}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
                  nodeDrag.current = { id: node.id, moved: false };
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  const wasMoved = nodeDrag.current?.moved;
                  nodeDrag.current = null;
                  if (!wasMoved) {
                    openInspector({
                      kind: node.kind === 'scene' ? 'doc' : node.kind,
                      id: node.rawId,
                    });
                  }
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  openFullNode(node);
                }}
                className="cursor-pointer"
              >
                {node.kind === 'character' && (
                  <circle
                    r={14}
                    fill={meta.fill}
                    stroke="rgb(var(--paper))"
                    strokeWidth={2}
                  />
                )}
                {node.kind === 'place' && (
                  <rect
                    x={-13}
                    y={-13}
                    width={26}
                    height={26}
                    rx={6}
                    fill={meta.fill}
                    stroke="rgb(var(--paper))"
                    strokeWidth={2}
                  />
                )}
                {node.kind === 'scene' && (
                  <rect
                    x={-15}
                    y={-10}
                    width={30}
                    height={20}
                    rx={3}
                    fill={meta.fill}
                    stroke="rgb(var(--paper))"
                    strokeWidth={2}
                  />
                )}
                {node.kind === 'event' && (
                  <polygon
                    points="0,-15 15,0 0,15 -15,0"
                    fill={meta.fill}
                    stroke="rgb(var(--paper))"
                    strokeWidth={2}
                  />
                )}
                <text
                  y={26}
                  textAnchor="middle"
                  className="fill-ink text-[11px] font-medium font-ui pointer-events-none"
                >
                  {node.label.length > 22
                    ? `${node.label.slice(0, 20)}…`
                    : node.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};
