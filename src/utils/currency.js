export const EXCHANGE_RATE_KHR = 4100;

export function roundUsd(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.round((numeric + Number.EPSILON) * 100) / 100;
}

export function usdToKhr(usd) {
  const numeric = Number(usd);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return 0;
  }
  return Math.round(numeric * EXCHANGE_RATE_KHR);
}

export function formatUsd(usd) {
  const numeric = Number(usd);
  if (!Number.isFinite(numeric)) {
    return '$0.00';
  }
  return `$${numeric.toFixed(2)}`;
}

export function formatKhr(khr) {
  const numeric = Number(khr);
  if (!Number.isFinite(numeric)) {
    return '0 ៛';
  }
  return `${Math.round(numeric).toLocaleString('en-US')} ៛`;
}

export function calculateCashChange(cashTendered, totalDue) {
  const tendered = Number(cashTendered);
  const due = Number(totalDue);
  if (!Number.isFinite(tendered) || !Number.isFinite(due)) {
    return 0;
  }
  return Math.max(0, roundUsd(tendered - due));
}
