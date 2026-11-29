import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function Logo({ className, showWordmark = true, size = 'md' }: LogoProps) {
  const sizeClasses = {
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-sm',
    lg: 'h-11 w-11 text-base',
  };

  const textClasses = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <Link
      to="/"
      aria-label="ShopVerse Home"
      className={cn('group flex items-center gap-2.5 outline-none', className)}
    >
      <div
        className={cn(
          'relative flex items-center justify-center rounded-xl bg-gradient-to-tr from-brand-indigo via-brand-violet to-brand-cyan text-white shadow-md shadow-brand-indigo/20 transition-transform duration-200 group-hover:scale-105',
          sizeClasses[size]
        )}
      >
        <span className="font-extrabold tracking-wider">SV</span>
        <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      {showWordmark && (
        <span className={cn('font-extrabold tracking-tight text-foreground transition-colors', textClasses[size])}>
          Shop<span className="bg-gradient-to-r from-brand-indigo via-brand-violet to-brand-cyan bg-clip-text text-transparent">Verse</span>
        </span>
      )}
    </Link>
  );
}
