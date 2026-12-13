import { useCallback, useMemo, useState } from 'react';
import { buildOptionsNote } from '../components/pos/DrinkOptionModal';
import { roundUsd, usdToKhr } from '../utils/currency';

export const DISCOUNT_PRESETS = [
  { key: 'none', label: 'No Disc', type: 'percent', value: 0 },
  { key: 'p5', label: '5%', type: 'percent', value: 5 },
  { key: 'p10', label: '10%', type: 'percent', value: 10 },
  { key: 'p15', label: '15%', type: 'percent', value: 15 },
  { key: 'custom', label: 'Custom $', type: 'fixed', value: 0 },
];

export function usePosCart(products) {
  const [cartItems, setCartItems] = useState([]);
  const [discountMode, setDiscountMode] = useState('none');
  const [customDiscountInput, setCustomDiscountInput] = useState('');

  const cartQtyByProductId = useMemo(() => {
    const map = new Map();
    for (const item of cartItems) {
      map.set(item.productId, (map.get(item.productId) || 0) + item.quantity);
    }
    return map;
  }, [cartItems]);

  const getRemainingStock = useCallback(
    (product, excludeLineKey = null) => {
      const stock = Number(product?.stock_qty ?? 0);
      let used = 0;
      for (const item of cartItems) {
        if (item.productId === product.id && item.lineKey !== excludeLineKey) {
          used += item.quantity;
        }
      }
      return Math.max(0, stock - used);
    },
    [cartItems]
  );

  const itemCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const subtotal = useMemo(
    () =>
      roundUsd(
        cartItems.reduce(
          (sum, item) => sum + roundUsd(item.unitPrice * item.quantity),
          0
        )
      ),
    [cartItems]
  );

  const discountAmount = useMemo(() => {
    if (subtotal <= 0 || discountMode === 'none') return 0;
    if (discountMode === 'custom') {
      const parsed = Number(customDiscountInput);
      if (!Number.isFinite(parsed) || parsed <= 0) return 0;
      return Math.min(subtotal, roundUsd(parsed));
    }
    const preset = DISCOUNT_PRESETS.find((p) => p.key === discountMode);
    if (!preset || preset.value <= 0) return 0;
    return Math.min(subtotal, roundUsd((subtotal * preset.value) / 100));
  }, [subtotal, discountMode, customDiscountInput]);

  const totalAmount = useMemo(
    () => Math.max(0, roundUsd(subtotal - discountAmount)),
    [subtotal, discountAmount]
  );

  const totalKhr = useMemo(() => usdToKhr(totalAmount), [totalAmount]);

  const addQuickItem = useCallback(
    (product, size = 'M') => {
      const remaining = getRemainingStock(product);
      if (remaining <= 0) {
        return {
          ok: false,
          message: `${product.name} has reached its available stock limit.`,
        };
      }

      const options = {
        size,
        sugar: '100%',
        ice: 'Normal Ice',
        customNote: '',
      };
      const optionsNote = buildOptionsNote(options);
      const lineKey = `${product.id}::${optionsNote}`;

      setCartItems((prev) => {
        const existingIdx = prev.findIndex((i) => i.lineKey === lineKey);
        if (existingIdx !== -1) {
          return prev.map((item, idx) =>
            idx === existingIdx
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }
        return [
          ...prev,
          {
            lineKey,
            productId: product.id,
            name: product.name,
            unitPrice: roundUsd(product.price),
            imageUrl: product.image_url,
            quantity: 1,
            options,
            optionsNote,
          },
        ];
      });

      return { ok: true };
    },
    [getRemainingStock]
  );

  const upsertCustomizedItem = useCallback(
    ({
      product,
      editingLineKey,
      size,
      sugar,
      ice,
      customNote,
      quantity,
      optionsNote,
    }) => {
      const nextLineKey = `${product.id}::${optionsNote}`;
      const nextOptions = { size, sugar, ice, customNote };

      setCartItems((prev) => {
        const base = editingLineKey
          ? prev.filter((item) => item.lineKey !== editingLineKey)
          : prev;

        const existingIdx = base.findIndex(
          (item) => item.lineKey === nextLineKey
        );
        if (existingIdx !== -1) {
          return base.map((item, idx) =>
            idx === existingIdx
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }

        return [
          ...base,
          {
            lineKey: nextLineKey,
            productId: product.id,
            name: product.name,
            unitPrice: roundUsd(product.price),
            imageUrl: product.image_url,
            quantity,
            options: nextOptions,
            optionsNote,
          },
        ];
      });
    },
    []
  );

  const stepItemQty = useCallback(
    (lineKey, delta) => {
      const target = cartItems.find((item) => item.lineKey === lineKey);
      if (!target) return { ok: true };

      if (delta > 0) {
        const product = products.find((p) => p.id === target.productId);
        if (product && getRemainingStock(product) <= 0) {
          return {
            ok: false,
            message: `Only ${product.stock_qty} ${product.name} available in stock.`,
          };
        }
      }

      setCartItems((prev) =>
        prev
          .map((item) =>
            item.lineKey === lineKey
              ? { ...item, quantity: item.quantity + delta }
              : item
          )
          .filter((item) => item.quantity > 0)
      );

      return { ok: true };
    },
    [cartItems, products, getRemainingStock]
  );

  const clearCart = useCallback(() => {
    setCartItems([]);
    setDiscountMode('none');
    setCustomDiscountInput('');
  }, []);

  return {
    cartItems,
    cartQtyByProductId,
    discountMode,
    setDiscountMode,
    customDiscountInput,
    setCustomDiscountInput,
    itemCount,
    subtotal,
    discountAmount,
    totalAmount,
    totalKhr,
    getRemainingStock,
    addQuickItem,
    upsertCustomizedItem,
    stepItemQty,
    clearCart,
  };
}
