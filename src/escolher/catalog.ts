import { getAllStickersForEdition, TEAMS_2022, TEAMS_2026 } from '../data';
import type { CopaEdition, LegendRarity, StickerItem } from '../types/sticker';
import { ALBUM_CATALOG_ITEMS, getAlbumCatalogItemsForEdition } from './albums';
import source from './catalog.generated.json';
import legendCodesJson from './legend-codes.json';
import captions from './photo-captions.json';

export const editions = ['2026', '2022', '2018'] as const;
export type Edition = typeof editions[number];
export type Collection = 'teams' | 'specials' | 'coca' | 'legends' | 'albums';
export const SPECIALS_PAGE_CODE = 'FWC' as const;
export type AlbumGroupSpec = { readonly group: string; readonly teams: readonly string[] };

// Ordem oficial das seleções por grupo no álbum físico da Panini em cada Copa.
export const ALBUM_GROUPS: Record<Edition, readonly AlbumGroupSpec[]> = {
  '2026': [
    { group: 'A', teams: ['MEX', 'RSA', 'KOR', 'CZE'] },
    { group: 'B', teams: ['CAN', 'BIH', 'QAT', 'SUI'] },
    { group: 'C', teams: ['BRA', 'MAR', 'HAI', 'SCO'] },
    { group: 'D', teams: ['USA', 'PAR', 'AUS', 'TUR'] },
    { group: 'E', teams: ['GER', 'CUW', 'CIV', 'ECU'] },
    { group: 'F', teams: ['NED', 'JPN', 'SWE', 'TUN'] },
    { group: 'G', teams: ['BEL', 'EGY', 'IRN', 'NZL'] },
    { group: 'H', teams: ['ESP', 'CPV', 'KSA', 'URU'] },
    { group: 'I', teams: ['FRA', 'SEN', 'IRQ', 'NOR'] },
    { group: 'J', teams: ['ARG', 'ALG', 'AUT', 'JOR'] },
    { group: 'K', teams: ['POR', 'COD', 'UZB', 'COL'] },
    { group: 'L', teams: ['ENG', 'CRO', 'GHA', 'PAN'] },
  ],
  '2022': [
    { group: 'A', teams: ['QAT', 'ECU', 'SEN', 'NED'] },
    { group: 'B', teams: ['ENG', 'IRN', 'USA', 'WAL'] },
    { group: 'C', teams: ['ARG', 'KSA', 'MEX', 'POL'] },
    { group: 'D', teams: ['FRA', 'AUS', 'DEN', 'TUN'] },
    { group: 'E', teams: ['ESP', 'CRC', 'GER', 'JPN'] },
    { group: 'F', teams: ['BEL', 'CAN', 'MAR', 'CRO'] },
    { group: 'G', teams: ['BRA', 'SRB', 'SUI', 'CMR'] },
    { group: 'H', teams: ['POR', 'GHA', 'URU', 'KOR'] },
  ],
  '2018': [
    { group: 'A', teams: ['RUS', 'KSA', 'EGY', 'URU'] },
    { group: 'B', teams: ['POR', 'ESP', 'MAR', 'IRN'] },
    { group: 'C', teams: ['FRA', 'AUS', 'PER', 'DEN'] },
    { group: 'D', teams: ['ARG', 'ISL', 'CRO', 'NGA'] },
    { group: 'E', teams: ['BRA', 'SUI', 'CRC', 'SRB'] },
    { group: 'F', teams: ['GER', 'MEX', 'SWE', 'KOR'] },
    { group: 'G', teams: ['BEL', 'PAN', 'TUN', 'ENG'] },
    { group: 'H', teams: ['POL', 'SEN', 'COL', 'JPN'] },
  ],
};

const albumTeamMeta: Record<Edition, ReadonlyMap<string, { order: number; group: string }>> = {
  '2026': buildAlbumTeamMeta('2026'),
  '2022': buildAlbumTeamMeta('2022'),
  '2018': buildAlbumTeamMeta('2018'),
};

function buildAlbumTeamMeta(edition: Edition): ReadonlyMap<string, { order: number; group: string }> {
  const map = new Map<string, { order: number; group: string }>();
  let order = 0;
  for (const { group, teams } of ALBUM_GROUPS[edition]) {
    for (const code of teams) {
      map.set(code, { order, group });
      order += 1;
    }
  }
  return map;
}
export type PickerSticker = Pick<StickerItem,
  'id' | 'code' | 'name' | 'teamCode' | 'teamName' | 'flag' | 'number' | 'type' | 'isFoil' | 'rarity'
