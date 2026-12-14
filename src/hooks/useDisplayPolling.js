import { useEffect, useRef, useState } from 'react';
import { displayApi } from '../lib/api';
import { roundUsd, usdToKhr } from '../utils/currency';

const DISPLAY_CHANNEL_NAME = 'roast_till_customer_display';
const DISPLAY_STORAGE_KEY = 'roast_till_display_state';

const EMPTY_STATE = {
  status: 'idle',
  items: [],
  subtotal: 0,
  discountAmount: 0,
  totalAmount: 0,
  totalKhr: 0,
  paymentMethod: null,
  queueNumber: null,
  qrString: null,
  billNumber: null,
  expiresAt: null,
  currency: 'USD',
  isSandbox: false,
  paymentStatus: null,
};

function normalizeStatus(rawStatus, itemsLength) {
  const value = String(rawStatus || '').toLowerCase();
  if (value === 'completed' || value === 'paid' || value === 'done') {
    return 'completed';
  }
  if (
    value === 'paying' ||
    value === 'awaiting_payment' ||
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

  const rawItems = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.cart_json)
      ? data.cart_json
      : [];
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
      imageUrl: item.image_url ?? null,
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
      : data.total_usd !== undefined
        ? data.total_usd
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
    qrString: data.qr_string ?? null,
    billNumber: data.bill_number ?? null,
    expiresAt: data.expires_at ?? null,
    currency: data.currency ?? 'USD',
    isSandbox: Boolean(data.is_sandbox),
    paymentStatus: data.payment_status ?? null,
  };
}

function readStoredDisplayState() {
  try {
    const raw = localStorage.getItem(DISPLAY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeDisplayPayload(parsed);
  } catch {
    return null;
  }
}

export function useDisplayPolling(intervalMs = 1500) {
  const [displayState, setDisplayState] = useState(
    () => readStoredDisplayState() || EMPTY_STATE
  );
  const [connectionState, setConnectionState] = useState(() =>
    readStoredDisplayState() ? 'live' : 'connecting'
  ); // 'connecting' | 'live' | 'reconnecting'
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const inFlightRef = useRef(false);
  const hasLocalSyncRef = useRef(Boolean(readStoredDisplayState()));
  const lastLocalUpdateAtRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    function applyLocalUpdate(rawPayload) {
      if (cancelled || !rawPayload) return;
      hasLocalSyncRef.current = true;
      lastLocalUpdateAtRef.current = Date.now();
      setDisplayState(normalizeDisplayPayload(rawPayload));
      setConnectionState('live');
      setLastUpdatedAt(new Date());
    }

    // Listen to instant BroadcastChannel messages from the POS tab
    let channel = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(DISPLAY_CHANNEL_NAME);
        channel.onmessage = (event) => {
          applyLocalUpdate(event.data);
        };
      }
    } catch {
      // Ignore BroadcastChannel errors
    }

    // Listen to localStorage changes as fallback across tabs
    function handleStorage(event) {
      if (event.key === DISPLAY_STORAGE_KEY && event.newValue) {
        try {
          applyLocalUpdate(JSON.parse(event.newValue));
        } catch {
          // Ignore malformed JSON
        }
      }
    }
    window.addEventListener('storage', handleStorage);

    // Also poll backend /display API
    async function poll() {
      if (inFlightRef.current || cancelled) return;
      inFlightRef.current = true;
      try {
        const response = await displayApi.get();
        if (!cancelled) {
          // Skip overwriting with a slightly stale poll right after an instant local broadcast
          if (Date.now() - lastLocalUpdateAtRef.current < 1000) {
            return;
          }
          setDisplayState(normalizeDisplayPayload(response));
          setConnectionState('live');
          setLastUpdatedAt(new Date());
        }
      } catch {
        if (!cancelled) {
          // If local cross-tab sync is active, stay live instead of showing error
          setConnectionState(hasLocalSyncRef.current ? 'live' : 'reconnecting');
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
      window.removeEventListener('storage', handleStorage);
      if (channel) channel.close();
    };
  }, [intervalMs]);

  return {
    displayState,
    connectionState,
    lastUpdatedAt,
  };
}
