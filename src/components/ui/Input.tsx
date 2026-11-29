import * as React from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  rightElement?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, rightElement, ...props }, ref) => {
    return (
      <div className="w-full">
        <div className="relative w-full">
          <input
            type={type}
            className={cn(
              'flex h-10 w-full rounded-lg border border-slate-500 dark:border-slate-500 bg-card px-3 py-2 text-sm text-foreground ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground/80 hover:border-slate-600 dark:hover:border-slate-400 focus-visible:outline-none rgb-border-focus disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted/40 disabled:hover:border-slate-500 dark:disabled:hover:border-slate-500 transition-colors duration-150',
              rightElement && 'pr-10',
              error && 'border-destructive hover:border-destructive focus-visible:border-destructive focus-visible:ring-2 focus-visible:ring-destructive/30 !bg-none',
              className
            )}
            ref={ref}
            {...props}
          />
          {rightElement && (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center text-muted-foreground">
              {rightElement}
            </div>
          )}
        </div>
        {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
