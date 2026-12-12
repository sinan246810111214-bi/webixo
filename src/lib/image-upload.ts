const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export async function processAndUploadImage(
  file: File,
  options: { maxDim?: number; quality?: number } = {}
): Promise<string> {
  const { maxDim = 1280, quality = 0.86 } = options;

  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WebP image (SVG files are blocked for security).');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image must be under 8 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read this image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    // Try saving to server /api/uploads/image so the site stores a lightweight /uploads/... URL
    try {
      const res = await fetch('/api/uploads/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.ok && typeof json.url === 'string' && json.url.startsWith('/uploads/')) {
          return json.url;
        }
      }
    } catch {
      // Fall through to compact inline data URL fallback
    }

    // Compact fallback if server upload is unavailable
    if (dataUrl.length > 220_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    }
    if (dataUrl.length > 240_000) {
      throw new Error('Image is still too large after compression. Try a smaller image.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
