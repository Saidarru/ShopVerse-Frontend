import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/routes';

export interface AuthLayoutProps {
  children: React.ReactNode;
}

/**
 * Dedicated Authentication Layout Shell
 * Isolates login and registration journeys from storefront clutter.
 * Viewport-aware flex column structure ensuring desktop views fit within the viewport
 * without unnecessary vertical scrolling while mobile views scroll naturally on short screens.
 */
export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="relative min-h-screen min-h-[100dvh] flex flex-col justify-between bg-background text-foreground transition-colors duration-200 overflow-x-hidden">
      {/* Background radial accent glow */}
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-500/10 via-purple-500/5 to-transparent dark:from-indigo-600/15 dark:via-purple-600/10 dark:to-transparent"
        aria-hidden="true"
      />

      {/* Top Navigation Bar: Brand Logo, Back to Store, and Theme Switcher */}
      <header className="relative z-10 w-full shrink-0 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Logo />

          {/* Action Links */}
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              asChild
              className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-medium"
            >
              <Link to={ROUTES.HOME} className="flex items-center gap-1.5">
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Store</span>
              </Link>
            </Button>
            <div className="h-4 w-[1px] bg-border/60" aria-hidden="true" />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content Container: allows child split layout to center and shrink cleanly */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-2 sm:px-6 sm:py-4 lg:px-8 min-h-0">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-center">
          {children}
        </div>
      </main>

      {/* Minimal Authentication Footer */}
      <footer className="relative z-10 shrink-0 border-t border-border/40 py-2.5 sm:py-3.5 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} ShopVerse Inc. All rights reserved.</p>
          <div className="flex items-center gap-4 text-xs">
            <Link to={ROUTES.HOME} className="hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <span className="text-border" aria-hidden="true">•</span>
            <Link to={ROUTES.HOME} className="hover:text-foreground transition-colors">
              Terms of Service
            </Link>
            <span className="text-border" aria-hidden="true">•</span>
            <Link to={ROUTES.HOME} className="hover:text-foreground transition-colors">
              Security
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
