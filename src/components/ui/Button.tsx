import React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANT_CLS: Record<Variant, string> = {
  primary:
    'bg-accent-strong text-[rgb(var(--on-accent))] hover:brightness-105 shadow-sm border border-transparent',
  secondary:
    'bg-surface hover:bg-surface-2 text-ink border border-[var(--line-strong)]',
  ghost:
    'bg-transparent hover:bg-surface/80 text-ink-2 hover:text-ink border border-transparent',
  danger:
    'bg-[rgba(138,56,44,0.12)] hover:bg-[rgba(138,56,44,0.2)] text-[#8A382C] dark:text-[#E08B7D] border border-[rgba(138,56,44,0.28)]',
};

const SIZE_CLS: Record<Size, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg',
  md: 'h-9 px-3.5 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', className = '', type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center font-medium select-none transition-transform duration-100 active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none ${VARIANT_CLS[variant]} ${SIZE_CLS[size]} ${className}`}
      {...rest}
    />
  )
);
Button.displayName = 'Button';

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  size?: 'sm' | 'md';
  label: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ active = false, size = 'md', label, className = '', type = 'button', children, ...rest }, ref) => {
    const dim = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-8 h-8 rounded-xl';
    return (
      <button
        ref={ref}
        type={type}
        title={label}
        aria-label={label}
        aria-pressed={active || undefined}
        className={`inline-flex items-center justify-center select-none transition-transform duration-100 active:scale-[0.95] ${dim} ${
          active
            ? 'bg-accent/18 text-accent-ink border border-accent/35'
            : 'text-ink-2 hover:text-ink hover:bg-surface/90 border border-transparent'
        } disabled:opacity-40 disabled:pointer-events-none ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  }
);
IconButton.displayName = 'IconButton';
