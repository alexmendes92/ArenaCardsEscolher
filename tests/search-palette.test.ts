import { productName } from '../src/escolher/product-name';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSearch, searchParams, searchURL, shareableTerm } from '../src/escolher/search-params';
import { editions, normalize, stickersById } from '../src/escolher/catalog';
import { filtersForEdition, initialFilters, seriesLabel } from '../src/escolher/shopping';
import { clearRecent, pushRecent, readRecent } from '../src/escolher/recent-searches';
import {
  collapseSpacedCodes,
  exactCodeHit,
  groupDestination,
  suggestionsFor,
  suggestSpelling,
  isCodeList,
  isResultsMode,
  popularFor,
  scoreMatch,
  searchPalette,
  type PaletteQuery,
} from '../src/escolher/search-palette';

function makeQuery(overrides: Partial<PaletteQuery> = {}): PaletteQuery {
  return {
    text: '',
    edition: '2026',
    category: 'all',
    foilOnly: false,
    pickedOnly: false,
    teamScope: null,
    ...overrides,
  };
}

function withMockLocalStorage(storage: Storage | undefined, run: () => void) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  if (storage === undefined) {
    Reflect.deleteProperty(globalThis, 'localStorage');
  } else {
    Object.defineProperty(globalThis, 'localStorage', {
      value: storage,
      configurable: true,
      writable: true,
    });
  }
  try {
    run();
  } finally {
    if (descriptor) {
      Object.defineProperty(globalThis, 'localStorage', descriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'localStorage');
    }
  }
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

test('scoreMatch e exactCodeHit priorizam código exato sem confundir BRA1 com BRA10', () => {
  const bra1 = stickersById.get('2026-BRA1')!;
  const bra10 = stickersById.get('2026-BRA10')!;

  assert.equal(scoreMatch(bra10, [normalize('BRA10')]), 100);
  assert.equal(scoreMatch(bra1, [normalize('BRA1')]), 100);
  assert.equal(scoreMatch(bra10, [normalize('BRA1')]), 80);

  const hit10 = exactCodeHit('BRA10', '2026');
  assert.equal(hit10?.id, '2026-BRA10');

  const hit1 = exactCodeHit('BRA1', '2026');
  assert.equal(hit1?.id, '2026-BRA1');
  assert.notEqual(hit1?.id, '2026-BRA10');

  // Em "all", BRA1 existe em 2026 e 2022 -> não retorna hit único ambíguo.
  assert.equal(exactCodeHit('BRA1', 'all'), null);
});

test('messi em todas as Copas agrupa Legends em 1 linha com 4 variantes por edição', () => {
  const result = searchPalette(makeQuery({ text: 'messi', edition: 'all' }), {});
  const legendsGroup = result.groups.find((group) => group.collection === 'legends');
  assert.ok(legendsGroup, 'Grupo de Legends esperado para messi');

  // 2026 (LM) + 2022 (EXTRA01) = 2 linhas agrupadas (cada uma com 4 variantes).
  assert.equal(legendsGroup.rows.length, 2);
  for (const row of legendsGroup.rows) {
    assert.equal(row.kind, 'legend');
    assert.equal(row.variants.length, 4);
  }
});

test('busca multi-palavra "brasil escudo" exige todos os tokens e retorna só o escudo do Brasil', () => {
  const result = searchPalette(makeQuery({ text: 'brasil escudo', edition: '2026' }), {});
  const teamsGroup = result.groups.find((group) => group.collection === 'teams');
  assert.ok(teamsGroup);
  const ids = teamsGroup.rows.map((row) => (row.kind === 'single' ? row.sticker.id : row.key));
  assert.ok(ids.includes('2026-BRA1'));
  assert.ok(!ids.includes('2026-ARG1'));
  assert.equal(ids.length, 1);
});

test('popularFor retorna apenas consultas com resultado na edição e remove FWC em 2018', () => {
  for (const ed of [...editions, 'all'] as const) {
    const items = popularFor(ed);
    assert.ok(items.length > 0, `popularFor(${ed}) não deve ser vazio`);
    for (const item of items) {
      const res = searchPalette(makeQuery({ text: item.text, edition: ed }), {});
      assert.ok(res.facets.all >= 1, `Consulta popular "${item.text}" zerou em ${ed}`);
    }
  }
  const labels2018 = popularFor('2018').map((item) => item.text);
  assert.equal(labels2018.includes('FWC'), false);
});

test('facets ignoram filtro de categoria e pickedOnly respeita seleção', () => {
  const filteredByCategory = searchPalette(
    makeQuery({ text: 'messi', edition: '2026', category: 'legends' }),
    {},
  );
  assert.ok(filteredByCategory.facets.teams >= 1);
  assert.equal(filteredByCategory.facets.legends, 1);
  assert.equal(filteredByCategory.groups.length, 1);
  assert.equal(filteredByCategory.groups[0].collection, 'legends');

  const emptyPicked = searchPalette(makeQuery({ pickedOnly: true }), {});
  assert.equal(emptyPicked.facets.all, 0);
  assert.equal(emptyPicked.groups.length, 0);

  const withPicked = searchPalette(
    makeQuery({ pickedOnly: true, edition: '2026' }),
    { '2026-BRA10': 2 },
  );
  assert.equal(withPicked.facets.all, 1);
  assert.equal(withPicked.teams.length, 1);
  assert.equal(withPicked.teams[0].team.code, 'BRA');
});

