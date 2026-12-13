import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckoutModal } from '../../components/pos/CheckoutModal';
import { DrinkOptionModal } from '../../components/pos/DrinkOptionModal';
import { StaffShell } from '../../components/ui/StaffShell';
import { useCustomerDisplaySync } from '../../hooks/useCustomerDisplaySync';
import { useDebounce } from '../../hooks/useDebounce';
import { categoriesApi, productsApi } from '../../lib/api';
import { usePosCart } from '../../store/usePosCart';
import { formatUsd } from '../../utils/currency';
import { useAuth } from '../auth/useAuth';
import { ReceiptModal } from '../orders/ReceiptModal';
import { CategoryRail } from './CategoryRail';
import { DrinkCatalogList } from './DrinkCatalogList';
import { DrinkSpotlightCard } from './DrinkSpotlightCard';
import { OrderTicketPanel } from './OrderTicketPanel';

export function PosPage() {
  const { user, isAdmin } = useAuth();

  // Catalog state
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  // Filters & Spotlight
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 200);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [spotlightProductId, setSpotlightProductId] = useState(null);

  // Cart & Modals
  const cart = usePosCart(products);
  const [stockNotice, setStockNotice] = useState('');
  const [optionModalState, setOptionModalState] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState('cash');
  const [completedReceiptOrder, setCompletedReceiptOrder] = useState(null);
  const [lastOrderBanner, setLastOrderBanner] = useState(null);

  // Live sync with Customer Display (PUT /display)
  const { displaySyncState, notifyOrderCompleted } = useCustomerDisplaySync({
    enabled: !isLoading,
    cartItems: cart.cartItems,
    subtotal: cart.subtotal,
    discountAmount: cart.discountAmount,
    totalAmount: cart.totalAmount,
    totalKhr: cart.totalKhr,
    isCheckoutOpen,
    paymentMethod: checkoutPaymentMethod,
  });

  const loadCatalog = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsLoading(true);
    setCatalogError('');
    try {
      const [catsRes, prodsRes] = await Promise.all([
        categoriesApi.list({ withCounts: true }),
        productsApi.list({ activeOnly: true }),
      ]);
      setCategories(Array.isArray(catsRes) ? catsRes : []);
      setProducts(
        Array.isArray(prodsRes?.data)
          ? prodsRes.data
          : Array.isArray(prodsRes)
            ? prodsRes
            : []
      );
    } catch (err) {
      setCatalogError(
        err?.message ||
          'Failed to load menu catalog. Ensure the POS backend is running.'
      );
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!stockNotice) return undefined;
    const timer = setTimeout(() => setStockNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [stockNotice]);

  const filteredProducts = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return products.filter((product) => {
      if (product.is_active === false) return false;
      if (
        selectedCategoryId !== 'all' &&
        Number(product.category_id) !== Number(selectedCategoryId)
      ) {
        return false;
      }
      if (inStockOnly && Number(product.stock_qty) <= 0) return false;
      if (term) {
        const matchesName = product.name?.toLowerCase().includes(term);
        const matchesSku = product.sku?.toLowerCase().includes(term);
        const matchesCat = product.category?.name?.toLowerCase().includes(term);
        if (!matchesName && !matchesSku && !matchesCat) return false;
      }
      return true;
    });
  }, [products, selectedCategoryId, inStockOnly, debouncedSearch]);

  const spotlightProduct = useMemo(() => {
    if (filteredProducts.length === 0) return null;
    return (
      filteredProducts.find((p) => p.id === spotlightProductId) ??
      filteredProducts[0]
    );
  }, [filteredProducts, spotlightProductId]);

  const activeCategoryName = useMemo(() => {
    if (selectedCategoryId === 'all') return 'All Drinks';
    const cat = categories.find(
      (c) => Number(c.id) === Number(selectedCategoryId)
    );
    return cat?.name || 'Menu';
  }, [categories, selectedCategoryId]);

  function handleQuickAdd(product, size = 'M') {
    const result = cart.addQuickItem(product, size);
    if (!result.ok) {
      setStockNotice(result.message);
      return;
    }
    setSpotlightProductId(product.id);
  }

  function handleOpenCustomize(product) {
    const remaining = cart.getRemainingStock(product);
    if (remaining <= 0) {
      setStockNotice(`${product.name} is currently out of stock.`);
      return;
    }
    setSpotlightProductId(product.id);
    setOptionModalState({
      product,
      editingLineKey: null,
      initialValues: {
        size: 'M',
        sugar: '100%',
        ice: 'Normal Ice',
        customNote: '',
        quantity: 1,
      },
      maxAvailable: remaining,
    });
  }

  function handleEditCartItem(cartItem) {
    const product = products.find((p) => p.id === cartItem.productId) || {
      id: cartItem.productId,
      name: cartItem.name,
      price: cartItem.unitPrice,
      image_url: cartItem.imageUrl,
      stock_qty: 99,
    };
    setOptionModalState({
      product,
      editingLineKey: cartItem.lineKey,
      initialValues: { ...cartItem.options, quantity: cartItem.quantity },
      maxAvailable: Math.max(
        cartItem.quantity,
        cart.getRemainingStock(product, cartItem.lineKey)
      ),
    });
  }

  function handleConfirmOptions(values) {
    if (!optionModalState) return;
    cart.upsertCustomizedItem({
      product: optionModalState.product,
      editingLineKey: optionModalState.editingLineKey,
      ...values,
    });
    setOptionModalState(null);
  }

  function handleStepCartQty(lineKey, delta) {
    const result = cart.stepItemQty(lineKey, delta);
    if (!result.ok && result.message) setStockNotice(result.message);
  }

  function handleOrderComplete(createdOrder) {
    setIsCheckoutOpen(false);
    cart.clearCart();
    setCompletedReceiptOrder(createdOrder);
    setLastOrderBanner({
      orderNumber: createdOrder?.order_number,
      queueNumber: createdOrder?.queue_number,
      totalAmount: createdOrder?.total_amount,
      paymentMethod: createdOrder?.payment_method,
    });
    notifyOrderCompleted(createdOrder);
    loadCatalog({ silent: true });
  }

  return (
    <StaffShell
      title="Roast & Till POS"
      subtitle={`Cashier Terminal • ${user?.name || 'Staff'} • 1 USD = 4,100 KHR`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[72px_1fr_360px] gap-5 items-start">
        <CategoryRail
          categories={categories}
          products={products}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
        />

        <section className="space-y-5 min-w-0">
          {catalogError && (
            <div
              role="alert"
              className="rounded-2xl bg-error-container px-4 py-3 text-error flex items-center justify-between gap-3"
            >
              <span className="body-sm font-medium">{catalogError}</span>
              <button
                type="button"
                onClick={() => loadCatalog()}
                className="px-3.5 py-1 rounded-full bg-error text-on-error label-sm shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {stockNotice && (
            <div
              role="status"
              className="rounded-2xl bg-accent-soft px-4 py-2.5 text-secondary body-sm font-medium flex items-center justify-between gap-2"
            >
              <span>{stockNotice}</span>
              <button
                type="button"
                onClick={() => setStockNotice('')}
                className="label-sm underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {lastOrderBanner && (
            <div className="rounded-2xl bg-primary text-on-primary px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-full bg-accent text-on-primary mono-sm">
                  Queue #
                  {String(lastOrderBanner.queueNumber ?? '—').padStart(3, '0')}
                </span>
                <p className="body-sm">
                  Order{' '}
                  <span className="mono-sm font-semibold">
                    {lastOrderBanner.orderNumber}
                  </span>{' '}
                  paid via{' '}
                  <span className="uppercase font-semibold">
                    {lastOrderBanner.paymentMethod}
                  </span>{' '}
                  ({formatUsd(lastOrderBanner.totalAmount)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLastOrderBanner(null)}
                className="label-sm text-on-primary-container hover:text-on-primary cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          <DrinkSpotlightCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            inStockOnly={inStockOnly}
            onToggleInStockOnly={() => setInStockOnly((prev) => !prev)}
            isLoading={isLoading}
            spotlightProduct={spotlightProduct}
            spotlightRemaining={
              spotlightProduct ? cart.getRemainingStock(spotlightProduct) : 0
            }
            spotlightInCart={
              spotlightProduct
                ? cart.cartQtyByProductId.get(spotlightProduct.id) || 0
                : 0
            }
            onOpenCustomize={handleOpenCustomize}
            onQuickAdd={handleQuickAdd}
          />

          <DrinkCatalogList
            activeCategoryName={activeCategoryName}
            products={filteredProducts}
            isLoading={isLoading}
            spotlightProductId={spotlightProduct?.id}
            cartQtyByProductId={cart.cartQtyByProductId}
            getRemainingStock={cart.getRemainingStock}
            onSelectSpotlight={setSpotlightProductId}
            onQuickAdd={handleQuickAdd}
            onOpenCustomize={handleOpenCustomize}
            onResetFilters={() => {
              setSearchQuery('');
              setSelectedCategoryId('all');
              setInStockOnly(false);
            }}
          />
        </section>

        <OrderTicketPanel
          cartItems={cart.cartItems}
          itemCount={cart.itemCount}
          displaySyncState={displaySyncState}
          discountMode={cart.discountMode}
          onDiscountModeChange={cart.setDiscountMode}
          customDiscountInput={cart.customDiscountInput}
          onCustomDiscountChange={cart.setCustomDiscountInput}
          subtotal={cart.subtotal}
          discountAmount={cart.discountAmount}
          totalAmount={cart.totalAmount}
          totalKhr={cart.totalKhr}
          onClearCart={() => {
            cart.clearCart();
            setStockNotice('');
          }}
          onEditItem={handleEditCartItem}
          onStepItemQty={handleStepCartQty}
          onOpenCheckout={() => {
            setCheckoutPaymentMethod('cash');
            setIsCheckoutOpen(true);
          }}
        />
      </div>

      {optionModalState && (
        <DrinkOptionModal
          product={optionModalState.product}
          initialValues={optionModalState.initialValues}
          maxAvailable={optionModalState.maxAvailable}
          isEditing={Boolean(optionModalState.editingLineKey)}
          onClose={() => setOptionModalState(null)}
          onConfirm={handleConfirmOptions}
        />
      )}

      {isCheckoutOpen && (
        <CheckoutModal
          items={cart.cartItems}
          subtotal={cart.subtotal}
          discountAmount={cart.discountAmount}
          totalAmount={cart.totalAmount}
          totalKhr={cart.totalKhr}
          paymentMethod={checkoutPaymentMethod}
          onPaymentMethodChange={setCheckoutPaymentMethod}
          onClose={() => setIsCheckoutOpen(false)}
          onOrderComplete={handleOrderComplete}
        />
      )}

      {completedReceiptOrder && (
        <ReceiptModal
          orderId={completedReceiptOrder.id}
          initialOrder={completedReceiptOrder}
          allowVoid={isAdmin}
          onClose={() => setCompletedReceiptOrder(null)}
          onOrderVoided={() => loadCatalog({ silent: true })}
        />
      )}
    </StaffShell>
  );
}
