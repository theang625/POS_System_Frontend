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
  onOpenCheckout,
}) {
  const activeDiscountPreset = DISCOUNT_PRESETS.find(
    (p) => p.key === discountMode
  );

  return (
    <aside className="rounded-3xl bg-surface-container-lowest p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex flex-col justify-between gap-4 lg:sticky lg:top-20 lg:min-h-[calc(100vh-112px)] lg:max-h-[calc(100vh-112px)]">
      {/* Header + Discount Bar + Scrollable Items */}
      <div className="flex flex-col min-h-0 flex-1 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="label-sm text-on-surface-variant">
                Active Register
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full label-sm ${
                  displaySyncState === 'synced'
                    ? 'bg-accent-soft text-secondary'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
                title="Live sync status with PUT /display"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    displaySyncState === 'synced' ? 'bg-accent' : 'bg-outline'
                  }`}
                />
                {displaySyncState === 'synced'
                  ? 'Display Live'
                  : displaySyncState === 'syncing'
                    ? 'Syncing...'
                    : 'Display Ready'}
              </span>
            </div>
            <h2 className="headline-md text-on-surface mt-0.5">
              Order Ticket{' '}
              <span className="mono-sm text-on-surface-variant font-normal">
                ({itemCount})
              </span>
            </h2>
          </div>

          <button
            type="button"
            disabled={cartItems.length === 0}
            onClick={onClearCart}
            className="px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface-variant hover:text-error hover:bg-error-container/60 label-sm disabled:opacity-40 transition-colors cursor-pointer"
          >
            Clear All
          </button>
        </div>

        {/* Discount Bar */}
        <div className="rounded-2xl bg-surface-container-low p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-1">
            {DISCOUNT_PRESETS.map((preset) => {
              const active = discountMode === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => onDiscountModeChange(preset.key)}
                  className={`flex-1 py-1.5 px-1.5 rounded-full label-sm transition-all duration-100 cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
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
                Discount (USD)
              </label>
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 mono-sm text-on-surface-variant">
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
                  className="w-full h-8 pl-6 pr-3 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 min-h-[160px] overflow-y-auto space-y-2.5 pr-0.5">
          {cartItems.length === 0 ? (
            <div className="h-full min-h-[180px] rounded-2xl border border-dashed border-outline-variant flex flex-col items-center justify-center text-center p-5 space-y-1.5">
              <p className="title-sm text-on-surface">Ticket is empty</p>
              <p className="body-sm text-on-surface-variant">
                Tap <span className="font-semibold">+ M</span>,{' '}
                <span className="font-semibold">+ L</span>, or{' '}
                <span className="font-semibold">Options</span> to add drinks.
              </p>
            </div>
          ) : (
            cartItems.map((item) => {
              const lineTotal = roundUsd(item.unitPrice * item.quantity);
              return (
                <div
                  key={item.lineKey}
                  className="rounded-2xl bg-surface-container-low/80 px-3.5 py-3 flex items-start justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onEditItem(item)}
                      className="text-left group cursor-pointer max-w-full"
                      title="Tap to edit Size, Sugar, or Ice"
                    >
                      <p className="title-sm text-on-surface truncate group-hover:text-secondary transition-colors">
                        {item.name}
                      </p>
                      <p className="label-sm text-on-surface-variant line-clamp-2 mt-0.5">
                        {item.optionsNote}
                      </p>
                    </button>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="mono-sm font-semibold text-on-surface">
                      {formatUsd(lineTotal)}
                    </span>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest border border-outline-variant/80 px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => onStepItemQty(item.lineKey, -1)}
                        aria-label={`Decrease ${item.name} quantity`}
                        className="w-6 h-6 rounded-full text-on-surface hover:bg-surface-container-low flex items-center justify-center label-md cursor-pointer"
                      >
                        −
                      </button>
                      <span className="mono-sm text-on-surface min-w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onStepItemQty(item.lineKey, 1)}
                        aria-label={`Increase ${item.name} quantity`}
                        className="w-6 h-6 rounded-full bg-accent text-on-primary hover:opacity-90 flex items-center justify-center label-md cursor-pointer"
                      >
                        +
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
        <div className="space-y-1.5">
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
          className="w-full h-12 rounded-full bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-45 disabled:cursor-not-allowed transition-all duration-100 ease-out active:scale-[0.99] cursor-pointer"
        >
          Checkout (Cash / KHQR)
        </button>
      </div>
    </aside>
  );
}
