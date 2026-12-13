import { CurrencyDisplay } from '../../components/pos/CurrencyDisplay';

export function DrinkCatalogList({
  activeCategoryName,
  products,
  isLoading,
  spotlightProductId,
  cartQtyByProductId,
  getRemainingStock,
  onSelectSpotlight,
  onQuickAdd,
  onOpenCustomize,
  onResetFilters,
}) {
  return (
    <div className="rounded-3xl bg-surface-container-lowest shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-outline-variant/60 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h3 className="headline-md text-on-surface">{activeCategoryName}</h3>
          <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low mono-sm text-on-surface-variant">
            {products.length}
          </span>
        </div>

        <span className="label-sm text-on-surface-variant">
          Tap <span className="font-semibold text-on-surface">M / L</span> for
          instant add or{' '}
          <span className="font-semibold text-on-surface">Options</span>
        </span>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="divide-y divide-outline-variant/50">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="px-5 py-3.5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 flex-1">
                <div className="w-12 h-12 rounded-2xl bg-surface-container-low animate-pulse shrink-0" />
                <div className="space-y-2 flex-1 max-w-xs">
                  <div className="h-4 w-36 rounded-full bg-surface-container-high animate-pulse" />
                  <div className="h-3 w-48 rounded-full bg-surface-container-low animate-pulse" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-8 w-11 rounded-full bg-surface-container-low animate-pulse" />
                <div className="h-8 w-11 rounded-full bg-surface-container-low animate-pulse" />
                <div className="h-8 w-16 rounded-full bg-surface-container-low animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <p className="body-md text-on-surface-variant">
            No drinks found for the current filters.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 rounded-full border border-outline-variant text-on-surface label-md hover:bg-surface-container-low cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-outline-variant/50">
          {products.map((product) => {
            const isSpotlit = spotlightProductId === product.id;
            const remaining = getRemainingStock(product);
            const inCartQty = cartQtyByProductId.get(product.id) || 0;
            const isOut = Number(product.stock_qty) <= 0;
            const isLow =
              !isOut &&
              Number(product.stock_qty) <=
                Number(product.low_stock_limit ?? 0);

            return (
              <div
                key={product.id}
                className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-100 ${
                  isSpotlit
                    ? 'bg-accent-soft/35'
                    : 'hover:bg-surface-container-low/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSpotlight(product.id)}
                  className="flex items-center gap-3.5 text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-surface-container-low shrink-0 flex items-center justify-center">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="title-sm text-secondary">
                        {product.name?.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    {inCartQty > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-accent text-on-primary mono-sm text-[10px] flex items-center justify-center font-bold">
                        {inCartQty}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="title-sm text-on-surface truncate">
                        {product.name}
                      </p>
                      {isOut && (
                        <span className="px-2 py-0.5 rounded-full bg-error-container text-error label-sm shrink-0">
                          Sold Out
                        </span>
                      )}
                      {isLow && (
                        <span className="px-2 py-0.5 rounded-full bg-error-container/70 text-error label-sm shrink-0">
                          {product.stock_qty} left
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <CurrencyDisplay usd={product.price} size="sm" />
                      <span className="text-outline-variant">•</span>
                      <span className="label-sm text-on-surface-variant truncate">
                        {product.category?.name ?? product.sku}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => onQuickAdd(product, 'M')}
                    title="Quick add Medium"
                    className="h-9 px-3.5 rounded-full bg-surface-container-low text-on-surface label-sm font-semibold hover:bg-accent-soft hover:text-secondary disabled:opacity-40 transition-colors duration-100 cursor-pointer"
                  >
                    + M
                  </button>
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => onQuickAdd(product, 'L')}
                    title="Quick add Large"
                    className="h-9 px-3.5 rounded-full bg-surface-container-low text-on-surface label-sm font-semibold hover:bg-accent-soft hover:text-secondary disabled:opacity-40 transition-colors duration-100 cursor-pointer"
                  >
                    + L
                  </button>
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => onOpenCustomize(product)}
                    className="h-9 px-3.5 rounded-full bg-primary text-on-primary label-sm font-semibold hover:bg-primary-container disabled:opacity-40 transition-colors duration-100 cursor-pointer"
                  >
                    Options
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
