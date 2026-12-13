import { useCallback, useEffect, useRef, useState } from 'react';
import { displayApi } from '../lib/api';
import { roundUsd } from '../utils/currency';

export function useCustomerDisplaySync({
  enabled,
  cartItems,
  subtotal,
  discountAmount,
  totalAmount,
  totalKhr,
  isCheckoutOpen,
  paymentMethod,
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
    }) => {
      setDisplaySyncState('syncing');
      try {
        await displayApi.update({
          status,
          items: items.map((item) => ({
            product_id: item.productId,
            name: item.name,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            line_total: roundUsd(item.unitPrice * item.quantity),
            options_note: item.optionsNote,
          })),
          subtotal: roundUsd(sub),
          discount_amount: roundUsd(disc),
          total_amount: roundUsd(total),
          total_khr: khr,
          payment_method: method,
          queue_number: queueNumber,
        });
        setDisplaySyncState('synced');
      } catch {
        setDisplaySyncState('offline');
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
    const delayMs = remainingHoldMs > 0 ? remainingHoldMs : 180;

    timerRef.current = setTimeout(() => {
      pushDisplayUpdate({
        status,
        items: cartItems,
        sub: subtotal,
        disc: discountAmount,
        total: totalAmount,
        khr: totalKhr,
        method: isCheckoutOpen ? paymentMethod : null,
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
