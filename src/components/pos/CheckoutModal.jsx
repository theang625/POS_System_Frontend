import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  FlaskConical,
  QrCode,
  RefreshCw,
  X,
} from 'lucide-react';
import { ordersApi, paymentsApi } from '../../lib/api';
import {
  calculateCashChange,
  formatKhr,
  formatUsd,
  roundUsd,
  usdToKhr,
} from '../../utils/currency';
import { KhqrCard } from './KhqrCard';
import { NumPad } from './NumPad';

export function CheckoutModal({
  items,
  subtotal,
  discountAmount,
  totalAmount,
  totalKhr,
  paymentMethod,
  onPaymentMethodChange,
  onKhqrPaymentChange,
  onClose,
  onOrderComplete,
}) {
  const [cashInput, setCashInput] = useState(totalAmount.toFixed(2));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Dynamic KHQR payment state
  const [khqrCurrency, setKhqrCurrency] = useState('USD');
  const [khqrPayment, setKhqrPayment] = useState(null);
  const [khqrLoading, setKhqrLoading] = useState(false);
  const [khqrChecking, setKhqrChecking] = useState(false);
  const [khqrMessage, setKhqrMessage] = useState('');
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const submittingOrderRef = useRef(false);
  const completedPaymentIdRef = useRef(null);

  const parsedTendered = Number(cashInput);
  const isCashValid =
    Number.isFinite(parsedTendered) &&
    roundUsd(parsedTendered) >= roundUsd(totalAmount);
  const changeDueUsd = isCashValid
    ? calculateCashChange(parsedTendered, totalAmount)
    : 0;
  const remainingDueUsd = !isCashValid
    ? Math.max(
        0,
        roundUsd(
          totalAmount - (Number.isFinite(parsedTendered) ? parsedTendered : 0)
        )
      )
    : 0;

  const notifyKhqrChange = useCallback(
    (payment) => {
      setKhqrPayment(payment);
      if (onKhqrPaymentChange) {
        onKhqrPaymentChange(payment);
      }
    },
    [onKhqrPaymentChange]
  );

  const submitOrder = useCallback(
    async ({ method, paymentId = null }) => {
      if (submittingOrderRef.current) return;
      submittingOrderRef.current = true;
      setIsSubmitting(true);
      setErrorMessage('');

      try {
        const payload = {
          payment_method: method,
          discount_amount: roundUsd(discountAmount),
          items: items.map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
            options_note: item.optionsNote || null,
          })),
        };

        if (method === 'cash') {
          payload.cash_tendered = roundUsd(parsedTendered);
        } else if (paymentId) {
          payload.payment_id = paymentId;
        }

        const response = await ordersApi.create(payload);
        const createdOrder = response?.data ?? response;
        if (paymentId) {
          completedPaymentIdRef.current = paymentId;
        }
        if (onKhqrPaymentChange) {
          onKhqrPaymentChange(null);
        }
        onOrderComplete(createdOrder);
      } catch (err) {
        if (err?.status === 422 && err?.data?.errors) {
          const firstField = Object.values(err.data.errors)[0];
          setErrorMessage(
            Array.isArray(firstField) ? firstField[0] : err.message
          );
        } else {
          setErrorMessage(
            err?.message ||
              'Failed to submit order. Please verify stock and try again.'
          );
        }
      } finally {
        setIsSubmitting(false);
        submittingOrderRef.current = false;
      }
    },
    [discountAmount, items, parsedTendered, onOrderComplete, onKhqrPaymentChange]
  );

  const generateKhqr = useCallback(
    async (currencyOverride) => {
      const targetCurrency = currencyOverride || khqrCurrency;
      setKhqrLoading(true);
      setErrorMessage('');
      setKhqrMessage('');

      try {
        const payment = await paymentsApi.createKhqr({
          currency: targetCurrency,
          discount_amount: roundUsd(discountAmount),
          items: items.map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
          })),
        });
        notifyKhqrChange(payment);
      } catch (err) {
        notifyKhqrChange(null);
        setErrorMessage(
          err?.message || 'Failed to generate dynamic KHQR payment code.'
        );
      } finally {
        setKhqrLoading(false);
      }
    },
    [khqrCurrency, discountAmount, items, notifyKhqrChange]
  );

  const handleCheckStatus = useCallback(
    async ({ silent = false } = {}) => {
      if (!khqrPayment?.id || khqrPayment.status === 'paid') return;
      if (!silent) setKhqrChecking(true);
      setErrorMessage('');

      try {
        const updated = await paymentsApi.check(khqrPayment.id);
        notifyKhqrChange(updated);
        if (updated.message) {
          setKhqrMessage(updated.message);
        }
        if (updated.status === 'paid') {
          await submitOrder({ method: 'khqr', paymentId: updated.id });
        }
      } catch (err) {
        if (!silent) {
          setErrorMessage(
            err?.message || 'Unable to verify payment status right now.'
          );
        }
      } finally {
        if (!silent) setKhqrChecking(false);
      }
    },
    [khqrPayment, notifyKhqrChange, submitOrder]
  );

  // Automatic polling while a LIVE Bakong KHQR payment is pending
  useEffect(() => {
    if (
      paymentMethod !== 'khqr' ||
      !khqrPayment?.id ||
      khqrPayment.status !== 'pending' ||
      khqrPayment.is_sandbox
    ) {
      return undefined;
    }

    const timer = setInterval(() => {
      handleCheckStatus({ silent: true });
    }, 3000);

    return () => clearInterval(timer);
  }, [paymentMethod, khqrPayment, handleCheckStatus]);

  async function handleSandboxConfirm() {
    if (!khqrPayment?.id) return;
    setSandboxBusy(true);
    setErrorMessage('');
    try {
      const updated = await paymentsApi.sandboxConfirm(khqrPayment.id);
      notifyKhqrChange(updated);
      if (updated.message) {
        setKhqrMessage(updated.message);
      }
      if (updated.status === 'paid') {
        await submitOrder({ method: 'khqr', paymentId: updated.id });
      }
    } catch (err) {
      setErrorMessage(
        err?.message || 'Sandbox confirmation failed or is disabled.'
      );
    } finally {
      setSandboxBusy(false);
    }
  }

  async function handleCancelAndClose() {
    if (
      khqrPayment?.id &&
      khqrPayment.status === 'pending' &&
      completedPaymentIdRef.current !== khqrPayment.id
    ) {
      try {
        await paymentsApi.cancel(khqrPayment.id);
      } catch {
        // Ignore cleanup errors on close
      }
    }
    if (onKhqrPaymentChange) onKhqrPaymentChange(null);
    onClose();
  }

  async function handleCurrencySwitch(nextCurrency) {
    if (nextCurrency === khqrCurrency) return;
    if (khqrPayment?.id && khqrPayment.status === 'pending') {
      try {
        await paymentsApi.cancel(khqrPayment.id);
      } catch {
        // Ignore
      }
    }
    setKhqrCurrency(nextCurrency);
    await generateKhqr(nextCurrency);
  }

  function handleCashSubmit() {
    if (!isCashValid) {
      setErrorMessage(
        `Cash tendered must be at least ${formatUsd(totalAmount)}.`
      );
      return;
    }
    submitOrder({ method: 'cash' });
  }

  const isKhqrTerminal =
    khqrPayment &&
    ['expired', 'failed', 'cancelled'].includes(khqrPayment.status);

  const khqrBadgeText = khqrPayment
    ? khqrPayment.status === 'paid'
      ? 'Payment Verified'
      : khqrPayment.status === 'expired'
        ? 'QR Expired'
        : khqrPayment.status === 'failed'
          ? 'Verification Failed'
          : khqrPayment.status === 'cancelled'
            ? 'Cancelled'
            : khqrPayment.is_sandbox
              ? 'Sandbox • Awaiting Test Confirm'
              : 'Waiting for Bakong Payment...'
    : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 shadow-[0_20px_48px_-12px_rgba(44,30,24,0.22)] space-y-5 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-accent-soft text-secondary label-sm mb-1">
              Payment Checkout
            </span>
            <h2 id="checkout-modal-title" className="headline-md text-on-surface">
              Complete Order
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCancelAndClose}
            disabled={isSubmitting}
            aria-label="Close checkout"
            className="w-8 h-8 rounded-lg border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Amount Due Well */}
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/60 p-4 space-y-1.5">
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
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-surface-container-low border border-outline-variant/60"
          role="tablist"
          aria-label="Payment method"
        >
          {[
            { key: 'cash', label: 'Cash Register', Icon: Banknote },
            { key: 'khqr', label: 'KHQR Scan', Icon: QrCode },
          ].map((tab) => {
            const active = paymentMethod === tab.key;
            const Icon = tab.Icon;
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
                  if (tab.key === 'khqr' && !khqrPayment && !khqrLoading) {
                    generateKhqr(khqrCurrency);
                  } else if (tab.key !== 'khqr' && onKhqrPaymentChange) {
                    onKhqrPaymentChange(null);
                  }
                }}
                className={`h-10 rounded-lg label-md font-medium inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-error-container border border-error/20 px-4 py-3 text-error body-sm font-medium"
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
                    className="w-full h-11 pl-7 pr-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface headline-md mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>

              <div
                className={`rounded-xl px-3.5 py-2 flex flex-col justify-center border ${
                  isCashValid
                    ? 'bg-success-container border-success/20 text-success'
                    : 'bg-error-container/70 border-error/20 text-error'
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
          /* Dynamic KHQR Panel */
          <div className="space-y-3 py-1">
            {/* Currency selector */}
            <div className="flex items-center justify-center gap-2">
              {['USD', 'KHR'].map((curr) => (
                <button
                  key={curr}
                  type="button"
                  disabled={khqrLoading || isSubmitting || sandboxBusy}
                  onClick={() => handleCurrencySwitch(curr)}
                  className={`px-3.5 py-1 rounded-full label-sm font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                    khqrCurrency === curr
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:text-on-surface'
                  }`}
                >
                  {curr === 'USD' ? 'USD ($)' : 'KHR (៛)'}
                </button>
              ))}
            </div>

            <KhqrCard
              amountUsd={khqrPayment?.amount ?? totalAmount}
              amountKhr={khqrPayment?.amount_khr ?? totalKhr}
              currency={khqrPayment?.currency ?? khqrCurrency}
              qrString={khqrPayment?.qr_string ?? null}
              billNumber={khqrPayment?.bill_number ?? null}
              merchantName={khqrPayment?.merchant_name || 'Roast & Till Coffee'}
              expiresAt={khqrPayment?.expires_at ?? null}
              status={khqrPayment?.status ?? 'pending'}
              isSandbox={Boolean(khqrPayment?.is_sandbox)}
              isLoading={khqrLoading}
              size="md"
              badgeText={khqrBadgeText}
              footerText={null}
            />

            {khqrMessage && (
              <p className="text-center body-sm text-on-surface-variant px-2">
                {khqrMessage}
              </p>
            )}

            {/* Sandbox warning & explicit simulation control */}
            {khqrPayment?.is_sandbox && khqrPayment.status === 'pending' && (
              <div className="rounded-xl bg-warning-container/70 border border-warning/30 p-3 space-y-2">
                <div className="flex items-start gap-2 text-warning">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="label-sm leading-relaxed">
                    <strong>Sandbox Mode:</strong> Live Bakong API credentials
                    are not configured on the backend. This QR uses real EMVCo
                    KHQR formatting, but payment verification is simulated only.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={sandboxBusy || isSubmitting}
                  onClick={handleSandboxConfirm}
                  className="w-full h-9 rounded-lg bg-warning text-on-warning label-sm font-semibold hover:opacity-95 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>
                    {sandboxBusy
                      ? 'Simulating Confirmation...'
                      : 'Simulate Paid (Sandbox Only)'}
                  </span>
                </button>
              </div>
            )}

            {khqrPayment?.status === 'paid' && (
              <div className="rounded-xl bg-success-container border border-success/25 px-4 py-2.5 text-success flex items-center justify-center gap-2 label-md font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Payment confirmed! Finalizing order...</span>
              </div>
            )}
          </div>
        )}

        {/* Footer Buttons */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCancelAndClose}
            disabled={isSubmitting}
            className="h-11 px-5 rounded-xl border border-outline-variant text-on-surface label-md hover:bg-surface-container-low cursor-pointer disabled:opacity-50"
          >
            Back
          </button>

          {paymentMethod === 'cash' ? (
            <button
              type="button"
              onClick={handleCashSubmit}
              disabled={isSubmitting || !isCashValid}
              className="flex-1 h-11 px-6 rounded-xl bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-50 transition-all duration-150 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-on-primary/30 border-t-accent animate-spin" />
                  <span>Processing Order...</span>
                </>
              ) : (
                <span>Confirm Cash • {formatUsd(totalAmount)}</span>
              )}
            </button>
          ) : isKhqrTerminal || (!khqrPayment && !khqrLoading) ? (
            <button
              type="button"
              onClick={() => generateKhqr(khqrCurrency)}
              disabled={khqrLoading || isSubmitting}
              className="flex-1 h-11 px-6 rounded-xl bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Generate New KHQR</span>
            </button>
          ) : khqrPayment?.status === 'paid' ? (
            <button
              type="button"
              onClick={() =>
                submitOrder({ method: 'khqr', paymentId: khqrPayment.id })
              }
              disabled={isSubmitting}
              className="flex-1 h-11 px-6 rounded-xl bg-success text-on-success label-lg hover:opacity-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Complete Order</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleCheckStatus({ silent: false })}
              disabled={khqrLoading || khqrChecking || isSubmitting || !khqrPayment}
              className="flex-1 h-11 px-6 rounded-xl bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${khqrChecking ? 'animate-spin' : ''}`}
              />
              <span>
                {khqrChecking
                  ? 'Checking Bakong...'
                  : 'Check Payment Status'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
