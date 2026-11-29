import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';
import { ROUTES } from '@/routes';

export interface AdminGuardProps {
  children?: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Route wrapper protecting administrative management views.
 * Verifies that the user has an active session AND possesses ROLE_ADMIN.
 * Displays loading skeletons while authentication status resolves.
 * Redirects unauthenticated visitors to /login preserving origin in location.state.from.
 * Renders UnauthorizedPage (403 Forbidden) if authenticated user lacks administrative authority.
 */
export function AdminGuard({ children, fallback }: AdminGuardProps) {
  const { isAuthenticated, isAdmin, status } = useAuth();
  const location = useLocation();

  if (status === 'LOADING') {
    return (
      fallback || (
        <div
          role="status"
          aria-label="Checking administrative authorization"
          className="flex min-h-[50vh] flex-col items-center justify-center p-8"
        >
          <div className="w-full max-w-md">
            <LoadingSkeleton type="card" count={1} />
          </div>
        </div>
      )
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.AUTH.LOGIN}
        state={{ from: location }}
        replace
      />
    );
  }

  if (!isAdmin) {
    return fallback ? <>{fallback}</> : <UnauthorizedPage />;
  }

  return children ? <>{children}</> : <Outlet />;
}
