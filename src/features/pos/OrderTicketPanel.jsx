import {
  Minus,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { DISCOUNT_PRESETS } from '../../store/usePosCart';
import { formatKhr, formatUsd, roundUsd } from '../../utils/currency';

export function OrderTicketPanel({
  cartItems,
  itemCount,
  displaySyncState,
  discountMode,
  onDiscountModeChange,
  customDiscountInput,
  onCustomDiscountChange,
  subtotal,
  discountAmount,
  totalAmount,
  totalKhr,
  onClearCart,
  onEditItem,
  onStepItemQty,
  onRemoveItem,
  onOpenCheckout,
}) {
  const activeDiscountPreset = DISCOUNT_PRESETS.find(
    (p) => p.key === discountMode
  );

  return (
    <aside className="saas-card p-4 sm:p-5 flex flex-col justify-between gap-4 lg:sticky lg:top-20 lg:h-[calc(100vh-104px)]">
      {/* Header + Discount Bar + Scrollable Items */}
      <div className="flex flex-col min-h-0 flex-1 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="headline-md text-on-surface">Current Order</h2>
              <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant/60 mono-sm text-on-surface">
                {itemCount}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full label-sm ${
                  displaySyncState === 'synced'
                    ? 'bg-success-container text-success'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
                title="Live sync status with Customer Display"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    displaySyncState === 'synced'
                      ? 'bg-success animate-pulse'
                      : 'bg-outline'
                  }`}
                />
                {displaySyncState === 'synced'
                  ? 'Display Live'
                  : displaySyncState === 'syncing'
                    ? 'Syncing...'
                    : 'Display Ready'}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={cartItems.length === 0}
            onClick={onClearCart}
            className="h-8 px-3 rounded-lg bg-surface-container-low text-on-surface-variant hover:text-error hover:bg-error-container/70 label-sm disabled:opacity-40 transition-colors cursor-pointer"
          >
            Clear
          </button>
        </div>

        {/* Discount Bar */}
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/60 p-2 space-y-2">
          <div className="grid grid-cols-5 gap-1">
            {DISCOUNT_PRESETS.map((preset) => {
              const active = discountMode === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => onDiscountModeChange(preset.key)}
                  className={`py-1.5 px-1 rounded-lg label-sm font-medium transition-all duration-100 cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {discountMode === 'custom' && (
            <div className="flex items-center gap-2 pt-0.5">
              <label
                htmlFor="custom-discount-usd"
                className="label-sm text-on-surface-variant shrink-0"
              >
                Discount ($)
              </label>
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 mono-sm text-on-surface-variant">
                  $
                </span>
                <input
                  id="custom-discount-usd"
                  type="number"
                  min="0"
                  max={subtotal}
                  step="0.25"
                  value={customDiscountInput}
                  onChange={(e) => onCustomDiscountChange(e.target.value)}
                  placeholder="0.00"
                  className="w-full h-8 pl-6 pr-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 min-h-[160px] overflow-y-auto space-y-2 pr-0.5">
          {cartItems.length === 0 ? (
            <div className="h-full min-h-[180px] rounded-xl border border-dashed border-outline-variant flex flex-col items-center justify-center text-center p-5 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-surface-container-low text-on-surface-variant flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <p className="title-sm text-on-surface">Order cart is empty</p>
              <p className="body-sm text-on-surface-variant max-w-[220px]">
                Select <span className="font-semibold text-on-surface">+ M</span>,{' '}
                <span className="font-semibold text-on-surface">+ L</span>, or{' '}
                customize a drink from the menu.
              </p>
            </div>
          ) : (
            cartItems.map((item) => {
              const lineTotal = roundUsd(item.unitPrice * item.quantity);
              return (
                <div
                  key={item.lineKey}
                  className="rounded-xl bg-surface-container-low/75 border border-outline-variant/50 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="title-sm text-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="label-sm text-on-surface-variant line-clamp-2 mt-0.5">
                        {item.optionsNote}
                      </p>
                    </div>

                    <span className="mono-sm font-semibold text-on-surface shrink-0">
                      {formatUsd(lineTotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        title="Edit customization"
                        className="h-7 px-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-on-surface label-sm inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.lineKey, item.quantity)}
                        title={`Remove ${item.name}`}
                        aria-label={`Remove ${item.name}`}
                        className="w-7 h-7 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/70 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => onStepItemQty(item.lineKey, -1)}
                        aria-label={`Decrease ${item.name} quantity`}
                        className="w-6 h-6 rounded-md text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="mono-sm text-on-surface min-w-5 text-center font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onStepItemQty(item.lineKey, 1)}
                        aria-label={`Increase ${item.name} quantity`}
                        className="w-6 h-6 rounded-md bg-accent text-on-primary hover:bg-accent-hover flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Receipt Summary & Checkout Button */}
      <div className="pt-3 border-t border-dashed border-outline-variant space-y-3 shrink-0">
        <div className="space-y-1">
          <div className="flex items-center justify-between body-sm text-on-surface-variant">
            <span>Subtotal</span>
            <span className="mono-sm text-on-surface">
              {formatUsd(subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between body-sm text-on-surface-variant">
            <span>
              Discount
              {discountMode !== 'none' &&
              discountMode !== 'custom' &&
              activeDiscountPreset
                ? ` (${activeDiscountPreset.label})`
                : ''}
            </span>
            <span
              className={`mono-sm ${
                discountAmount > 0 ? 'text-error' : 'text-on-surface-variant'
              }`}
            >
              {discountAmount > 0 ? `−${formatUsd(discountAmount)}` : '$0.00'}
            </span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-outline-variant flex items-baseline justify-between gap-2">
          <span className="title-md text-on-surface">Total</span>
          <div className="text-right">
            <p className="headline-lg mono-sm text-on-surface">
              {formatUsd(totalAmount)}
            </p>
            <p className="mono-sm text-secondary">{formatKhr(totalKhr)}</p>
          </div>
        </div>

        <button
          type="button"
          disabled={cartItems.length === 0}
          onClick={onOpenCheckout}
          className="w-full h-11 rounded-xl bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-45 disabled:cursor-not-allowed transition-all duration-150 active:scale-[0.99] cursor-pointer"
        >
          {cartItems.length > 0
            ? `Checkout • ${formatUsd(totalAmount)}`
            : 'Checkout (Cash / KHQR)'}
        </button>
      </div>
    </aside>
  );
}
