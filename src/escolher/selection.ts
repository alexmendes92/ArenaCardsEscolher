import type { LegendRarity } from '../types/sticker';
import { editions, stickersById } from './catalog';
import { productName } from './product-name';
import type { Selection, SelectionEntry } from './selection-model';

export { changeQuantity, maxQuantity, type Selection, type SelectionEntry } from './selection-model';
export { parseSelection } from './selection-input';
export { readSelection, readSelectionState, saveSelection, type ReadSelectionResult } from './selection-storage';

export function rarityLabel(rarity: LegendRarity) {
  return { base: 'Lilás', bordo: 'Bordô', bronze: 'Bronze', prata: 'Prata', ouro: 'Ouro' }[rarity];
}

export function isMercadoLivreChannel(search: string): boolean {
  return new URLSearchParams(search).getAll('canal').some(value => value.trim().toLowerCase() === 'ml');
}

export function listEntries(selection: Selection): SelectionEntry[] {
  return Object.entries(selection).flatMap(([id, quantity]) => {
    const sticker = stickersById.get(id);
    return sticker ? [{ sticker, quantity }] : [];
  }).sort((left, right) =>
    Number(right.sticker.edition) - Number(left.sticker.edition) ||
    Number(right.sticker.collection === 'albums') - Number(left.sticker.collection === 'albums') ||
    left.sticker.teamName.localeCompare(right.sticker.teamName, 'pt-BR') ||
    left.sticker.number - right.sticker.number);
}

export function formatRequest(entries: SelectionEntry[]) {
  const hasAlbums = entries.some(({ sticker }) => sticker.collection === 'albums');
  const hasStickers = entries.some(({ sticker }) => sticker.collection !== 'albums');
  const header = hasAlbums && hasStickers
    ? 'Olá, ArenaCards! Gostaria de cotar estes álbuns e figurinhas:'
    : hasAlbums
      ? 'Olá, ArenaCards! Gostaria de cotar estes álbuns:'
      : 'Olá, ArenaCards! Gostaria de cotar estas figurinhas:';
  const lists = editions.flatMap((edition) => {
    const items = entries.filter(({ sticker }) => sticker.edition === edition);
    if (!items.length) return [];
    const lines = items.map(({ sticker, quantity }) =>
      (quantity > 1 ? quantity + 'x ' : '') + sticker.code + ' — ' + productName(sticker) +
      (sticker.type === 'legend' && sticker.rarity ? ' · ' + rarityLabel(sticker.rarity) : ''));
    return ['Copa ' + edition + ':', ...lines, ''];
  });
  return [
    header, '', ...lists,
    'Podem confirmar disponibilidade e valor, por favor?',
  ].join('\n');
}
