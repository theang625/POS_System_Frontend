import { formatKhr, formatUsd, usdToKhr } from '../../utils/currency';

export function CurrencyDisplay({
  usd = 0,
  khr,
  size = 'md',
  layout = 'inline',
  align = 'left',
  className = '',
}) {
  const computedKhr = khr !== undefined ? khr : usdToKhr(usd);

  const usdSizeClass =
    size === 'lg'
      ? 'headline-md mono-sm'
      : size === 'sm'
        ? 'mono-sm font-semibold'
        : 'title-sm mono-sm';

  const khrSizeClass =
    size === 'lg'
      ? 'mono-sm text-secondary'
      : 'mono-sm text-[11px] text-on-surface-variant';

  const alignClass =
    align === 'right'
      ? 'items-end text-right'
      : align === 'center'
        ? 'items-center text-center'
        : 'items-start text-left';

  if (layout === 'stacked') {
    return (
      <div className={`flex flex-col ${alignClass} ${className}`}>
        <span className={`${usdSizeClass} text-on-surface`}>
          {formatUsd(usd)}
        </span>
        <span className={khrSizeClass}>{formatKhr(computedKhr)}</span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-baseline gap-1.5 flex-wrap ${className}`}>
      <span className={`${usdSizeClass} text-on-surface`}>
        {formatUsd(usd)}
      </span>
      <span className="text-outline-variant">•</span>
      <span className={khrSizeClass}>{formatKhr(computedKhr)}</span>
    </div>
  );
}
