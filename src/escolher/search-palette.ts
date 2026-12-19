import {
  editions,
  getCatalogForPicker,
  getSortedTeamsForPicker,
  matches,
  normalize,
  type Edition,
  type PickerSticker,
  type PickerTeam,
} from './catalog';
import { getCountryTheme } from './country-themes';
import { buildRows, type RowItem } from './rows';
import { parseSelection, type Selection } from './selection';
import { type ShopCollection as Collection, legendColor, purchaseTerms, seriesLabel, type CatalogTarget } from './shopping';

export type EditionScope = Edition | 'all';

export interface PaletteQuery {
  text: string;
  edition: EditionScope;
  category: Collection | 'all';
  foilOnly: boolean;
  pickedOnly: boolean;
  teamScope: string | null;
  preferred?: Collection;
}

export interface TeamHit {
  edition: Edition;
  team: PickerTeam;
  picked: number;
}

export interface ResultGroup {
  collection: Collection;
  label: string;
  rows: RowItem[];
  total: number;
}

export interface PaletteResult {
  teams: TeamHit[];
  groups: ResultGroup[];
  facets: Record<Collection | 'all', number>;
  otherEditions: { edition: Edition; count: number }[];
}

export const GROUP_ORDER: readonly { collection: Collection; label: string }[] = [
  { collection: 'teams', label: 'Figurinhas de seleções' },
  { collection: 'legends', label: 'Legends' },
  { collection: 'specials', label: 'Especiais' },
  { collection: 'coca', label: 'Coca-Cola' },
];

export const POPULAR_QUERIES: readonly { label: string; text: string }[] = [
  { label: 'Escudos', text: 'Escudo' },
  { label: 'Messi', text: 'Messi' },
  { label: 'Brasil (BRA)', text: 'BRA' },
  { label: 'FWC', text: 'FWC' },
];

const synonyms = new Map(Object.entries({
  avulsa: 'avulsas', especial: 'especiais', escudos: 'escudo', 'coca-cola': 'coca', cocacola: 'coca',
  albuns: 'album', vazios: 'vazio', completos: 'completo',
  colecoes: 'colecao', completas: 'completa', kits: 'kit', lendas: 'legends',
  mascotes: 'mascote', estadios: 'estadio', brilhantes: 'brilhante',
}));

function compactQuery(token: string): string {
  return token.replace(/\s/g, '').replace(/^fw(?=\d)/, 'fwc').replace(/^([a-z]+)0+(\d+)$/, '$1$2');
}

const knownCompactCodes: ReadonlySet<string> = (() => {
  const codes = new Set<string>();
  for (const ed of editions) {
    for (const sticker of getCatalogForPicker(ed)) {
      const normCode = normalize(sticker.code).replace(/\s/g, '');
      codes.add(normCode);
      codes.add(compactQuery(normCode));
      for (const alias of sticker.aliases ?? []) {
        const normAlias = normalize(alias).replace(/\s/g, '');
        codes.add(normAlias);
        codes.add(compactQuery(normAlias));
      }
    }
  }
  return codes;
})();

/** Une prefixo e número separados por espaço apenas quando formam um código real do catálogo (ex.: "BRA 14" -> "bra14"). */
export function collapseSpacedCodes(text: string): string {
  return text.replace(/\b([a-z]{1,5})\s+(0*\d{1,3})\b/g, (raw, prefix: string, digits: string) => {
    const candidate = compactQuery(prefix + digits);
    return knownCompactCodes.has(candidate) ? candidate : raw;
  });
}

function tokenize(text: string): string[] {
  const norm = collapseSpacedCodes(purchaseTerms(text));
  if (!norm) return [];
  return norm.split(/\s+/).filter(Boolean).map((word) => synonyms.get(word) ?? word);
}

