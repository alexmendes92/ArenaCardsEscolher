import { productName } from '../src/escolher/product-name';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  ALBUM_EDITION_SPECS,
  ALL_ALBUM_PRODUCTS,
  getAlbumProductsForEdition,
} from '../src/escolher/albums';
import {
  ALBUM_GROUPS,
  editions,
  getAlbumItemsForPicker,
  getAlbumNavigationPages,
  getAlbumSectionsForPicker,
  getCatalogForPicker,
  getCocaForPicker,
  getLegendsForPicker,
  getSearchableCatalogForPicker,
  getSortedTeamsForPicker,
  getSpecialsForPicker,
  getTeamGroupsForPicker,
  matches,
  normalize,
  SPECIALS_PAGE_CODE,
} from '../src/escolher/catalog';
import { formatRequest, listEntries, parseSelection } from '../src/escolher/selection';

type StockRow = {
  codigo_original: string;
  codigo_limpo: string;
  nome: string;
  tipo?: string;
};

const teamCounts = { '2018': 32, '2022': 32, '2026': 48 };

for (const edition of editions) {
  const stickers = getCatalogForPicker(edition);
  const groups = getTeamGroupsForPicker(edition);
  const file = new URL('../catalog/sources/estoque_' + edition + '_padronizado.json', import.meta.url);
  const rows = JSON.parse(readFileSync(file, 'utf8')) as StockRow[];

  test(edition + ': todos os códigos originais e alternativos levam a um único item', () => {
    const seen = new Set<string>();
    for (const { codigo_original, codigo_limpo, nome, tipo } of rows) {
      const { items, unrecognized } = parseSelection(codigo_original, edition);
      assert.deepEqual(unrecognized, [], codigo_original);
      assert.equal(items.length, 1, codigo_original);
      const { sticker } = items[0];
      assert.ok(matches(sticker, normalize(codigo_original)), codigo_original);
      assert.equal(parseSelection(codigo_limpo, edition).items[0]?.sticker.id, sticker.id, codigo_limpo);
      assert.ok(sticker.name && !/^Figurinha | #\d+/.test(sticker.name), sticker.id);
      if (sticker.collection === 'teams' && !sticker.name.endsWith('da seleção')) {
        assert.ok(matches(sticker, normalize(nome)), sticker.id);
      }
      if (tipo === 'legend') {
        assert.ok(sticker.name.startsWith(nome.split(' (')[0]), sticker.id);
      }
      seen.add(sticker.id);
    }
    // Os três cromos promocionais que já tinham foto foram preservados;
    // em 2022 as 80 Legends (20 craques × 4 cores) são adicionadas fora do estoque base.
    assert.deepEqual(
      stickers.filter((s) => !seen.has(s.id) && (edition !== '2022' || s.collection !== 'legends')).map((s) => s.code),
      edition === '2022' ? ['C6', 'C7', 'C8'] : [],
    );
    assert.equal(
      stickers.filter((s) => s.collection === 'legends').length,
      edition === '2018' ? 0 : 80,
      edition + ': total de Legends',
    );
  });

  test(edition + ': seleções e lista usam as mesmas figurinhas, sem IDs repetidos', () => {
    assert.equal(groups.length, teamCounts[edition]);
    assert.equal(new Set(stickers.map(s => s.id)).size, stickers.length);
    const teamStickers = stickers.filter(s => s.collection === 'teams');
    assert.equal(groups.flatMap(g => g.stickers).length, teamStickers.length);
    for (const group of groups) {
      // Em 2018 as atualizações FR e SP ficam no fim do arquivo, mas dentro da seleção na tela.
      assert.deepEqual(group.stickers, teamStickers.filter(s => s.teamCode === group.code));
      if (edition !== '2018') assert.equal(group.stickers.length, 20, group.code);
      for (const s of group.stickers) assert.equal(listEntries({ [s.id]: 1 })[0].sticker, s);
    }
  });

  test(edition + ': o texto copiado contém código e nome, sem duplicar ao colar a linha', () => {
    for (const sticker of stickers) {
      const line = formatRequest([{ sticker, quantity: 2 }]).split('\n')[3];
      assert.ok(line.startsWith('2x ' + sticker.code + ' — ' + productName(sticker)), sticker.id);
      const parsed = parseSelection(line, edition);
      assert.deepEqual(parsed, { items: [{ sticker, quantity: 2 }], unrecognized: [] }, line);
    }
  });
}

test('mesmo jogador, códigos diferentes por Copa; nomes ausentes não viram outro jogador', () => {
  const codes = (text: string, year: typeof editions[number]) =>
    parseSelection(text, year).items.map(i => i.sticker.code);
  assert.deepEqual(codes('Alisson, Lionel Messi, Mbappe, Bellingham, Modric', '2026'),
    ['BRA2', 'ARG17', 'FRA20', 'ENG11', 'CRO9']);
  assert.deepEqual(codes('Alisson, Lionel Messi, Mbappe, Bellingham, Modric', '2022'),
    ['BRA3', 'ARG20', 'FRA19', 'ENG11', 'CRO13']);
  assert.deepEqual(codes('Alisson, Lionel Messi, Mbappe, 355, 355x, 00', '2018'),
    ['354', '288', '209', '355', '355x', '00']);
  assert.deepEqual(codes('Neymar', '2026'), []);
  assert.deepEqual(codes('Yamal, Estêvão', '2022'), []);
  assert.deepEqual(codes('BRA 1 a 3, FW02, ARG17', '2026'), ['BRA1', 'BRA2', 'BRA3', 'FWC2', 'ARG17']);
});

test('correções locais e variantes preservam os IDs do navegador', () => {
  const results = parseSelection('RSA2, RSA3, KAS12, LEG04-ROXA, LEG-MESSI-OURO', '2026');
  assert.deepEqual(results.unrecognized, []);
  const names = Object.fromEntries(results.items.map(({ sticker }) => [sticker.id, sticker.name]));
  assert.deepEqual(names, {
    '2026-RSA2': 'Ronwen Williams', '2026-RSA3': 'Sipho Chaine',
    '2026-KSA12': 'Nasser Aldawsari', '2026-LM': 'Lionel Messi (Extra Sticker Legend)',
    '2026-LM-ouro': 'Lionel Messi (Extra Sticker Legend)',
  });
  assert.match(formatRequest(results.items), /LM — Lionel Messi \(Extra Sticker Legend\) · Ouro/);
});

test('multiplicadores altos (25x..99x), nomes acentuados e colados funcionam sem sobras inválidas', () => {
  const r2026 = parseSelection('25x BRA1, 99x FWC1, 25x LM Ouro', '2026');
  assert.deepEqual(r2026.unrecognized, []);
  assert.deepEqual(
    Object.fromEntries(r2026.items.map((item) => [item.sticker.id, item.quantity])),
    { '2026-BRA1': 25, '2026-FWC1': 99, '2026-LM-ouro': 25 },
  );
  const exportedLines = formatRequest(r2026.items).split('\n').slice(3, -2).join('\n');
  const roundTrip = parseSelection(exportedLines, '2026');
  assert.deepEqual(roundTrip.unrecognized, []);
  assert.deepEqual(
    Object.fromEntries(roundTrip.items.map((item) => [item.sticker.id, item.quantity])),
    { '2026-BRA1': 25, '2026-FWC1': 99, '2026-LM-ouro': 25 },
  );

  const r2022 = parseSelection('2x Mbappé, 2xLionel Messi', '2022');
  assert.deepEqual(r2022.unrecognized, []);
  assert.deepEqual(
    r2022.items.map((item) => [item.sticker.id, item.quantity]),
    [['2022-FRA19', 2], ['2022-ARG20', 2]],
  );

  const missing2022 = parseSelection('2x Estêvão', '2022');
  assert.deepEqual(missing2022.items, []);
  assert.deepEqual(missing2022.unrecognized, ['Estêvão']);

  const missing2026 = parseSelection('25x Neymar', '2026');
  assert.deepEqual(missing2026.items, []);
  assert.deepEqual(missing2026.unrecognized, ['Neymar']);
});

test('todos os 20 Legends de 2026 são reconhecidos por nome/sobrenome + cor e multiplicador', () => {
  const cases: Array<[string, string, number]> = [
    ['Doku Ouro', '2026-JD-ouro', 1],
    ['2x Messi Ouro', '2026-LM-ouro', 2],
    ['Pulisic Prata', '2026-CP-prata', 1],
    ['Son Lilás', '2026-HS', 1],
    ['Vini Jr Bronze', '2026-VJ-bronze', 1],
    ['CR7 Prata', '2026-CR-prata', 1],
    ['Haaland Ouro', '2026-EH-ouro', 1],
    ['Modric Roxa', '2026-LMO', 1],
    ['Jimenez Bronze', '2026-RJ-bronze', 1],
  ];
  for (const [input, expectedId, expectedQty] of cases) {
    const parsed = parseSelection(input, '2026');
    assert.deepEqual(parsed.unrecognized, [], input);
    assert.deepEqual(
      parsed.items.map((item) => [item.sticker.id, item.quantity]),
      [[expectedId, expectedQty]],
      input,
    );
  }
});

test('Legends 2022: códigos, nomes + cores (Bordô/Base/Bronze/Prata/Ouro) e rejeição cross-edition', () => {
  const cases: Array<[string, string, number]> = [
    ['EXTRA01', '2022-EXTRA01-bordo', 1],
    ['EXTRA1', '2022-EXTRA01-bordo', 1],
    ['EXTRA01 Ouro', '2022-EXTRA01-ouro', 1],
    ['2x Neymar Jr. Ouro', '2022-EXTRA03-ouro', 2],
    ['Messi Bordô', '2022-EXTRA01-bordo', 1],
    ['Messi Base', '2022-EXTRA01-bordo', 1],
    ['2022-EXTRA01-BORDO', '2022-EXTRA01-bordo', 1],
    ['EXTRA-MESSI-OURO', '2022-EXTRA01-ouro', 1],
    ['Ouro Vlahovic', '2022-EXTRA18-ouro', 1],
    ['25x EXTRA01 Prata', '2022-EXTRA01-prata', 25],
  ];
  for (const [input, expectedId, expectedQty] of cases) {
    const parsed = parseSelection(input, '2022');
    assert.deepEqual(parsed.unrecognized, [], input);
    assert.deepEqual(
      parsed.items.map((item) => [item.sticker.id, item.quantity]),
      [[expectedId, expectedQty]],
      input,
    );
  }

  // Cores exclusivas de outra edição devem ser rejeitadas.
  for (const invalid2022 of ['Messi Lilás', 'Messi Roxa']) {
    const parsed = parseSelection(invalid2022, '2022');
    assert.deepEqual(parsed.items, [], invalid2022);
    assert.ok(parsed.unrecognized.length > 0, invalid2022);
  }
  const invalid2026 = parseSelection('Messi Bordô', '2026');
  assert.deepEqual(invalid2026.items, []);
  assert.ok(invalid2026.unrecognized.length > 0);
});

test('Álbuns e Álbuns Completos: contagens reais, busca unificada, round-trip e compliance ML', () => {
  assert.equal(ALBUM_EDITION_SPECS['2026'].stickerCount, 980);
  assert.equal(ALBUM_EDITION_SPECS['2022'].stickerCount, 670);
  assert.equal(ALBUM_EDITION_SPECS['2018'].stickerCount, 682);
  assert.equal(ALL_ALBUM_PRODUCTS.length, 17);

  for (const edition of editions) {
    const albums = getAlbumItemsForPicker(edition);
    const stickers = getCatalogForPicker(edition);
    const searchable = getSearchableCatalogForPicker(edition);
    const stickerIds = new Set(stickers.map((s) => s.id));

    assert.equal(albums.length, getAlbumProductsForEdition(edition).length);
    assert.equal(searchable.length, albums.length + stickers.length);

    for (const album of albums) {
      assert.equal(stickerIds.has(album.id), false, 'Colisão de ID: ' + album.id);
      assert.equal(listEntries({ [album.id]: 1 })[0]?.sticker.id, album.id);

      const line = formatRequest([{ sticker: album, quantity: 2 }]).split('\n')[3];
      assert.ok(line.startsWith('2x ' + album.code + ' — ' + album.name), album.id);
      const roundTrip = parseSelection(line, edition);
      assert.deepEqual(roundTrip, { items: [{ sticker: album, quantity: 2 }], unrecognized: [] }, line);
    }

    const foundByAlbum = searchable.filter((item) => matches(item, normalize('álbum completo')));
    assert.ok(foundByAlbum.some((item) => item.id === edition + '-COMP-DURA'), edition);
    assert.ok(foundByAlbum.some((item) => item.id === edition + '-COMP-MOLE'), edition);
  }

  // Copa 2026 inclui capas metálicas oficiais (Ouro e Prata).
  const foundOuro = getSearchableCatalogForPicker('2026').filter((item) => matches(item, normalize('capa dura ouro')));
  assert.ok(foundOuro.some((item) => item.id === '2026-ALB-OURO'));

  // Compliance Mercado Livre (?canal=ml): zero URLs externas, WhatsApp, telefone, Pix ou preços fixos.
  for (const rel of ['../src/escolher/albums.ts', '../src/escolher/CatalogStep.tsx']) {
    const source = readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /https?:\/\/|wa\.me|whatsapp|\bR\$|\bpix\b|\(\d{2}\)\s*\d{4,5}/i, rel);
  }
});

