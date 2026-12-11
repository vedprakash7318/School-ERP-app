import api from '../services/api';

/**
 * Resolve asset URLs returned by the backend or stored in legacy DB records.
 * Keeps data URLs and absolute http(s) URLs untouched, and prefixes relative
 * /uploads/... paths with the configured backend origin.
 */
export const resolveAssetUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const baseURL = api?.defaults?.baseURL || '';
  const backendOrigin = baseURL.replace(/\/api\/?$/, '');
  if (!backendOrigin) return trimmed;
  return trimmed.startsWith('/') ? `${backendOrigin}${trimmed}` : `${backendOrigin}/${trimmed}`;
};

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read selected file'));
    reader.readAsDataURL(file);
  });

/**
 * Resize and compress a logo image in-browser so it uploads reliably on mobile
 * connections and stores compactly as a Data URL. Preserves transparency for PNG/WebP.
 */
export const prepareLogoDataUrl = async (file, maxDimension = 256) => {
  const dataUrl = await readAsDataUrl(file);
  if (typeof document === 'undefined' || !file.type?.startsWith('image/')) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height) {
        resolve(dataUrl);
        return;
      }

      const scale = Math.min(1, maxDimension / Math.max(width, height));
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.clearRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const keepAlpha = file.type === 'image/png' || file.type === 'image/webp';
      const outputType = keepAlpha ? 'image/png' : 'image/jpeg';
      const compressed = canvas.toDataURL(outputType, keepAlpha ? undefined : 0.85);
      resolve(compressed && compressed.length < dataUrl.length ? compressed : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};