test('teamScope restringe resultados ao país e isResultsMode detecta estado ativo', () => {
  assert.equal(isResultsMode(makeQuery()), false);
  assert.equal(isResultsMode(makeQuery({ teamScope: 'BRA' })), true);
  assert.equal(isResultsMode(makeQuery({ foilOnly: true })), true);
  assert.equal(isResultsMode(makeQuery({ pickedOnly: true })), true);
  assert.equal(isResultsMode(makeQuery({ text: '  a ' })), true);

  const res = searchPalette(makeQuery({ text: 'escudo', teamScope: 'BRA', edition: '2026' }), {});
  assert.equal(res.teams.length, 0);
  assert.equal(res.facets.all, 1);
  const firstRow = res.groups[0].rows[0];
  assert.equal(firstRow.kind, 'single');
  assert.equal(firstRow.sticker.teamCode, 'BRA');
});

test('recent-searches faz dedupe, limita a 6 e tolera localStorage ausente ou com erro', () => {
  const storage = createMemoryStorage();
  withMockLocalStorage(storage, () => {
    clearRecent();
    assert.deepEqual(readRecent(), []);

    // Menor que 2 caracteres é ignorado.
    assert.deepEqual(pushRecent('a'), []);

    pushRecent('BRA1');
    pushRecent('Messi');
    pushRecent('Escudo');
    pushRecent('ARG10');
    pushRecent('FWC1');
    pushRecent('Neymar');
    pushRecent('bra1'); // dedupe normalizado -> move para o topo
    const list = pushRecent('Portugal');
    assert.equal(list.length, 6);
    assert.equal(list[0], 'Portugal');
    assert.equal(list[1], 'bra1');
    assert.equal(list.includes('Messi'), false);

    clearRecent();
    assert.deepEqual(readRecent(), []);
  });

  withMockLocalStorage(undefined, () => {
    assert.deepEqual(readRecent(), []);
    assert.deepEqual(pushRecent('BRA1'), ['BRA1']);
    clearRecent();
  });

  const brokenStorage: Storage = {
    length: 0,
    clear() {},
    getItem() {
      throw new Error('denied');
    },
    key() {
      return null;
    },
    removeItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('quota');
    },
  };
  withMockLocalStorage(brokenStorage, () => {
    assert.deepEqual(readRecent(), []);
    assert.deepEqual(pushRecent('BRA10'), ['BRA10']);
    clearRecent();
  });
});

test('o destino de compra é opcional e não esconde resultados de outras seções', () => {
  const find = (text: string, options: Partial<PaletteQuery> = {}) =>
    searchPalette(makeQuery({ text, ...options }), {}).groups;
  assert.deepEqual(find('Messi').map((g) => g.collection), ['teams', 'legends']);
  assert.deepEqual(find('Messi', { preferred: 'legends' }).map((g) => g.collection), ['legends', 'teams']);
  assert.equal(groupDestination(find('BRA1')[0], 'BRA1'), null);
  assert.equal(find('escudos')[0].total, 48);
  assert.equal(find('Legends')[0].total, 20);
  const gold = find('Messi ouro')[0];
  assert.equal(gold.rows[0].kind, 'legend');
  assert.deepEqual(groupDestination(gold, 'Messi ouro')?.filters, { player: '2026-LM', color: 'ouro' });
  assert.equal(groupDestination(find('campeões')[0], 'campeões')?.filters?.specials, 'Campeões');
  assert.ok(find('kit').every(group => group.rows.every(row => !row.key.includes('KIT-COMP'))));
});

test('a busca mostra apenas avulsas e séries', () => {
  for (const edition of editions) {
    const find = (text: string) => searchPalette(makeQuery({ edition, text }), {}).groups;
    assert.deepEqual(find('figurinhas avulsas').map((group) => group.collection), ['teams']);
    assert.deepEqual(find('figurinhas da Coca-Cola').map((group) => group.collection), ['coca']);
    assert.deepEqual(find('álbum completo'), []);
  }
});

test('a troca de Copa respeita filtros equivalentes e não leva atletas, séries ou cores incompatíveis', () => {
  const filters = { ...initialFilters, player: '2026-LM', specials: 'Símbolos', coca: 'México' };
  assert.deepEqual(filtersForEdition({ ...filters, color: 'base' }, '2022'), { ...initialFilters });
  assert.equal(filtersForEdition({ ...filters, color: 'ouro' }, '2022').color, 'ouro');
  assert.equal(filtersForEdition({ ...filters, color: 'ouro' }, '2018').color, 'all');
  const items = [...stickersById.values()].filter((item) => item.edition === '2018');
  assert.deepEqual(new Set(items.filter((item) => item.collection === 'coca').map(seriesLabel)), new Set(['México', 'Áustria']));
  const regional = searchPalette(makeQuery({ edition: '2018', text: 'Coca-Cola Áustria' }), {}).groups[0];
  assert.equal(groupDestination(regional, 'Coca-Cola Áustria')?.filters?.coca, 'Áustria');
  assert.ok(items.some((item) => item.collection === 'specials' && seriesLabel(item) === 'Lendas'));
});

