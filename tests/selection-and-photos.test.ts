import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { getCatalogForPicker, getSortedTeamsForPicker, stickersById } from '../src/escolher/catalog';
import { coverPhotos } from '../src/escolher/coverPhotos';
import {
  clearFailedPhotoUrls,
  displayName,
  isPhotoUrlFailed,
  isPhotoUrlLoaded,
  markPhotoUrlFailed,
  markPhotoUrlLoaded,
  photoDimensions,
  photoRotation,
  preferredPhotoUrl,
  prefetchStickerPhotos,
  resetPhotoCacheForTests,
  stickerLabel,
  stickerPhoto,
} from '../src/escolher/photos';
import {
  changeQuantity,
  parseSelection,
  formatRequest,
  listEntries,
  maxQuantity,
  readSelection,
  saveSelection,
} from '../src/escolher/selection';
import { formatEditionList, groupEntries, plural } from '../src/escolher/shared';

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

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map(Object.entries(initial));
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

test('quantidades inválidas não corrompem a seleção e o ajuste não altera o objeto original', () => {
  const original = { '2026-BRA1': 2 };
  for (const delta of [NaN, Infinity, -Infinity, 1.5]) {
    assert.deepEqual(changeQuantity(original, '2026-BRA1', delta), { '2026-BRA1': 2 });
  }
  assert.deepEqual(changeQuantity(original, '2026-BRA1', 1), { '2026-BRA1': 3 });
  assert.deepEqual(original, { '2026-BRA1': 2 });
});

test('a lista exportada preserva variantes, quantidades e a cor padrão de cada Copa', () => {
  for (const [edition, input, expected] of [
    ['2026', '2x ouro LM; LM lilás; LM ouro', { '2026-LM-ouro': 3, '2026-LM': 1 }],
    ['2022', 'EXTRA01 base; 2x prata EXTRA01', { '2022-EXTRA01-bordo': 1, '2022-EXTRA01-prata': 2 }],
  ] as const) {
    const message = formatRequest(listEntries(expected));
    for (const text of [input, message]) {
      const result = parseSelection(text, edition);
      assert.deepEqual(result.unrecognized, []);
      assert.deepEqual(Object.fromEntries(result.items.map(({ sticker, quantity }) => [sticker.id, quantity])), expected);
    }
  }
});

test('changeQuantity respeita remoção ao zerar e limite maxQuantity', () => {
  let selection = changeQuantity({}, '2026-BRA1', 2);
  assert.deepEqual(selection, { '2026-BRA1': 2 });

  selection = changeQuantity(selection, '2026-BRA1', 200);
  assert.deepEqual(selection, { '2026-BRA1': maxQuantity });

  selection = changeQuantity(selection, '2026-BRA1', -maxQuantity);
  assert.deepEqual(selection, {});

  selection = changeQuantity(selection, '2026-BRA1', -5);
  assert.deepEqual(selection, {});
});

test('readSelection e saveSelection filtram dados inválidos e tratam falha de storage', () => {
  const storage = createMemoryStorage();
  withMockLocalStorage(storage, () => {
    assert.equal(saveSelection({ '2026-BRA1': 2, '2026-LM-ouro': 1 }), true);
    assert.deepEqual(readSelection(), { '2026-BRA1': 2, '2026-LM-ouro': 1 });

    storage.setItem(
      'arenacards:lista-do-cliente:v1',
      JSON.stringify({
        '2026-BRA1': 3,
        'inexistente': 1,
        '2026-BRA2': 0,
        '2026-BRA3': 100,
        '2026-BRA4': 1.5,
        '2026-BRA5': '2',
      }),
    );
    assert.deepEqual(readSelection(), { '2026-BRA1': 3 });

    storage.setItem('arenacards:lista-do-cliente:v1', '{json-invalido');
    assert.deepEqual(readSelection(), {});

    storage.setItem('arenacards:lista-do-cliente:v1', '[1,2,3]');
    assert.deepEqual(readSelection(), {});
  });

  const brokenStorage: Storage = {
    length: 0,
    clear() {},
    getItem() {
      throw new Error('blocked');
    },
    key() {
      return null;
    },
    removeItem() {},
    setItem() {
      throw new Error('quota exceeded');
    },
  };
  withMockLocalStorage(brokenStorage, () => {
    assert.deepEqual(readSelection(), {});
    assert.equal(saveSelection({ '2026-BRA1': 1 }), false);
  });
});

