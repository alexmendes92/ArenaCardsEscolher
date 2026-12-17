import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stickersById } from '../src/escolher/catalog';
import { formatRequest, parseSelection, readSelectionState } from '../src/escolher/selection';
import { parseStickerInput } from '../src/lib/parser';

/**
 * Benchmark P1 baseado em padrões reais anonimizados de listas recebidas de colecionadores
 * (apps de controle de álbum com pipe "|", pontuação final colada ao código, enumerações com
 * múltiplos hífens "FWC3-5-8" e listas em prosa do Mercado Livre/WhatsApp).
 */
test('P1 corpus real: listas exportadas por apps com separador pipe "|" são 100% reconhecidas', () => {
  const shortPipe = parseSelection('COD6|COL11,18|ENG12|GHA18|PAN5', '2026');
  assert.deepEqual(shortPipe.unrecognized, []);
  assert.deepEqual(
    shortPipe.items.map((item) => item.sticker.code),
    ['COD6', 'COL11', 'COL18', 'ENG12', 'GHA18', 'PAN5'],
  );

  const longPipe = parseSelection(
    'CUW20|ECU9,14,18|TUN2|EGY3|IRN4,12|NZL5,7|ESP19|CPV19|FRA3,5,15,18|IRQ12,17|NOR20|ARG19|ALG2|AUT2|JOR1,3|POR11,12,19,20',
    '2026',
  );
  assert.deepEqual(longPipe.unrecognized, []);
  assert.equal(longPipe.items.length, 28);
  const codes = new Set(longPipe.items.map((item) => item.sticker.code));
  for (const expected of ['CUW20', 'ECU9', 'ECU14', 'ECU18', 'FRA3', 'FRA18', 'POR11', 'POR20']) {
    assert.ok(codes.has(expected), 'Faltou código ' + expected);
  }
});

test('P1 corpus real: pontuação terminal colada ao código e enumerações FWC3-5-8 não derrubam itens', () => {
  const withDots = parseSelection('FWC8 MEX18 KOR8 BRA18 MAR20.', '2026');
  assert.deepEqual(withDots.unrecognized, []);
  assert.deepEqual(
    withDots.items.map((item) => item.sticker.code),
    ['FWC8', 'MEX18', 'KOR8', 'BRA18', 'MAR20'],
  );

  const withPunctuation = parseSelection('BRA2, ENG1, ENG2. (CC14)!', '2026');
  assert.deepEqual(withPunctuation.unrecognized, []);
  assert.deepEqual(
    withPunctuation.items.map((item) => item.sticker.code),
    ['BRA2', 'ENG1', 'ENG2', 'CC14'],
  );

  const chainedHyphens = parseSelection('FWC3-5-8; CZE 15; SWE 1; IRQ 13; POR 2; COD 2; CC14', '2026');
  assert.deepEqual(chainedHyphens.unrecognized, []);
  assert.deepEqual(
    chainedHyphens.items.map((item) => item.sticker.code),
    ['FWC3', 'FWC5', 'FWC8', 'CZE15', 'SWE1', 'IRQ13', 'POR2', 'COD2', 'CC14'],
  );

  // Ranges de duas pontas continuam expandindo normalmente
  const normalRange = parseSelection('BRA 10-14', '2026');
  assert.deepEqual(normalRange.unrecognized, []);
  assert.deepEqual(
    normalRange.items.map((item) => item.sticker.code),
    ['BRA10', 'BRA11', 'BRA12', 'BRA13', 'BRA14'],
  );
});

test('P0 parser compartilhado: múltiplas raridades do mesmo Legend não se sobrescrevem', () => {
  const twoRarities = parseStickerInput('LM Ouro LM Prata', '2026');
  assert.equal(twoRarities.totalQuantity, 2);
  assert.deepEqual(
    twoRarities.items.map((item) => [item.sticker.code, item.rarity, item.quantity]),
    [
      ['LM', 'ouro', 1],
      ['LM', 'prata', 1],
    ],
  );

  const superstars = parseStickerInput('Messi Ouro e Messi Bronze', '2026');
  assert.equal(superstars.totalQuantity, 2);
  assert.deepEqual(
    superstars.items.map((item) => [item.sticker.code, item.rarity, item.quantity]),
    [
      ['LM', 'ouro', 1],
      ['LM', 'bronze', 1],
    ],
  );

  const repeatedAndMixed = parseStickerInput('2x Messi Ouro, Messi Ouro, Messi Prata', '2026');
  assert.equal(repeatedAndMixed.totalQuantity, 4);
  assert.deepEqual(
    repeatedAndMixed.items.map((item) => [item.sticker.code, item.rarity, item.quantity]),
    [
      ['LM', 'ouro', 3],
      ['LM', 'prata', 1],
    ],
  );

  const legends2022 = parseStickerInput('EXTRA01 Ouro, EXTRA01 Prata', '2022');
  assert.equal(legends2022.totalQuantity, 2);
  assert.deepEqual(
    legends2022.items.map((item) => [item.sticker.code, item.rarity, item.quantity]),
    [
      ['EXTRA01', 'ouro', 1],
      ['EXTRA01', 'prata', 1],
    ],
  );

  const viaSelection = parseSelection('LM Ouro LM Prata, Messi Bronze', '2026');
  assert.deepEqual(viaSelection.unrecognized, []);
  assert.deepEqual(
    Object.fromEntries(viaSelection.items.map((item) => [item.sticker.id, item.quantity])),
    { '2026-LM-ouro': 1, '2026-LM-prata': 1, '2026-LM-bronze': 1 },
  );
});

