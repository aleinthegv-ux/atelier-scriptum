import React, { useRef } from 'react';

interface SplitterProps {
  onDelta: (dx: number) => void;
  onCommit?: () => void;
  label?: string;
}

export const Splitter: React.FC<SplitterProps> = ({
  onDelta,
  onCommit,
  label = 'Ridimensiona pannello',
}) => {
  const lastX = useRef<number | null>(null);

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      tabIndex={0}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        lastX.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (lastX.current === null) return;
        const dx = e.clientX - lastX.current;
        lastX.current = e.clientX;
        if (dx !== 0) onDelta(dx);
      }}
      onPointerUp={() => {
        lastX.current = null;
        onCommit?.();
      }}
      onPointerCancel={() => {
        lastX.current = null;
        onCommit?.();
      }}
      className="w-2 shrink-0 cursor-col-resize group flex items-center justify-center select-none touch-none"
    >
      <div className="w-[1px] h-full bg-[var(--line)] group-hover:w-[3px] group-hover:bg-accent/55 transition-all rounded-full" />
    </div>
  );
};
