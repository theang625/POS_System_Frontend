import { KhqrCard } from '../../components/pos/KhqrCard';
import { formatKhr, formatUsd, usdToKhr } from '../../utils/currency';

export function DisplayCartView({ displayState }) {
  const {
    status,
    items,
    subtotal,
    discountAmount,
    totalAmount,
    totalKhr,
    paymentMethod,
  } = displayState;

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const showKhqr = status === 'paying' && paymentMethod === 'khqr';
  const showCashPrompt = status === 'paying' && paymentMethod === 'cash';

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1.25fr_400px] gap-6 items-stretch">
      {/* Left: Live Mirrored Order Items */}
      <section className="rounded-3xl bg-surface-container-lowest p-6 sm:p-8 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex flex-col justify-between gap-6">
        <div className="space-y-5 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-outline-variant/60">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm mb-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                {status === 'paying' ? 'Ready for Payment' : 'Building Your Order'}
              </span>
              <h1 className="headline-lg text-on-surface">Your Order</h1>
            </div>

            <span className="px-4 py-1.5 rounded-full bg-surface-container-low mono-sm text-on-surface font-semibold">
              {totalCount} {totalCount === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-surface-container-low px-5 py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-primary text-on-primary mono-sm text-sm font-bold flex items-center justify-center shrink-0">
                    {item.quantity}×
                  </span>

                  <div className="min-w-0">
                    <p className="headline-md text-on-surface truncate">
                      {item.name}
                    </p>
                    {item.optionsNote && (
                      <p className="body-sm text-on-surface-variant mt-0.5">
                        {item.optionsNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="headline-md mono-sm text-on-surface">
                    {formatUsd(item.lineTotal)}
                  </p>
                  <p className="mono-sm text-on-surface-variant">
                    {formatKhr(usdToKhr(item.lineTotal))}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Receipt Totals Bar */}
        <div className="rounded-2xl bg-surface-container-low p-5 space-y-2">
          <div className="flex items-center justify-between body-md text-on-surface-variant">
            <span>Subtotal</span>
            <span className="mono-sm text-base text-on-surface">
              {formatUsd(subtotal)}
            </span>
          </div>
          {discountAmount > 0 && (
            <div className="flex items-center justify-between body-md text-on-surface-variant">
              <span>Discount</span>
              <span className="mono-sm text-base text-error font-semibold">
                −{formatUsd(discountAmount)}
              </span>
            </div>
          )}
          <div className="pt-3 border-t border-dashed border-outline-variant flex items-baseline justify-between gap-4">
            <span className="headline-md text-on-surface">Total Due</span>
            <div className="text-right">
              <span className="font-heading text-3xl font-bold mono-sm text-on-surface">
                {formatUsd(totalAmount)}
              </span>
              <span className="block mono-sm text-base text-secondary font-semibold mt-0.5">
                {formatKhr(totalKhr)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Right: KHQR Scan Panel or Payment Summary Panel */}
      <aside className="rounded-3xl bg-surface-container-lowest p-6 sm:p-7 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex flex-col justify-between gap-5">
        {showKhqr ? (
          <>
            <div className="text-center space-y-1">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm">
                KHQR Payment
              </span>
              <h2 className="headline-lg text-on-surface">Scan to Pay</h2>
              <p className="body-sm text-on-surface-variant">
                Open your banking app and scan the KHQR code below.
              </p>
            </div>

            <KhqrCard
              amountUsd={totalAmount}
              amountKhr={totalKhr}
              size="lg"
              badgeText="Waiting for confirmation..."
              footerText="Works with ABA, ACLEDA, Wing & all Bakong apps"
            />
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm">
                {showCashPrompt ? 'Cash Checkout' : 'Live Total'}
              </span>
              <h2 className="headline-lg text-on-surface">
                {showCashPrompt ? 'Please Pay Cash' : 'Amount Due'}
              </h2>
              <p className="body-sm text-on-surface-variant">
                {showCashPrompt
                  ? 'Hand your cash to the cashier — your queue number will appear once confirmed.'
                  : 'Ask your cashier to pay with Cash or scan KHQR.'}
              </p>
            </div>

            {/* Big Dual Currency Card */}
            <div className="rounded-3xl bg-primary text-on-primary p-7 space-y-4 text-center">
              <p className="label-md text-on-primary-container uppercase tracking-wider">
                Total to Pay
              </p>
              <p className="font-heading text-5xl font-bold mono-sm tracking-tight">
                {formatUsd(totalAmount)}
              </p>
              <div className="pt-3 border-t border-white/15">
                <p className="mono-sm text-2xl font-semibold text-accent">
                  {formatKhr(totalKhr)}
                </p>
              </div>
            </div>

            {/* Secondary Info Box */}
            <div className="rounded-2xl bg-surface-container-low p-4 text-center space-y-1">
              <p className="title-sm text-on-surface">
                {showCashPrompt
                  ? 'Processing Cash Payment...'
                  : 'Prefer Cashless?'}
              </p>
              <p className="body-sm text-on-surface-variant">
                {showCashPrompt
                  ? 'Thank you for your patience.'
                  : 'Let the cashier know to display the KHQR code here.'}
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
