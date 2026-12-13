import { useState } from 'react';
import { formatKhr, formatUsd, roundUsd, usdToKhr } from '../../utils/currency';

export const SIZE_OPTIONS = [
  { value: 'S', label: 'Small', short: 'S' },
  { value: 'M', label: 'Medium', short: 'M' },
  { value: 'L', label: 'Large', short: 'L' },
];

export const SUGAR_OPTIONS = ['0%', '25%', '50%', '75%', '100%'];

export const ICE_OPTIONS = ['No Ice', 'Less Ice', 'Normal Ice', 'Extra Ice'];

export function buildOptionsNote({ size, sugar, ice, customNote }) {
  const parts = [`Size: ${size}`, `Sugar: ${sugar}`, `Ice: ${ice}`];
  const trimmed = customNote?.trim();
  if (trimmed) {
    parts.push(trimmed);
  }
  return parts.join(' • ');
}

export function DrinkOptionModal({
  product,
  initialValues,
  maxAvailable = 99,
  isEditing = false,
  onClose,
  onConfirm,
}) {
  const [size, setSize] = useState(initialValues?.size ?? 'M');
  const [sugar, setSugar] = useState(initialValues?.sugar ?? '100%');
  const [ice, setIce] = useState(initialValues?.ice ?? 'Normal Ice');
  const [customNote, setCustomNote] = useState(initialValues?.customNote ?? '');
  const [quantity, setQuantity] = useState(
    Math.min(Math.max(1, initialValues?.quantity ?? 1), Math.max(1, maxAvailable))
  );

  const unitPrice = roundUsd(product?.price ?? 0);
  const lineTotal = roundUsd(unitPrice * quantity);
  const lineTotalKhr = usdToKhr(lineTotal);
  const canIncrease = quantity < maxAvailable;

  function handleSubmit(event) {
    event.preventDefault();
    const optionsNote = buildOptionsNote({ size, sugar, ice, customNote });
    onConfirm({
      size,
      sugar,
      ice,
      customNote: customNote.trim(),
      quantity,
      optionsNote,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drink-option-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.16)] space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {product?.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                className="w-14 h-14 rounded-2xl object-cover bg-surface-container-low shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-accent-soft text-secondary flex items-center justify-center title-md shrink-0">
                {product?.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft text-secondary label-sm mb-1">
                {product?.category?.name ?? 'Customize Drink'}
              </span>
              <h2
                id="drink-option-modal-title"
                className="headline-md text-on-surface truncate"
              >
                {product?.name}
              </h2>
              <p className="mono-sm text-on-surface-variant">
                {formatUsd(unitPrice)} • {formatKhr(usdToKhr(unitPrice))}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close options modal"
            className="w-9 h-9 rounded-full border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Cup Size */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="label-md text-on-surface font-semibold">
                Cup Size
              </span>
              <span className="label-sm text-on-surface-variant">Required</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SIZE_OPTIONS.map((opt) => {
                const active = size === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSize(opt.value)}
                    className={`h-11 rounded-2xl transition-all duration-100 ease-out flex items-center justify-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-accent-soft text-secondary ring-2 ring-accent font-semibold'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span className="title-sm">{opt.short}</span>
                    <span className="label-sm opacity-80">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sugar Level */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="label-md text-on-surface font-semibold">
                Sugar Level
              </span>
              <span className="mono-sm text-secondary">{sugar}</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {SUGAR_OPTIONS.map((level) => {
                const active = sugar === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSugar(level)}
                    className={`h-10 rounded-full mono-sm transition-all duration-100 ease-out cursor-pointer ${
                      active
                        ? 'bg-accent text-on-primary shadow-sm'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ice Level */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="label-md text-on-surface font-semibold">
                Ice Level
              </span>
              <span className="label-sm text-secondary">{ice}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {ICE_OPTIONS.map((level) => {
                const active = ice === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setIce(level)}
                    className={`h-10 px-2.5 rounded-full label-sm transition-all duration-100 ease-out cursor-pointer ${
                      active
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="drink-custom-note"
              className="block label-md text-on-surface font-semibold"
            >
              Modifier Note{' '}
              <span className="font-normal text-on-surface-variant">
                (optional)
              </span>
            </label>
            <input
              id="drink-custom-note"
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Add plant milk, extra shot, less foam..."
              maxLength={120}
              className="w-full h-11 px-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm placeholder:text-on-surface-variant/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </div>

          {/* Quantity & Summary Well */}
          <div className="rounded-2xl bg-surface-container-low p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface label-lg flex items-center justify-center hover:bg-surface-container disabled:opacity-40 cursor-pointer"
              >
                −
              </button>
              <span className="mono-sm text-base font-semibold text-on-surface w-6 text-center">
                {quantity}
              </span>
              <button
                type="button"
                disabled={!canIncrease}
                onClick={() => setQuantity((q) => Math.min(maxAvailable, q + 1))}
                aria-label="Increase quantity"
                className="w-9 h-9 rounded-full bg-accent text-on-primary label-lg flex items-center justify-center hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </div>

            <div className="text-right">
              <p className="headline-md mono-sm text-on-surface">
                {formatUsd(lineTotal)}
              </p>
              <p className="mono-sm text-[11px] text-secondary">
                {formatKhr(lineTotalKhr)}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-12 px-5 rounded-full border border-outline-variant text-on-surface label-md hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 h-12 px-5 rounded-full bg-primary text-on-primary label-lg hover:bg-primary-container transition-all duration-100 ease-out active:scale-[0.99] cursor-pointer"
            >
              {isEditing
                ? `Update Item • ${formatUsd(lineTotal)}`
                : `Add to Ticket • ${formatUsd(lineTotal)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
