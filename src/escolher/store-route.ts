import { editions, getSortedTeamsForPicker, type Edition } from './catalog';
import { type ShopCollection as Collection, initialFilters, type CatalogFilters } from './shopping';
import type { Step } from './shared';

const sections = { teams: 'avulsas', specials: 'especiais', legends: 'legends', coca: 'coca' };
export interface StoreRoute {
  edition: Edition;
  collection: Collection;
  page: string | null;
  directory: boolean;
  filters: CatalogFilters;
  step: Step;
  paste: boolean;
}

export function readRoute(search: string, ml: boolean, ready: boolean): StoreRoute {
  const p = new URLSearchParams(search);
  const edition = editions.find(year => year === p.get('copa')) ?? '2026';
  const section = (Object.keys(sections) as (keyof typeof sections)[]).find(c => sections[c] === p.get('secao'));
  const legends2018 = edition === '2018' && section === 'legends';
  const collection = legends2018 ? 'specials' : section ?? 'teams';
  const page = collection === 'teams' ? getSortedTeamsForPicker(edition).find(t => t.code === p.get('time')?.toUpperCase())?.code : null;
  const filters = { ...initialFilters };
  if (legends2018) filters.specials = 'Lendas';
  const color = p.get('cor');
  if (collection === 'legends' && edition !== '2018') {
    if (color === 'ouro' || color === 'bronze' || color === 'prata') filters.color = color;
    if (color === 'bordo' && edition === '2022') filters.color = 'bordo';
    if ((color === 'lilas' || color === 'base') && edition === '2026') filters.color = 'base';
  }
  if (collection === 'specials' && p.get('tipo') === 'escudos') filters.specials = 'Escudos';
  if (edition === '2018' && collection === 'specials' && p.get('tipo') === 'lendas') filters.specials = 'Lendas';
  const stage = p.get('etapa');
  const legacyReview = !ml && p.get('fase') === 'detalhes';
  const step = !ready ? 1 : stage === 'enviar' ? (ml ? 2 : 3) : stage === 'revisar' || legacyReview ? 2 : 1;
  return { edition, collection, page: page ?? null, filters, step,
    directory: !page && p.get('secao') === 'paises',
    paste: p.get('acao') === 'colar' };
}

export function storeURL(route: StoreRoute, ml: boolean, path = '/') {
  const { edition, page, collection, filters, step, paste } = route;
  const p = new URLSearchParams();
  if (ml) p.set('canal', 'ml');
  if (edition !== '2026') p.set('copa', edition);
  if (collection !== 'teams') p.set('secao', sections[collection]);
  else if (route.directory && !page) p.set('secao', 'paises');
  if (collection === 'teams' && page) p.set('time', page);
  if (collection === 'legends' && filters.color !== 'all') p.set('cor', filters.color === 'base' ? 'lilas' : filters.color);
  if (collection === 'specials' && filters.specials === 'Escudos') p.set('tipo', 'escudos');
  if (collection === 'specials' && filters.specials === 'Lendas') p.set('tipo', 'lendas');
  if (step > 1) p.set('etapa', step === 3 && !ml ? 'enviar' : 'revisar');
  if (paste) p.set('acao', 'colar');
  return path + (p.size ? '?' + p.toString() : '');
}
