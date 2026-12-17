import type { PickerSticker as StickerItem } from './catalog';

export type RowItem =
  | { kind: 'single'; key: string; sticker: StickerItem }
  | { kind: 'legend'; key: string; variants: StickerItem[] };

/** Junta as cores de uma mesma Legend numa linha só, em vez de quatro linhas repetidas. */
export function buildRows(stickers: readonly StickerItem[]): RowItem[] {
  const rows: RowItem[] = [];
  const legends = new Map<string, StickerItem[]>();
  for (const sticker of stickers) {
    if (sticker.type !== 'legend') {
      rows.push({ kind: 'single', key: sticker.id, sticker });
      continue;
    }
    const key = sticker.edition + '-' + sticker.code;
    let variants = legends.get(key);
    if (!variants) {
      variants = [];
      legends.set(key, variants);
      rows.push({ kind: 'legend', key, variants });
    }
    variants.push(sticker);
  }
  return rows;
}