> & { edition: Edition; collection: Collection; aliases?: string[]; alternateName?: string };

type Row = { code: string; name: string; foil?: boolean; alias?: string };
const labels: Record<string, string> = captions;
const teamLabels: Record<string, string> = {
  Emblem: 'Escudo da seleção', 'Team Logo': 'Escudo da seleção',
  'Team Shot': 'Foto da seleção', 'Team Photo': 'Foto da seleção',
};

// O estoque lista a sigla impressa e também um código por cor. São os mesmos 20 atletas.
const legendCodes = new Map(Object.entries(legendCodesJson));
const colors = new Map<string, LegendRarity>([
  ['ROXA', 'base'], ['BRONZE', 'bronze'], ['PRATA', 'prata'], ['OURO', 'ouro'],
]);
const legends2022Rarities: ReadonlyArray<readonly [LegendRarity, string]> = [
  ['bordo', 'BORDO'], ['bronze', 'BRONZE'], ['prata', 'PRATA'], ['ouro', 'OURO'],
];
const legends2022Slugs: Readonly<Record<string, string>> = {
  EXTRA01: 'MESSI', EXTRA02: 'CR7', EXTRA03: 'NEYMAR', EXTRA04: 'MBAPPE', EXTRA05: 'MODRIC',
  EXTRA06: 'LEWANDOWSKI', EXTRA07: 'DEBRUYNE', EXTRA08: 'SON', EXTRA09: 'SUAREZ', EXTRA10: 'ERIKSEN',
  EXTRA11: 'OCHOA', EXTRA12: 'VARANE', EXTRA13: 'MANE', EXTRA14: 'ALI', EXTRA15: 'BELLINGHAM',
  EXTRA16: 'GAVI', EXTRA17: 'DAVIES', EXTRA18: 'VLAHOVIC', EXTRA19: 'REYNA', EXTRA20: 'GRAVENBERCH',
};
const legends2022AltNames: Readonly<Record<string, string>> = {
  EXTRA08: 'Heung-min Son',
};

export function legendId(sticker: Pick<StickerItem, 'id'>, rarity: LegendRarity) {
  const baseId = sticker.id.replace(/-(?:bordo|bronze|prata|ouro)$/, '');
  return rarity === 'base' ? baseId : baseId + '-' + rarity;
}

function legendRows(rows: Row[], base: StickerItem): PickerSticker[] {
  return rows.map(({ code, alias, name }) => {
    const rarity = colors.get(code.split('-')[1]);
    if (!rarity || !alias) throw new Error('Cor de Legend desconhecida: ' + code);
    const player = name.replace(/\s*\([^)]+\)$/, '');
    return {
      ...base, id: legendId(base, rarity), rarity, collection: 'legends',
      name: player + ' (Extra Sticker Legend)', aliases: [code, alias],
      alternateName: base.name.split(' (')[0],
    };
  });
}

function legend2022Rows(base: StickerItem): PickerSticker[] {
  const slug = legends2022Slugs[base.code];
  const alternateName = legends2022AltNames[base.code];
  return legends2022Rarities.map(([rarity, colorKey]) => ({
    ...base,
    id: legendId(base, rarity),
    rarity,
    collection: 'legends',
    aliases: slug
      ? [`${base.code}-${colorKey}`, `EXTRA-${slug}-${colorKey}`, `2022-${base.code}-${colorKey}`]
      : [`${base.code}-${colorKey}`, `2022-${base.code}-${colorKey}`],
    ...(alternateName ? { alternateName } : {}),
  }));
}

// Três campos genéricos e grafias inconsistentes no arquivo original de 2026.
// Usar a grafia do mesmo código no álbum e aceitar a da planilha na busca.
// RSA1 vem como "Figurinha RSA1" na planilha e recebe o mesmo rótulo dos outros 47 escudos.
const albumNames = new Set([
  'RSA2', 'RSA3', 'CAN6', 'USA10', 'KOR16', 'ECU14', 'ALG9', 'ALG12', 'COL17', 'COL18',
]);

