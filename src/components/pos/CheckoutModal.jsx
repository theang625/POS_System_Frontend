import { useState } from 'react';
import { ordersApi } from '../../lib/api';
import {
  calculateCashChange,
  formatKhr,
  formatUsd,
  roundUsd,
  usdToKhr,
} from '../../utils/currency';
import { NumPad } from './NumPad';

function KhqrGraphic({ amountUsd, amountKhr }) {
  return (
    <div className="rounded-3xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-sm max-w-[260px] mx-auto">
      {/* KHQR Header */}
      <div className="bg-[#E1232E] text-white px-4 py-2.5 flex items-center justify-between">
        <span className="font-heading font-bold tracking-wider text-sm">
          KHQR
        </span>
        <span className="text-[11px] font-medium opacity-90">
          Bakong • Instant
        </span>
      </div>

      {/* Merchant & Amount */}
      <div className="px-4 pt-3 pb-2 border-b border-dashed border-outline-variant text-left">
        <p className="label-sm text-on-surface-variant">Roast &amp; Till Coffee</p>
        <div className="flex items-baseline justify-between gap-2 mt-0.5">
          <span className="headline-md mono-sm text-on-surface">
            {formatUsd(amountUsd)}
          </span>
          <span className="mono-sm text-secondary">{formatKhr(amountKhr)}</span>
        </div>
      </div>

      {/* Stylized Static KHQR Pattern */}
      <div className="p-4 flex flex-col items-center gap-2">
        <div className="w-40 h-40 rounded-2xl bg-white p-2.5 border border-outline-variant flex items-center justify-center relative">
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full text-primary"
            aria-label="Roast & Till KHQR Code"
          >
            {/* Corner Finder Squares */}
            <rect x="4" y="4" width="24" height="24" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
            <rect x="11" y="11" width="10" height="10" rx="1.5" fill="currentColor" />

            <rect x="72" y="4" width="24" height="24" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
            <rect x="79" y="11" width="10" height="10" rx="1.5" fill="currentColor" />

            <rect x="4" y="72" width="24" height="24" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
            <rect x="11" y="79" width="10" height="10" rx="1.5" fill="currentColor" />

            {/* QR Matrix Modules */}
            <rect x="36" y="6" width="6" height="6" fill="currentColor" />
            <rect x="48" y="6" width="6" height="6" fill="currentColor" />
            <rect x="60" y="6" width="6" height="6" fill="currentColor" />
            <rect x="36" y="18" width="12" height="6" fill="currentColor" />
            <rect x="54" y="18" width="6" height="12" fill="currentColor" />
            <rect x="6" y="36" width="6" height="12" fill="currentColor" />
            <rect x="18" y="36" width="12" height="6" fill="currentColor" />
            <rect x="18" y="48" width="6" height="12" fill="currentColor" />
            <rect x="6" y="54" width="6" height="12" fill="currentColor" />
            <rect x="72" y="36" width="12" height="6" fill="currentColor" />
            <rect x="88" y="36" width="6" height="18" fill="currentColor" />
            <rect x="72" y="48" width="10" height="6" fill="currentColor" />
            <rect x="36" y="72" width="6" height="12" fill="currentColor" />
            <rect x="48" y="72" width="12" height="6" fill="currentColor" />
            <rect x="66" y="72" width="6" height="6" fill="currentColor" />
            <rect x="78" y="72" width="16" height="6" fill="currentColor" />
            <rect x="48" y="84" width="6" height="10" fill="currentColor" />
            <rect x="60" y="84" width="12" height="10" fill="currentColor" />
            <rect x="78" y="84" width="6" height="10" fill="currentColor" />
            <rect x="88" y="84" width="6" height="10" fill="currentColor" />

            {/* Center Emblem */}
            <circle cx="50" cy="50" r="12" fill="#E1232E" />
            <text
              x="50"
              y="54"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              $
            </text>
          </svg>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-soft text-secondary label-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          Live on Customer Display
        </span>
      </div>
    </div>
  );
}

