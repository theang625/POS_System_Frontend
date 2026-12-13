import { useEffect, useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ProductImage } from '../../components/ui/ProductImage';
import { formatKhr, usdToKhr } from '../../utils/currency';
import {
  compressProductImage,
  formatFileSize,
  MAX_IMAGE_MB,
  validateProductImageFile,
} from '../../utils/imageUpload';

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
    product?.category_id
      ? String(product.category_id)
      : categories[0]?.id
        ? String(categories[0].id)
        : ''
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
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [imageMeta, setImageMeta] = useState('');
  const [imageError, setImageError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isActive, setIsActive] = useState(product?.is_active ?? true);
  const fileInputRef = useRef(null);

  const [errorMessage, setErrorMessage] = useState('');
  const [deleteConflict, setDeleteConflict] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const previewKhr = formatKhr(usdToKhr(price));
  const displayedPreviewSrc = removeExistingImage
    ? null
    : previewObjectUrl || imageUrl.trim() || null;

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  async function handleSelectFile(file) {
    setImageError('');
    const check = validateProductImageFile(file);
    if (!check.ok) {
      setImageError(check.error);
      return;
    }

    setIsCompressing(true);
    try {
      const optimized = await compressProductImage(file, {
        maxDimension: 900,
        quality: 0.82,
      });

      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
      const nextUrl = URL.createObjectURL(optimized);
      setSelectedImageFile(optimized);
      setPreviewObjectUrl(nextUrl);
      setRemoveExistingImage(false);

      if (optimized.size < file.size) {
        setImageMeta(
          `Optimized: ${formatFileSize(file.size)} → ${formatFileSize(optimized.size)}`
        );
      } else {
        setImageMeta(`Ready: ${formatFileSize(optimized.size)}`);
      }
    } catch {
      setImageError('Could not process this image. Please try another file.');
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleRemoveImage() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
    setSelectedImageFile(null);
    setImageUrl('');
    setImageMeta('');
    setImageError('');
    setRemoveExistingImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setDeleteConflict(false);

    if (!name.trim() || !sku.trim() || !categoryId) {
      setErrorMessage('Product name, SKU, and category are required.');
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
    setUploadProgress(0);
    try {
      const payload = {
        category_id: Number(categoryId),
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        price: Number(parsedPrice.toFixed(2)),
        stock_qty: parsedStock,
        low_stock_limit: parsedLimit,
        is_active: isActive,
      };

      // Only send image_url directly when not uploading a file or explicitly removing
      if (!selectedImageFile && !removeExistingImage) {
        payload.image_url = imageUrl.trim() || null;
      }

      await onSave({
        payload,
        imageFile: selectedImageFile,
        removeImage: removeExistingImage && !selectedImageFile,
        onUploadProgress: (pct) => setUploadProgress(pct),
      });
    } catch (err) {
      if (err?.status === 422 && err?.data?.errors) {
        const firstField = Object.values(err.data.errors)[0];
        setErrorMessage(
          Array.isArray(firstField) ? firstField[0] : 'Validation failed.'
        );
      } else {
        setErrorMessage(err?.message || 'Could not save product.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!product || !onDelete) return;
    setErrorMessage('');
    setDeleteConflict(false);
    setIsDeleting(true);
    try {
      await onDelete(product.id);
      setConfirmDeleteOpen(false);
    } catch (err) {
      setConfirmDeleteOpen(false);
      if (err?.status === 409) {
        setDeleteConflict(true);
        setErrorMessage(
          err.message ||
            'Cannot delete product with existing order history. Set it to inactive instead.'
        );
      } else {
        setErrorMessage(err?.message || 'Could not delete product.');
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-primary/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
      >
        <div className="w-full max-w-lg rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 shadow-[0_20px_48px_-12px_rgba(44,30,24,0.22)] space-y-5 max-h-[92vh] overflow-y-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-accent-soft text-secondary label-sm mb-1">
                {isEditing ? 'Edit Product' : 'New Product'}
              </span>
              <h2 id="product-modal-title" className="headline-md text-on-surface">
                {isEditing ? `Edit ${product.name}` : 'Add New Product'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-8 h-8 rounded-lg border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-error-container border border-error/20 px-4 py-3 text-error space-y-2"
            >
              <p className="body-sm font-medium">{errorMessage}</p>
              {deleteConflict && product?.is_active && onHideInstead && (
                <button
                  type="button"
                  onClick={() => onHideInstead(product)}
                  className="px-3 py-1.5 rounded-lg bg-primary text-on-primary label-sm cursor-pointer"
                >
                  Set Inactive Instead
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="drink-name" className="block label-md font-medium text-on-surface">
                  Product Name
                </label>
                <input
                  id="drink-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Iced Caramel Latte"
                  className="w-full h-10 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="drink-sku" className="block label-md font-medium text-on-surface">
                  SKU Code
                </label>
                <input
                  id="drink-sku"
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g., LAT-02"
                  className="w-full h-10 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="drink-category"
                  className="block label-md font-medium text-on-surface"
                >
                  Category
                </label>
                <select
                  id="drink-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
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
                    className="block label-md font-medium text-on-surface"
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
                  className="w-full h-10 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="drink-stock"
                    className="block label-md font-medium text-on-surface"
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
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="drink-low-limit"
                    className="block label-md font-medium text-on-surface"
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
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface mono-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    required
                  />
                </div>
              </div>

              <div className="sm:col-span-2 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block label-md font-medium text-on-surface">
                    Product Image{' '}
                    <span className="text-on-surface-variant font-normal">
                      (JPG, PNG, WebP • max {MAX_IMAGE_MB}MB)
                    </span>
                  </label>
                  {imageMeta && (
                    <span className="label-sm text-success font-medium">
                      {imageMeta}
                    </span>
                  )}
                </div>

                {/* Image Upload Dropzone & Preview */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer?.files?.[0];
                    if (file) handleSelectFile(file);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-3.5 transition-colors flex flex-col sm:flex-row items-center gap-4 ${
                    isDragging
                      ? 'border-accent bg-accent-soft/60'
                      : 'border-outline-variant bg-surface-container-low/50'
                  }`}
                >
                  {/* Preview Thumbnail */}
                  <div className="w-24 h-24 rounded-xl overflow-hidden border border-outline-variant/70 shrink-0 bg-surface-container-lowest">
                    <ProductImage
                      src={displayedPreviewSrc}
                      alt={name || 'Product preview'}
                      fallbackLabel={sku || ''}
                      className="w-full h-full"
                      iconClassName="w-7 h-7"
                    />
                  </div>

                  {/* Controls */}
                  <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleSelectFile(file);
                      }}
                    />

                    <p className="body-sm text-on-surface-variant">
                      {isCompressing
                        ? 'Optimizing image...'
                        : displayedPreviewSrc
                          ? 'Preview ready. Replace or remove the photo anytime.'
                          : 'Drag and drop a product photo here, or browse from your device.'}
                    </p>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <button
                        type="button"
                        disabled={isSaving || isCompressing}
                        onClick={() => fileInputRef.current?.click()}
                        className="h-9 px-3.5 rounded-xl bg-primary text-on-primary label-sm font-semibold hover:bg-primary-container disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {displayedPreviewSrc ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Replace Image</span>
                          </>
                        ) : (
                          <>
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>Upload Image</span>
                          </>
                        )}
                      </button>

                      {displayedPreviewSrc && (
                        <button
                          type="button"
                          disabled={isSaving || isCompressing}
                          onClick={handleRemoveImage}
                          className="h-9 px-3 rounded-xl border border-error/30 bg-error-container/60 text-error label-sm font-medium hover:bg-error-container disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    {/* Upload Progress Bar */}
                    {isSaving && selectedImageFile && uploadProgress > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between label-sm text-on-surface-variant">
                          <span className="inline-flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            Uploading photo...
                          </span>
                          <span className="mono-sm">{uploadProgress}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-surface-container overflow-hidden">
                          <div
                            className="h-full bg-accent transition-all duration-150"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {imageError && (
                  <p role="alert" className="body-sm text-error font-medium">
                    {imageError}
                  </p>
                )}

                {/* Optional Image URL fallback */}
                <input
                  id="drink-image-url"
                  type="url"
                  value={removeExistingImage ? '' : imageUrl}
                  onChange={(e) => {
                    if (previewObjectUrl) {
                      URL.revokeObjectURL(previewObjectUrl);
                      setPreviewObjectUrl(null);
                    }
                    setSelectedImageFile(null);
                    setRemoveExistingImage(false);
                    setImageMeta('');
                    setImageUrl(e.target.value);
                  }}
                  placeholder="Or paste an image URL (optional)"
                  className="w-full h-9 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>
            </div>

            {/* Visibility Toggle */}
            <div className="rounded-xl bg-surface-container-low border border-outline-variant/60 px-4 py-3 flex items-center justify-between gap-4">
              <div>
                <p className="title-sm text-on-surface">Active on Cashier POS</p>
                <p className="body-sm text-on-surface-variant">
                  Inactive products remain in order history but cannot be ordered.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((prev) => !prev)}
                className={`relative w-11 h-6 rounded-full transition-colors duration-150 cursor-pointer shrink-0 ${
                  isActive ? 'bg-success' : 'bg-outline/40'
                }`}
              >
                <span
                  className={`block w-4.5 h-4.5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                    isActive ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Actions */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              {isEditing ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  disabled={isDeleting || isSaving}
                  className="h-10 px-3.5 rounded-xl bg-error-container text-error label-md font-medium hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-xl border border-outline-variant text-on-surface label-md hover:bg-surface-container-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isDeleting}
                  className="h-10 px-5 rounded-xl bg-primary text-on-primary label-lg hover:bg-primary-container disabled:opacity-60 cursor-pointer"
                >
                  {isSaving
                    ? 'Saving...'
                    : isEditing
                      ? 'Save Changes'
                      : 'Create Product'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Product"
        description={`Are you sure you want to permanently delete "${product?.name}"? If this product has order history, you will be prompted to set it inactive instead.`}
        confirmLabel="Delete Product"
        isBusy={isDeleting}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
