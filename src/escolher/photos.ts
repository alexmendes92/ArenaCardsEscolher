import { productName } from './product-name';
import { getAlbumArtwork, getAlbumProductById } from './albums';
import type { PickerSticker as StickerItem } from './catalog';
import paths from './cloudflare-2026.json';
import { rarityLabel } from './selection';

const cdn = 'https://imagens.arenacards.com.br';
const paths2026: Record<string, string> = paths;
const FAILED_URL_TTL_MS = 60_000;
const MAX_CACHED_URLS = 1500;
const MAX_PREFETCH_QUEUE = 48;

export function stickerLabel(sticker: StickerItem) {
  return sticker.code + (sticker.rarity ? ' ' + rarityLabel(sticker.rarity) : '');
}

export function displayName(sticker: StickerItem) {
  if (sticker.type === 'legend') return sticker.name.replace(/\s*\(Extra Sticker Legend\)\s*$/i, '');
  return productName(sticker);
}

// As fotos de equipe de 2026 foram digitalizadas em dois sentidos.
const clockwise = new Set([
  'ARG', 'BIH', 'BRA', 'CIV', 'COL', 'CZE', 'ECU', 'EGY', 'ENG', 'ESP', 'FRA', 'GER',
  'GHA', 'JPN', 'KOR', 'MEX', 'NED', 'POR', 'RSA', 'SEN', 'SUI', 'TUN', 'URU',
]);
const ROTATE_MINUS_90 = new Set(['FWC10', 'FWC19']);
const ROTATE_180 = new Set(['FWC12', 'FWC16', 'FWC17', 'FWC18']);
const TEAM_PHOTO_CODE = /^[A-Z]{3}13$/;
const VERSIONED_2026_CODE = /^(FWC[12]|UZB\d+)$/;

export function photoRotation({ edition, teamCode, code }: StickerItem) {
  if (edition !== '2026') return 0;
  if (ROTATE_MINUS_90.has(code)) return -90;
  if (ROTATE_180.has(code)) return 180;
  if (TEAM_PHOTO_CODE.test(code) && teamCode !== 'FWC') return clockwise.has(teamCode) ? 90 : -90;
  return 0;
}

export type StickerPhotoSources = {
  original: string;
  thumbnail?: string;
  grid?: string;
  thumbnailSrcSet?: string;
  /** `srcSet` com descritores de largura (w): exige `sizes` no <img>. */
  responsive?: boolean;
};

export type PhotoDimensions = {
  width: number;
  height: number;
};

const DIMS_ALBUM: PhotoDimensions = { width: 288, height: 334 };
const DIMS_LEGEND: PhotoDimensions = { width: 240, height: 320 };
const DIMS_2022: PhotoDimensions = { width: 128, height: 169 };
const DIMS_2026: PhotoDimensions = { width: 112, height: 149 };

/** Dimensões intrínsecas aproximadas da miniatura para reservar proporção antes do decode. */
export function photoDimensions(sticker: StickerItem): PhotoDimensions {
  if (sticker.collection === 'albums') return DIMS_ALBUM;
  if (sticker.type === 'legend') return DIMS_LEGEND;
  if (sticker.edition === '2022') return DIMS_2022;
  return DIMS_2026;
}

function cdnSources(path: string): StickerPhotoSources {
  // Lista, busca e pré-carregamento usam 112 px. Só a grade ampliada pede 320 px.
  const thumb = cdn + '/cdn-cgi/image/width=112,quality=72,format=auto' + path;
  return {
    original: cdn + path,
    thumbnail: thumb,
    grid: cdn + '/cdn-cgi/image/width=320,quality=82,format=auto' + path,
  };
}

const photoSourceCache = new WeakMap<StickerItem, StickerPhotoSources | null>();

function resolveStickerPhoto(sticker: StickerItem): StickerPhotoSources | null {
  if (sticker.collection === 'albums') {
    const cover = getAlbumProductById(sticker.id)?.artwork ?? getAlbumArtwork(sticker.edition);
    return { original: cover, thumbnail: cover };
  }
  if (sticker.edition === '2018') return null;
  // No R2, alguns nomes de arquivo não correspondem ao código impresso.
  // A tabela relaciona cada código ao objeto conferido pelo conteúdo (MD5/ETag).
  // Legends 2026 e 2022: artes originais em HD (scripts/import-legends-hd.mjs), em 240/480/1080 px.
  // `?v=hd1` invalida o cache das fotos antigas (mesmo nome de arquivo) no navegador e na CDN.
  if (sticker.type === 'legend') {
    const version = '.webp?v=hd1';
    const thumb = '/fotos/thumb/' + sticker.id + version;
    return {
      original: '/fotos/' + sticker.id + version,
      thumbnail: thumb,
      thumbnailSrcSet: thumb + ' 240w, /fotos/md/' + sticker.id + version + ' 480w',
      responsive: true,
    };
  }
  if (sticker.edition === '2022') {
    const file = sticker.id + '.webp';
    const original = '/fotos/' + file;
    const thumbnail = '/fotos/thumb/' + file;
    // A grade usa o original local; nos demais espaços basta a miniatura de 128 px.
    return {
      original,
      thumbnail,
    };
  }
  const key = paths2026[sticker.code];
  if (!key) return null;
  const version = VERSIONED_2026_CODE.test(sticker.code) ? '?v=2' : '';
  const path = '/images/2026/' + key.split('/').map(encodeURIComponent).join('/') + version;
  return cdnSources(path);
}

