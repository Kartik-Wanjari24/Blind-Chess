import { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface DividerProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
}

export default function Divider({
  orientation = 'horizontal',
  label,
  className,
  ...props
}: DividerProps) {
  if (label && orientation === 'horizontal') {
    return (
      <div className={cn('flex items-center gap-4', className)} {...props}>
        <div className="flex-1 h-px bg-border-primary" />
        <span className="text-sm text-text-secondary">{label}</span>
        <div className="flex-1 h-px bg-border-primary" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        orientation === 'horizontal' ? 'h-px w-full bg-border-primary' : 'w-px h-full bg-border-primary',
        className
      )}
      role="separator"
      aria-orientation={orientation}
      {...props}
    />
  );
}
