import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/utils/cn';

export interface NavbarProps extends HTMLAttributes<HTMLElement> {}

const Navbar = forwardRef<HTMLElement, NavbarProps>(({ className, children, ...props }, ref) => {
  return (
    <nav
      ref={ref}
      className={cn(
        'sticky top-0 z-40 w-full border-b border-border-primary bg-bg-secondary/95 backdrop-blur supports-[backdrop-filter]:bg-bg-secondary/80',
        className
      )}
      {...props}
    >
      <div className="container-page">
        <div className="flex h-16 items-center justify-between">{children}</div>
      </div>
    </nav>
  );
});

Navbar.displayName = 'Navbar';

export default Navbar;
