import { useEffect, useState } from 'react';
import { ordersApi } from '../../lib/api';
import { formatKhr, formatUsd } from '../../utils/currency';

function formatReceiptDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ReceiptModal({
  orderId,
  initialOrder,
  onClose,
  onOrderVoided,
  allowVoid = true,
}) {
  const [order, setOrder] = useState(initialOrder ?? null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmVoid, setConfirmVoid] = useState(false);
  const [isVoiding, setIsVoiding] = useState(false);

  useEffect(() => {
    let cancelled = false;
    ordersApi
      .show(orderId)
      .then((data) => {
        if (!cancelled) {
          setOrder(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(err?.message || 'Failed to load receipt details.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  async function handleVoidOrder() {
    if (!order) return;
    setIsVoiding(true);
    setErrorMessage('');
    try {
      const updated = await ordersApi.voidOrder(order.id);
      setOrder(updated);
      setConfirmVoid(false);
      if (onOrderVoided) {
        onOrderVoided(updated);
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Could not void this order.');
    } finally {
      setIsVoiding(false);
    }
  }

  const isVoided = order?.status === 'voided';
  const items = Array.isArray(order?.items) ? order.items : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.14)] space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Modal Header (hidden in print) */}
        <div className="no-print flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft text-secondary label-sm mb-1">
              Thermal / Web Receipt
            </span>
            <h2 id="receipt-modal-title" className="headline-md text-on-surface">
              {order?.order_number || `Order #${orderId}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="w-9 h-9 rounded-full border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="no-print rounded-2xl bg-error-container px-4 py-3 text-error body-sm font-medium"
          >
            {errorMessage}
          </div>
        )}

        {/* Printable Receipt Body */}
        {isLoading && !order?.items ? (
          <div className="rounded-2xl bg-surface-container-low p-6 space-y-3">
            <div className="h-5 w-1/2 mx-auto rounded-full bg-surface-container-high animate-pulse" />
            <div className="h-4 w-2/3 mx-auto rounded-full bg-surface-container animate-pulse" />
            <div className="h-24 rounded-2xl bg-surface-container-lowest animate-pulse" />
          </div>
        ) : order ? (
          <div
            id="printable-receipt"
            className="rounded-2xl bg-surface-container-lowest border border-outline-variant/70 p-5 space-y-4"
          >
            {/* Shop Header */}
            <div className="text-center space-y-1 pb-3 border-b border-dashed border-outline-variant">
              <p className="headline-md text-on-surface">Roast &amp; Till</p>
              <p className="body-sm text-on-surface-variant">
                Coffee Shop POS • Official Receipt
              </p>
              {isVoided && (
                <span className="inline-block mt-1 px-3 py-0.5 rounded-full bg-error-container text-error label-sm uppercase tracking-wider">
                  VOIDED ORDER
                </span>
              )}
            </div>

            {/* Order Metadata */}
            <div className="space-y-1.5 text-on-surface-variant body-sm pb-3 border-b border-dashed border-outline-variant">
              <div className="flex items-center justify-between">
                <span>Order #</span>
                <span className="mono-sm text-on-surface">{order.order_number}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Queue</span>
                <span className="mono-sm text-on-surface">
                  #{String(order.queue_number ?? '—').padStart(3, '0')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Date</span>
                <span className="mono-sm text-[11px] text-on-surface">
                  {formatReceiptDate(order.created_at)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Staff</span>
                <span className="text-on-surface font-medium">
                  {order.user?.name ?? 'Staff'}
                </span>
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2.5 pb-3 border-b border-dashed border-outline-variant">
              {items.length === 0 ? (
                <p className="body-sm text-on-surface-variant text-center py-2">
                  Loading line items...
                </p>
              ) : (
                items.map((item) => (
                  <div key={item.id} className="space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="body-sm font-semibold text-on-surface">
                        {item.quantity}× {item.product?.name ?? `Item #${item.product_id}`}
                      </span>
                      <span className="mono-sm text-on-surface shrink-0">
                        {formatUsd(item.line_total)}
                      </span>
                    </div>
                    {item.options_note && (
                      <p className="label-sm text-on-surface-variant pl-4">
                        {item.options_note}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Totals Summary Well */}
            <div className="rounded-2xl bg-surface-container-low p-3.5 space-y-1.5">
              <div className="flex items-center justify-between body-sm text-on-surface-variant">
                <span>Subtotal</span>
                <span className="mono-sm text-on-surface">
                  {formatUsd(order.subtotal)}
                </span>
              </div>
              {Number(order.discount_amount) > 0 && (
                <div className="flex items-center justify-between body-sm text-on-surface-variant">
                  <span>Discount</span>
                  <span className="mono-sm text-error">
                    −{formatUsd(order.discount_amount)}
                  </span>
                </div>
              )}
              <div className="pt-1.5 border-t border-dashed border-outline-variant flex items-center justify-between">
                <span className="title-sm text-on-surface">Total (USD)</span>
                <span className="headline-md mono-sm text-on-surface">
                  {formatUsd(order.total_amount)}
                </span>
              </div>
              <div className="flex items-center justify-between body-sm text-on-surface-variant">
                <span>Total (KHR)</span>
                <span className="mono-sm text-secondary">
                  {formatKhr(order.total_khr)}
                </span>
              </div>
            </div>

            {/* Payment Details */}
            <div className="space-y-1 body-sm text-on-surface-variant">
              <div className="flex items-center justify-between">
                <span>Payment Method</span>
                <span className="mono-sm uppercase text-on-surface">
                  {order.payment_method}
                </span>
              </div>
              {order.payment_method === 'cash' && (
                <>
                  <div className="flex items-center justify-between">
                    <span>Cash Tendered</span>
                    <span className="mono-sm text-on-surface">
                      {formatUsd(order.cash_tendered)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Change Due</span>
                    <span className="mono-sm text-on-surface">
                      {formatUsd(order.change_due)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <p className="text-center label-sm text-on-surface-variant pt-1">
              Thank you for visiting Roast &amp; Till!
            </p>
          </div>
        ) : null}

        {/* Modal Footer Actions (hidden in print) */}
        <div className="no-print space-y-2.5 pt-1">
          {confirmVoid && !isVoided && (
            <div className="rounded-2xl bg-error-container p-3.5 text-error space-y-2.5">
              <p className="body-sm font-medium">
                Void <span className="mono-sm">{order?.order_number}</span>? This will
                exclude it from revenue and restore item stock quantities.
              </p>
              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmVoid(false)}
                  disabled={isVoiding}
                  className="px-3.5 py-1.5 rounded-full bg-surface-container-lowest text-on-surface label-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleVoidOrder}
                  disabled={isVoiding}
                  className="px-4 py-1.5 rounded-full bg-error text-on-error label-sm cursor-pointer disabled:opacity-60"
                >
                  {isVoiding ? 'Voiding...' : 'Confirm Void'}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2.5">
            {allowVoid && order && !isVoided ? (
              <button
                type="button"
                onClick={() => setConfirmVoid(true)}
                className="px-4 py-2.5 rounded-full bg-error-container text-error label-md hover:opacity-90 cursor-pointer"
              >
                Void Order
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-full border border-outline-variant text-on-surface label-md hover:bg-surface-container-low cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!order}
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-50 cursor-pointer"
              >
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