function modernCatalog(edition: CopaEdition): PickerSticker[] {
  const names = new Map<string, Row>();
  const variants = new Map<string, Row[]>();
  for (const row of source[edition] as Row[]) {
    if (row.alias) {
      const key = legendCodes.get(row.alias.split('-')[1]);
      if (!key) throw new Error('Legend desconhecida: ' + row.alias);
      variants.set(key, [...(variants.get(key) ?? []), row]);
    } else {
      // A linha KAS12 pertence à Arábia Saudita (KSA12 no álbum e nas fotos).
      names.set(row.code === 'KAS12' ? 'KSA12' : row.code, row);
    }
  }
  const raw = getAllStickersForEdition(edition).flatMap((base): PickerSticker[] => {
    if (base.type === 'legend') {
      return edition === '2022'
        ? legend2022Rows(base)
        : legendRows(variants.get(base.code) ?? [], base);
    }
    const row = names.get(base.code);
    const collection = base.type === 'coca' ? 'coca' : base.teamCode === 'FWC' ? 'specials' : 'teams';
    // C6 a C8 de 2022 já pertenciam ao seletor, com fotos e listas salvas.
    const original = row?.name ?? labels[base.id] ?? base.name;
    const name = edition === '2026' && base.code === 'RSA1' ? 'Escudo da seleção'
      : edition === '2026' && albumNames.has(base.code) ? base.name
      : collection === 'specials' ? labels[base.id] ?? original
      : teamLabels[original] ?? original.replace(/ \([^)]+\)$/, '');
    const isFoil = row ? !!row.foil : base.isFoil;
    return [{
      ...base, name, collection, isFoil,
      type: collection === 'coca' ? 'coca' : isFoil ? 'foil' : 'comum',
      aliases: row && row.code !== base.code ? [row.code] : undefined,
      alternateName: original !== name ? original : undefined,
    }];
  });
  // Em 2026, TEAMS_2026 segue o rack físico (L1..L6); reordena os blocos de seleções pela ordem oficial do álbum (A..L).
  const meta = albumTeamMeta[edition];
  const nonTeams = raw.filter((sticker) => sticker.collection !== 'teams');
  const teamStickers = raw
    .filter((sticker) => sticker.collection === 'teams')
    .sort((a, b) => {
      const orderA = meta.get(a.teamCode)?.order ?? Number.MAX_SAFE_INTEGER;
      const orderB = meta.get(b.teamCode)?.order ?? Number.MAX_SAFE_INTEGER;
      return orderA - orderB || a.number - b.number;
    });
  return [...nonTeams, ...teamStickers];
}

const teams2018 = new Map(Object.entries({
  Russia: 'RUS', 'Saudi Arabia': 'KSA', Egypt: 'EGY', Uruguay: 'URU', Portugal: 'POR',
  Spain: 'ESP', Morocco: 'MAR', Iran: 'IRN', France: 'FRA', Australia: 'AUS', Peru: 'PER',
  Denmark: 'DEN', Argentina: 'ARG', Iceland: 'ISL', Croatia: 'CRO', Nigeria: 'NGA',
  Brazil: 'BRA', Switzerland: 'SUI', 'Costa Rica': 'CRC', Serbia: 'SRB', Germany: 'GER',
  Mexico: 'MEX', Sweden: 'SWE', 'Korea Republic': 'KOR', Belgium: 'BEL', Panama: 'PAN',
  Tunisia: 'TUN', England: 'ENG', Poland: 'POL', Senegal: 'SEN', Colombia: 'COL', Japan: 'JPN',
}));

function catalog2018(): PickerSticker[] {
  const teams = new Map<string, { name: string; flag: string }>(
    [...TEAMS_2022, ...TEAMS_2026].map(team => [team.code, team]));
  teams.set('RUS', { name: 'Rússia', flag: '🇷🇺' });
  teams.set('PER', { name: 'Peru', flag: '🇵🇪' });
  teams.set('ISL', { name: 'Islândia', flag: '🇮🇸' });
  teams.set('NGA', { name: 'Nigéria', flag: '🇳🇬' });
  return source['2018'].map(({ code, name, section, foil }, number) => {
    const teamCode = teams2018.get(section) ?? section;
    const team = teams.get(teamCode);
    const coca = section.startsWith('Coca Cola');
    return {
      id: '2018-' + code.toUpperCase(), edition: '2018', number, code, name: teamLabels[name] ?? name,
      teamCode, teamName: team?.name ?? section, flag: team?.flag,
      collection: team ? 'teams' : coca ? 'coca' : 'specials',
      type: coca ? 'coca' : foil ? 'foil' : 'comum', isFoil: !!foil,
    };
  });
}