export function CheckoutModal({
  items,
  subtotal,
  discountAmount,
  totalAmount,
  totalKhr,
  paymentMethod,
  onPaymentMethodChange,
  onClose,
  onOrderComplete,
}) {
  const [cashInput, setCashInput] = useState(totalAmount.toFixed(2));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const parsedTendered = Number(cashInput);
  const isCashValid =
    Number.isFinite(parsedTendered) &&
    roundUsd(parsedTendered) >= roundUsd(totalAmount);
  const changeDueUsd = isCashValid
    ? calculateCashChange(parsedTendered, totalAmount)
    : 0;
  const remainingDueUsd = !isCashValid
    ? Math.max(0, roundUsd(totalAmount - (Number.isFinite(parsedTendered) ? parsedTendered : 0)))
    : 0;

  async function handleCompleteOrder() {
    setErrorMessage('');

    if (paymentMethod === 'cash' && !isCashValid) {
      setErrorMessage(
        `Cash tendered must be at least ${formatUsd(totalAmount)}.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        payment_method: paymentMethod,
        discount_amount: roundUsd(discountAmount),
        items: items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
          options_note: item.optionsNote || null,
        })),
      };

      if (paymentMethod === 'cash') {
        payload.cash_tendered = roundUsd(parsedTendered);
      }

      const response = await ordersApi.create(payload);
      const createdOrder = response?.data ?? response;
      onOrderComplete(createdOrder);
    } catch (err) {
      if (err?.status === 422 && err?.data?.errors) {
        const firstField = Object.values(err.data.errors)[0];
        setErrorMessage(
          Array.isArray(firstField) ? firstField[0] : err.message
        );
      } else {
        setErrorMessage(
          err?.message || 'Failed to submit order. Please verify stock and try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.16)] space-y-5 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft text-secondary label-sm mb-1">
              POST /orders • PUT /display
            </span>
            <h2 id="checkout-modal-title" className="headline-md text-on-surface">
              Checkout Order
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close checkout"
            className="w-9 h-9 rounded-full border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {/* Amount Due Well */}
        <div className="rounded-2xl bg-surface-container-low p-4 space-y-1.5">
          <div className="flex items-center justify-between body-sm text-on-surface-variant">
            <span>
              Subtotal ({items.reduce((sum, i) => sum + i.quantity, 0)} items)
            </span>
            <span className="mono-sm text-on-surface">{formatUsd(subtotal)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex items-center justify-between body-sm text-on-surface-variant">
              <span>Discount</span>
              <span className="mono-sm text-error">
                −{formatUsd(discountAmount)}
              </span>
            </div>
          )}
          <div className="pt-2 border-t border-dashed border-outline-variant flex items-baseline justify-between">
            <span className="title-sm text-on-surface">Amount Due</span>
            <div className="text-right">
              <span className="headline-lg mono-sm text-on-surface">
                {formatUsd(totalAmount)}
              </span>
              <span className="block mono-sm text-secondary">
                {formatKhr(totalKhr)}
              </span>
            </div>
          </div>
        </div>

        {/* Payment Method Tabs */}
        <div
          className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-surface-container-low"
          role="tablist"
          aria-label="Payment method"
        >
          {[
            { key: 'cash', label: 'Cash Register' },
            { key: 'khqr', label: 'KHQR Scan' },
          ].map((tab) => {
            const active = paymentMethod === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={isSubmitting}
                onClick={() => {
                  setErrorMessage('');
                  onPaymentMethodChange(tab.key);
                }}
                className={`h-10 rounded-full label-md transition-all duration-100 ease-out cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-error-container px-4 py-3 text-error body-sm font-medium"
          >
            {errorMessage}
          </div>
        )}

        {/* Cash Panel */}
        {paymentMethod === 'cash' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="cash-tendered-input"
                  className="block label-sm text-on-surface-variant"
                >
                  Cash Tendered (USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 mono-sm text-on-surface-variant">
                    $
                  </span>
                  <input
                    id="cash-tendered-input"
                    type="text"
                    inputMode="decimal"
                    value={cashInput}
                    onChange={(e) => {
                      const next = e.target.value.replace(/[^0-9.]/g, '');
                      if ((next.match(/\./g) || []).length <= 1) {
                        setCashInput(next);
                      }
                    }}
                    placeholder="0.00"
                    className="w-full h-11 pl-7 pr-3 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface headline-md mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>

              <div
                className={`rounded-2xl px-3.5 py-2 flex flex-col justify-center ${
                  isCashValid
                    ? 'bg-accent-soft text-secondary'
                    : 'bg-error-container/70 text-error'
                }`}
              >
                <span className="label-sm opacity-90">
                  {isCashValid ? 'Change Due' : 'Short By'}
                </span>
                <span className="headline-md mono-sm">
                  {formatUsd(isCashValid ? changeDueUsd : remainingDueUsd)}
                </span>
                {isCashValid && (
                  <span className="mono-sm text-[11px] opacity-85">
                    {formatKhr(usdToKhr(changeDueUsd))}
                  </span>
                )}
              </div>
            </div>

            <NumPad
              value={cashInput}
              onChange={setCashInput}
              exactAmount={totalAmount}
            />
          </div>
        ) : (
          /* KHQR Panel */
          <div className="space-y-3 py-1">
            <KhqrGraphic amountUsd={totalAmount} amountKhr={totalKhr} />
            <p className="text-center body-sm text-on-surface-variant">
              Customer scans KHQR on the counter display. Confirm once payment
              notification arrives.
            </p>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-12 px-5 rounded-full border border-outline-variant text-on-surface label-md hover:bg-surface-container-low cursor-pointer disabled:opacity-50"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleCompleteOrder}
            disabled={isSubmitting || (paymentMethod === 'cash' && !isCashValid)}
            className="flex-1 h-12 px-6 rounded-full bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-50 transition-all duration-100 ease-out active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-on-primary/30 border-t-accent animate-spin" />
                <span>Processing Order...</span>
              </>
            ) : paymentMethod === 'cash' ? (
              <span>Confirm Cash • {formatUsd(totalAmount)}</span>
            ) : (
              <span>Confirm KHQR Paid • {formatUsd(totalAmount)}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
