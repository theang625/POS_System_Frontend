import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Search, X } from 'lucide-react';
import { CheckoutModal } from '../../components/pos/CheckoutModal';
import { DrinkOptionModal } from '../../components/pos/DrinkOptionModal';
import { StaffShell } from '../../components/ui/StaffShell';
import { useToast } from '../../components/ui/ToastContext';
import { useCustomerDisplaySync } from '../../hooks/useCustomerDisplaySync';
import { useDebounce } from '../../hooks/useDebounce';
import { categoriesApi, productsApi } from '../../lib/api';
import { usePosCart } from '../../store/usePosCart';
import { formatUsd } from '../../utils/currency';
import { useAuth } from '../auth/useAuth';
import { ReceiptModal } from '../orders/ReceiptModal';
import { CategoryRail } from './CategoryRail';
import { DrinkCatalogList } from './DrinkCatalogList';
import { OrderTicketPanel } from './OrderTicketPanel';

export function PosPage() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  // Catalog state
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  // Filters
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 180);
  const [inStockOnly, setInStockOnly] = useState(false);

  // Cart & Modals
  const cart = usePosCart(products);
  const [optionModalState, setOptionModalState] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState('cash');
  const [activeKhqrPayment, setActiveKhqrPayment] = useState(null);
  const [completedReceiptOrder, setCompletedReceiptOrder] = useState(null);
  const [lastOrderBanner, setLastOrderBanner] = useState(null);

  // Live sync with Customer Display (PUT /customer-display)
  const { displaySyncState, notifyOrderCompleted } = useCustomerDisplaySync({
    enabled: !isLoading,
    cartItems: cart.cartItems,
    subtotal: cart.subtotal,
    discountAmount: cart.discountAmount,
    totalAmount: cart.totalAmount,
    totalKhr: cart.totalKhr,
    isCheckoutOpen,
    paymentMethod: checkoutPaymentMethod,
    khqrPayment: activeKhqrPayment,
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
    let cancelled = false;
    Promise.all([
      categoriesApi.list({ withCounts: true }),
      productsApi.list({ activeOnly: true }),
    ])
      .then(([catsRes, prodsRes]) => {
        if (!cancelled) {
          setCategories(Array.isArray(catsRes) ? catsRes : []);
          setProducts(
            Array.isArray(prodsRes?.data)
              ? prodsRes.data
              : Array.isArray(prodsRes)
                ? prodsRes
                : []
          );
          setCatalogError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setCatalogError(
            err?.message ||
              'Failed to load menu catalog. Ensure the POS backend is running.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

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
      showToast({
        title: 'Stock limit reached',
        description: result.message,
        tone: 'warning',
      });
      return;
    }
    showToast({
      title: `Added ${product.name} (${size})`,
      description: formatUsd(product.price),
      tone: 'success',
      duration: 1800,
    });
  }

  function handleOpenCustomize(product) {
    const remaining = cart.getRemainingStock(product);
    if (remaining <= 0) {
      showToast({
        title: 'Out of stock',
        description: `${product.name} is currently out of stock.`,
        tone: 'warning',
      });
      return;
    }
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
    showToast({
      title: optionModalState.editingLineKey
        ? `Updated ${optionModalState.product.name}`
        : `Added ${optionModalState.product.name}`,
      description: values.optionsNote,
      tone: 'success',
      duration: 2000,
    });
    setOptionModalState(null);
  }

  function handleStepCartQty(lineKey, delta) {
    const result = cart.stepItemQty(lineKey, delta);
    if (!result.ok && result.message) {
      showToast({
        title: 'Stock limit reached',
        description: result.message,
        tone: 'warning',
      });
    }
  }

  function handleRemoveCartItem(lineKey, quantity) {
    cart.stepItemQty(lineKey, -quantity);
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
    showToast({
      title: `Order ${createdOrder?.order_number || ''} completed`,
      description: `Queue #${String(createdOrder?.queue_number ?? '—').padStart(3, '0')} • ${formatUsd(createdOrder?.total_amount ?? 0)}`,
      tone: 'success',
    });
    loadCatalog({ silent: true });
  }

  return (
    <StaffShell
      title="POS / Cashier"
      subtitle={`Active Register • ${user?.name || 'Staff'}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_400px] gap-5 items-start">
        {/* Left / Main Catalog Area */}
        <section className="space-y-4 min-w-0">
          {catalogError && (
            <div
              role="alert"
              className="rounded-xl bg-error-container border border-error/20 px-4 py-3 text-error flex items-center justify-between gap-3"
            >
              <span className="body-sm font-medium">{catalogError}</span>
              <button
                type="button"
                onClick={() => loadCatalog()}
                className="px-3.5 py-1.5 rounded-lg bg-error text-on-error label-sm shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {lastOrderBanner && (
            <div className="rounded-xl bg-success-container border border-success/25 text-on-success-container px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4.5 h-4.5 text-success shrink-0" />
                <span className="px-2 py-0.5 rounded-md bg-success text-on-success mono-sm">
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
                aria-label="Dismiss order confirmation"
                className="p-1 rounded-lg hover:bg-success/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Search & Filter Toolbar */}
          <div className="saas-card p-3.5 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search coffee, tea, or SKU..."
                  className="w-full h-10 pl-10 pr-8 rounded-xl bg-surface-container-low border border-transparent text-on-surface body-md placeholder:text-on-surface-variant/70 focus:outline-none focus:bg-surface-container-lowest focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setInStockOnly((prev) => !prev)}
                className={`h-10 px-3.5 rounded-xl label-sm font-medium border transition-colors cursor-pointer ${
                  inStockOnly
                    ? 'bg-accent-soft text-secondary border-accent/40'
                    : 'bg-surface-container-low text-on-surface-variant border-transparent hover:text-on-surface'
                }`}
              >
                {inStockOnly ? 'In Stock Only ✓' : 'In Stock Only'}
              </button>
            </div>

            <CategoryRail
              categories={categories}
              products={products}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={setSelectedCategoryId}
            />
          </div>

          <DrinkCatalogList
            activeCategoryName={activeCategoryName}
            products={filteredProducts}
            isLoading={isLoading}
            cartQtyByProductId={cart.cartQtyByProductId}
            getRemainingStock={cart.getRemainingStock}
            onQuickAdd={handleQuickAdd}
            onOpenCustomize={handleOpenCustomize}
            onResetFilters={() => {
              setSearchQuery('');
              setSelectedCategoryId('all');
              setInStockOnly(false);
            }}
          />
        </section>

        {/* Right Area: Shopping Cart */}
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
            showToast({
              title: 'Order cart cleared',
              tone: 'info',
              duration: 1800,
            });
          }}
          onEditItem={handleEditCartItem}
          onStepItemQty={handleStepCartQty}
          onRemoveItem={handleRemoveCartItem}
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
          onKhqrPaymentChange={setActiveKhqrPayment}
          onClose={() => {
            setActiveKhqrPayment(null);
            setIsCheckoutOpen(false);
          }}
          onOrderComplete={handleOrderComplete}
        />
      )}

      {completedReceiptOrder && (
        <ReceiptModal
          orderId={completedReceiptOrder.id}
          initialOrder={completedReceiptOrder}
          allowVoid={isAdmin}
          autoPrint
          onClose={() => setCompletedReceiptOrder(null)}
          onOrderVoided={() => loadCatalog({ silent: true })}
        />
      )}
    </StaffShell>
  );
}
