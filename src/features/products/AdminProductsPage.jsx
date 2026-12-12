import { useCallback, useEffect, useMemo, useState } from 'react';
import { StaffShell } from '../../components/ui/StaffShell';
import { categoriesApi, productsApi } from '../../lib/api';
import { formatKhr, formatUsd, usdToKhr } from '../../utils/currency';
import { CategoryManagerModal } from './CategoryManagerModal';
import { ProductFormModal } from './ProductFormModal';

export function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'hidden' | 'low_stock'

  // Modals & per-card busy state
  const [editingProduct, setEditingProduct] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [busyProductIds, setBusyProductIds] = useState(() => new Set());

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsLoading(true);
    setErrorMessage('');
    try {
      const [catsRes, prodsRes] = await Promise.all([
        categoriesApi.list({ withCounts: true }),
        productsApi.list(),
      ]);
      setCategories(Array.isArray(catsRes) ? catsRes : []);
      setProducts(Array.isArray(prodsRes?.data) ? prodsRes.data : []);
    } catch (err) {
      setErrorMessage(
        err?.message || 'Failed to load menu products and categories.'
      );
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([categoriesApi.list({ withCounts: true }), productsApi.list()])
      .then(([catsRes, prodsRes]) => {
        if (!cancelled) {
          setCategories(Array.isArray(catsRes) ? catsRes : []);
          setProducts(Array.isArray(prodsRes?.data) ? prodsRes.data : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(
            err?.message || 'Failed to load menu products and categories.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function setProductBusy(id, busy) {
    setBusyProductIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const stats = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.is_active).length;
    const hidden = total - active;
    const lowStock = products.filter(
      (p) => p.stock_qty <= p.low_stock_limit
    ).length;
    return { total, active, hidden, lowStock };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      if (
        selectedCategoryId !== 'all' &&
        Number(product.category_id) !== Number(selectedCategoryId)
      ) {
        return false;
      }

      if (statusFilter === 'active' && !product.is_active) return false;
      if (statusFilter === 'hidden' && product.is_active) return false;
      if (
        statusFilter === 'low_stock' &&
        product.stock_qty > product.low_stock_limit
      ) {
        return false;
      }

      if (term) {
        const matchesName = product.name?.toLowerCase().includes(term);
        const matchesSku = product.sku?.toLowerCase().includes(term);
        if (!matchesName && !matchesSku) return false;
      }

      return true;
    });
  }, [products, selectedCategoryId, statusFilter, searchQuery]);

  async function handleAdjustStock(product, delta) {
    const nextQty = Math.max(0, Number(product.stock_qty) + delta);
    if (nextQty === product.stock_qty) return;

    setProductBusy(product.id, true);
    setErrorMessage('');
    try {
      const res = await productsApi.update(product.id, { stock_qty: nextQty });
      if (res?.data) {
        setProducts((prev) =>
          prev.map((item) => (item.id === product.id ? res.data : item))
        );
      }
    } catch (err) {
      setErrorMessage(err?.message || `Failed to update stock for ${product.name}.`);
    } finally {
      setProductBusy(product.id, false);
    }
  }

  async function handleToggleVisibility(product) {
    setProductBusy(product.id, true);
    setErrorMessage('');
    try {
      const res = await productsApi.update(product.id, {
        is_active: !product.is_active,
      });
      if (res?.data) {
        setProducts((prev) =>
          prev.map((item) => (item.id === product.id ? res.data : item))
        );
      }
    } catch (err) {
      setErrorMessage(
        err?.message || `Failed to update visibility for ${product.name}.`
      );
    } finally {
      setProductBusy(product.id, false);
    }
  }

  async function handleCreateProduct(payload) {
    await productsApi.create(payload);
    setIsCreateOpen(false);
    await loadData({ silent: true });
  }

  async function handleUpdateProduct(payload) {
    if (!editingProduct) return;
    await productsApi.update(editingProduct.id, payload);
    setEditingProduct(null);
    await loadData({ silent: true });
  }

  async function handleDeleteProduct(productId) {
    await productsApi.remove(productId);
    setEditingProduct(null);
    await loadData({ silent: true });
  }

  async function handleHideInstead(product) {
    await handleToggleVisibility(product);
    setEditingProduct(null);
  }

  return (
    <StaffShell
      title="Menu & Stock Manager"
      subtitle="Admin-Only • Add/Edit/Hide Drinks, Categories & Stock Restock"
    >
      <div className="space-y-5">
        {/* Top Summary & Actions */}
        <div className="rounded-3xl bg-surface-container-lowest p-5 sm:p-6 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
            <div className="rounded-2xl bg-surface-container-low px-4 py-3">
              <p className="label-sm text-on-surface-variant">Total Drinks</p>
              <p className="headline-md mono-sm text-on-surface mt-0.5">
                {stats.total}
              </p>
            </div>
            <div className="rounded-2xl bg-surface-container-low px-4 py-3">
              <p className="label-sm text-on-surface-variant">Active / Hidden</p>
              <p className="headline-md mono-sm text-on-surface mt-0.5">
                {stats.active}{' '}
                <span className="text-on-surface-variant text-sm">
                  / {stats.hidden}
                </span>
              </p>
            </div>
            <div className="rounded-2xl bg-surface-container-low px-4 py-3">
              <p className="label-sm text-on-surface-variant">Categories</p>
              <p className="headline-md mono-sm text-on-surface mt-0.5">
                {categories.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'low_stock' ? 'all' : 'low_stock'
                )
              }
              className={`rounded-2xl px-4 py-3 text-left transition-all duration-100 cursor-pointer ${
                stats.lowStock > 0
                  ? 'bg-error-container text-error'
                  : 'bg-surface-container-low text-on-surface'
              } ${
                statusFilter === 'low_stock'
                  ? 'ring-2 ring-error/50'
                  : ''
              }`}
            >
              <p className="label-sm opacity-90">Low-Stock Alerts</p>
              <p className="headline-md mono-sm mt-0.5">{stats.lowStock}</p>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              className="h-11 px-5 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface label-md hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              Manage Categories
            </button>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="h-11 px-6 rounded-full bg-primary text-on-primary label-lg hover:bg-primary-container transition-all duration-100 active:scale-[0.98] cursor-pointer"
            >
              + Add Drink
            </button>
          </div>
        </div>

        {/* Low-Stock Warning Banner */}
        {stats.lowStock > 0 && statusFilter !== 'low_stock' && (
          <div className="rounded-2xl bg-error-container px-5 py-3.5 text-error flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-error shrink-0" />
              <p className="body-sm font-medium">
                <span className="font-bold">{stats.lowStock}</span>{' '}
                {stats.lowStock === 1 ? 'drink is' : 'drinks are'} at or below{' '}
                <span className="mono-sm">low_stock_limit</span> and need restocking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStatusFilter('low_stock')}
              className="px-4 py-1.5 rounded-full bg-error text-on-error label-sm cursor-pointer"
            >
              Filter Low Stock
            </button>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-error-container px-5 py-3.5 text-error body-sm font-medium"
          >
            {errorMessage}
          </div>
        )}

        {/* Search + Category & Status Filter Bar */}
        <div className="rounded-3xl bg-surface-container-lowest p-4 sm:p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
            {/* Searchbar */}
            <div className="relative flex-1 max-w-md">
              <svg
                className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search drinks or SKU..."
                className="w-full h-11 pl-10 pr-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>

            {/* Status Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all', label: 'All Status' },
                { key: 'active', label: 'Active' },
                { key: 'hidden', label: 'Hidden' },
                { key: 'low_stock', label: `Low Stock (${stats.lowStock})` },
              ].map((chip) => {
                const active = statusFilter === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setStatusFilter(chip.key)}
                    className={`px-3.5 py-1.5 rounded-full label-sm transition-colors cursor-pointer ${
                      active
                        ? chip.key === 'low_stock'
                          ? 'bg-error text-on-error'
                          : 'bg-accent text-on-primary'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`px-4 py-1.5 rounded-full label-md transition-colors cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All Categories ({products.length})
            </button>
            {categories.map((cat) => {
              const isSelected = Number(selectedCategoryId) === Number(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`px-4 py-1.5 rounded-full label-md transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {cat.name} ({cat.products_count ?? 0})
                </button>
              );
            })}
          </div>
        </div>

        {/* Drink Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-3xl bg-surface-container-lowest p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-4"
              >
                <div className="flex gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-surface-container-low animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 rounded-full bg-surface-container-high animate-pulse" />
                    <div className="h-3 w-1/3 rounded-full bg-surface-container animate-pulse" />
                  </div>
                </div>
                <div className="h-14 rounded-2xl bg-surface-container-low animate-pulse" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-3xl bg-surface-container-lowest p-12 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] text-center space-y-3">
            <p className="headline-md text-on-surface">No drinks match filters</p>
            <p className="body-sm text-on-surface-variant">
              Try clearing your search or category filter, or add a new drink.
            </p>
            <div className="pt-2 flex justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategoryId('all');
                  setStatusFilter('all');
                }}
                className="px-5 py-2 rounded-full border border-outline-variant text-on-surface label-md cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="px-5 py-2 rounded-full bg-primary text-on-primary label-md cursor-pointer"
              >
                + Add Drink
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProducts.map((product) => {
              const isLowStock = product.stock_qty <= product.low_stock_limit;
              const isOut = product.stock_qty === 0;
              const isBusy = busyProductIds.has(product.id);
              const priceKhr = usdToKhr(product.price);

              return (
                <article
                  key={product.id}
                  className={`rounded-3xl bg-surface-container-lowest p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex flex-col justify-between gap-4 transition-opacity ${
                    !product.is_active ? 'opacity-75' : ''
                  }`}
                >
                  {/* Top: Thumbnail + Title + Status */}
                  <div className="flex items-start gap-3.5">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-16 h-16 rounded-2xl object-cover bg-surface-container-low shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-accent-soft text-secondary flex items-center justify-center title-md shrink-0">
                        {product.name?.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="title-md text-on-surface truncate">
                          {product.name}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full label-sm shrink-0 ${
                            product.is_active
                              ? 'bg-accent-soft text-secondary'
                              : 'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          {product.is_active ? 'Active' : 'Hidden'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="mono-sm text-[11px] text-on-surface-variant">
                          {product.sku}
                        </span>
                        <span className="text-outline-variant">•</span>
                        <span className="label-sm text-on-surface-variant">
                          {product.category?.name ?? 'Uncategorized'}
                        </span>
                      </div>

                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="title-md mono-sm text-on-surface">
                          {formatUsd(product.price)}
                        </span>
                        <span className="mono-sm text-[11px] text-on-surface-variant">
                          {formatKhr(priceKhr)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stock Well & Low-Stock Warning */}
                  <div
                    className={`rounded-2xl p-3.5 space-y-2.5 ${
                      isLowStock ? 'bg-error-container/65' : 'bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`label-sm font-semibold ${
                            isLowStock ? 'text-error' : 'text-on-surface'
                          }`}
                        >
                          {isOut
                            ? 'Out of Stock'
                            : isLowStock
                              ? 'Low Stock Warning'
                              : 'In Stock'}
                        </span>
                        <span className="mono-sm text-[11px] text-on-surface-variant">
                          (min {product.low_stock_limit})
                        </span>
                      </div>

                      <span
                        className={`mono-sm font-semibold ${
                          isLowStock ? 'text-error' : 'text-on-surface'
                        }`}
                      >
                        {product.stock_qty} qty
                      </span>
                    </div>

                    {/* Restock Steppers */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy || product.stock_qty <= 0}
                          onClick={() => handleAdjustStock(product, -1)}
                          aria-label={`Decrease ${product.name} stock`}
                          className="w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface label-md flex items-center justify-center hover:bg-surface-container disabled:opacity-40 cursor-pointer"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAdjustStock(product, 1)}
                          aria-label={`Increase ${product.name} stock`}
                          className="w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface label-md flex items-center justify-center hover:bg-surface-container disabled:opacity-40 cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {[5, 10].map((amount) => (
                          <button
                            key={amount}
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAdjustStock(product, amount)}
                            className="px-2.5 py-1 rounded-full bg-accent text-on-primary label-sm hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                          >
                            +{amount}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleVisibility(product)}
                      className="px-4 py-2 rounded-full border border-outline-variant text-on-surface label-sm hover:bg-surface-container-low disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {product.is_active ? 'Hide Drink' : 'Show Drink'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setEditingProduct(product)}
                      className="px-4 py-2 rounded-full bg-primary text-on-primary label-sm hover:bg-primary-container disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      Edit Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Drink Modal */}
      {(isCreateOpen || editingProduct) && (
        <ProductFormModal
          product={editingProduct}
          categories={categories}
          onClose={() => {
            setIsCreateOpen(false);
            setEditingProduct(null);
          }}
          onSave={editingProduct ? handleUpdateProduct : handleCreateProduct}
          onDelete={handleDeleteProduct}
          onHideInstead={handleHideInstead}
        />
      )}

      {/* Manage Categories Modal */}
      {isCategoryModalOpen && (
        <CategoryManagerModal
          categories={categories}
          onClose={() => setIsCategoryModalOpen(false)}
          onChanged={() => loadData({ silent: true })}
        />
      )}
    </StaffShell>
  );
}
