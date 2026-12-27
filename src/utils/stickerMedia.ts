import JSZip from 'jszip';
import { StickerFormat, StickerRecord } from '../types/sticker';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'whatsapp-sticker'
  );
}

/**
 * Loads an image URL and renders it to a 512x512 transparent WebP or PNG blob.
 * For die-cut sticker artwork with a flat white background, corner flood-fill
 * removes only the outer connected background while keeping white outlines intact.
 */
export async function renderStickerToBlob(
  imageUrl: string,
  format: StickerFormat,
  size = 512,
  removeOuterWhite = false
): Promise<Blob> {
  const img = new Image();
  img.crossOrigin = 'anonymous';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not load sticker image for export.'));
    img.src = imageUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable.');

  ctx.clearRect(0, 0, size, size);

  const scale = Math.min((size - 24) / img.naturalWidth, (size - 24) / img.naturalHeight);
  const drawW = Math.round(img.naturalWidth * scale);
  const drawH = Math.round(img.naturalHeight * scale);
  const offsetX = Math.round((size - drawW) / 2);
  const offsetY = Math.round((size - drawH) / 2);
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  if (removeOuterWhite) {
    stripConnectedBackground(ctx, size, size);
  }

  const mime = format === 'png' ? 'image/png' : 'image/webp';
  const quality = format === 'webp' ? 0.92 : undefined;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode sticker image.'));
          return;
        }
        resolve(blob);
      },
      mime,
      quality
    );
  });
}

function stripConnectedBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isNearWhite = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const a = data[p + 3];
    if (a < 20) return true;
    return r >= 238 && g >= 238 && b >= 238;
  };

  const push = (x: number, y: number): void => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isNearWhite(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  ctx.putImageData(imageData, 0, 0);
}

export async function downloadStickerFile(
  sticker: StickerRecord,
  requestedFormat: StickerFormat = sticker.format
): Promise<void> {
  const safeName = sanitizeFilename(sticker.name);
  const fileName = `${safeName}.${requestedFormat}`;

  // If uploaded via our local Express endpoint and requesting original format, download directly
  if (sticker.imageUrl.startsWith('/api/uploads/') && requestedFormat === sticker.format) {
    const link = document.createElement('a');
    link.href = `${sticker.imageUrl}?download=1&name=${encodeURIComponent(safeName)}`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // Otherwise render a real 512x512 transparent WebP or PNG file client-side
  const isStarterJpg = sticker.imageUrl.endsWith('.jpg') || sticker.imageUrl.endsWith('.jpeg');
  const blob = await renderStickerToBlob(sticker.imageUrl, requestedFormat, 512, isStarterJpg);
  triggerBlobDownload(blob, fileName);
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportStickerPackZip(
  stickers: StickerRecord[],
  packName = 'WhatsApp Stickers Hub Pack'
): Promise<void> {
  if (stickers.length === 0) {
    throw new Error('Add at least one sticker to export a pack.');
  }

  const zip = new JSZip();
  const folder = zip.folder(sanitizeFilename(packName)) || zip;
  const manifestEntries: Array<{ image_file: string; emojis: string[] }> = [];

  // Export up to 30 stickers per WhatsApp pack guideline
  const selected = stickers.slice(0, 30);

  for (let i = 0; i < selected.length; i++) {
    const item = selected[i];
    const fileName = `${String(i + 1).padStart(2, '0')}_${sanitizeFilename(item.name)}.webp`;
    const isJpg = item.imageUrl.endsWith('.jpg') || item.imageUrl.endsWith('.jpeg');
    const blob = await renderStickerToBlob(item.imageUrl, 'webp', 512, isJpg);
    folder.file(fileName, blob);
    manifestEntries.push({
      image_file: fileName,
      emojis: ['😊', '✨'],
    });
  }

  // Generate 96x96 tray icon from first sticker
  const firstIsJpg = selected[0].imageUrl.endsWith('.jpg') || selected[0].imageUrl.endsWith('.jpeg');
  const trayBlob = await renderStickerToBlob(selected[0].imageUrl, 'png', 96, firstIsJpg);
  folder.file('tray_icon.png', trayBlob);

  const contentsJson = {
    android_play_store_link: '',
    ios_app_store_link: '',
    sticker_packs: [
      {
        identifier: sanitizeFilename(packName),
        name: packName,
        publisher: 'WhatsApp Stickers Hub',
        tray_image_file: 'tray_icon.png',
        image_data_version: '1',
        avoid_cache: false,
        stickers: manifestEntries,
      },
    ],
  };

  folder.file('contents.json', JSON.stringify(contentsJson, null, 2));
  folder.file(
    'HOW_TO_IMPORT.txt',
    [
      'WhatsApp Stickers Hub — Import Guide',
      '====================================',
      '',
      'All sticker images in this folder are sized to 512x512 WebP with transparent backgrounds,',
      'matching official WhatsApp static sticker requirements (<= 100 KB recommended).',
      '',
      'Android & iPhone (Using Sticker Maker):',
      '1. Extract this ZIP file on your phone.',
      '2. Open WhatsApp Web or a trusted sticker importer app such as "Sticker Maker".',
      '3. Create a new pack, choose tray_icon.png as the tray icon, and add the WebP stickers.',
      '4. Tap "Add to WhatsApp".',
      '',
      'Desktop (WhatsApp Web / Desktop):',
      '1. Open any chat in WhatsApp Web.',
      '2. Click the + / Paperclip icon -> New Sticker.',
      '3. Select any downloaded .webp or .png sticker file and send.',
      '4. Click the sent sticker -> Add to Favorites.',
    ].join('\n')
  );

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `${sanitizeFilename(packName)}.zip`);
}

export function buildWhatsAppShareUrl(sticker: StickerRecord): string {
  const pageUrl = window.location.href;
  const text = `Check out "${sticker.name}" (${sticker.categoryName}) on WhatsApp Stickers Hub!\n${pageUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