test('cada sugestão leva a opções reais da seção e edição, inclusive às lendas históricas de 2018', () => {
  for (const edition of editions) {
    for (const section of ['legends', 'specials', 'coca'] as const) {
      const category = section === 'legends' && edition === '2018' ? 'specials' : section;
      const suggestions = suggestionsFor(section, edition);
      assert.ok(suggestions.length);
      for (const { text } of suggestions) {
        const result = searchPalette(makeQuery({ edition, category, text }), {});
        assert.ok(result.groups.length, [edition, category, text].join(' '));
      }
    }
  }
});

test('múltiplos códigos reconhecidos permitem conferir a lista sem tratar uma consulta como importação', () => {
  assert.equal(isCodeList('BRA1, BRA2, 2x ARG17', '2026'), true);
  assert.equal(isCodeList('BRA1\nARG17', '2026'), true);
  assert.equal(isCodeList('BRA1', '2026'), false);
  assert.equal(isCodeList('Messi ouro', '2026'), false);
  assert.equal(isCodeList('Brasil 1994', '2026'), false);
});

test('link da busca restaura termo, Copa, filtros e ordem, sem publicar códigos colados ou contato', () => {
  const filters = readSearch('?q=messi&copa=2022&ordem=menor&selecao=ARG&categoria=legends&brilho=1&lista=1', '2026', false);
  const url = new URL(searchURL('/escolher/?canal=ml', searchParams(filters, '2026')), 'https://example.org');
  assert.equal(url.searchParams.get('canal'), 'ml');
  assert.equal(url.searchParams.get('q'), 'messi');
  assert.equal(url.searchParams.get('copa'), '2022');
  assert.deepEqual(readSearch(url.search, '2026', false), filters);
  assert.equal(readSearch(url.search, '2026', true).order, 'relevancia');
  for (const text of ['BRA18, ARG17, 2x FWC1', 'BRA18 ARG17', 'teste@example.org', '(11) 99999-0000']) {
    assert.equal(shareableTerm(text, '2026'), '');
  }
});

test('escudos e fotos identificam a seleção nas três edições', () => {
  const items = [...stickersById.values()];
  for (const [edition, code, expected] of [
    ['2018', '32', 'Escudo da Rússia (32)'],
    ['2022', 'QAT1', 'Foto da seleção — Catar'],
    ['2026', 'MEX1', 'Escudo do México (MEX1)'],
  ]) {
    const item = items.find(s => s.edition === edition && s.code === code && s.collection === 'teams');
    assert.ok(item);
    assert.equal(productName(item), expected);
  }
});

test('normaliza códigos reais digitados com espaço sem afetar consultas com anos ou nomes', () => {
  assert.equal(collapseSpacedCodes('bra 14'), 'bra14');
  assert.equal(collapseSpacedCodes('fwc 8'), 'fwc8');
  assert.equal(collapseSpacedCodes('c 4'), 'c4');
  assert.equal(collapseSpacedCodes('messi 2026'), 'messi 2026');
  assert.equal(collapseSpacedCodes('brasil 1994'), 'brasil 1994');

  assert.equal(exactCodeHit('BRA 14', '2026')?.id, '2026-BRA14');
  assert.equal(exactCodeHit('FWC 8', '2026')?.id, '2026-FWC8');
  assert.equal(exactCodeHit('C 4', '2022')?.id, '2022-C4');
  assert.equal(exactCodeHit('Messi 2026', '2026'), null);

  const bra14 = searchPalette(makeQuery({ text: 'BRA 14', edition: '2026' }), {});
  assert.equal(bra14.facets.all, 1);
  const firstHit = bra14.groups[0]?.rows[0];
  assert.equal(firstHit?.kind, 'single');
  if (firstHit?.kind === 'single') {
    assert.equal(firstHit.sticker.id, '2026-BRA14');
  }
});

test('suggestSpelling propõe correção de 1 edição ou transposição sem tocar termos válidos ou códigos', () => {
  assert.equal(suggestSpelling('Vinicus', '2026')?.toLowerCase(), 'vinícius');
  assert.equal(suggestSpelling('Mbape', '2026')?.toLowerCase(), 'mbappé');
  assert.equal(suggestSpelling('Braisl', '2026'), 'Brasil');
  assert.equal(suggestSpelling('Argntina', '2026'), 'Argentina');

  // Termos que já existem no vocabulário ou contêm números/espaços não geram sugestão espúria.
  assert.equal(suggestSpelling('Messi', '2026'), null);
  assert.equal(suggestSpelling('BRA99', '2026'), null);
  assert.equal(suggestSpelling('Messi ouro', '2026'), null);
});
