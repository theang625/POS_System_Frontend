import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coffee,
  FolderOpen,
  LayoutGrid,
  List,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ProductImage } from '../../components/ui/ProductImage';
import { StaffShell } from '../../components/ui/StaffShell';
import { useToast } from '../../components/ui/ToastContext';
import { categoriesApi, productsApi } from '../../lib/api';
import { formatKhr, formatUsd, usdToKhr } from '../../utils/currency';
import { CategoryManagerModal } from './CategoryManagerModal';
import { ProductFormModal } from './ProductFormModal';

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Filters & View Mode
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'hidden' | 'low_stock'
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'

  // Modals & per-card busy state
  const [editingProduct, setEditingProduct] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [busyProductIds, setBusyProductIds] = useState(() => new Set());
  const [deletingProduct, setDeletingProduct] = useState(null);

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
      showToast({
        title: `Stock updated: ${product.name}`,
        description: `Quantity is now ${nextQty}`,
        tone: 'success',
        duration: 1800,
      });
    } catch (err) {
      setErrorMessage(
        err?.message || `Failed to update stock for ${product.name}.`
      );
    } finally {
      setProductBusy(product.id, false);
    }
  }

  async function handleToggleVisibility(product) {
    setProductBusy(product.id, true);
    setErrorMessage('');
    try {
      const nextActive = !product.is_active;
      const res = await productsApi.update(product.id, {
        is_active: nextActive,
      });
      if (res?.data) {
        setProducts((prev) =>
          prev.map((item) => (item.id === product.id ? res.data : item))
        );
      }
      showToast({
        title: nextActive ? `${product.name} activated` : `${product.name} set inactive`,
        tone: 'info',
        duration: 2000,
      });
    } catch (err) {
      setErrorMessage(
        err?.message || `Failed to update status for ${product.name}.`
      );
    } finally {
      setProductBusy(product.id, false);
    }
  }

  async function handleCreateProduct({ payload, imageFile, onUploadProgress }) {
    const created = await productsApi.create(payload);
    const createdId = created?.data?.id ?? created?.id;
    if (imageFile && createdId) {
      await productsApi.uploadImage(createdId, imageFile, onUploadProgress);
    }
    setIsCreateOpen(false);
    showToast({
      title: 'Product created',
      description: `${payload.name} added to catalog.`,
      tone: 'success',
    });
    await loadData({ silent: true });
  }

  async function handleUpdateProduct({
    payload,
    imageFile,
    removeImage,
    onUploadProgress,
  }) {
    if (!editingProduct) return;
    await productsApi.update(editingProduct.id, payload);
    if (imageFile) {
      await productsApi.uploadImage(
        editingProduct.id,
        imageFile,
        onUploadProgress
      );
    } else if (removeImage) {
      await productsApi.deleteImage(editingProduct.id);
    }
    setEditingProduct(null);
    showToast({
      title: 'Product updated',
      description: `${payload.name} changes saved.`,
      tone: 'success',
    });
    await loadData({ silent: true });
  }

  async function handleDeleteProduct(productId) {
    await productsApi.remove(productId);
    setEditingProduct(null);
    setDeletingProduct(null);
    showToast({
      title: 'Product deleted',
      tone: 'info',
    });
    await loadData({ silent: true });
  }

  async function handleConfirmInlineDelete() {
    if (!deletingProduct) return;
    setProductBusy(deletingProduct.id, true);
    setErrorMessage('');
    try {
      await handleDeleteProduct(deletingProduct.id);
    } catch (err) {
      const target = deletingProduct;
      setDeletingProduct(null);
      if (err?.status === 409) {
        setErrorMessage(
          `Cannot delete "${target.name}" because it has order history. You can set it inactive instead.`
        );
      } else {
        setErrorMessage(err?.message || 'Could not delete product.');
      }
    } finally {
      setProductBusy(deletingProduct.id, false);
    }
  }

  async function handleHideInstead(product) {
    await handleToggleVisibility(product);
    setEditingProduct(null);
  }

  return (
    <StaffShell
      title="Products & Inventory"
      subtitle="Manage menu items, pricing, categories, and stock levels"
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="h-9 px-3.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface label-md font-medium hover:bg-surface-container-low inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FolderOpen className="w-4 h-4 text-on-surface-variant" />
            <span className="hidden sm:inline">Categories</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="h-9 px-4 rounded-xl bg-primary text-on-primary label-md font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Product Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="saas-card p-4 flex items-center justify-between gap-3">
            <div>
              <p className="label-sm text-on-surface-variant">Total Products</p>
              <p className="headline-lg mono-sm text-on-surface mt-1">
                {stats.total}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container-low text-primary flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
          </div>

          <div className="saas-card p-4 flex items-center justify-between gap-3">
            <div>
              <p className="label-sm text-on-surface-variant">Active / Inactive</p>
              <p className="headline-lg mono-sm text-on-surface mt-1">
                {stats.active}{' '}
                <span className="text-sm text-on-surface-variant font-normal">
                  / {stats.hidden}
                </span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-success-container text-success flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="saas-card p-4 flex items-center justify-between gap-3">
            <div>
              <p className="label-sm text-on-surface-variant">Categories</p>
              <p className="headline-lg mono-sm text-on-surface mt-1">
                {categories.length}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <FolderOpen className="w-5 h-5" />
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) =>
                prev === 'low_stock' ? 'all' : 'low_stock'
              )
            }
            className={`saas-card p-4 flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
              statusFilter === 'low_stock'
                ? 'ring-2 ring-error/40 border-error/40'
                : ''
            }`}
          >
            <div>
              <p className="label-sm text-on-surface-variant">Low-Stock Alerts</p>
              <p
                className={`headline-lg mono-sm mt-1 ${
                  stats.lowStock > 0 ? 'text-error' : 'text-on-surface'
                }`}
              >
                {stats.lowStock}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                stats.lowStock > 0
                  ? 'bg-error-container text-error'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
          </button>
        </div>

        {/* Low-Stock Warning Banner */}
        {stats.lowStock > 0 && statusFilter !== 'low_stock' && (
          <div className="rounded-xl bg-warning-container border border-warning/25 px-4 py-3 text-on-warning-container flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4.5 h-4.5 text-warning shrink-0" />
              <p className="body-sm font-medium">
                <span className="font-bold">{stats.lowStock}</span>{' '}
                {stats.lowStock === 1 ? 'product is' : 'products are'} at or below
                their low-stock threshold and need restocking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStatusFilter('low_stock')}
              className="h-8 px-3.5 rounded-lg bg-warning text-on-warning label-sm font-semibold cursor-pointer"
            >
              View Low Stock
            </button>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-error-container border border-error/20 px-4 py-3 text-error body-sm font-medium"
          >
            {errorMessage}
          </div>
        )}

        {/* Search + Category & Stock Filter Toolbar */}
        <div className="saas-card p-4 space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
            {/* Searchbar */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by name or SKU..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-surface-container-low border border-transparent text-on-surface body-md placeholder:text-on-surface-variant/65 focus:outline-none focus:bg-surface-container-lowest focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Status & Stock Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'active', label: 'Active' },
                  { key: 'hidden', label: 'Inactive' },
                  { key: 'low_stock', label: `Low Stock (${stats.lowStock})` },
                ].map((chip) => {
                  const active = statusFilter === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setStatusFilter(chip.key)}
                      className={`h-8.5 px-3 rounded-lg label-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? chip.key === 'low_stock'
                            ? 'bg-error text-on-error'
                            : 'bg-primary text-on-primary'
                          : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              {/* View Switcher */}
              <div className="hidden md:flex items-center p-0.5 rounded-lg bg-surface-container-low border border-outline-variant/60 ml-1">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Table view"
                  title="Table view"
                  className={`w-8 h-7.5 rounded-md flex items-center justify-center cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  title="Grid view"
                  className={`w-8 h-7.5 rounded-md flex items-center justify-center cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`h-8 px-3 rounded-lg label-sm font-medium shrink-0 transition-colors cursor-pointer border ${
                selectedCategoryId === 'all'
                  ? 'bg-accent-soft text-secondary border-accent/40'
                  : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:text-on-surface'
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
                  className={`h-8 px-3 rounded-lg label-sm font-medium shrink-0 transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-accent-soft text-secondary border-accent/40'
                      : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:text-on-surface'
                  }`}
                >
                  {cat.name} ({cat.products_count ?? 0})
                </button>
              );
            })}
          </div>
        </div>

        {/* Product List / Table / Grid */}
        {isLoading ? (
          <div className="saas-card p-5 space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="h-14 rounded-xl bg-surface-container-low animate-pulse"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="saas-card p-12 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-surface-container-low text-on-surface-variant flex items-center justify-center">
              <Coffee className="w-6 h-6" />
            </div>
            <p className="headline-md text-on-surface">No products match filters</p>
            <p className="body-sm text-on-surface-variant">
              Try clearing your search or category filter, or add a new product.
            </p>
            <div className="pt-2 flex justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategoryId('all');
                  setStatusFilter('all');
                }}
                className="h-9 px-4 rounded-xl border border-outline-variant text-on-surface label-md cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="h-9 px-4 rounded-xl bg-primary text-on-primary label-md cursor-pointer"
              >
                + Add Product
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            {viewMode === 'table' && (
              <div className="hidden md:block saas-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface-container-low/60">
                        <th className="py-3 px-4 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                          Product
                        </th>
                        <th className="py-3 px-4 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                          Category
                        </th>
                        <th className="py-3 px-4 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                          Price
                        </th>
                        <th className="py-3 px-4 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                          Stock Management
                        </th>
                        <th className="py-3 px-4 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                          Status
                        </th>
                        <th className="py-3 px-4 label-sm uppercase tracking-wider text-on-surface-variant font-semibold text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/60">
                      {filteredProducts.map((product) => {
                        const isLowStock =
                          product.stock_qty <= product.low_stock_limit;
                        const isOut = product.stock_qty === 0;
                        const isBusy = busyProductIds.has(product.id);
                        const priceKhr = usdToKhr(product.price);

                        return (
                          <tr
                            key={product.id}
                            className={`transition-colors hover:bg-surface-container-low/40 ${
                              !product.is_active ? 'opacity-70' : ''
                            }`}
                          >
                            {/* Product */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3 min-w-0">
                                <ProductImage
                                  src={product.image_url}
                                  alt={product.name}
                                  fallbackLabel={product.name?.slice(0, 2).toUpperCase()}
                                  className="w-11 h-11 rounded-xl border border-outline-variant/60 shrink-0"
                                  iconClassName="w-4 h-4"
                                />
                                <div className="min-w-0">
                                  <p className="title-sm text-on-surface truncate">
                                    {product.name}
                                  </p>
                                  <p className="mono-sm text-[11px] text-on-surface-variant">
                                    {product.sku}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Category */}
                            <td className="py-3.5 px-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface-variant label-sm">
                                {product.category?.name ?? 'Uncategorized'}
                              </span>
                            </td>

                            {/* Price */}
                            <td className="py-3.5 px-4">
                              <p className="mono-sm font-semibold text-on-surface">
                                {formatUsd(product.price)}
                              </p>
                              <p className="mono-sm text-[11px] text-on-surface-variant">
                                {formatKhr(priceKhr)}
                              </p>
                            </td>

                            {/* Stock Management */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md mono-sm font-semibold min-w-12 text-center ${
                                    isOut
                                      ? 'bg-error-container text-error'
                                      : isLowStock
                                        ? 'bg-warning-container text-warning'
                                        : 'bg-surface-container-low text-on-surface'
                                  }`}
                                >
                                  {product.stock_qty}
                                </span>

                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isBusy || product.stock_qty <= 0}
                                    onClick={() => handleAdjustStock(product, -1)}
                                    aria-label={`Decrease ${product.name} stock`}
                                    className="w-7 h-7 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low disabled:opacity-40 flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleAdjustStock(product, 1)}
                                    aria-label={`Increase ${product.name} stock`}
                                    className="w-7 h-7 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low disabled:opacity-40 flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleAdjustStock(product, 5)}
                                    className="h-7 px-2 rounded-lg bg-accent-soft text-secondary label-sm font-semibold hover:bg-accent hover:text-on-primary disabled:opacity-40 transition-colors cursor-pointer"
                                  >
                                    +5
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleAdjustStock(product, 10)}
                                    className="h-7 px-2 rounded-lg bg-accent-soft text-secondary label-sm font-semibold hover:bg-accent hover:text-on-primary disabled:opacity-40 transition-colors cursor-pointer"
                                  >
                                    +10
                                  </button>
                                </div>
                              </div>
                            </td>

                            {/* Active / Inactive Switch */}
                            <td className="py-3.5 px-4">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={product.is_active}
                                disabled={isBusy}
                                onClick={() => handleToggleVisibility(product)}
                                className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                              >
                                <span
                                  className={`relative w-9 h-5 rounded-full transition-colors ${
                                    product.is_active
                                      ? 'bg-success'
                                      : 'bg-outline/40'
                                  }`}
                                >
                                  <span
                                    className={`block w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform mt-0.75 ${
                                      product.is_active
                                        ? 'translate-x-4.5'
                                        : 'translate-x-1'
                                    }`}
                                  />
                                </span>
                                <span
                                  className={`label-sm font-medium ${
                                    product.is_active
                                      ? 'text-success'
                                      : 'text-on-surface-variant'
                                  }`}
                                >
                                  {product.is_active ? 'Active' : 'Inactive'}
                                </span>
                              </button>
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setEditingProduct(product)}
                                  className="h-8 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface label-sm font-medium hover:bg-surface-container-low inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setDeletingProduct(product)}
                                  aria-label={`Delete ${product.name}`}
                                  className="w-8 h-8 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/70 flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Grid View (always shown on mobile, optional on desktop) */}
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${
                viewMode === 'table' ? 'md:hidden' : ''
              }`}
            >
              {filteredProducts.map((product) => {
                const isLowStock = product.stock_qty <= product.low_stock_limit;
                const isOut = product.stock_qty === 0;
                const isBusy = busyProductIds.has(product.id);
                const priceKhr = usdToKhr(product.price);

                return (
                  <article
                    key={product.id}
                    className={`saas-card p-4 flex flex-col justify-between gap-4 transition-opacity ${
                      !product.is_active ? 'opacity-75' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <ProductImage
                        src={product.image_url}
                        alt={product.name}
                        fallbackLabel={product.name?.slice(0, 2).toUpperCase()}
                        className="w-14 h-14 rounded-xl border border-outline-variant/60 shrink-0"
                        iconClassName="w-5 h-5"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="title-md text-on-surface truncate">
                            {product.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-md label-sm shrink-0 font-medium ${
                              product.is_active
                                ? 'bg-success-container text-success'
                                : 'bg-surface-container-high text-on-surface-variant'
                            }`}
                          >
                            {product.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>

                        <p className="label-sm text-on-surface-variant mt-0.5">
                          {product.sku} • {product.category?.name ?? 'Uncategorized'}
                        </p>

                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="title-sm mono-sm text-on-surface">
                            {formatUsd(product.price)}
                          </span>
                          <span className="mono-sm text-[11px] text-on-surface-variant">
                            {formatKhr(priceKhr)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`rounded-xl p-3 space-y-2 border ${
                        isOut
                          ? 'bg-error-container/50 border-error/20'
                          : isLowStock
                            ? 'bg-warning-container/50 border-warning/20'
                            : 'bg-surface-container-low border-outline-variant/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`label-sm font-semibold ${
                            isOut
                              ? 'text-error'
                              : isLowStock
                                ? 'text-warning'
                                : 'text-on-surface'
                          }`}
                        >
                          {isOut
                            ? 'Out of Stock'
                            : isLowStock
                              ? 'Low Stock Warning'
                              : 'In Stock'}
                        </span>
                        <span className="mono-sm font-semibold text-on-surface">
                          {product.stock_qty} qty
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy || product.stock_qty <= 0}
                            onClick={() => handleAdjustStock(product, -1)}
                            className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAdjustStock(product, 1)}
                            className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {[5, 10].map((amount) => (
                            <button
                              key={amount}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAdjustStock(product, amount)}
                              className="h-8 px-2.5 rounded-lg bg-accent text-on-primary label-sm font-semibold hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
                            >
                              +{amount}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleVisibility(product)}
                        className="h-9 px-3.5 rounded-xl border border-outline-variant text-on-surface label-sm font-medium hover:bg-surface-container-low cursor-pointer"
                      >
                        {product.is_active ? 'Set Inactive' : 'Set Active'}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setDeletingProduct(product)}
                          aria-label={`Delete ${product.name}`}
                          className="w-9 h-9 rounded-xl border border-outline-variant text-error hover:bg-error-container/60 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setEditingProduct(product)}
                          className="h-9 px-4 rounded-xl bg-primary text-on-primary label-sm font-medium hover:bg-primary-container cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Product Modal */}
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

      {/* Confirm Inline Delete */}
      <ConfirmDialog
        open={Boolean(deletingProduct)}
        title="Delete Product"
        description={`Are you sure you want to delete "${deletingProduct?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Product"
        isBusy={
          deletingProduct ? busyProductIds.has(deletingProduct.id) : false
        }
        onCancel={() => setDeletingProduct(null)}
        onConfirm={handleConfirmInlineDelete}
      />
    </StaffShell>
  );
}