test('listEntries, formatRequest, groupEntries, formatEditionList e plural', () => {
  const entries = listEntries({
    '2018-288': 1,
    '2022-ARG20': 2,
    '2026-LM-ouro': 1,
    '2026-BRA1': 3,
    '2026-BRA5': 1,
    '2026-INEXISTENTE': 2,
  });

  assert.deepEqual(
    entries.map((entry) => entry.sticker.id),
    ['2026-LM-ouro', '2026-BRA1', '2026-BRA5', '2022-ARG20', '2018-288'],
  );

  const formatted = formatRequest(entries);
  assert.match(formatted, /^Olá, ArenaCards! Gostaria de cotar estas figurinhas:/);
  assert.match(
    formatted,
    /Copa 2026:\nLM — Lionel Messi \(Extra Sticker Legend\) · Ouro\n3x BRA1 — Escudo do Brasil \(BRA1\)\nBRA5 —/,
  );
  assert.match(formatted, /Copa 2022:\n2x ARG20 — Lionel Messi/);
  assert.match(formatted, /Copa 2018:\n288 — Lionel Messi/);

  assert.equal(plural(1, 'figurinha', 'figurinhas'), '1 figurinha');
  assert.equal(plural(0, 'figurinha', 'figurinhas'), '0 figurinhas');
  assert.equal(formatEditionList(entries), 'Copa 2026, Copa 2022 e Copa 2018');
  assert.equal(formatEditionList(entries.filter((item) => item.sticker.edition !== '2018')), 'Copa 2026 e Copa 2022');
  assert.equal(formatEditionList(entries.slice(0, 1)), 'Copa 2026');
  assert.equal(formatEditionList([]), '');

  const groups = groupEntries(entries);
  assert.equal(groups.length, 4);
  assert.equal(groups[0].title, 'Argentina');
  assert.equal(groups[1].title, 'Brasil');
  assert.equal(groups[1].items.length, 2);
});

test('capa abre com 2026 e mantém três fotos distintas da edição em cada filtro', () => {
  assert.deepEqual(coverPhotos('2026', 'teams', 'BRA', 'all').map(src => src.split('/').pop()),
    ['ARG17.webp', 'BRA14.webp', 'POR15.webp']);
  for (const year of ['2026', '2022'] as const) {
    const trios = getSortedTeamsForPicker(year).map(t => coverPhotos(year, 'teams', t.code, 'all'));
    trios.push(coverPhotos(year, 'specials', 'BRA', 'all'), coverPhotos(year, 'coca', 'BRA', 'all'));
    for (const color of ['all', 'ouro', 'prata', 'bronze', year === '2026' ? 'base' : 'bordo'] as const) {
      trios.push(coverPhotos(year, 'legends', 'BRA', color));
    }
    for (const trio of trios) {
      assert.equal(new Set(trio).size, 3);
      for (const src of trio) {
        assert.ok(src.includes(year));
        assert.ok(statSync(new URL('../public' + src, import.meta.url)).size > 0, src);
      }
    }
  }
});

