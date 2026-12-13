import { useState } from 'react';
import { Coffee } from 'lucide-react';

/**
 * Reusable product photo component with lazy loading, skeleton placeholder,
 * and automatic fallback when an image URL is missing or fails to load.
 */
export function ProductImage({
  src,
  alt = 'Product',
  fallbackLabel = '',
  className = '',
  imgClassName = '',
  fit = 'cover',
  iconClassName = 'w-5 h-5',
}) {
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);

  const hasValidSrc = Boolean(src) && failedSrc !== src;
  const isLoaded = hasValidSrc && loadedSrc === src;
  const fitClass = fit === 'contain' ? 'object-contain' : 'object-cover';

  return (
    <div
      className={`relative overflow-hidden bg-surface-container-low flex items-center justify-center ${className}`}
    >
      {hasValidSrc ? (
        <>
          {!isLoaded && (
            <div
              className="absolute inset-0 bg-surface-container animate-pulse"
              aria-hidden="true"
            />
          )}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoadedSrc(src)}
            onError={() => setFailedSrc(src)}
            className={`w-full h-full ${fitClass} transition-opacity duration-200 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            } ${imgClassName}`}
          />
        </>
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-accent-soft via-secondary-container to-surface-container-low flex flex-col items-center justify-center text-secondary p-1 select-none">
          <Coffee className={`${iconClassName} opacity-75`} />
          {fallbackLabel && (
            <span className="mono-sm text-[10px] opacity-75 mt-0.5 truncate max-w-full">
              {fallbackLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
