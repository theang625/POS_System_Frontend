import { useCallback, useEffect, useRef, useState } from 'react';
import { displayApi } from '../lib/api';
import { roundUsd } from '../utils/currency';

const DISPLAY_CHANNEL_NAME = 'roast_till_customer_display';
const DISPLAY_STORAGE_KEY = 'roast_till_display_state';

function broadcastDisplayPayload(payload) {
  try {
    localStorage.setItem(
      DISPLAY_STORAGE_KEY,
      JSON.stringify({ ...payload, _ts: Date.now() })
    );
  } catch {
    // Ignore storage errors
  }

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(DISPLAY_CHANNEL_NAME);
      channel.postMessage(payload);
      channel.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

export function useCustomerDisplaySync({
  enabled,
  cartItems,
  subtotal,
  discountAmount,
  totalAmount,
  totalKhr,
  isCheckoutOpen,
  paymentMethod,
  khqrPayment = null,
}) {
  const [displaySyncState, setDisplaySyncState] = useState('idle');
  const timerRef = useRef(null);
  const skipIdleUntilRef = useRef(0);

  const pushDisplayUpdate = useCallback(
    async ({
      status,
      items,
      sub,
      disc,
      total,
      khr,
      method = null,
      queueNumber = null,
      payment = null,
    }) => {
      const normalizedItems = items.map((item) => ({
        product_id: item.productId,
        name: item.name,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        line_total: roundUsd(item.unitPrice * item.quantity),
        options_note: item.optionsNote,
        image_url: item.imageUrl ?? null,
      }));

      const localPayload = {
        status,
        items: normalizedItems,
        cart_json: normalizedItems,
        subtotal: roundUsd(sub),
        discount_amount: roundUsd(disc),
        total_amount: roundUsd(total),
        total_usd: roundUsd(total),
        total_khr: khr,
        payment_method: method,
        queue_number: queueNumber,
        qr_string: payment?.qr_string ?? null,
        bill_number: payment?.bill_number ?? null,
        expires_at: payment?.expires_at ?? null,
        currency: payment?.currency ?? 'USD',
        is_sandbox: Boolean(payment?.is_sandbox),
        payment_status: payment?.status ?? null,
      };

      // Instant cross-tab real-time sync
      broadcastDisplayPayload(localPayload);

      // Only push allowed statuses to the backend API (completed/paid is set by POST /orders)
      if (status === 'completed' || status === 'paid') {
        setDisplaySyncState('synced');
        return;
      }

      const apiStatus = status === 'paying' ? 'awaiting_payment' : status;
      const apiPayload = {
        status: apiStatus,
        cart_json: normalizedItems,
        total_usd: roundUsd(total),
        payment_method: method,
        qr_string: payment?.qr_string ?? null,
        bill_number: payment?.bill_number ?? null,
        expires_at: payment?.expires_at ?? null,
        currency: payment?.currency ?? 'USD',
        is_sandbox: Boolean(payment?.is_sandbox),
        payment_status: payment?.status ?? null,
      };

      setDisplaySyncState('syncing');
      try {
        await displayApi.update(apiPayload);
        setDisplaySyncState('synced');
      } catch {
        // Local broadcast still succeeded for same-browser Customer Display
        setDisplaySyncState('synced');
      }
    },
    []
  );

  useEffect(() => {
    if (!enabled) return undefined;
    if (timerRef.current) clearTimeout(timerRef.current);

    const status = isCheckoutOpen
      ? 'paying'
      : cartItems.length > 0
        ? 'ordering'
        : 'idle';

    const remainingHoldMs =
      status === 'idle'
        ? Math.max(0, skipIdleUntilRef.current - Date.now())
        : 0;
    const delayMs = remainingHoldMs > 0 ? remainingHoldMs : 120;

    timerRef.current = setTimeout(() => {
      pushDisplayUpdate({
        status,
        items: cartItems,
        sub: subtotal,
        disc: discountAmount,
        total: totalAmount,
        khr: totalKhr,
        method: isCheckoutOpen ? paymentMethod : null,
        payment: isCheckoutOpen && paymentMethod === 'khqr' ? khqrPayment : null,
      });
    }, delayMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [
    enabled,
    cartItems,
    subtotal,
    discountAmount,
    totalAmount,
    totalKhr,
    isCheckoutOpen,
    paymentMethod,
    khqrPayment,
    pushDisplayUpdate,
  ]);

  const notifyOrderCompleted = useCallback(
    (order, holdMs = 6000) => {
      skipIdleUntilRef.current = Date.now() + holdMs;
      pushDisplayUpdate({
        status: 'completed',
        items: [],
        sub: Number(order?.subtotal ?? 0),
        disc: Number(order?.discount_amount ?? 0),
        total: Number(order?.total_amount ?? 0),
        khr: Number(order?.total_khr ?? 0),
        method: order?.payment_method ?? null,
        queueNumber: order?.queue_number ?? null,
      });
    },
    [pushDisplayUpdate]
  );

  return { displaySyncState, notifyOrderCompleted };
}
