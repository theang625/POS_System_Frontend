import { useEffect, useRef, useState } from 'react';
import { Printer, RotateCcw, X } from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastContext';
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
  autoPrint = false,
}) {
  const { showToast } = useToast();
  const [order, setOrder] = useState(initialOrder ?? null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmVoid, setConfirmVoid] = useState(false);
  const [isVoiding, setIsVoiding] = useState(false);
  const [paperWidth, setPaperWidth] = useState('80mm'); // '58mm' | '80mm'
  const hasAutoPrintedRef = useRef(false);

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

  useEffect(() => {
    if (!autoPrint || isLoading || !order || hasAutoPrintedRef.current) {
      return undefined;
    }

    hasAutoPrintedRef.current = true;
    const timer = setTimeout(() => {
      window.print();
    }, 300);

    return () => clearTimeout(timer);
  }, [autoPrint, isLoading, order]);

  async function handleVoidOrder() {
    if (!order) return;
    setIsVoiding(true);
    setErrorMessage('');
    try {
      const updated = await ordersApi.voidOrder(order.id);
      setOrder(updated);
      setConfirmVoid(false);
      showToast({
        title: `Order ${order.order_number} voided`,
        description: 'Stock quantities have been restored.',
        tone: 'info',
      });
      if (onOrderVoided) {
        onOrderVoided(updated);
      }
    } catch (err) {
      setConfirmVoid(false);
      setErrorMessage(err?.message || 'Could not void this order.');
    } finally {
      setIsVoiding(false);
    }
  }

  const isVoided = order?.status === 'voided';
  const items = Array.isArray(order?.items) ? order.items : [];

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-primary/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
      >
        <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 shadow-[0_20px_48px_-12px_rgba(44,30,24,0.22)] space-y-4 max-h-[92vh] overflow-y-auto">
          {/* Modal Header (hidden in print) */}
          <div className="no-print flex items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-accent-soft text-secondary label-sm mb-1">
                Order Receipt
              </span>
              <h2 id="receipt-modal-title" className="headline-md text-on-surface">
                {order?.order_number || `Order #${orderId}`}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="w-8 h-8 rounded-lg border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="no-print rounded-xl bg-error-container border border-error/20 px-4 py-3 text-error body-sm font-medium"
            >
              {errorMessage}
            </div>
          )}

          {/* Printable Receipt Body */}
          {isLoading && !order?.items ? (
            <div className="rounded-xl bg-surface-container-low p-6 space-y-3">
              <div className="h-5 w-1/2 mx-auto rounded-full bg-surface-container-high animate-pulse" />
              <div className="h-4 w-2/3 mx-auto rounded-full bg-surface-container animate-pulse" />
              <div className="h-24 rounded-xl bg-surface-container-lowest animate-pulse" />
            </div>
          ) : order ? (
            <div
              id="printable-receipt"
              data-paper-width={paperWidth}
              className={`rounded-xl bg-surface-container-lowest border border-outline-variant p-5 space-y-4 mx-auto ${
                paperWidth === '58mm' ? 'max-w-[260px]' : 'w-full'
              }`}
            >
              {/* Shop Header */}
              <div className="text-center space-y-1 pb-3 border-b border-dashed border-outline-variant">
                <p className="headline-md text-on-surface">Roast &amp; Till</p>
                <p className="body-sm text-on-surface-variant">
                  Coffee Shop POS • Official Receipt
                </p>
                {isVoided && (
                  <span className="inline-block mt-1 px-3 py-0.5 rounded-md bg-error-container text-error label-sm uppercase tracking-wider font-semibold">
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
              <div className="rounded-xl bg-surface-container-low p-3.5 space-y-1.5">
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
                {order.payment_method === 'khqr' && order.payment && (
                  <>
                    {order.payment.bill_number && (
                      <div className="flex items-center justify-between gap-2">
                        <span>KHQR Ref</span>
                        <span className="mono-sm text-[11px] text-on-surface truncate">
                          {order.payment.bill_number}
                        </span>
                      </div>
                    )}
                    {order.payment.transaction_hash && (
                      <div className="flex items-center justify-between gap-2">
                        <span>Tx Hash</span>
                        <span className="mono-sm text-[11px] text-on-surface truncate max-w-[160px]">
                          {order.payment.transaction_hash}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span>Provider</span>
                      <span className="mono-sm uppercase text-[11px] text-on-surface">
                        {order.payment.provider === 'bakong'
                          ? 'Bakong (Verified)'
                          : 'Sandbox Test'}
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

          {/* Thermal paper width selector (hidden in print) */}
          <div className="no-print flex items-center justify-between gap-2 pt-1">
            <span className="label-sm text-on-surface-variant">Paper width</span>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-surface-container-low border border-outline-variant/60">
              {['58mm', '80mm'].map((width) => (
                <button
                  key={width}
                  type="button"
                  onClick={() => setPaperWidth(width)}
                  className={`px-2.5 py-1 rounded-md label-sm font-medium cursor-pointer transition-colors ${
                    paperWidth === width
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {width}
                </button>
              ))}
            </div>
          </div>

          {/* Modal Footer Actions (hidden in print) */}
          <div className="no-print flex items-center justify-between gap-2.5 pt-1">
            {allowVoid && order && !isVoided ? (
              <button
                type="button"
                onClick={() => setConfirmVoid(true)}
                className="h-10 px-3.5 rounded-xl bg-error-container text-error label-md font-medium hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Void Order</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl border border-outline-variant text-on-surface label-md hover:bg-surface-container-low cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!order}
                className="h-10 px-4 rounded-xl bg-primary text-on-primary label-md font-semibold hover:bg-primary-container disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmVoid}
        title="Void Order"
        description={`Void ${order?.order_number}? This will exclude the order from revenue totals and restore item stock quantities.`}
        confirmLabel="Confirm Void"
        isBusy={isVoiding}
        onCancel={() => setConfirmVoid(false)}
        onConfirm={handleVoidOrder}
      />
    </>
  );
}