test('seleções seguem exatamente a ordem oficial dos grupos do álbum em 2026, 2022 e 2018', () => {
  const expectedOrder: Record<typeof editions[number], string[]> = {
    '2026': [
      'MEX', 'RSA', 'KOR', 'CZE',
      'CAN', 'BIH', 'QAT', 'SUI',
      'BRA', 'MAR', 'HAI', 'SCO',
      'USA', 'PAR', 'AUS', 'TUR',
      'GER', 'CUW', 'CIV', 'ECU',
      'NED', 'JPN', 'SWE', 'TUN',
      'BEL', 'EGY', 'IRN', 'NZL',
      'ESP', 'CPV', 'KSA', 'URU',
      'FRA', 'SEN', 'IRQ', 'NOR',
      'ARG', 'ALG', 'AUT', 'JOR',
      'POR', 'COD', 'UZB', 'COL',
      'ENG', 'CRO', 'GHA', 'PAN',
    ],
    '2022': [
      'QAT', 'ECU', 'SEN', 'NED',
      'ENG', 'IRN', 'USA', 'WAL',
      'ARG', 'KSA', 'MEX', 'POL',
      'FRA', 'AUS', 'DEN', 'TUN',
      'ESP', 'CRC', 'GER', 'JPN',
      'BEL', 'CAN', 'MAR', 'CRO',
      'BRA', 'SRB', 'SUI', 'CMR',
      'POR', 'GHA', 'URU', 'KOR',
    ],
    '2018': [
      'RUS', 'KSA', 'EGY', 'URU',
      'POR', 'ESP', 'MAR', 'IRN',
      'FRA', 'AUS', 'PER', 'DEN',
      'ARG', 'ISL', 'CRO', 'NGA',
      'BRA', 'SUI', 'CRC', 'SRB',
      'GER', 'MEX', 'SWE', 'KOR',
      'BEL', 'PAN', 'TUN', 'ENG',
      'POL', 'SEN', 'COL', 'JPN',
    ],
  };

  for (const edition of editions) {
    const groups = getTeamGroupsForPicker(edition);
    const sorted = getSortedTeamsForPicker(edition);
    const sections = getAlbumSectionsForPicker(edition);

    assert.deepEqual(groups.map((team) => team.code), expectedOrder[edition], edition + ': getTeamGroupsForPicker');
    assert.deepEqual(sorted.map((team) => team.code), expectedOrder[edition], edition + ': getSortedTeamsForPicker');
    assert.equal(sections.length, ALBUM_GROUPS[edition].length, edition + ': total de grupos');
    assert.deepEqual(
      sections.flatMap((sec) => sec.teams.map((team) => team.code)),
      expectedOrder[edition],
      edition + ': getAlbumSectionsForPicker',
    );
    for (const sec of sections) {
      assert.equal(sec.teams.length, 4, `${edition} Grupo ${sec.group} deve ter 4 seleções`);
      for (const team of sec.teams) {
        assert.equal(team.group, sec.group, `${edition} ${team.code} deve ter group=${sec.group}`);
      }
    }
  }

  // Regressão P1: todas as 48 seleções de 2026 (incluindo RSA1) usam o rótulo unificado de escudo brilhante.
  for (const team of getTeamGroupsForPicker('2026')) {
    const emblem = team.stickers[0];
    assert.equal(emblem.code, team.code + '1');
    assert.equal(emblem.name, 'Escudo da seleção', team.code + '1 deve ser "Escudo da seleção"');
    assert.equal(emblem.isFoil, true, team.code + '1 deve ser foil');
  }
});

