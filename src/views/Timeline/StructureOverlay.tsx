import React from 'react';
import { STRUCTURE_TEMPLATES } from '../../lib/templates';
import type { StructureTemplate } from '../../types';

export const StructureOverlay: React.FC<{
  template: StructureTemplate;
  pxPerUnit: number;
}> = ({ template, pxPerUnit }) => {
  const beats = STRUCTURE_TEMPLATES[template] ?? [];
  if (beats.length === 0) return null;

  const bands = beats.filter((b) => b.isBand);
  const markers = beats.filter((b) => !b.isBand);

  return (
    <div className="relative h-14 border-b border-[var(--line)] bg-surface/40 select-none">
      {/* Translucent bands */}
      {bands.map((b, i) => {
        const left = b.start * pxPerUnit;
        const width = Math.max(24, (b.end - b.start) * pxPerUnit);
        return (
          <div
            key={`band-${i}`}
            style={{ left, width }}
            className={`absolute top-0 bottom-0 border-r border-[var(--line)] px-2.5 py-1 flex items-start ${
              i % 2 === 0 ? 'bg-brass/[0.06]' : 'bg-accent/[0.05]'
            }`}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-2 truncate">
              {b.label}
            </span>
          </div>
        );
      })}

      {/* Point beat markers */}
      {markers.map((m, i) => {
        const left = m.start * pxPerUnit;
        const alignCls =
          m.start <= 30
            ? 'translate-x-0 items-start'
            : m.start >= 970
              ? '-translate-x-full items-end'
              : '-translate-x-1/2 items-center';
        return (
          <div
            key={`mark-${i}`}
            style={{ left }}
            className={`absolute bottom-1 top-5 flex flex-col pointer-events-none ${alignCls}`}
          >
            <span className="px-1.5 py-0.5 rounded bg-paper/90 border border-brass/40 text-[10px] font-medium text-ink whitespace-nowrap shadow-xs">
              {m.label}
            </span>
            <span className="w-[1px] flex-1 bg-brass/55" />
          </div>
        );
      })}
    </div>
  );
};
