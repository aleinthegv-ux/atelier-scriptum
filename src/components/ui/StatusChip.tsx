import React from 'react';
import {
  LABEL_COLORS,
  STATUS_META,
  type LabelColor,
  type Status,
} from '../../types';

export const StatusChip: React.FC<{
  status: Status;
  compact?: boolean;
}> = ({ status, compact = false }) => {
  const meta = STATUS_META[status] ?? STATUS_META.idea;
  if (compact) {
    return (
      <span
        title={meta.label}
        className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md"
        style={{ backgroundColor: meta.bg, color: meta.color }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: meta.color }}
        />
        {meta.short}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full"
      style={{ backgroundColor: meta.bg, color: meta.color }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
};

export const LabelDot: React.FC<{
  color: LabelColor | null;
  showName?: boolean;
}> = ({ color, showName = false }) => {
  if (!color) return null;
  const meta = LABEL_COLORS[color];
  if (!meta) return null;
  return (
    <span
      title={meta.name}
      className="inline-flex items-center gap-1.5 text-xs text-ink-2"
    >
      <span
        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
        style={{ backgroundColor: meta.hex }}
      />
      {showName && <span>{meta.name}</span>}
    </span>
  );
};
