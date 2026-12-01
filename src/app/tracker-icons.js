// Manual tracker icons: chosen in Deck, shrunk in the browser, stored by the
// Deluge Deck core plugin (delugedeck.*_tracker_icon) so every device shares them.
import { rpc } from './api.js';

export const ICON_SIZE = 64;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

// Must match normalize_host() in plugin/deluge_deck/tracker_icons.py.
export const trackerIconKey = (host = '') => String(host).trim().toLowerCase();

export const trackerIconsApi = {
  all: async () => {
    const icons = await rpc('delugedeck.get_tracker_icons');
    return icons && typeof icons === 'object' && !Array.isArray(icons) ? icons : {};
  },
  set: (host, dataUrl) => rpc('delugedeck.set_tracker_icon', [trackerIconKey(host), dataUrl]),
  remove: (host) => rpc('delugedeck.remove_tracker_icon', [trackerIconKey(host)]),
};

function loadImage(src, crossOrigin) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That image could not be loaded.'));
    image.src = src;
  });
}

// Draw centred and scaled to fit a transparent square, then encode as PNG.
export function iconDataUrl(image, size = ICON_SIZE, doc = document) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) throw new Error('That image is empty.');
  const canvas = doc.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const scale = Math.min(size / width, size / height);
  const drawWidth = Math.max(1, Math.round(width * scale));
  const drawHeight = Math.max(1, Math.round(height * scale));
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, Math.round((size - drawWidth) / 2), Math.round((size - drawHeight) / 2), drawWidth, drawHeight);
  return canvas.toDataURL('image/png');
}

export async function iconFromFile(file) {
  if (!file || !/^image\//.test(file.type || '')) throw new Error('Choose an image file (PNG, JPEG, SVG, ICO, WebP or GIF).');
  if (file.size > MAX_FILE_BYTES) throw new Error('That image is larger than 5 MB.');
  const url = URL.createObjectURL(file);
  try {
    return iconDataUrl(await loadImage(url, false));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function iconFromUrl(address) {
  let url;
  try {
    url = new URL(String(address).trim());
  } catch {
    throw new Error('Enter a full image address starting with https://');
  }
  if (!/^https?:$/.test(url.protocol)) throw new Error('Enter a full image address starting with https://');
  const image = await loadImage(url.href, true).catch(() => {
    throw new Error('That address could not be loaded as an image here. Save the image and choose it as a file instead.');
  });
  try {
    return iconDataUrl(image);
  } catch (error) {
    if (error?.name === 'SecurityError')
      throw new Error('That site does not allow its image to be copied. Save the image and choose it as a file instead.');
    throw error;
  }
}
