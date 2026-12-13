import { useEffect, useRef, useState } from 'react';
import { displayApi } from '../lib/api';
import { roundUsd, usdToKhr } from '../utils/currency';

const EMPTY_STATE = {
  status: 'idle',
  items: [],
  subtotal: 0,
  discountAmount: 0,
  totalAmount: 0,
  totalKhr: 0,
  paymentMethod: null,
  queueNumber: null,
};

function normalizeStatus(rawStatus, itemsLength) {
  const value = String(rawStatus || '').toLowerCase();
  if (value === 'completed' || value === 'paid' || value === 'done') {
    return 'completed';
  }
  if (
    value === 'paying' ||
    value === 'paying_khqr' ||
    value === 'khqr' ||
    value === 'checkout'
  ) {
    return 'paying';
  }
  if (value === 'ordering' || value === 'active' || value === 'cart') {
    return itemsLength > 0 ? 'ordering' : 'idle';
  }
  if (value === 'idle') {
    return 'idle';
  }
  return itemsLength > 0 ? 'ordering' : 'idle';
}

function normalizeDisplayPayload(raw) {
  const data = raw?.data ?? raw;
  if (!data || typeof data !== 'object') {
    return EMPTY_STATE;
  }

  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items = rawItems.map((item, idx) => {
    const quantity = Number(item.quantity ?? 1);
    const unitPrice = roundUsd(item.unit_price ?? item.price ?? 0);
    const lineTotal = roundUsd(
      item.line_total !== undefined ? item.line_total : unitPrice * quantity
    );
    return {
      id: item.id ?? `${item.product_id ?? 'item'}-${idx}`,
      productId: item.product_id ?? null,
      name: item.name ?? item.product?.name ?? item.product_name ?? 'Drink',
      quantity,
      unitPrice,
      lineTotal,
      optionsNote: item.options_note ?? '',
    };
  });

  const subtotal = roundUsd(
    data.subtotal !== undefined
      ? data.subtotal
      : items.reduce((sum, i) => sum + i.lineTotal, 0)
  );
  const discountAmount = roundUsd(data.discount_amount ?? 0);
  const totalAmount = roundUsd(
    data.total_amount !== undefined
      ? data.total_amount
      : Math.max(0, subtotal - discountAmount)
  );
  const totalKhr =
    data.total_khr !== undefined && Number.isFinite(Number(data.total_khr))
      ? Math.round(Number(data.total_khr))
      : usdToKhr(totalAmount);

  const rawStatus = data.status;
  const paymentMethod =
    data.payment_method ??
    (String(rawStatus || '').toLowerCase().includes('khqr') ? 'khqr' : null);

  return {
    status: normalizeStatus(rawStatus, items.length),
    items,
    subtotal,
    discountAmount,
    totalAmount,
    totalKhr,
    paymentMethod,
    queueNumber: data.queue_number ?? null,
  };
}

export function useDisplayPolling(intervalMs = 1500) {
  const [displayState, setDisplayState] = useState(EMPTY_STATE);
  const [connectionState, setConnectionState] = useState('connecting'); // 'connecting' | 'live' | 'reconnecting'
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      if (inFlightRef.current || cancelled) return;
      inFlightRef.current = true;
      try {
        const response = await displayApi.get();
        if (!cancelled) {
          setDisplayState(normalizeDisplayPayload(response));
          setConnectionState('live');
          setLastUpdatedAt(new Date());
        }
      } catch {
        if (!cancelled) {
          setConnectionState('reconnecting');
        }
      } finally {
        inFlightRef.current = false;
      }
    }

    poll();
    const timer = setInterval(poll, intervalMs);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [intervalMs]);

  return {
    displayState,
    connectionState,
    lastUpdatedAt,
  };
}
