import React from 'react';
import { cn } from '../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'whatsapp' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variants = {
      primary: 'bg-accent text-white hover:bg-accent-hover shadow-sm rounded-lg',
      secondary: 'bg-transparent border border-border text-text-primary hover:bg-slate-50 rounded-lg',
      danger: 'bg-danger text-white hover:bg-red-700 shadow-sm rounded-lg',
      whatsapp: 'bg-whatsapp text-white hover:bg-green-600 shadow-sm rounded-lg',
      ghost: 'bg-transparent text-text-secondary hover:text-text-primary hover:bg-slate-50 rounded-lg',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-xs font-medium',
      md: 'px-5 py-2 text-[13px] font-medium',
      lg: 'px-6 py-3 text-sm font-medium',
      icon: 'p-2',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center transition-all duration-150 active:transform active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
