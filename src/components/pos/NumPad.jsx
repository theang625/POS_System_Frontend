import { formatUsd } from '../../utils/currency';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'BACK'];
const QUICK_BILLS = [5, 10, 20, 50];

export function NumPad({ value, onChange, exactAmount = 0 }) {
  function handleKeyPress(key) {
    if (key === 'BACK') {
      onChange(value.slice(0, -1));
      return;
    }

    if (key === '.') {
      if (value.includes('.')) return;
      onChange(value === '' ? '0.' : `${value}.`);
      return;
    }

    // Prevent more than 2 decimal places
    const dotIndex = value.indexOf('.');
    if (dotIndex !== -1 && value.length - dotIndex > 2) {
      return;
    }

    // Avoid redundant leading zeros like "00"
    if (value === '0') {
      onChange(key);
      return;
    }

    onChange(`${value}${key}`);
  }

  return (
    <div className="space-y-2.5">
      {/* Quick Bills Row */}
      <div className="grid grid-cols-5 gap-1.5">
        <button
          type="button"
          onClick={() => onChange(exactAmount.toFixed(2))}
          className="h-9 rounded-full bg-accent-soft text-secondary label-sm font-semibold hover:bg-accent/25 transition-colors cursor-pointer"
        >
          Exact
        </button>
        {QUICK_BILLS.map((bill) => (
          <button
            key={bill}
            type="button"
            onClick={() => onChange(String(bill))}
            className="h-9 rounded-full bg-surface-container-low text-on-surface mono-sm hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            ${bill}
          </button>
        ))}
      </div>

      {/* Numeric Keypad */}
      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((key) => {
          const isBack = key === 'BACK';
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleKeyPress(key)}
              className={`h-11 rounded-2xl transition-all duration-100 ease-out active:scale-[0.97] cursor-pointer ${
                isBack
                  ? 'bg-surface-container text-on-surface-variant hover:text-on-surface label-md'
                  : 'bg-surface-container-low text-on-surface title-md mono-sm hover:bg-surface-container-high'
              }`}
              aria-label={isBack ? 'Backspace' : `Key ${key}`}
            >
              {isBack ? '⌫' : key}
            </button>
          );
        })}
      </div>

      {/* Clear Row */}
      <div className="flex items-center justify-between">
        <span className="label-sm text-on-surface-variant">
          Exact due: <span className="mono-sm text-on-surface">{formatUsd(exactAmount)}</span>
        </span>
        <button
          type="button"
          onClick={() => onChange('')}
          className="px-3 py-1 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/50 label-sm transition-colors cursor-pointer"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
