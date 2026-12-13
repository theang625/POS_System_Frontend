import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from './useAuth';

/**
 * Roast & Till skeleton screen shown while GET /auth/me verifies the session.
 */
export function AuthLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar Skeleton */}
      <aside className="hidden lg:flex w-64 bg-surface-container-lowest border-r border-outline-variant p-4 flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-primary/15 animate-pulse" />
            <div className="space-y-1.5 flex-1">
              <div className="h-4 w-24 rounded-full bg-surface-container-high animate-pulse" />
              <div className="h-3 w-16 rounded-full bg-surface-container animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-10 rounded-xl bg-surface-container-low animate-pulse"
              />
            ))}
          </div>
        </div>
        <div className="h-16 rounded-xl bg-surface-container-low animate-pulse" />
      </aside>

      {/* Main Area Skeleton */}
      <div className="flex-1 flex flex-col">
        <div className="h-16 bg-surface-container-lowest border-b border-outline-variant px-6 flex items-center justify-between">
          <div className="h-5 w-40 rounded-full bg-surface-container-high animate-pulse" />
          <div className="h-8 w-28 rounded-full bg-surface-container-low animate-pulse" />
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 p-6 max-w-[1440px] w-full mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 content-start">
            {[1, 2, 3, 4, 5, 6].map((card) => (
              <div
                key={card}
                className="saas-card p-4 space-y-3"
              >
                <div className="h-28 rounded-xl bg-surface-container-low animate-pulse" />
                <div className="h-4 w-2/3 rounded-full bg-surface-container-high animate-pulse" />
                <div className="h-3 w-1/2 rounded-full bg-surface-container animate-pulse" />
              </div>
            ))}
          </div>

          <div className="hidden lg:flex saas-card p-5 flex-col justify-between">
            <div className="space-y-4">
              <div className="h-5 w-32 rounded-full bg-surface-container-high animate-pulse" />
              <div className="h-16 rounded-xl bg-surface-container-low animate-pulse" />
              <div className="h-16 rounded-xl bg-surface-container-low animate-pulse" />
            </div>
            <div className="space-y-3">
              <div className="h-20 rounded-xl bg-surface-container-low animate-pulse" />
              <div className="h-11 rounded-xl bg-primary/15 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Protects staff routes and optionally enforces role access (e.g., ['admin']).
 */
export function ProtectedRoute({ allowedRoles, children }) {
  const { isLoading, isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingSkeleton />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-md saas-card p-8 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-error-container text-error flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm uppercase tracking-wider">
              Restricted Access
            </span>
            <h1 className="headline-md text-on-surface">
              Admin Access Required
            </h1>
            <p className="body-md text-on-surface-variant">
              Signed in as{' '}
              <span className="font-semibold text-on-surface">{user?.name}</span>{' '}
              (<span className="capitalize">{user?.role}</span>). This screen is
              restricted to{' '}
              <span className="font-semibold text-on-surface">
                {allowedRoles.join(' / ')}
              </span>{' '}
              accounts.
            </p>
          </div>

          <div className="pt-2 flex justify-center">
            <Link
              to="/pos"
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-primary text-on-primary label-lg hover:bg-primary-container transition-colors"
            >
              Back to POS Terminal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}

/**
 * Redirects already-authenticated staff away from /login.
 */
export function GuestRoute({ children }) {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return <AuthLoadingSkeleton />;
  }

  if (isAuthenticated) {
    return <Navigate to="/pos" replace />;
  }

  return children;
}
