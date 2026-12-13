import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Coffee,
  ExternalLink,
  LogOut,
  Menu,
  Monitor,
  Package,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth';
import { EXCHANGE_RATE_KHR } from '../../utils/currency';

function getInitials(name) {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function StaffShell({ title, subtitle, headerActions, children }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const navItems = [
    {
      to: '/pos',
      label: 'POS / Cashier',
      icon: ShoppingBag,
      adminOnly: false,
    },
    {
      to: '/admin/products',
      label: 'Products',
      icon: Package,
      adminOnly: true,
    },
    {
      to: '/admin/reports',
      label: 'Reports',
      icon: BarChart3,
      adminOnly: true,
    },
  ];

  const renderSidebarContent = (onNavigate) => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3 px-2 pt-1">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-sm shrink-0">
              <Coffee className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="title-md text-on-surface truncate leading-tight">
                Roast &amp; Till
              </p>
              <p className="label-sm text-on-surface-variant truncate">
                Coffee Shop POS
              </p>
            </div>
          </div>

          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              aria-label="Close navigation menu"
              className="lg:hidden w-8 h-8 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div className="space-y-1.5">
          <p className="px-3 label-sm uppercase tracking-wider text-on-surface-variant/80">
            Workspace
          </p>
          <nav className="space-y-1" aria-label="Main navigation">
            {navItems.map((item) => {
              if (item.adminOnly && !isAdmin) return null;
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl label-md font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-primary text-on-primary shadow-[0_2px_8px_-2px_rgba(44,30,24,0.28)]'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4.5 h-4.5 shrink-0 ${
                          isActive ? 'text-accent' : 'text-on-surface-variant'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}

            <a
              href="/customer-display"
              target="_blank"
              rel="noopener noreferrer"
              onClick={onNavigate}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl label-md font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-all duration-150"
            >
              <span className="flex items-center gap-3 min-w-0">
                <Monitor className="w-4.5 h-4.5 shrink-0 text-on-surface-variant" />
                <span className="truncate">Customer Display</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-60" />
            </a>
          </nav>
        </div>
      </div>

      {/* Bottom User Profile & Logout */}
      <div className="pt-4 border-t border-outline-variant space-y-2.5">
        <div className="rounded-xl bg-surface-container-low p-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center label-md font-semibold shrink-0">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="title-sm text-on-surface truncate leading-tight">
              {user?.name || 'Staff Member'}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full label-sm capitalize font-medium ${
                  isAdmin
                    ? 'bg-accent-soft text-secondary'
                    : 'bg-secondary-container text-on-secondary-container'
                }`}
              >
                {user?.role || 'staff'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-on-surface-variant hover:text-error hover:bg-error-container/60 label-md font-medium transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 bg-surface-container-lowest border-r border-outline-variant p-4">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-primary/40 backdrop-blur-[2px]"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] bg-surface-container-lowest border-r border-outline-variant p-4 z-10 shadow-2xl">
            {renderSidebarContent(() => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-surface-container-lowest/90 backdrop-blur-md border-b border-outline-variant px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-9 h-9 rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-surface-container-low cursor-pointer shrink-0"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>

            <div className="min-w-0">
              <h1 className="title-md sm:headline-md text-on-surface truncate leading-tight">
                {title || 'Roast & Till'}
              </h1>
              {subtitle && (
                <p className="label-sm text-on-surface-variant truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerActions}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/60">
              <span className="w-1.5 h-1.5 rounded-full bg-success" />
              <span className="mono-sm text-[11px] text-on-surface-variant">
                1 USD = {EXCHANGE_RATE_KHR.toLocaleString('en-US')} ៛
              </span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
