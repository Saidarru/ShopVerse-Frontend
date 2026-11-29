import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="relative mb-6">
        <span className="text-8xl sm:text-9xl font-extrabold tracking-widest text-muted/40 select-none">
          404
        </span>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-xl bg-card px-4 py-2 text-sm font-semibold text-brand-indigo shadow-md border border-border">
            Route Not Found
          </span>
        </div>
      </div>

      <h1 className="text-heading-2 text-foreground mb-3">
        Page Not Found
      </h1>
      <p className="max-w-md text-sm text-muted-foreground mb-8 leading-relaxed">
        The page you are looking for does not exist or may have been moved.
      </p>

      <div className="flex items-center gap-4">
        <Button asChild variant="gradient" className="gap-2 rounded-xl">
          <Link to="/">
            <Home className="h-4 w-4" />
            <span>Return to Home</span>
          </Link>
        </Button>

        <Button
          variant="outline"
          onClick={() => window.history.back()}
          className="gap-2 rounded-xl"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Go Back</span>
        </Button>
      </div>
    </div>
  );
}