function scoreToken(sticker: PickerSticker, token: string): number {
  if (token === 'escudo' && sticker.collection === 'teams' && /^Emblema/i.test(sticker.name)) return 60;
  if (token === 'brilhante') return sticker.isFoil ? 60 : 0;
  if (token === 'especiais') return sticker.collection === 'specials' ? 60 : 0;
  if (token === 'avulsas') return sticker.collection === 'teams' ? 60 : 0;
  if (sticker.collection === 'legends') {
    if (token === 'legends' || token === 'legend') return 60;
    if (token === sticker.rarity || (sticker.rarity === 'base' && ['lilas', 'roxa'].includes(token))) return 80;
  }
  const themed = sticker.collection === 'specials' || (sticker.collection === 'coca' && sticker.edition === '2018');
  if (themed && normalize(seriesLabel(sticker)).includes(token)) return 60;
  if (!matches(sticker, token)) return 0;

  const compact = compactQuery(token);
  const codeNorm = normalize(sticker.code).replace(/^([a-z]+)0+(\d+)$/, '$1$2');
  const aliases = sticker.aliases?.map((alias) => normalize(alias).replace(/\s/g, '')) ?? [];
  const nameNorm = normalize(sticker.name);
  const altNorm = normalize(sticker.alternateName ?? '');
  const teamNorm = normalize(sticker.teamName);
  const nicknameNorm = normalize(getCountryTheme(sticker.teamCode)?.nickname ?? '');

  if (codeNorm === compact || aliases.includes(compact)) return 100;
  if (codeNorm.startsWith(compact) || aliases.some((alias) => alias.startsWith(compact))) return 80;
  if (
    nameNorm.startsWith(token) ||
    altNorm.startsWith(token) ||
    teamNorm.startsWith(token) ||
    (nicknameNorm && nicknameNorm.startsWith(token))
  ) {
    return 60;
  }
  return 40;
}

export function scoreMatch(sticker: PickerSticker, tokens: string[]): number {
  if (tokens.length === 0) return 40;
  let minScore = Infinity;
  for (const token of tokens) {
    const score = scoreToken(sticker, token);
    if (score === 0) return 0;
    if (score < minScore) minScore = score;
  }
  return minScore === Infinity ? 0 : minScore;
}

export function isCodeList(text: string, edition: Edition) {
  if (text.length > 15000 || !/\d[\s,;]+.*\d/s.test(text)) return false;
  return parseSelection(text, edition).items.length > 1;
}

export function isResultsMode(query: PaletteQuery): boolean {
  return Boolean(normalize(query.text) || query.foilOnly || query.pickedOnly || query.teamScope);
}

export function exactCodeHit(text: string, edition: EditionScope): PickerSticker | null {
  const norm = collapseSpacedCodes(normalize(text).replace(/\s+/g, ' '));
  if (!norm || /\s/.test(norm)) return null;
  const compact = compactQuery(norm);
  const targetEditions = edition === 'all' ? editions : [edition];
  const hits: PickerSticker[] = [];

  for (const ed of targetEditions) {
    for (const sticker of getCatalogForPicker(ed)) {
      const codeNorm = normalize(sticker.code).replace(/^([a-z]+)0+(\d+)$/, '$1$2');
      const aliases = sticker.aliases?.map((alias) => normalize(alias).replace(/\s/g, '')) ?? [];
      if (codeNorm === compact || aliases.includes(compact)) {
        hits.push(sticker);
      }
    }
  }

  return hits.length === 1 ? hits[0] : null;
}

function teamMatchScore(team: PickerTeam, tokens: string[]): number {
  if (tokens.length === 0) return 40;
  const codeNorm = team.code.toLowerCase();
  const nameNorm = normalize(team.name);
  const nicknameNorm = normalize(getCountryTheme(team.code)?.nickname ?? '');
  let minScore = Infinity;

  for (const token of tokens) {
    let score = 0;
    if (codeNorm === token || nameNorm === token) score = 100;
    else if (codeNorm.startsWith(token) || nameNorm.startsWith(token) || nicknameNorm.startsWith(token)) score = 80;
    else if (nameNorm.includes(token) || nicknameNorm.includes(token)) score = 40;
    if (score === 0) return 0;
    if (score < minScore) minScore = score;
  }
  return minScore === Infinity ? 0 : minScore;
}

