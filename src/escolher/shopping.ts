import type { LegendRarity } from '../types/sticker';
import { normalize, type Collection, type Edition, type PickerSticker } from './catalog';

export type ShopCollection = Exclude<Collection, 'albums'>;

export const departments = {
  teams: {
    label: 'Avulsas', title: 'Figurinhas avulsas',
    hint: 'Busque uma figurinha, cole sua lista ou escolha uma seleção.',
    search: 'Código, jogador ou seleção', shortSearch: 'Código, jogador ou seleção',
  },
  legends: {
    label: 'Legends', title: 'Legends da Copa',
    hint: 'Extra Stickers: compare as versões de cada craque ou explore uma cor.',
    search: 'Jogador, código ou cor da Legend', shortSearch: 'Jogador, código ou cor',
  },
  specials: {
    label: 'Especiais', title: 'Figurinhas especiais',
    hint: 'Explore os símbolos da Copa e os momentos que fizeram história.',
    search: 'Código ou tema da figurinha especial', shortSearch: 'Código ou tema da especial',
  },
  coca: {
    label: 'Coca-Cola', title: 'Série Coca-Cola',
    hint: 'Marque os jogadores que faltam ou adicione a série completa.',
    search: 'Código ou jogador da série Coca-Cola', shortSearch: 'Código ou jogador da série',
  },
} satisfies Record<ShopCollection, Record<string, string>>;

export const departmentOrder = Object.keys(departments) as ShopCollection[];
export type LegendColor = 'all' | LegendRarity;
export interface CatalogFilters {
  color: LegendColor;
  player: string;
  specials: string;
  coca: string;
}
export const initialFilters: CatalogFilters = {
  color: 'all', player: '', specials: '', coca: '',
};

export interface CatalogTarget {
  edition: Edition;
  collection: ShopCollection;
  teamCode?: string | null;
  byCode?: boolean;
  filters?: Partial<CatalogFilters>;
}

// A edição muda o elenco e as séries. Mantém apenas escolhas que continuam equivalentes.
export function filtersForEdition(filters: CatalogFilters, edition: Edition): CatalogFilters {
  const color = filters.color;
  return {
    ...initialFilters,
    color: edition === '2018' || color === 'base' || color === 'bordo' ? 'all' : color,
  };
}

export function seriesLabel(item: PickerSticker): string {
  const { edition, name, teamName, collection } = item;
  if (collection === 'coca') {
    if (edition !== '2018') return 'Série completa';
    return teamName === 'Coca Cola (Austria)' ? 'Áustria' : 'México';
  }
  if (edition === '2018') {
    if (teamName.startsWith("McDonald's")) return "McDonald’s";
    if (teamName === "Host cities' posters" || teamName === 'Poster') return 'Pôsteres';
    return teamName === 'FIFA World Cup Legends' ? 'Lendas' : teamName;
  }
  if (name.startsWith('Campeões:') || (edition === '2022' && / (19|20)\d\d$/.test(name))) return 'Campeões';
  if (/^Estádio|^Stadium/.test(name)) return 'Estádios';
  if (name.startsWith('País-Sede:')) return 'Países-sede';
  return 'Símbolos';
}

export function purchaseTerms(text: string): string {
  return normalize(text)
    .replace(/\s+/g, ' ')
    .replace(/^figurinhas? (?:(?:de|d[oa]s?) )?(?=\S)/, '');
}

export function legendColor(text: string, edition: Edition): LegendColor {
  const words = normalize(text).split(/\s+/);
  if (edition === '2026' && (words.includes('lilas') || words.includes('roxa'))) return 'base';
  if (edition === '2022' && words.includes('bordo')) return 'bordo';
  return (['bronze', 'prata', 'ouro'] as const).find((color) => words.includes(color)) ?? 'all';
}
