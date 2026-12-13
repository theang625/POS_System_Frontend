import { formatKhr, formatUsd, usdToKhr } from '../../utils/currency';

export function KhqrCard({
  amountUsd = 0,
  amountKhr,
  size = 'md',
  footerText = 'Scan with any Bakong / KHQR banking app',
  badgeText,
}) {
  const computedKhr = amountKhr !== undefined ? amountKhr : usdToKhr(amountUsd);
  const isLarge = size === 'lg';

  return (
    <div
      className={`rounded-3xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[0_8px_24px_-4px_rgba(35,26,22,0.08)] mx-auto w-full ${
        isLarge ? 'max-w-[340px]' : 'max-w-[260px]'
      }`}
    >
      {/* KHQR Brand Header */}
      <div
        className={`bg-[#E1232E] text-white flex items-center justify-between ${
          isLarge ? 'px-5 py-3.5' : 'px-4 py-2.5'
        }`}
      >
        <span
          className={`font-heading font-bold tracking-wider ${
            isLarge ? 'text-lg' : 'text-sm'
          }`}
        >
          KHQR
        </span>
        <span className="text-[11px] font-medium opacity-95">
          Bakong • Instant Pay
        </span>
      </div>

      {/* Merchant & Dual Amount */}
      <div
        className={`border-b border-dashed border-outline-variant text-left ${
          isLarge ? 'px-5 pt-4 pb-3' : 'px-4 pt-3 pb-2'
        }`}
      >
        <p className="label-sm text-on-surface-variant">Roast &amp; Till Coffee</p>
        <div className="flex items-baseline justify-between gap-2 mt-0.5">
          <span
            className={`mono-sm text-on-surface font-bold ${
              isLarge ? 'text-2xl leading-8' : 'headline-md'
            }`}
          >
            {formatUsd(amountUsd)}
          </span>
          <span
            className={`mono-sm text-secondary ${
              isLarge ? 'text-sm font-semibold' : ''
            }`}
          >
            {formatKhr(computedKhr)}
          </span>
        </div>
      </div>

      {/* Static KHQR Matrix Graphic */}
      <div
        className={`flex flex-col items-center gap-2.5 ${
          isLarge ? 'p-6' : 'p-4'
        }`}
      >
        <div
          className={`rounded-2xl bg-white p-3 border border-outline-variant flex items-center justify-center ${
            isLarge ? 'w-56 h-56' : 'w-40 h-40'
          }`}
        >
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full text-primary"
            aria-label="Roast & Till KHQR Payment Code"
          >
            {/* Corner Finder Squares */}
            <rect
              x="4"
              y="4"
              width="24"
              height="24"
              rx="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
            />
            <rect x="11" y="11" width="10" height="10" rx="1.5" fill="currentColor" />

            <rect
              x="72"
              y="4"
              width="24"
              height="24"
              rx="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
            />
            <rect x="79" y="11" width="10" height="10" rx="1.5" fill="currentColor" />

            <rect
              x="4"
              y="72"
              width="24"
              height="24"
              rx="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
            />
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

            {/* Center Currency Emblem */}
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

        {badgeText && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            {badgeText}
          </span>
        )}

        {footerText && (
          <p className="text-center label-sm text-on-surface-variant">
            {footerText}
          </p>
        )}
      </div>
    </div>
  );
}
