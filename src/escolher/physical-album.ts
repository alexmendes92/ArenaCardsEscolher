import { editions, getCatalogForPicker, stickersById, type Edition, type PickerSticker } from './catalog';
import { isValidQuantity, type Selection } from './selection-model';

export const albumStorageKey = 'arenacards:meu-album:v1';
export type PhysicalAlbum = { edition: Edition; counts: Selection };

// Em 2018 há atualizações 583x, séries regionais etc. entre os cromos numerados.
export function isAlbumSlot(item: PickerSticker) {
  return (item.collection === 'teams' || item.collection === 'specials') &&
    (item.edition !== '2018' || /^\d+$/.test(item.code));
}

export function albumSlots(edition: Edition) {
  return getCatalogForPicker(edition).filter(isAlbumSlot);
}

export function progressOf(slots: readonly PickerSticker[], counts: Selection) {
  let pasted = 0, duplicates = 0;
  for (const item of slots) {
    const count = counts[item.id] ?? 0;
    if (count > 0) {
      pasted++;
      duplicates += count - 1;
    }
  }
  return { pasted, duplicates, missing: slots.length - pasted };
}

export function loadAlbum(): { album: PhysicalAlbum; available: boolean } {
  const empty: PhysicalAlbum = { edition: '2026', counts: {} };
  try {
    const raw = localStorage.getItem(albumStorageKey);
    if (!raw) return { album: empty, available: true };
    const { edition, counts } = JSON.parse(raw);
    if (!editions.includes(edition) || !counts || typeof counts !== 'object' || Array.isArray(counts)) {
      return { album: empty, available: false };
    }
    const valid = Object.fromEntries(Object.entries(counts).filter(([id, count]) =>
      stickersById.has(id) && isValidQuantity(count))) as Selection;
    return { album: { edition, counts: valid }, available: true };
  } catch {
    return { album: empty, available: false };
  }
}

export function saveAlbum(album: PhysicalAlbum) {
  try {
    localStorage.setItem(albumStorageKey, JSON.stringify(album));
    return true;
  } catch {
    return false;
  }
}