const catalogs = { '2018': catalog2018(), '2022': modernCatalog('2022'), '2026': modernCatalog('2026') };

const searchableCatalogs: Record<Edition, readonly PickerSticker[]> = {
  '2018': [...getAlbumCatalogItemsForEdition('2018'), ...catalogs['2018']],
  '2022': [...getAlbumCatalogItemsForEdition('2022'), ...catalogs['2022']],
  '2026': [...getAlbumCatalogItemsForEdition('2026'), ...catalogs['2026']],
};

export const stickersById: ReadonlyMap<string, PickerSticker> = new Map(
  [...editions.flatMap((edition) => catalogs[edition]), ...ALBUM_CATALOG_ITEMS]
    .map((sticker) => [sticker.id, sticker]),
);

export function getCatalogForPicker(edition: Edition) {
  return catalogs[edition];
}

export function getAlbumItemsForPicker(edition: Edition): readonly PickerSticker[] {
  return getAlbumCatalogItemsForEdition(edition);
}

export function getSearchableCatalogForPicker(edition: Edition): readonly PickerSticker[] {
  return searchableCatalogs[edition];
}

export type PickerTeam = {
  code: string;
  name: string;
  flag?: string;
  group?: string;
  stickers: PickerSticker[];
};

export type AlbumTeamSection = {
  readonly group: string;
  readonly teams: readonly PickerTeam[];
};

export type AlbumNavPage = {
  readonly kind: 'specials' | 'team';
  readonly code: string;
  readonly displayCode: string;
  readonly name: string;
  readonly flag?: string;
  readonly group?: string;
  readonly stickers: readonly PickerSticker[];
};

function groupTeams(stickers: PickerSticker[], edition: Edition): PickerTeam[] {
  const byCode = new Map<string, PickerTeam>();
  const meta = albumTeamMeta[edition];
  for (const sticker of stickers) {
    if (sticker.collection !== 'teams') continue;
    const { teamCode: code, teamName: name, flag } = sticker;
    if (!byCode.has(code)) {
      byCode.set(code, { code, name, flag, group: meta.get(code)?.group, stickers: [] });
    }
    byCode.get(code)!.stickers.push(sticker);
  }
  const ordered: PickerTeam[] = [];
  const placed = new Set<string>();
  for (const { teams } of ALBUM_GROUPS[edition]) {
    for (const code of teams) {
      const team = byCode.get(code);
      if (team) {
        ordered.push(team);
        placed.add(code);
      }
    }
  }
  for (const [code, team] of byCode) {
    if (!placed.has(code)) ordered.push(team);
  }
  return ordered;
}

const groups: Record<Edition, PickerTeam[]> = {
  '2018': groupTeams(catalogs['2018'], '2018'),
  '2022': groupTeams(catalogs['2022'], '2022'),
  '2026': groupTeams(catalogs['2026'], '2026'),
};

function buildAlbumSections(edition: Edition): readonly AlbumTeamSection[] {
  const byCode = new Map(groups[edition].map((team) => [team.code, team]));
  return ALBUM_GROUPS[edition].map(({ group, teams }) => ({
    group,
    teams: teams.map((code) => byCode.get(code)).filter((team): team is PickerTeam => Boolean(team)),
  }));
}

const albumSections: Record<Edition, readonly AlbumTeamSection[]> = {
  '2018': buildAlbumSections('2018'),
  '2022': buildAlbumSections('2022'),
  '2026': buildAlbumSections('2026'),
};

const specialsByEdition: Record<Edition, readonly PickerSticker[]> = {
  '2018': catalogs['2018'].filter((sticker) => sticker.collection === 'specials'),
  '2022': catalogs['2022'].filter((sticker) => sticker.collection === 'specials'),
  '2026': catalogs['2026'].filter((sticker) => sticker.collection === 'specials'),
};