test('P1 importação: pontuação em 2018, prefixo de edição e round-trip completo de formatRequest', () => {
  const punctuated2018 = parseSelection('288, 355x., (371)', '2018');
  assert.deepEqual(punctuated2018.unrecognized, []);
  assert.deepEqual(
    punctuated2018.items.map((item) => item.sticker.id),
    ['2018-288', '2018-355X', '2018-371'],
  );

  const prefixed2026 = parseSelection('2026-BRA1, 2x 2026-LM-ouro, 2026-ARG17', '2026');
  assert.deepEqual(prefixed2026.unrecognized, []);
  assert.deepEqual(
    Object.fromEntries(prefixed2026.items.map((item) => [item.sticker.id, item.quantity])),
    { '2026-BRA1': 1, '2026-LM-ouro': 2, '2026-ARG17': 1 },
  );

  const prefixed2022 = parseSelection('2022-BRA1, 2022-ARG20', '2022');
  assert.deepEqual(prefixed2022.unrecognized, []);
  assert.deepEqual(
    prefixed2022.items.map((item) => item.sticker.id),
    ['2022-BRA1', '2022-ARG20'],
  );

  const prefixed2018 = parseSelection('2018-288, 2x 2018-355x.', '2018');
  assert.deepEqual(prefixed2018.unrecognized, []);
  assert.deepEqual(
    Object.fromEntries(prefixed2018.items.map((item) => [item.sticker.id, item.quantity])),
    { '2018-288': 1, '2018-355X': 2 },
  );

  // Código com prefixo de outra edição é rejeitado (sem importar errado)
  const crossEditionPrefix = parseSelection('2022-BRA1', '2026');
  assert.deepEqual(crossEditionPrefix.items, []);
  assert.ok(crossEditionPrefix.unrecognized.length > 0);

  // Round-trip completo de formatRequest sem poluir unrecognized e isolando seções de outra Copa
  const bra1 = stickersById.get('2026-BRA1')!;
  const lmOuro = stickersById.get('2026-LM-ouro')!;
  const arg20_2022 = stickersById.get('2022-ARG20')!;
  const singleText = formatRequest([
    { sticker: bra1, quantity: 2 },
    { sticker: lmOuro, quantity: 1 },
  ]);
  const singleReparsed = parseSelection(singleText, '2026');
  assert.deepEqual(singleReparsed.unrecognized, []);
  assert.deepEqual(
    Object.fromEntries(singleReparsed.items.map((item) => [item.sticker.id, item.quantity])),
    { '2026-BRA1': 2, '2026-LM-ouro': 1 },
  );

  const mixedText = formatRequest([
    { sticker: bra1, quantity: 1 },
    { sticker: arg20_2022, quantity: 1 },
  ]);
  const mixedReparsed = parseSelection(mixedText, '2026');
  assert.deepEqual(
    mixedReparsed.items.map((item) => item.sticker.id),
    ['2026-BRA1'],
  );
  assert.deepEqual(mixedReparsed.unrecognized, ['Copa 2022: ARG20']);
});

test('P1 storage: JSON corrompido em localStorage não marca storageOk=false', () => {
  const prevDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: {
      length: 1,
      clear() {},
      getItem: () => '{json-invalido',
      key: () => null,
      removeItem() {},
      setItem() {},
    },
  });
  try {
    const state = readSelectionState();
    assert.equal(state.storageOk, true);
    assert.deepEqual(state.selection, {});
  } finally {
    if (prevDescriptor) Object.defineProperty(globalThis, 'localStorage', prevDescriptor);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
