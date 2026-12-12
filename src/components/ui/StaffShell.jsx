import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';

export function StaffShell({ title, subtitle, children }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const navItems = [
    { to: '/pos', label: 'POS Terminal', adminOnly: false },
    { to: '/admin/products', label: 'Products & Stock', adminOnly: true },
    { to: '/admin/reports', label: 'Orders & Reports', adminOnly: true },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-20 bg-surface-container-lowest/95 backdrop-blur-sm shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand & Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="title-sm text-on-surface truncate">
                {title || 'Roast & Till'}
              </p>
              {subtitle && (
                <p className="label-sm text-on-surface-variant truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Center: Role-Aware Navigation */}
          <nav className="hidden md:flex items-center gap-1.5 bg-surface-container-low p-1 rounded-full">
            {navItems.map((item) => {
              if (item.adminOnly && !isAdmin) {
                return null;
              }
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `px-4 py-1.5 rounded-full label-md transition-all duration-100 ease-out ${
                      isActive
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Staff Badge & Logout */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5 bg-surface-container-low px-3 py-1.5 rounded-full">
              <span
                className={`px-2 py-0.5 rounded-full label-sm uppercase tracking-wide ${
                  isAdmin
                    ? 'bg-accent-soft text-secondary'
                    : 'bg-primary text-on-primary'
                }`}
              >
                {user?.role}
              </span>
              <span className="label-md text-on-surface">{user?.name}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-full border border-outline-variant text-on-surface label-md hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
