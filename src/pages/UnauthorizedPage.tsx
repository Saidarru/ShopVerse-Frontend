import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { ROUTES } from '@/routes';

export function UnauthorizedPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[calc(100vh-16rem)] items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-lg border-border/80 shadow-xl text-center p-6 sm:p-8">
        <CardContent className="space-y-6 pt-0">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-10 w-10" />
          </div>

          <div className="space-y-2">
            <div className="inline-block rounded-full bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive">
              403 Forbidden
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Access Denied
            </h1>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              You do not have administrative privileges to access this area. If you believe this is an error, please contact your platform administrator.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </Button>
            <Button
              type="button"
              variant="gradient"
              asChild
              className="w-full sm:w-auto gap-2"
            >
              <Link to={ROUTES.HOME}>
                <Home className="h-4 w-4" />
                Return to Storefront
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
