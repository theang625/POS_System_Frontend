export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_IMAGE_MB = 4;

/**
 * Validate a selected image file before previewing or uploading.
 */
export function validateProductImageFile(file) {
  if (!file) {
    return { ok: false, error: 'Please select an image file.' };
  }

  const ext = file.name?.split('.').pop()?.toLowerCase() || '';
  const hasValidMime = ALLOWED_IMAGE_TYPES.includes(file.type?.toLowerCase());
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.includes(ext);

  if (!hasValidMime && !hasValidExt) {
    return {
      ok: false,
      error: 'Unsupported format. Please upload a JPG, JPEG, PNG, or WebP image.',
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: `Image is too large (${formatFileSize(file.size)}). Maximum allowed size is ${MAX_IMAGE_MB} MB.`,
    };
  }

  return { ok: true, error: null };
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Resize and compress a product photo in the browser before upload.
 * Keeps uploads fast, reduces storage usage, and outputs WebP when supported.
 */
export async function compressProductImage(
  file,
  { maxDimension = 900, quality = 0.82 } = {}
) {
  if (typeof window === 'undefined' || !window.document) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const { width, height } = fitInside(img.naturalWidth || img.width, img.naturalHeight || img.height, maxDimension);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const outputType = 'image/webp';
    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, outputType, quality);
    });

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = (file.name || 'product').replace(/\.[^/.]+$/, '');
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], `${baseName}.${ext}`, {
      type: blob.type || outputType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function fitInside(width, height, maxDimension) {
  if (!width || !height) return { width: maxDimension, height: maxDimension };
  if (width <= maxDimension && height <= maxDimension) {
    return { width, height };
  }
  const ratio = Math.min(maxDimension / width, maxDimension / height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
