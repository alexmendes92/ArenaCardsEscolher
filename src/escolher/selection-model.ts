import type { PickerSticker } from './catalog';

export const maxQuantity = 99;
export type Selection = Record<string, number>;
export type SelectionEntry = { sticker: PickerSticker; quantity: number };

export function isValidQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= maxQuantity;
}

export function changeQuantity(selection: Selection, id: string, delta: number): Selection {
  if (!Number.isInteger(delta)) return selection;
  const quantity = Math.max(0, Math.min(maxQuantity, (selection[id] ?? 0) + delta));
  const next = { ...selection };
  if (quantity > 0) next[id] = quantity;
  else delete next[id];
  return next;
}