test('fluxo de páginas do álbum começa em Especiais (FWC) seguido pelo 1º país e mantém atalhos por edição', () => {
  const expectedFirstTeam = { '2026': 'MEX', '2022': 'QAT', '2018': 'RUS' } as const;
  const expectedLastTeam = { '2026': 'PAN', '2022': 'KOR', '2018': 'JPN' } as const;
  const expectedSpecialCounts = { '2026': 20, '2022': 30, '2018': 82 } as const;
  const expectedCocaCounts = { '2026': 14, '2022': 8, '2018': 19 } as const;

  for (const edition of editions) {
    const pages = getAlbumNavigationPages(edition);
    const teams = getSortedTeamsForPicker(edition);

    assert.equal(pages.length, teams.length + 1, edition + ': Especiais + todas as seleções');
    assert.equal(pages[0].kind, 'specials');
    assert.equal(pages[0].code, SPECIALS_PAGE_CODE);
    assert.equal(pages[0].displayCode, edition === '2018' ? '00+' : 'FWC');
    assert.equal(pages[0].stickers.length, expectedSpecialCounts[edition]);
    assert.deepEqual(pages[0].stickers, getSpecialsForPicker(edition));

    assert.equal(pages[1].kind, 'team');
    assert.equal(pages[1].code, expectedFirstTeam[edition]);
    assert.equal(pages[pages.length - 1].code, expectedLastTeam[edition]);

    assert.equal(getLegendsForPicker(edition).length, edition === '2018' ? 0 : 80);
    assert.equal(getCocaForPicker(edition).length, expectedCocaCounts[edition]);
  }
});