const legendsByEdition: Record<Edition, readonly PickerSticker[]> = {
  '2018': catalogs['2018'].filter((sticker) => sticker.collection === 'legends'),
  '2022': catalogs['2022'].filter((sticker) => sticker.collection === 'legends'),
  '2026': catalogs['2026'].filter((sticker) => sticker.collection === 'legends'),
};

const cocaByEdition: Record<Edition, readonly PickerSticker[]> = {
  '2018': catalogs['2018'].filter((sticker) => sticker.collection === 'coca'),
  '2022': catalogs['2022'].filter((sticker) => sticker.collection === 'coca'),
  '2026': catalogs['2026'].filter((sticker) => sticker.collection === 'coca'),
};

function buildAlbumNavigationPages(edition: Edition): readonly AlbumNavPage[] {
  const specialsPage: AlbumNavPage = {
    kind: 'specials',
    code: SPECIALS_PAGE_CODE,
    displayCode: edition === '2018' ? '00+' : 'FWC',
    name: 'Especiais',
    stickers: specialsByEdition[edition],
  };
  const teamPages: AlbumNavPage[] = groups[edition].map((team) => ({
    kind: 'team',
    code: team.code,
    displayCode: team.code,
    name: team.name,
    flag: team.flag,
    group: team.group,
    stickers: team.stickers,
  }));
  return [specialsPage, ...teamPages];
}

const albumNavigationPages: Record<Edition, readonly AlbumNavPage[]> = {
  '2018': buildAlbumNavigationPages('2018'),
  '2022': buildAlbumNavigationPages('2022'),
  '2026': buildAlbumNavigationPages('2026'),
};

export function getTeamGroupsForPicker(edition: Edition) {
  return groups[edition];
}

export function getSortedTeamsForPicker(edition: Edition): readonly PickerTeam[] {
  return groups[edition];
}

export function getAlbumSectionsForPicker(edition: Edition): readonly AlbumTeamSection[] {
  return albumSections[edition];
}

export function getSpecialsForPicker(edition: Edition): readonly PickerSticker[] {
  return specialsByEdition[edition];
}

export function getLegendsForPicker(edition: Edition): readonly PickerSticker[] {
  return legendsByEdition[edition];
}

export function getCocaForPicker(edition: Edition): readonly PickerSticker[] {
  return cocaByEdition[edition];
}

export function getAlbumNavigationPages(edition: Edition): readonly AlbumNavPage[] {
  return albumNavigationPages[edition];
}

export function normalize(value: string) {
  return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
}

type SearchMeta = {
  compactCode: string;
  lowerTeamCode: string;
  lowerAliases: string[];
  normName: string;
  normAlt: string;
  normTeam: string;
};

const searchMetaCache = new WeakMap<PickerSticker, SearchMeta>();

function buildSearchMeta(sticker: PickerSticker): SearchMeta {
  return {
    compactCode: sticker.code.toLowerCase().replace(/^([a-z]+)0+(\d+)$/, '$1$2'),
    lowerTeamCode: sticker.teamCode.toLowerCase(),
    lowerAliases: sticker.aliases?.map((alias) => alias.toLowerCase()) ?? [],
    normName: normalize(sticker.name),
    normAlt: normalize(sticker.alternateName ?? ''),
    normTeam: normalize(sticker.teamName),
  };
}

for (const sticker of stickersById.values()) {
  searchMetaCache.set(sticker, buildSearchMeta(sticker));
}

function getSearchMeta(sticker: PickerSticker): SearchMeta {
  let meta = searchMetaCache.get(sticker);
  if (!meta) {
    meta = buildSearchMeta(sticker);
    searchMetaCache.set(sticker, meta);
  }
  return meta;
}

export function matches(sticker: PickerSticker, term: string) {
  const meta = getSearchMeta(sticker);
  const raw = term.replace(/\s/g, '');
  const compact = raw.replace(/^fw(?=\d)/, 'fwc').replace(/^([a-z]+)0+(\d+)$/, '$1$2');
  if (meta.lowerAliases.some((alias) => alias.startsWith(raw))) return true;
  if (/^(?:\d+x?|(?:extra|[a-z]{1,4})\d+)$/.test(compact)) return meta.compactCode.startsWith(compact);
  return (
    meta.compactCode.includes(compact) ||
    meta.lowerTeamCode === compact ||
    meta.normName.includes(term) ||
    meta.normAlt.includes(term) ||
    meta.normTeam.includes(term)
  );
}
