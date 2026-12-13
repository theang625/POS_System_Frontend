import { CheckCircle2 } from 'lucide-react';
import { formatKhr, formatUsd } from '../../utils/currency';

export function DisplayPaidView({ displayState }) {
  const { queueNumber, totalAmount, totalKhr, paymentMethod } = displayState;
  const formattedQueue =
    queueNumber !== null && queueNumber !== undefined
      ? `#${String(queueNumber).padStart(3, '0')}`
      : '—';

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="w-full max-w-2xl saas-card p-8 sm:p-12 text-center space-y-7">
        {/* Confirmation Pill */}
        <div className="flex justify-center">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-success-container text-success label-md font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Payment Confirmed
            {paymentMethod ? ` • ${String(paymentMethod).toUpperCase()}` : ''}
          </span>
        </div>

        {/* Giant Queue Number */}
        <div className="rounded-2xl bg-primary text-on-primary py-10 px-6 space-y-2">
          <p className="label-md text-on-primary-container/80 uppercase tracking-[0.2em]">
            Your Queue Number
          </p>
          <p className="font-heading text-7xl sm:text-8xl font-bold mono-sm text-accent tracking-tight">
            {formattedQueue}
          </p>
        </div>

        {/* Paid Totals */}
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/60 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <span className="title-md text-on-surface-variant">Total Paid</span>
          <div className="flex items-baseline gap-3">
            <span className="headline-lg mono-sm text-on-surface">
              {formatUsd(totalAmount)}
            </span>
            <span className="mono-sm text-secondary font-semibold">
              ({formatKhr(totalKhr)})
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <h1 className="headline-lg text-on-surface">
            Thank you for visiting Roast &amp; Till!
          </h1>
          <p className="body-md text-on-surface-variant">
            Our baristas are preparing your drinks now. Please wait for queue{' '}
            <span className="mono-sm font-semibold text-on-surface">
              {formattedQueue}
            </span>{' '}
            at the pickup counter.
          </p>
        </div>
      </div>
    </div>
  );
}
