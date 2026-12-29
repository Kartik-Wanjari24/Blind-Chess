import { cn } from '@/utils/cn';

export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

export default function Skeleton({
  className,
  variant = 'text',
  width,
  height,
}: SkeletonProps) {
  const variants = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  return (
    <div
      className={cn(
        'animate-pulse bg-bg-tertiary',
        variants[variant],
        className
      )}
      style={{ width, height }}
      aria-label="Loading"
      role="status"
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-border-primary bg-bg-tertiary p-6">
      <Skeleton variant="rectangular" height="12rem" className="mb-4" />
      <Skeleton variant="text" width="60%" className="mb-2" />
      <Skeleton variant="text" width="40%" />
    </div>
  );
}
