import { ButtonHTMLAttributes, forwardRef, ReactNode } from 'react';
import { motion, MotionProps } from 'framer-motion';
import { cn } from '@/utils/cn';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof MotionProps> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  'aria-label': string;
  children?: ReactNode;
}

const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      variant = 'ghost',
      size = 'md',
      disabled,
      children,
      'aria-label': ariaLabel,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary disabled:pointer-events-none disabled:opacity-50';

    const variants = {
      primary:
        'bg-accent-primary text-bg-primary hover:bg-accent-hover active:bg-accent-active',
      secondary:
        'bg-bg-tertiary text-text-primary hover:bg-opacity-80 border border-border-primary',
      ghost:
        'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary active:bg-bg-secondary',
      danger: 'text-error hover:bg-error hover:bg-opacity-10 active:bg-opacity-20',
    };

    const sizes = {
      sm: 'h-8 w-8',
      md: 'h-10 w-10',
      lg: 'h-12 w-12',
    };

    return (
      <motion.button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled}
        aria-label={ariaLabel}
        whileTap={!disabled ? { scale: 0.95 } : undefined}
        {...(props as Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof MotionProps>)}
      >
        {children}
      </motion.button>
    );
  }
);

IconButton.displayName = 'IconButton';

export default IconButton;