function searchEditions(
  targetEditions: readonly Edition[],
  query: Omit<PaletteQuery, 'edition'>,
  selection: Selection,
) {
  const tokens = tokenize(query.text);
  const scored: { sticker: PickerSticker; score: number }[] = [];

  for (const ed of targetEditions) {
    for (const sticker of getCatalogForPicker(ed)) {
      if (query.teamScope && sticker.teamCode !== query.teamScope) continue;
      if (query.foilOnly && !sticker.isFoil) continue;
      if (query.pickedOnly && (selection[sticker.id] ?? 0) <= 0) continue;
      if (tokens.length > 0) {
        const score = scoreMatch(sticker, tokens);
        if (score === 0) continue;
        scored.push({ sticker, score });
      } else {
        scored.push({ sticker, score: 40 });
      }
    }
  }

  if (tokens.length > 0) {
    scored.sort((a, b) => b.score - a.score || Number(b.sticker.edition) - Number(a.sticker.edition));
  }

  const byCollection = new Map<Collection, PickerSticker[]>(
    GROUP_ORDER.map(({ collection }) => [collection, []]),
  );
  for (const { sticker } of scored) {
    if (sticker.collection !== 'albums') byCollection.get(sticker.collection)!.push(sticker);
  }

  const allGroups: ResultGroup[] = [];
  const facets: Record<Collection | 'all', number> = {
    all: 0,
    teams: 0,
    legends: 0,
    specials: 0,
    coca: 0,
  };

  for (const { collection, label } of GROUP_ORDER) {
    const items = byCollection.get(collection)!;
    const rows = buildRows(items);
    facets[collection] = rows.length;
    facets.all += rows.length;
    if (rows.length > 0) {
      allGroups.push({ collection, label, rows, total: rows.length });
    }
  }

  // Prioriza a seção aberta, sem ocultar correspondências de outros produtos.
  const preferred = allGroups.findIndex((group) => group.collection === query.preferred);
  if (preferred > 0) allGroups.unshift(...allGroups.splice(preferred, 1));

  const groups = query.category === 'all'
    ? allGroups
    : allGroups.filter((group) => group.collection === query.category);

  return { tokens, groups, facets };
}

