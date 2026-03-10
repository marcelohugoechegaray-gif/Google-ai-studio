import React from 'react';
import { cn } from '../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          'w-full bg-surface border border-border rounded-lg px-3.5 py-2.5 text-sm placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-3 focus:ring-accent/10 transition-all',
          className
        )}
        {...props}
      />
    );
  }
);