export function stickerPhoto(sticker: StickerItem): StickerPhotoSources | null {
  if (photoSourceCache.has(sticker)) {
    return photoSourceCache.get(sticker) ?? null;
  }
  const resolved = resolveStickerPhoto(sticker);
  photoSourceCache.set(sticker, resolved);
  return resolved;
}

// Cache em memória de URLs já carregadas ou com falha recente para evitar cascatas de 404/retry
// e atrasos de lazy-loading ao voltar para uma seleção ou alternar entre grade e lista.
const loadedPhotoUrls = new Set<string>();
const failedPhotoUrls = new Map<string, number>();
const inFlightPrefetches = new Set<string>();
const prefetchQueue: string[] = [];
const queuedPrefetches = new Set<string>();
let activePrefetches = 0;
let onlineListenerAttached = false;

function ensureOnlineRecovery() {
  if (onlineListenerAttached || typeof window === 'undefined') return;
  onlineListenerAttached = true;
  window.addEventListener('online', clearFailedPhotoUrls);
}

export function clearFailedPhotoUrls() {
  failedPhotoUrls.clear();
}

export function isPhotoUrlLoaded(url: string): boolean {
  return Boolean(url) && loadedPhotoUrls.has(url);
}

export function markPhotoUrlLoaded(url: string): void {
  if (!url) return;
  failedPhotoUrls.delete(url);
  if (loadedPhotoUrls.has(url)) return;
  if (loadedPhotoUrls.size >= MAX_CACHED_URLS) {
    const oldest = loadedPhotoUrls.values().next().value;
    if (oldest) loadedPhotoUrls.delete(oldest);
  }
  loadedPhotoUrls.add(url);
}

export function isPhotoUrlFailed(url: string, now = Date.now()): boolean {
  if (!url) return false;
  const failedAt = failedPhotoUrls.get(url);
  if (failedAt === undefined) return false;
  if (now - failedAt >= FAILED_URL_TTL_MS) {
    failedPhotoUrls.delete(url);
    return false;
  }
  return true;
}

export function markPhotoUrlFailed(url: string, now = Date.now()): void {
  if (!url) return;
  ensureOnlineRecovery();
  loadedPhotoUrls.delete(url);
  if (failedPhotoUrls.size >= MAX_CACHED_URLS && !failedPhotoUrls.has(url)) {
    const oldest = failedPhotoUrls.keys().next().value;
    if (oldest) failedPhotoUrls.delete(oldest);
  }
  failedPhotoUrls.set(url, now);
}

export function resetPhotoCacheForTests(): void {
  loadedPhotoUrls.clear();
  failedPhotoUrls.clear();
  inFlightPrefetches.clear();
  prefetchQueue.length = 0;
  queuedPrefetches.clear();
  activePrefetches = 0;
}

/**
 * Escolhe a URL exata da miniatura usada no `<img>`, evitando baixar variantes duplicadas
 * durante pré-aquecimento (prefetch) em segundo plano.
 */
export function preferredPhotoUrl(sticker: StickerItem): string | null {
  const photo = stickerPhoto(sticker);
  if (!photo) return null;
  return photo.thumbnail ?? photo.original;
}

type ConnectionInfo = {
  saveData?: boolean;
  effectiveType?: string;
};

function canPrefetchInBackground(): boolean {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: ConnectionInfo }).connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return false;
  return true;
}

function pumpPrefetchQueue(concurrency: number) {
  while (activePrefetches < concurrency && prefetchQueue.length > 0) {
    const url = prefetchQueue.shift();
    if (!url) break;
    queuedPrefetches.delete(url);
    if (loadedPhotoUrls.has(url) || isPhotoUrlFailed(url) || inFlightPrefetches.has(url)) continue;

    activePrefetches += 1;
    inFlightPrefetches.add(url);

    const img = new Image();
    img.decoding = 'async';
    if ('fetchPriority' in img) {
      (img as HTMLImageElement & { fetchPriority: string }).fetchPriority = 'low';
    }
    const finish = (ok: boolean) => {
      img.onload = null;
      img.onerror = null;
      inFlightPrefetches.delete(url);
      activePrefetches = Math.max(0, activePrefetches - 1);
      if (ok) markPhotoUrlLoaded(url);
      pumpPrefetchQueue(concurrency);
    };
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    img.src = url;
  }
}

/**
 * Pré-aquece de forma controlada (fila limitada, prioridade baixa, respeitando Save-Data/2G)
 * as miniaturas de um conjunto de figurinhas antes da navegação ou troca de filtro.
 */
export function prefetchStickerPhotos(
  stickers: readonly StickerItem[],
  options: { limit?: number; concurrency?: number } = {},
): void {
  if (!canPrefetchInBackground()) return;
  ensureOnlineRecovery();
  const limit = options.limit ?? 12;
  const concurrency = Math.max(1, Math.min(6, options.concurrency ?? 4));
  let added = 0;

  for (const sticker of stickers) {
    if (added >= limit) break;
    const url = preferredPhotoUrl(sticker);
    if (!url || loadedPhotoUrls.has(url) || isPhotoUrlFailed(url) || inFlightPrefetches.has(url) || queuedPrefetches.has(url)) {
      continue;
    }
    if (prefetchQueue.length >= MAX_PREFETCH_QUEUE) {
      const dropped = prefetchQueue.shift();
      if (dropped) queuedPrefetches.delete(dropped);
    }
    prefetchQueue.push(url);
    queuedPrefetches.add(url);
    added += 1;
  }

  if (added > 0) {
    pumpPrefetchQueue(concurrency);
  }
}
