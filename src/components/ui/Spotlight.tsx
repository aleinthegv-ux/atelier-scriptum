import React, { useRef } from 'react';

interface SpotlightProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'article' | 'section';
}

export const Spotlight: React.FC<SpotlightProps> = ({
  as = 'div',
  className = '',
  children,
  onPointerMove,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      ref.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      ref.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }
    onPointerMove?.(e);
  };

  const Comp = as as React.ElementType;
  return (
    <Comp
      ref={ref}
      onPointerMove={handleMove}
      className={`spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </Comp>
  );
};
