import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { ROUTES } from '@/routes';

export interface AuthGuardProps {
  children?: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Route wrapper protecting authenticated storefront views.
 * Verifies that the user has an active, authenticated session.
 * Displays accessible loading skeletons while authentication status resolves.
 * Redirects unauthenticated visitors to /login, preserving target origin in location.state.from.
 */
export function AuthGuard({ children, fallback }: AuthGuardProps) {
  const { isAuthenticated, status } = useAuth();
  const location = useLocation();

  if (status === 'LOADING') {
    return (
      fallback || (
        <div
          role="status"
          aria-label="Checking authentication status"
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

  return children ? <>{children}</> : <Outlet />;
}
