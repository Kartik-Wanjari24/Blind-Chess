import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'error' | 'warning' | 'info';
}

const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', ...props }, ref) => {
    const variants = {
      default: 'bg-bg-tertiary text-text-primary border-border-primary',
      success: 'bg-success bg-opacity-20 text-success border-success border-opacity-30',
      error: 'bg-error bg-opacity-20 text-error border-error border-opacity-30',
      warning: 'bg-warning bg-opacity-20 text-warning border-warning border-opacity-30',
      info: 'bg-info bg-opacity-20 text-info border-info border-opacity-30',
    };

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
          variants[variant],
          className
        )}
        {...props}
      />
    );
  }
);

Badge.displayName = 'Badge';

export default Badge;
