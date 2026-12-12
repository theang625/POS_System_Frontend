import { Link } from 'react-router-dom';
import { StaffShell } from '../../components/ui/StaffShell';
import { useAuth } from '../auth/useAuth';

export function PosPage() {
  const { user, isAdmin } = useAuth();

  return (
    <StaffShell
      title="Cashier POS Terminal"
      subtitle="3-Zone Roast & Till Workspace • 1 USD = 4,100 KHR"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[72px_1fr_340px] gap-5 min-h-[calc(100vh-128px)]">
        {/* Zone 1: Left Category Rail */}
        <aside className="rounded-3xl bg-primary text-on-primary p-3 flex lg:flex-col items-center gap-3 overflow-x-auto">
          {['Coffee', 'Tea', 'Smoothies', 'Pastry'].map((category, idx) => (
            <button
              key={category}
              type="button"
              className={`w-12 h-12 rounded-2xl label-sm flex items-center justify-center shrink-0 transition-all duration-100 cursor-pointer ${
                idx === 0
                  ? 'bg-accent text-on-primary font-semibold'
                  : 'bg-white/10 text-on-primary-container hover:bg-white/15'
              }`}
              title={category}
            >
              {category.slice(0, 3)}
            </button>
          ))}
        </aside>

        {/* Zone 2: Center Catalog Workspace */}
        <section className="rounded-3xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="headline-md text-on-surface">
                  Welcome, {user?.name}
                </h2>
                <p className="body-sm text-on-surface-variant">
                  Authenticated via <span className="mono-sm">GET /auth/me</span>{' '}
                  as <span className="font-semibold capitalize">{user?.role}</span>
                </p>
              </div>
              <Link
                to="/customer-display"
                target="_blank"
                className="px-4 py-2 rounded-full bg-accent-soft text-secondary label-md hover:bg-accent/20 transition-colors"
              >
                Open Customer Display ↗
              </Link>
            </div>

            <div className="rounded-2xl bg-surface-container-low p-5 space-y-2">
              <p className="title-sm text-on-surface">
                POS Catalog &amp; Drink Grid Ready
              </p>
              <p className="body-sm text-on-surface-variant">
                Staff session and role protection are active. Cashiers can operate{' '}
                <span className="mono-sm">/pos</span>, while{' '}
                <span className="mono-sm">/admin/products</span> and{' '}
                <span className="mono-sm">/admin/reports</span> are restricted to Admin accounts.
              </p>
              {!isAdmin && (
                <p className="label-sm text-secondary pt-1">
                  Note: You are signed in as Cashier — Admin tabs are hidden and protected by{' '}
                  <span className="mono-sm">ProtectedRoute</span>.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {[
              { name: 'Iced Latte', price: '$3.25', khr: '13,325 ៛' },
              { name: 'Iced Americano', price: '$2.50', khr: '10,250 ៛' },
              { name: 'Hot Cappuccino', price: '$3.00', khr: '12,300 ៛' },
            ].map((drink) => (
              <div
                key={drink.name}
                className="rounded-2xl bg-surface-container-low p-4 flex items-center justify-between"
              >
                <div>
                  <p className="title-sm text-on-surface">{drink.name}</p>
                  <p className="mono-sm text-on-surface-variant">
                    {drink.price} • {drink.khr}
                  </p>
                </div>
                <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center label-lg">
                  +
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Zone 3: Right Order Ticket */}
        <aside className="rounded-3xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="headline-md text-on-surface">Order Ticket</h3>
              <span className="mono-sm px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant">
                Draft
              </span>
            </div>
            <p className="body-sm text-on-surface-variant">
              Select drinks from the catalog to build an order.
            </p>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl bg-surface-container-low p-4 space-y-2">
              <div className="flex items-center justify-between body-sm text-on-surface-variant">
                <span>Subtotal (USD)</span>
                <span className="mono-sm text-on-surface">$0.00</span>
              </div>
              <div className="pt-2 border-t border-dashed border-outline-variant flex items-center justify-between">
                <span className="title-sm text-on-surface">Total (KHR)</span>
                <span className="mono-sm text-on-surface">0 ៛</span>
              </div>
            </div>

            <button
              type="button"
              disabled
              className="w-full h-12 rounded-full bg-primary text-on-primary label-lg opacity-50 cursor-not-allowed"
            >
              Checkout (Cash / KHQR)
            </button>
          </div>
        </aside>
      </div>
    </StaffShell>
  );
}
