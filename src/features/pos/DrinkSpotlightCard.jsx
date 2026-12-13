import { Link } from 'react-router-dom';
import { CurrencyDisplay } from '../../components/pos/CurrencyDisplay';
import { formatUsd } from '../../utils/currency';

export function DrinkSpotlightCard({
  searchQuery,
  onSearchChange,
  inStockOnly,
  onToggleInStockOnly,
  isLoading,
  spotlightProduct,
  spotlightRemaining,
  spotlightInCart,
  onOpenCustomize,
  onQuickAdd,
}) {
  return (
    <div className="rounded-3xl bg-surface-container-lowest p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-5">
      {/* Search & Utility Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <svg
            className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search coffee, tea, SKU..."
            className="w-full h-10 pl-10 pr-4 rounded-2xl bg-surface-container-low border border-transparent text-on-surface body-md placeholder:text-on-surface-variant/70 focus:outline-none focus:bg-surface-container-lowest focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all duration-100"
          />
        </div>

        <button
          type="button"
          onClick={onToggleInStockOnly}
          className={`h-10 px-3.5 rounded-full label-sm transition-colors cursor-pointer ${
            inStockOnly
              ? 'bg-accent text-on-primary'
              : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {inStockOnly ? 'In Stock Only ✓' : 'In Stock Only'}
        </button>

        <Link
          to="/customer-display"
          target="_blank"
          className="h-10 px-4 rounded-full bg-accent-soft text-secondary label-sm inline-flex items-center gap-1.5 hover:bg-accent/20 transition-colors shrink-0"
        >
          <span>Customer Display</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </div>

      {/* Spotlight Preview */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-5 items-center">
          <div className="h-44 rounded-2xl bg-surface-container-low animate-pulse" />
          <div className="space-y-3">
            <div className="flex justify-between">
              <div className="h-5 w-24 rounded-full bg-surface-container-low animate-pulse" />
              <div className="h-5 w-16 rounded-full bg-surface-container-low animate-pulse" />
            </div>
            <div className="h-7 w-48 rounded-xl bg-surface-container-high animate-pulse" />
            <div className="h-4 w-full rounded-full bg-surface-container-low animate-pulse" />
            <div className="h-4 w-3/4 rounded-full bg-surface-container-low animate-pulse" />
            <div className="flex gap-2.5 pt-1">
              <div className="h-10 w-32 rounded-full bg-surface-container-low animate-pulse" />
              <div className="h-10 w-32 rounded-full bg-surface-container-low animate-pulse" />
            </div>
          </div>
        </div>
      ) : spotlightProduct ? (
        <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-5 items-center">
          <div className="relative h-44 sm:h-48 rounded-2xl overflow-hidden bg-surface-container-low flex items-center justify-center">
            {spotlightProduct.image_url ? (
              <img
                src={spotlightProduct.image_url}
                alt={spotlightProduct.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-accent-soft via-surface-variant to-surface-container-low flex flex-col items-center justify-center gap-1 text-secondary">
                <span className="headline-lg text-3xl">
                  {spotlightProduct.name?.slice(0, 2).toUpperCase()}
                </span>
                <span className="mono-sm text-[11px] opacity-80">
                  {spotlightProduct.sku}
                </span>
              </div>
            )}

            {spotlightInCart > 0 && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-primary text-on-primary mono-sm shadow-sm">
                {spotlightInCart} in ticket
              </span>
            )}
          </div>

          <div className="space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm truncate">
                  {spotlightProduct.category?.name ?? 'Signature Drink'}
                </span>
                <span className="mono-sm text-[11px] text-on-surface-variant">
                  {spotlightProduct.sku}
                </span>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full label-sm shrink-0 ${
                  spotlightProduct.stock_qty <= 0
                    ? 'bg-error-container text-error'
                    : spotlightProduct.stock_qty <=
                        spotlightProduct.low_stock_limit
                      ? 'bg-error-container/70 text-error'
                      : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                {spotlightProduct.stock_qty <= 0
                  ? 'Out of Stock'
                  : `${spotlightProduct.stock_qty} left`}
              </span>
            </div>

            <div>
              <h2 className="headline-lg text-on-surface truncate">
                {spotlightProduct.name}
              </h2>
              <CurrencyDisplay
                usd={spotlightProduct.price}
                size="lg"
                className="mt-1"
              />
            </div>

            <p className="body-sm text-on-surface-variant">
              Quick add uses Medium • 100% Sugar • Normal Ice, or tap{' '}
              <span className="font-semibold text-on-surface">Customize</span>{' '}
              to adjust cup size, sugar, ice, and milk notes.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={spotlightRemaining <= 0}
                onClick={() => onOpenCustomize(spotlightProduct)}
                className="h-10 px-5 rounded-full bg-accent text-on-primary label-md font-semibold hover:opacity-90 disabled:opacity-40 transition-all duration-100 ease-out active:scale-[0.98] cursor-pointer"
              >
                Customize (S/M/L)
              </button>
              <button
                type="button"
                disabled={spotlightRemaining <= 0}
                onClick={() => onQuickAdd(spotlightProduct, 'M')}
                className="h-10 px-5 rounded-full bg-primary text-on-primary label-md font-semibold hover:bg-primary-container disabled:opacity-40 transition-all duration-100 ease-out active:scale-[0.98] cursor-pointer"
              >
                + Quick Add ({formatUsd(spotlightProduct.price)})
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-surface-container-low p-6 text-center space-y-2">
          <p className="title-md text-on-surface">No matching drinks</p>
          <p className="body-sm text-on-surface-variant">
            Try another search keyword or switch category from the left rail.
          </p>
        </div>
      )}
    </div>
  );
}
