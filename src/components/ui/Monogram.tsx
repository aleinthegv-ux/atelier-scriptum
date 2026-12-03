import React from 'react';
import { LABEL_COLORS, type LabelColor } from '../../types';
import { getInitials } from '../../lib/format';

export const MonogramSeal: React.FC<{
  name: string;
  color?: LabelColor;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  portrait?: string | null;
}> = ({ name, color = 'ottone', size = 'md', portrait }) => {
  const hex = LABEL_COLORS[color]?.hex ?? '#9A7B3E';
  const initials = getInitials(name);

  const dims =
    size === 'xs'
      ? 'w-5 h-5 text-[9px]'
      : size === 'sm'
        ? 'w-7 h-7 text-[11px]'
        : size === 'lg'
          ? 'w-16 h-16 text-xl'
          : 'w-10 h-10 text-sm';

  if (portrait) {
    return (
      <img
        src={portrait}
        alt={name}
        className={`${dims} rounded-full object-cover border border-[var(--line-strong)] shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${dims} relative inline-flex items-center justify-center rounded-full shrink-0 font-display font-semibold select-none`}
      style={{
        color: hex,
        backgroundColor: LABEL_COLORS[color]?.soft ?? 'rgba(154,123,62,0.14)',
      }}
    >
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r="18.5"
          fill="none"
          stroke={hex}
          strokeWidth="1"
          strokeOpacity="0.55"
        />
        <circle
          cx="20"
          cy="20"
          r="15.5"
          fill="none"
          stroke={hex}
          strokeWidth="0.6"
          strokeDasharray="2 2"
          strokeOpacity="0.45"
        />
      </svg>
      <span className="relative z-10 tracking-tight">{initials}</span>
    </span>
  );
};
