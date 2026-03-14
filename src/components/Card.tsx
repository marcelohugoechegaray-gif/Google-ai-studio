import React from 'react';
import { cn } from '../lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export const Card = ({ className, hoverable = false, ...props }: CardProps) => {
  return (
    <div
      className={cn(
        'bg-surface border border-border rounded-2xl p-6 shadow-sm',
        hoverable && 'hover:shadow-md transition-shadow duration-200',
        className
      )}
      {...props}
    />
  );
};
