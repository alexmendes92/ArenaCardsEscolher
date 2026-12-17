import { editions, type Edition } from './catalog';
import { departmentOrder, type ShopCollection } from './shopping';
import { isCodeList, type EditionScope } from './search-palette';

export type SortOrder = 'relevancia' | 'menor' | 'maior' | 'codigo';
interface SearchFilters {
  text: string;
  editionScope: EditionScope;
  category: ShopCollection | 'all';
  activeTeamScope: string | null;
  foilOnly: boolean;
  pickedOnly: boolean;
  order: SortOrder;
}

// Apenas um termo de catálogo pode ir ao histórico. Não serializar listas ou contatos.
export function shareableTerm(raw: string, edition: Edition) {
  const term = raw.trim();
  if (term.length > 80 || !/^[\p{L}\p{M}\d .’'()-]+$/u.test(term) ||
    term.replace(/\D/g, '').length >= 7 || isCodeList(term, edition)) return '';
  return term;
}

export function readSearch(search: string, fallback: Edition, onlyCopy: boolean): SearchFilters {
  const p = new URLSearchParams(search);
  const edition = editions.find(ed => ed === p.get('copa')) ?? fallback;
  const order = p.get('ordem');
  const category = departmentOrder.find(key => key === p.get('categoria'));
  return {
    text: shareableTerm(p.get('q') ?? '', edition),
    editionScope: p.get('copa') === 'all' ? 'all' : edition,
    category: category && !(category === 'legends' && p.get('copa') === '2018') ? category : 'all',
    activeTeamScope: p.get('selecao'),
    foilOnly: p.get('brilho') === '1',
    pickedOnly: p.get('lista') === '1',
    order: order === 'codigo' || (!onlyCopy && (order === 'menor' || order === 'maior')) ? order : 'relevancia',
  };
}

export function searchParams(filters: SearchFilters, edition: Edition) {
  const { text, category, editionScope, activeTeamScope, foilOnly, pickedOnly, order } = filters;
  const q = shareableTerm(text, editionScope === 'all' ? edition : editionScope);
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (category !== 'all') p.set('categoria', category);
  if (foilOnly) p.set('brilho', '1');
  if (pickedOnly) p.set('lista', '1');
  if (activeTeamScope) p.set('selecao', activeTeamScope);
  if (order !== 'relevancia') p.set('ordem', order);
  if (!p.size && editionScope === edition) return '';
  if (!q) p.set('busca', '1');
  p.set('copa', editionScope);
  return p.toString();
}

export function searchURL(base: string, params: string) {
  if (!params) return base;
  const [path, query] = base.split('?');
  const p = new URLSearchParams(query);
  new URLSearchParams(params).forEach((value, key) => p.set(key, value));
  return path + '?' + p.toString();
}
