import React from 'react';

interface GlassProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md';
}

export const Glass = React.forwardRef<HTMLDivElement, GlassProps>(
  ({ size = 'md', className = '', children, ...rest }, ref) => (
    <div
      ref={ref}
      className={`${size === 'sm' ? 'glass-sm' : 'glass'} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
);
Glass.displayName = 'Glass';
