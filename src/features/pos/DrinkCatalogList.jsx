import { Coffee, Plus, SlidersHorizontal } from 'lucide-react';
import { CurrencyDisplay } from '../../components/pos/CurrencyDisplay';
import { ProductImage } from '../../components/ui/ProductImage';

export function DrinkCatalogList({
  activeCategoryName,
  products,
  isLoading,
  cartQtyByProductId,
  getRemainingStock,
  onQuickAdd,
  onOpenCustomize,
  onResetFilters,
}) {
  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="headline-md text-on-surface">{activeCategoryName}</h2>
          <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline-variant/60 mono-sm text-on-surface-variant">
            {products.length}
          </span>
        </div>

        <span className="hidden sm:inline label-sm text-on-surface-variant">
          Tap <span className="font-semibold text-on-surface">+ M / + L</span> for
          quick add or <span className="font-semibold text-on-surface">Customize</span>
        </span>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="saas-card p-3.5 space-y-3">
              <div className="h-28 rounded-xl bg-surface-container-low animate-pulse" />
              <div className="space-y-2">
                <div className="h-4 w-3/4 rounded-full bg-surface-container-high animate-pulse" />
                <div className="h-3 w-1/2 rounded-full bg-surface-container-low animate-pulse" />
              </div>
              <div className="flex gap-1.5 pt-1">
                <div className="h-8 flex-1 rounded-lg bg-surface-container-low animate-pulse" />
                <div className="h-8 flex-1 rounded-lg bg-surface-container-low animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="saas-card p-12 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-surface-container-low text-on-surface-variant flex items-center justify-center">
            <Coffee className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="title-md text-on-surface">No drinks found</p>
            <p className="body-sm text-on-surface-variant">
              No items match your current search or category filters.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            className="h-9 px-4 rounded-xl border border-outline-variant text-on-surface label-md hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {products.map((product) => {
            const remaining = getRemainingStock(product);
            const inCartQty = cartQtyByProductId.get(product.id) || 0;
            const isOut = Number(product.stock_qty) <= 0;
            const isLow =
              !isOut &&
              Number(product.stock_qty) <= Number(product.low_stock_limit ?? 0);

            return (
              <article
                key={product.id}
                className={`saas-card p-3 flex flex-col justify-between gap-3 transition-all duration-150 hover:border-accent/50 hover:shadow-[0_8px_24px_-6px_rgba(44,30,24,0.12)] ${
                  isOut ? 'opacity-65' : ''
                }`}
              >
                {/* Image & Badges */}
                <div className="space-y-2.5">
                  <div className="relative h-28 sm:h-32 rounded-xl overflow-hidden bg-surface-container-low flex items-center justify-center group">
                    <ProductImage
                      src={product.image_url}
                      alt={product.name}
                      fallbackLabel={product.sku}
                      className="w-full h-full"
                      imgClassName="transition-transform duration-200 group-hover:scale-105"
                      iconClassName="w-6 h-6"
                    />

                    {/* Top-Left: Stock Badge */}
                    <div className="absolute top-2 left-2">
                      {isOut ? (
                        <span className="px-2 py-0.5 rounded-md bg-error text-on-error label-sm font-semibold shadow-xs">
                          Sold Out
                        </span>
                      ) : isLow ? (
                        <span className="px-2 py-0.5 rounded-md bg-warning-container text-warning border border-warning/20 label-sm font-semibold shadow-xs">
                          {product.stock_qty} left
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-surface-container-lowest/90 backdrop-blur-xs text-on-surface-variant label-sm shadow-xs">
                          {product.stock_qty} in stock
                        </span>
                      )}
                    </div>

                    {/* Top-Right: In-Cart Badge */}
                    {inCartQty > 0 && (
                      <span className="absolute top-2 right-2 min-w-6 h-6 px-1.5 rounded-full bg-accent text-on-primary mono-sm text-[11px] font-bold flex items-center justify-center shadow-sm">
                        {inCartQty}
                      </span>
                    )}
                  </div>

                  {/* Product Title & Price */}
                  <div className="space-y-1 px-0.5">
                    <p className="label-sm text-on-surface-variant truncate">
                      {product.category?.name ?? product.sku}
                    </p>
                    <h3 className="title-sm text-on-surface truncate leading-snug">
                      {product.name}
                    </h3>
                    <CurrencyDisplay usd={product.price} size="sm" />
                  </div>
                </div>

                {/* Quick Add & Customize Actions */}
                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => onQuickAdd(product, 'M')}
                    title="Quick add Medium"
                    className="flex-1 h-8.5 rounded-lg bg-surface-container-low text-on-surface label-sm font-semibold hover:bg-accent-soft hover:text-secondary disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>M</span>
                  </button>
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => onQuickAdd(product, 'L')}
                    title="Quick add Large"
                    className="flex-1 h-8.5 rounded-lg bg-surface-container-low text-on-surface label-sm font-semibold hover:bg-accent-soft hover:text-secondary disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>L</span>
                  </button>
                  <button
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => onOpenCustomize(product)}
                    title="Customize Size, Sugar, Ice & Note"
                    aria-label={`Customize ${product.name}`}
                    className="w-8.5 h-8.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container disabled:opacity-40 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
