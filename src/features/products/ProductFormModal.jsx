import { useState } from 'react';
import { formatKhr, usdToKhr } from '../../utils/currency';

export function ProductFormModal({
  product,
  categories,
  onClose,
  onSave,
  onDelete,
  onHideInstead,
}) {
  const isEditing = Boolean(product);

  const [name, setName] = useState(product?.name ?? '');
  const [sku, setSku] = useState(product?.sku ?? '');
  const [categoryId, setCategoryId] = useState(
    product?.category_id ? String(product.category_id) : categories[0]?.id ? String(categories[0].id) : ''
  );
  const [price, setPrice] = useState(
    product?.price !== undefined ? String(Number(product.price).toFixed(2)) : '2.50'
  );
  const [stockQty, setStockQty] = useState(
    product?.stock_qty !== undefined ? String(product.stock_qty) : '20'
  );
  const [lowStockLimit, setLowStockLimit] = useState(
    product?.low_stock_limit !== undefined ? String(product.low_stock_limit) : '5'
  );
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? '');
  const [isActive, setIsActive] = useState(product?.is_active ?? true);

  const [errorMessage, setErrorMessage] = useState('');
  const [deleteConflict, setDeleteConflict] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const previewKhr = formatKhr(usdToKhr(price));

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setDeleteConflict(false);

    if (!name.trim() || !sku.trim() || !categoryId) {
      setErrorMessage('Drink name, SKU, and category are required.');
      return;
    }

    const parsedPrice = Number(price);
    const parsedStock = Number.parseInt(stockQty, 10);
    const parsedLimit = Number.parseInt(lowStockLimit, 10);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setErrorMessage('Price must be a valid non-negative USD amount.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setErrorMessage('Stock quantity must be 0 or greater.');
      return;
    }
    if (!Number.isInteger(parsedLimit) || parsedLimit < 0) {
      setErrorMessage('Low-stock limit must be 0 or greater.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        category_id: Number(categoryId),
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        price: Number(parsedPrice.toFixed(2)),
        stock_qty: parsedStock,
        low_stock_limit: parsedLimit,
        image_url: imageUrl.trim() || null,
        is_active: isActive,
      });
    } catch (err) {
      if (err?.status === 422 && err?.data?.errors) {
        const firstField = Object.values(err.data.errors)[0];
        setErrorMessage(
          Array.isArray(firstField) ? firstField[0] : 'Validation failed.'
        );
      } else {
        setErrorMessage(err?.message || 'Could not save drink.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteClick() {
    if (!product || !onDelete) return;
    setErrorMessage('');
    setDeleteConflict(false);
    setIsDeleting(true);
    try {
      await onDelete(product.id);
    } catch (err) {
      if (err?.status === 409) {
        setDeleteConflict(true);
        setErrorMessage(
          err.message ||
            'Cannot delete product with existing order history. Hide it instead.'
        );
      } else {
        setErrorMessage(err?.message || 'Could not delete drink.');
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-surface-container-lowest p-6 sm:p-7 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.12)] space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft text-secondary label-sm mb-1.5">
              {isEditing ? 'Edit Menu Item' : 'New Menu Item'}
            </span>
            <h2 id="product-modal-title" className="headline-md text-on-surface">
              {isEditing ? `Edit ${product.name}` : 'Add New Drink'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-error-container px-4 py-3 text-error space-y-2"
          >
            <p className="body-sm font-medium">{errorMessage}</p>
            {deleteConflict && product?.is_active && onHideInstead && (
              <button
                type="button"
                onClick={() => onHideInstead(product)}
                className="px-3 py-1.5 rounded-full bg-primary text-on-primary label-sm cursor-pointer"
              >
                Hide Drink Instead
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="drink-name" className="block label-md text-on-surface">
                Drink Name
              </label>
              <input
                id="drink-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Iced Caramel Latte"
                className="w-full h-11 px-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="drink-sku" className="block label-md text-on-surface">
                SKU Code
              </label>
              <input
                id="drink-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g., LAT-02"
                className="w-full h-11 px-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="drink-category"
                className="block label-md text-on-surface"
              >
                Category
              </label>
              <select
                id="drink-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 px-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                required
              >
                {categories.length === 0 && (
                  <option value="">No categories available</option>
                )}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="drink-price"
                  className="block label-md text-on-surface"
                >
                  Price (USD)
                </label>
                <span className="mono-sm text-secondary">{previewKhr}</span>
              </div>
              <input
                id="drink-price"
                type="number"
                step="0.05"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full h-11 px-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="drink-stock"
                  className="block label-md text-on-surface"
                >
                  Stock Qty
                </label>
                <input
                  id="drink-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="w-full h-11 px-3 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="drink-low-limit"
                  className="block label-md text-on-surface"
                >
                  Low Limit
                </label>
                <input
                  id="drink-low-limit"
                  type="number"
                  min="0"
                  step="1"
                  value={lowStockLimit}
                  onChange={(e) => setLowStockLimit(e.target.value)}
                  className="w-full h-11 px-3 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  required
                />
              </div>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="drink-image-url"
                className="block label-md text-on-surface"
              >
                Image URL <span className="text-on-surface-variant">(optional)</span>
              </label>
              <input
                id="drink-image-url"
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/iced-latte.jpg"
                className="w-full h-11 px-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>
          </div>

          {/* Visibility Toggle */}
          <div className="rounded-2xl bg-surface-container-low px-4 py-3 flex items-center justify-between gap-4">
            <div>
              <p className="title-sm text-on-surface">Show on Cashier POS</p>
              <p className="body-sm text-on-surface-variant">
                Hidden drinks remain in order history but cannot be ordered.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((prev) => !prev)}
              className={`relative w-12 h-7 rounded-full transition-colors duration-100 cursor-pointer shrink-0 ${
                isActive ? 'bg-accent' : 'bg-outline/40'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-100 ${
                  isActive ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            {isEditing ? (
              <button
                type="button"
                onClick={handleDeleteClick}
                disabled={isDeleting || isSaving}
                className="px-4 py-2.5 rounded-full bg-error-container text-error label-md hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface label-md hover:bg-surface-container-low cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || isDeleting}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-60 cursor-pointer"
              >
                {isSaving
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Create Drink'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
