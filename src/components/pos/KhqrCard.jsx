import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, QrCode, ShieldAlert } from 'lucide-react';
import { formatKhr, formatUsd, usdToKhr } from '../../utils/currency';

function formatRemaining(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function KhqrCard({
  amountUsd = 0,
  amountKhr,
  currency = 'USD',
  qrString = null,
  billNumber = null,
  merchantName = 'Roast & Till Coffee',
  expiresAt = null,
  status = 'pending',
  isSandbox = false,
  isLoading = false,
  size = 'md',
  footerText = 'Scan with any Bakong / KHQR banking app',
  badgeText,
}) {
  const computedKhr = amountKhr !== undefined ? amountKhr : usdToKhr(amountUsd);
  const isLarge = size === 'lg';
  const qrSize = isLarge ? 196 : 140;

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return undefined;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const secondsLeft = expiresAt
    ? Math.max(0, Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000))
    : null;

  const isExpired =
    status === 'expired' || (secondsLeft !== null && secondsLeft <= 0 && status === 'pending');

  return (
    <div
      className={`rounded-3xl bg-surface-container-lowest border border-outline-variant overflow-hidden shadow-[0_8px_24px_-4px_rgba(35,26,22,0.08)] mx-auto w-full ${
        isLarge ? 'max-w-[340px]' : 'max-w-[270px]'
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
          {isSandbox ? 'Sandbox Test' : 'Bakong • Dynamic'}
        </span>
      </div>

      {/* Merchant & Dual Amount */}
      <div
        className={`border-b border-dashed border-outline-variant text-left ${
          isLarge ? 'px-5 pt-4 pb-3' : 'px-4 pt-3 pb-2'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="label-sm text-on-surface-variant truncate">
            {merchantName}
          </p>
          <span className="mono-sm text-[10px] px-1.5 py-0.5 rounded bg-surface-container-low text-on-surface-variant uppercase">
            {currency}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2 mt-0.5">
          <span
            className={`mono-sm text-on-surface font-bold ${
              isLarge ? 'text-2xl leading-8' : 'headline-md'
            }`}
          >
            {currency === 'KHR' ? formatKhr(computedKhr) : formatUsd(amountUsd)}
          </span>
          <span
            className={`mono-sm text-secondary ${
              isLarge ? 'text-sm font-semibold' : ''
            }`}
          >
            {currency === 'KHR' ? formatUsd(amountUsd) : formatKhr(computedKhr)}
          </span>
        </div>

        {billNumber && (
          <p className="mono-sm text-[10px] text-on-surface-variant/80 mt-1 truncate">
            Ref: {billNumber}
          </p>
        )}
      </div>

      {/* Dynamic QR Code Body */}
      <div
        className={`flex flex-col items-center gap-2.5 ${
          isLarge ? 'p-6' : 'p-4'
        }`}
      >
        <div
          className={`relative rounded-2xl bg-white p-3 border border-outline-variant flex items-center justify-center ${
            isLarge ? 'w-56 h-56' : 'w-44 h-44'
          }`}
        >
          {isLoading ? (
            <div className="flex flex-col items-center gap-2 text-on-surface-variant">
              <span className="w-7 h-7 rounded-full border-2 border-outline-variant border-t-[#E1232E] animate-spin" />
              <span className="label-sm">Generating KHQR...</span>
            </div>
          ) : qrString ? (
            <div className={`relative flex items-center justify-center ${isExpired ? 'opacity-25 grayscale' : ''}`}>
              <QRCodeSVG
                value={qrString}
                size={qrSize}
                level="M"
                includeMargin={false}
                bgColor="#FFFFFF"
                fgColor="#1F1916"
              />
              {/* Center Currency Emblem */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="w-8 h-8 rounded-full bg-[#E1232E] text-white font-bold text-xs flex items-center justify-center border-2 border-white shadow-sm">
                  {currency === 'KHR' ? '៛' : '$'}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-center px-3 text-on-surface-variant">
              <QrCode className="w-10 h-10 opacity-40" />
              <span className="label-sm">
                Dynamic QR will appear when cashier opens KHQR checkout.
              </span>
            </div>
          )}

          {isExpired && qrString && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/75">
              <span className="px-3 py-1.5 rounded-xl bg-error-container text-error label-sm font-semibold border border-error/25">
                QR Expired
              </span>
            </div>
          )}
        </div>

        {/* Sandbox notice */}
        {isSandbox && qrString && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-container text-warning label-sm font-medium">
            <ShieldAlert className="w-3 h-3" />
            Test Mode • Not Live Bank QR
          </span>
        )}

        {/* Status / Expiry row */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {badgeText && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full label-sm ${
                status === 'paid'
                  ? 'bg-success-container text-success font-semibold'
                  : isExpired || status === 'failed' || status === 'cancelled'
                    ? 'bg-error-container text-error font-semibold'
                    : 'bg-accent-soft text-secondary'
              }`}
            >
              {status === 'pending' && !isExpired && (
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              )}
              {badgeText}
            </span>
          )}

          {secondsLeft !== null && status === 'pending' && !isExpired && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant mono-sm text-[11px]">
              <Clock className="w-3 h-3" />
              {formatRemaining(secondsLeft)}
            </span>
          )}
        </div>

        {footerText && (
          <p className="text-center label-sm text-on-surface-variant">
            {footerText}
          </p>
        )}
      </div>
    </div>
  );
}
