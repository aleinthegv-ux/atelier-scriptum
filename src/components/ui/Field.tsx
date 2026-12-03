import React from 'react';

export const FieldLabel: React.FC<{
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}> = ({ label, hint, htmlFor, children }) => (
  <label className="block space-y-1.5" htmlFor={htmlFor}>
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-xs font-medium text-ink-2">{label}</span>
      {hint && <span className="text-[11px] text-ink-2/80">{hint}</span>}
    </div>
    {children}
  </label>
);

const BASE_INPUT =
  'w-full rounded-xl bg-paper/90 border border-[var(--line)] px-3 py-2 text-sm text-ink placeholder:text-ink-2/60 focus:border-accent/60 focus:outline-none transition-colors';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = '', ...rest }, ref) => (
  <input ref={ref} className={`${BASE_INPUT} ${className}`} {...rest} />
));
Input.displayName = 'Input';

export const TextArea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = '', ...rest }, ref) => (
  <textarea
    ref={ref}
    className={`${BASE_INPUT} leading-relaxed resize-y min-h-[84px] ${className}`}
    {...rest}
  />
));
TextArea.displayName = 'TextArea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className = '', children, ...rest }, ref) => (
  <select
    ref={ref}
    className={`${BASE_INPUT} pr-8 cursor-pointer ${className}`}
    {...rest}
  >
    {children}
  </select>
));
Select.displayName = 'Select';