export function searchPalette(query: PaletteQuery, selection: Selection): PaletteResult {
  const targetEditions = query.edition === 'all' ? editions : [query.edition];
  const { tokens, groups, facets } = searchEditions(targetEditions, query, selection);

  const teams: TeamHit[] = [];
  const includeTeams = !query.teamScope && !query.foilOnly && (query.category === 'all' || query.category === 'teams');
  if (includeTeams && (tokens.length > 0 || query.pickedOnly)) {
    const candidates: { hit: TeamHit; score: number }[] = [];
    for (const ed of targetEditions) {
      for (const team of getSortedTeamsForPicker(ed)) {
        const picked = team.stickers.reduce(
          (count, sticker) => count + ((selection[sticker.id] ?? 0) > 0 ? 1 : 0),
          0,
        );
        if (query.pickedOnly && picked === 0) continue;
        const score = teamMatchScore(team, tokens);
        if (score === 0) continue;
        candidates.push({ hit: { edition: ed, team, picked }, score });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    for (const item of candidates.slice(0, 6)) {
      teams.push(item.hit);
    }
  }

  const otherEditions: { edition: Edition; count: number }[] = [];
  if (query.edition !== 'all' && query.text.trim()) {
    for (const ed of editions) {
      if (ed === query.edition) continue;
      const other = searchEditions([ed], query, selection);
      const count = query.category === 'all'
        ? other.facets.all
        : other.facets[query.category];
      if (count > 0) {
        otherEditions.push({ edition: ed, count });
      }
    }
  }

  return { teams, groups, facets, otherEditions };
}

const popularCache = new Map<EditionScope, readonly { label: string; text: string }[]>();

export function popularFor(edition: EditionScope): readonly { label: string; text: string }[] {
  const cached = popularCache.get(edition);
  if (cached) return cached;
  const filtered = POPULAR_QUERIES.filter(
    ({ text }) =>
      searchPalette(
        { text, edition, category: 'all', foilOnly: false, pickedOnly: false, teamScope: null },
        {},
      ).facets.all > 0,
  );
  popularCache.set(edition, filtered);
  return filtered;
}

/** Atalhos explícitos levam ao comparador ou à série, nunca ao adicionar um resultado. */
export function groupDestination(group: ResultGroup, text: string): (CatalogTarget & { label: string }) | null {
  const { collection, rows } = group;
  const first = rows[0];
  if (!first || collection === 'teams') return null;
  const edition = first.kind === 'legend' ? first.variants[0].edition : first.sticker.edition;
  if (collection === 'legends') {
    const player = rows.length === 1 ? first.key : '';
    return { edition, collection, filters: { player, color: legendColor(text, edition) }, label: 'Ver galeria' };
  }
  const themes = new Set(rows.map((row) => row.kind === 'single' ? seriesLabel(row.sticker) : ''));
  const theme = themes.size === 1 && first.kind === 'single' ? seriesLabel(first.sticker) : '';
  return { edition, collection, filters: { [collection]: theme }, label: 'Ver série' };
}

export function suggestionsFor(collection: Collection, scope: EditionScope) {
  if (collection === 'teams') return popularFor(scope);
  const edition = scope === 'all' ? '2026' : scope;
  const items = getCatalogForPicker(edition).filter((item) => item.collection === collection);
  const terms = {
    legends: edition === '2018' ? ['Lendas'] : ['Messi', edition === '2022' ? 'Bordô' : 'Lilás', 'Bronze', 'Prata', 'Ouro'],
    specials: [...new Set(items.map(seriesLabel))].slice(0, 5),
    coca: items.slice(0, 4).map((item) => item.name.split(' - ')[0]),
  };
  return terms[collection].map((text) => ({ label: text, text }));
}

type VocabEntry = { readonly norm: string; readonly display: string };

const SPELLING_STOP_WORDS = new Set([
  'extra', 'sticker', 'legend', 'parte', 'foto', 'selecao', 'fifa', 'world',
]);

const vocabCache = new Map<EditionScope, readonly VocabEntry[]>();

function getVocabulary(scope: EditionScope): readonly VocabEntry[] {
  const cached = vocabCache.get(scope);
  if (cached) return cached;

  const targetEditions = scope === 'all' ? editions : [scope];
  const counts = new Map<string, { display: string; weight: number }>();

  const register = (word: string, boost: number) => {
    const clean = word.trim();
    const norm = normalize(clean);
    if (norm.length < 4 || /\d/.test(norm) || SPELLING_STOP_WORDS.has(norm)) return;
    const prev = counts.get(norm);
    if (prev) {
      prev.weight += boost;
    } else {
      counts.set(norm, { display: clean, weight: boost });
    }
  };

  for (const label of ['Escudos', 'Campeões', 'Estádios', 'Brilhantes']) {
    register(label, 30);
  }
  if (scope !== '2018') register('Legends', 30);

  for (const ed of targetEditions) {
    for (const team of getSortedTeamsForPicker(ed)) {
      if (!/\s/.test(team.name)) register(team.name, 50);
      for (const part of team.name.split(/[^\p{L}\p{M}]+/u)) {
        register(part, 25);
      }
    }
    for (const sticker of getCatalogForPicker(ed)) {
      const weight = sticker.collection === 'legends' ? 20 : 2;
      const baseName = sticker.name
        .replace(/\s*\(Extra Sticker Legend\)/i, '')
        .replace(/\s*\([^)]*\)$/, '');
      for (const part of baseName.split(/[^\p{L}\p{M}]+/u)) {
        register(part, weight);
      }
      if (sticker.alternateName) {
        for (const part of sticker.alternateName.split(/[^\p{L}\p{M}]+/u)) {
          register(part, 1);
        }
      }
    }
  }

  const list = [...counts.entries()]
    .sort((a, b) => b[1].weight - a[1].weight)
    .map(([norm, { display }]) => ({ norm, display }));

  vocabCache.set(scope, list);
  return list;
}

function isOneEditOrSwap(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    let diff = -1;
    let count = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        count += 1;
        if (count === 1) diff = i;
        else if (count === 2) {
          if (i !== diff + 1 || a[diff] !== b[i] || a[i] !== b[diff]) return false;
        } else {
          return false;
        }
      }
    }
    return count === 1 || count === 2;
  }
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  let i = 0;
  let j = 0;
  let skipped = false;
  while (i < long.length && j < short.length) {
    if (long[i] === short[j]) {
      i += 1;
      j += 1;
    } else {
      if (skipped) return false;
      skipped = true;
      i += 1;
    }
  }
  return true;
}

/** Sugere correção explícita de 1 edição/transposição para consultas sem resultado (nunca substitui automaticamente). */
export function suggestSpelling(text: string, edition: EditionScope): string | null {
  const raw = normalize(text).replace(/\s+/g, ' ').trim();
  if (raw.length < 4 || raw.length > 28 || /[\s\d]/.test(raw)) return null;

  const vocab = getVocabulary(edition);
  if (vocab.some((entry) => entry.norm === raw)) return null;

  let fallback: string | null = null;
  for (const entry of vocab) {
    if (!isOneEditOrSwap(raw, entry.norm)) continue;
    if (entry.norm[0] === raw[0]) return entry.display;
    if (!fallback) fallback = entry.display;
  }
  return fallback;
}