test('photos.ts resolve nomes, rotações e URLs das três edições', () => {
  const bra1 = stickersById.get('2026-BRA1')!;
  const bra13 = stickersById.get('2026-BRA13')!;
  const usa13 = stickersById.get('2026-USA13')!;
  const fwc1 = stickersById.get('2026-FWC1')!;
  const fwc10 = stickersById.get('2026-FWC10')!;
  const fwc12 = stickersById.get('2026-FWC12')!;
  const uzb1 = stickersById.get('2026-UZB1')!;
  const lmOuro = stickersById.get('2026-LM-ouro')!;
  const c6_2022 = stickersById.get('2022-C6')!;
  const bra1_2022 = stickersById.get('2022-BRA1')!;
  const s2018 = getCatalogForPicker('2018')[0];

  assert.equal(displayName(lmOuro), 'Lionel Messi');
  assert.equal(displayName(bra1), 'Escudo do Brasil (BRA1)');
  assert.equal(stickerLabel(lmOuro), 'LM Ouro');
  assert.equal(stickerLabel(bra1), 'BRA1');

  assert.equal(photoRotation(fwc10), -90);
  assert.equal(photoRotation(fwc12), 180);
  assert.equal(photoRotation(bra13), 90);
  assert.equal(photoRotation(usa13), -90);
  assert.equal(photoRotation(bra1_2022), 0);

  assert.equal(stickerPhoto(s2018), null);

  const legendSources = stickerPhoto(lmOuro);
  assert.ok(legendSources);
  assert.equal(legendSources.original, '/fotos/2026-LM-ouro.webp?v=hd1');
  assert.equal(legendSources.thumbnail, '/fotos/thumb/2026-LM-ouro.webp?v=hd1');
  assert.equal(legendSources.responsive, true);
  assert.match(legendSources.thumbnailSrcSet ?? '', /480w/);

  // Copa 2022: usa apenas miniatura 128×169 (~5 KB) na grade/lista (sem srcSet 250w que causa
  // double-download em DPR 2x/3x contra o prefetch), mantendo `original` para fallback de erro.
  assert.deepEqual(stickerPhoto(c6_2022), {
    original: '/fotos/2022-C6.webp',
    thumbnail: '/fotos/thumb/2022-C6.webp',
  });

  assert.deepEqual(stickerPhoto(bra1_2022), {
    original: '/fotos/2022-BRA1.webp',
    thumbnail: '/fotos/thumb/2022-BRA1.webp',
  });
  assert.equal(stickerPhoto(bra1_2022)?.thumbnailSrcSet, undefined);

  // 2026 CDN: 112 px no prefetch e na lista, 320 px na grade ampla.
  const bra1Photo = stickerPhoto(bra1);
  assert.ok(bra1Photo?.thumbnail);
  assert.match(bra1Photo.thumbnail, /\/cdn-cgi\/image\/width=112,quality=72,format=auto\//);
  assert.equal(bra1Photo.thumbnailSrcSet, undefined);
  assert.match(bra1Photo.grid ?? '', /width=320,quality=82,format=auto/);
  assert.equal(stickerPhoto(bra1), bra1Photo, 'stickerPhoto deve memoizar retorno por instância');

  assert.match(stickerPhoto(fwc1)?.original ?? '', /\?v=2$/);
  assert.match(stickerPhoto(uzb1)?.original ?? '', /\?v=2$/);
  assert.doesNotMatch(stickerPhoto(bra1)?.original ?? '', /\?v=2$/);

  assert.deepEqual(photoDimensions(bra1), { width: 112, height: 149 });
  assert.deepEqual(photoDimensions(bra1_2022), { width: 128, height: 169 });
  assert.deepEqual(photoDimensions(lmOuro), { width: 240, height: 320 });
  assert.equal(preferredPhotoUrl(bra1), bra1Photo.thumbnail);
  assert.equal(preferredPhotoUrl(bra1_2022), '/fotos/thumb/2022-BRA1.webp');
  assert.equal(preferredPhotoUrl(s2018), null);
});

test('cache em memória de fotos (loaded/failed com TTL) e prefetch respeitam limites e Save-Data', () => {
  resetPhotoCacheForTests();
  const url = 'https://imagens.arenacards.com.br/cdn-cgi/image/width=112,quality=72,format=auto/images/2026/Brasil/BRA1.png';

  assert.equal(isPhotoUrlLoaded(url), false);
  assert.equal(isPhotoUrlFailed(url, 1000), false);

  markPhotoUrlFailed(url, 1000);
  assert.equal(isPhotoUrlFailed(url, 1000), true);
  assert.equal(isPhotoUrlFailed(url, 60_999), true);
  assert.equal(isPhotoUrlFailed(url, 61_000), false, 'falha deve expirar após TTL de 60s');

  markPhotoUrlFailed(url, 2000);
  clearFailedPhotoUrls();
  assert.equal(isPhotoUrlFailed(url, 2001), false, 'clearFailedPhotoUrls permite recuperação ao voltar online');

  markPhotoUrlFailed(url, 3000);
  markPhotoUrlLoaded(url);
  assert.equal(isPhotoUrlLoaded(url), true);
  assert.equal(isPhotoUrlFailed(url, 3001), false, 'marcar como carregada limpa falha anterior');

  // Em ambiente Node (sem window/Image), prefetchStickerPhotos deve ser no-op seguro.
  const braStickers = getCatalogForPicker('2026').filter((s) => s.teamCode === 'BRA');
  assert.doesNotThrow(() => prefetchStickerPhotos(braStickers, { limit: 9 }));

  // Simula navegador com Image e valida deduplicação, limite e respeito a Save-Data.
  const requested: string[] = [];
  const origWindow = globalThis.window;
  const origImage = globalThis.Image;
  const origNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  class FakeImage {
    decoding = '';
    fetchPriority = '';
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(value: string) {
      requested.push(value);
      this.onload?.();
    }
  }

  Object.defineProperty(globalThis, 'window', {
    value: { addEventListener() {} },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'Image', {
    value: FakeImage,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'navigator', {
    value: { connection: { saveData: false, effectiveType: '4g' } },
    configurable: true,
    writable: true,
  });

  try {
    resetPhotoCacheForTests();
    prefetchStickerPhotos(braStickers, { limit: 4, concurrency: 2 });
    assert.equal(requested.length, 4, 'deve respeitar limit=4');
    // Chamar novamente para os mesmos 4 não deve duplicar requisições (já marcados como loaded).
    prefetchStickerPhotos(braStickers.slice(0, 4), { limit: 4 });
    assert.equal(requested.length, 4, 'não deve refazer prefetch de URLs já carregadas');

    // Com Save-Data ativo, prefetch em segundo plano deve ser ignorado.
    Object.defineProperty(globalThis, 'navigator', {
      value: { connection: { saveData: true, effectiveType: '4g' } },
      configurable: true,
      writable: true,
    });
    prefetchStickerPhotos(braStickers.slice(4, 8), { limit: 4 });
    assert.equal(requested.length, 4, 'Save-Data deve bloquear prefetch em segundo plano');
  } finally {
    if (origWindow === undefined) Reflect.deleteProperty(globalThis, 'window');
    else Object.defineProperty(globalThis, 'window', { value: origWindow, configurable: true, writable: true });
    if (origImage === undefined) Reflect.deleteProperty(globalThis, 'Image');
    else Object.defineProperty(globalThis, 'Image', { value: origImage, configurable: true, writable: true });
    if (origNavigator) Object.defineProperty(globalThis, 'navigator', origNavigator);
    else Reflect.deleteProperty(globalThis, 'navigator');
    resetPhotoCacheForTests();
  }
});

test('invariantes de performance de imagens (preconnect, bandeiras inlined, sizes da grade e memo)', () => {
  const html = readFileSync(new URL('../escolher/index.html', import.meta.url), 'utf8');
  assert.match(html, /<link rel="dns-prefetch" href="https:\/\/imagens\.arenacards\.com\.br"\s*\/>/);
  assert.match(html, /<link rel="preconnect" href="https:\/\/imagens\.arenacards\.com\.br"\s*\/>/);
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/, 'proibido CDN de fontes');

  const flagSrc = readFileSync(new URL('../src/escolher/CountryFlag.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(flagSrc, /no-inline/, 'bandeiras minúsculas devem ser inlined para evitar rajada HTTP');
  assert.match(flagSrc, /memo\(/);

  const grid = readFileSync(new URL('../src/escolher/CatalogStep.tsx', import.meta.url), 'utf8');
  assert.match(grid, /sizes=\{view === 'grid' \? '168px' : '56px'\}/);
  assert.match(grid, /<StickerThumb sticker=\{sticker\} eager=\{eager\}/);

  const stickerPhotoSrc = readFileSync(new URL('../src/escolher/StickerPhoto.tsx', import.meta.url), 'utf8');
  assert.match(stickerPhotoSrc, /width=\{dims\.width\}/);
  assert.match(stickerPhotoSrc, /height=\{dims\.height\}/);
  assert.match(stickerPhotoSrc, /isPhotoUrlFailed/);
  assert.match(stickerPhotoSrc, /isPhotoUrlLoaded/);
});

test('todas as figurinhas de 2022 têm original e miniatura no pacote estático', () => {
  for (const sticker of getCatalogForPicker('2022')) {
    const photo = stickerPhoto(sticker);
    assert.ok(photo?.original && photo.thumbnail, sticker.id);
    for (const src of [photo.original, photo.thumbnail]) {
      assert.match(src, /^\/fotos\//, sticker.id);
      const file = new URL('../public' + src, import.meta.url);
      assert.ok(statSync(file).size > 0, src);
    }
  }
});

test('Legends 2022: fotos HD, rótulos Bordô/Ouro, storage e exportação', () => {
  const messiBordo = stickersById.get('2022-EXTRA01-bordo')!;
  const neymarOuro = stickersById.get('2022-EXTRA03-ouro')!;
  assert.ok(messiBordo);
  assert.ok(neymarOuro);

  assert.equal(displayName(messiBordo), 'Lionel Messi');
  assert.equal(stickerLabel(messiBordo), 'EXTRA01 Bordô');
  assert.equal(stickerLabel(neymarOuro), 'EXTRA03 Ouro');

  const photo = stickerPhoto(messiBordo);
  assert.ok(photo);
  assert.equal(photo.original, '/fotos/2022-EXTRA01-bordo.webp?v=hd1');
  assert.equal(photo.thumbnail, '/fotos/thumb/2022-EXTRA01-bordo.webp?v=hd1');
  assert.equal(photo.responsive, true);

  const storage = createMemoryStorage();
  withMockLocalStorage(storage, () => {
    assert.equal(saveSelection({ '2022-EXTRA01-bordo': 1, '2022-EXTRA03-ouro': 2 }), true);
    assert.deepEqual(readSelection(), { '2022-EXTRA01-bordo': 1, '2022-EXTRA03-ouro': 2 });
  });

  const formatted = formatRequest(listEntries({ '2022-EXTRA01-bordo': 1, '2022-EXTRA03-ouro': 2 }));
  assert.match(formatted, /EXTRA01 — Lionel Messi \(Extra Sticker Legend\) · Bordô/);
  assert.match(formatted, /2x EXTRA03 — Neymar Jr\. \(Extra Sticker Legend\) · Ouro/);
});

test('Álbuns e Álbuns Completos: ordenação, agrupamento, capas nas 3 edições e cabeçalhos de formatRequest', () => {
  const comp2026 = stickersById.get('2026-COMP-DURA')!;
  const alb2022 = stickersById.get('2022-ALB-MOLE')!;
  const comp2018 = stickersById.get('2018-COMP-DURA')!;
  assert.ok(comp2026 && alb2022 && comp2018);

  // Capas reais em todas as edições (inclusive 2018 e 2022, sem fallback 404 na CDN).
  for (const [album, year] of [
    [comp2026, '2026'],
    [alb2022, '2022'],
    [comp2018, '2018'],
  ] as const) {
    const photo = stickerPhoto(album);
    assert.ok(photo, 'Foto ausente para ' + album.id);
    assert.match(photo.original, new RegExp('album-' + year + '\\.webp$'));
    assert.equal(photo.thumbnail, photo.original);
  }

  // Persistência em localStorage
  const storage = createMemoryStorage();
  withMockLocalStorage(storage, () => {
    assert.equal(saveSelection({ '2026-COMP-DURA': 1, '2026-BRA1': 2 }), true);
    assert.deepEqual(readSelection(), { '2026-COMP-DURA': 1, '2026-BRA1': 2 });
  });

  // Álbuns aparecem antes das figurinhas dentro da mesma edição e agrupam sob "Álbuns e Coleções".
  const mixed = listEntries({ '2026-BRA1': 2, '2026-COMP-DURA': 1, '2022-ALB-MOLE': 1 });
  assert.deepEqual(
    mixed.map((entry) => entry.sticker.id),
    ['2026-COMP-DURA', '2026-BRA1', '2022-ALB-MOLE'],
  );
  const groups = groupEntries(mixed);
  assert.equal(groups[0].title, 'Álbuns e Coleções');
  assert.equal(groups[0].edition, '2026');

  // Cabeçalhos de formatRequest nos 3 cenários (somente figurinhas, somente álbuns, misto)
  const stickersOnly = formatRequest(listEntries({ '2026-BRA1': 1 }));
  assert.match(stickersOnly, /^Olá, ArenaCards! Gostaria de cotar estas figurinhas:/);

  const albumsOnly = formatRequest(listEntries({ '2026-COMP-DURA': 1, '2018-COMP-DURA': 1 }));
  assert.match(albumsOnly, /^Olá, ArenaCards! Gostaria de cotar estes álbuns:/);
  assert.match(albumsOnly, /COMP-DURA — Álbum Completo Capa Dura \(álbum \+ 980 figurinhas soltas\)/);
  assert.match(albumsOnly, /COMP-DURA — Álbum Completo Capa Dura \(álbum \+ 682 figurinhas soltas\)/);

  const mixedText = formatRequest(mixed);
  assert.match(mixedText, /^Olá, ArenaCards! Gostaria de cotar estes álbuns e figurinhas:/);
});

test('As fotos de Ouro, Prata e kit correspondem ao produto, não à capa comum', () => {
  for (const [code, asset] of [
    ['ALB-OURO', 'album-2026-ouro.webp'],
    ['ALB-PRATA', 'album-2026-prata.webp'],
    ['KIT-COMP', 'kit-cromos.svg'],
  ]) {
    const product = stickersById.get('2026-' + code);
    assert.ok(product);
    const photo = stickerPhoto(product);
    assert.ok(photo?.original.endsWith(asset));
    assert.ok(statSync(new URL('../src/escolher/' + asset, import.meta.url)).size > 0);
  }
});
