import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';

/**
 * Roast & Till skeleton screen shown while GET /auth/me verifies the session.
 */
export function AuthLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Bar Skeleton */}
      <div className="h-16 bg-surface-container-lowest px-6 flex items-center justify-between shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/15 animate-pulse" />
          <div className="h-4 w-28 rounded-full bg-surface-container-high animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 rounded-full bg-surface-container-high animate-pulse" />
          <div className="h-8 w-20 rounded-full bg-surface-container-high animate-pulse" />
        </div>
      </div>

      {/* 3-Zone Workspace Skeleton */}
      <div className="flex-1 flex gap-5 p-5 max-w-[1440px] w-full mx-auto">
        <div className="hidden md:flex w-[72px] rounded-3xl bg-primary/90 p-3 flex-col items-center gap-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="w-11 h-11 rounded-2xl bg-white/10 animate-pulse"
            />
          ))}
        </div>

        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 content-start">
          {[1, 2, 3, 4, 5, 6].map((card) => (
            <div
              key={card}
              className="rounded-3xl bg-surface-container-lowest p-4 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-3"
            >
              <div className="h-28 rounded-2xl bg-surface-container-low animate-pulse" />
              <div className="h-4 w-2/3 rounded-full bg-surface-container-high animate-pulse" />
              <div className="h-3 w-1/2 rounded-full bg-surface-container animate-pulse" />
            </div>
          ))}
        </div>

        <div className="hidden lg:flex w-[340px] rounded-3xl bg-surface-container-lowest p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex-col justify-between">
          <div className="space-y-4">
            <div className="h-5 w-32 rounded-full bg-surface-container-high animate-pulse" />
            <div className="h-16 rounded-2xl bg-surface-container-low animate-pulse" />
            <div className="h-16 rounded-2xl bg-surface-container-low animate-pulse" />
          </div>
          <div className="space-y-3">
            <div className="h-20 rounded-2xl bg-surface-container-low animate-pulse" />
            <div className="h-12 rounded-full bg-primary/15 animate-pulse" />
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
        <div className="w-full max-w-md rounded-3xl bg-surface-container-lowest p-8 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-error-container text-error flex items-center justify-center">
            <svg
              className="w-7 h-7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm uppercase tracking-wider">
              Role Protection • 403
            </span>
            <h1 className="headline-md text-on-surface">
              Admin Access Required
            </h1>
            <p className="body-md text-on-surface-variant">
              Signed in as <span className="font-semibold text-on-surface">{user?.name}</span>{' '}
              (<span className="capitalize">{user?.role}</span>). This screen is restricted to{' '}
              <span className="font-semibold text-on-surface">
                {allowedRoles.join(' / ')}
              </span>{' '}
              accounts.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/pos"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-primary text-on-primary label-lg transition-transform duration-100 ease-out active:scale-[0.98]"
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
