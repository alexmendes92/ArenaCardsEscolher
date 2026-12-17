import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseStickerInput } from '../src/lib/parser';
import {
  buildDirectOrderPayload,
  buildIdempotencyKey,
  DIRECT_REQUEST_TIMEOUT_MS,
  emptyDelivery,
  formatDirectRequest,
  MAX_DIRECT_MESSAGE_LENGTH,
  type DeliveryDraft,
} from '../src/escolher/delivery';
import {
  changeQuantity,
  formatRequest,
  isMercadoLivreChannel,
  listEntries,
  parseSelection,
  rarityLabel,
  readSelectionState,
  saveSelection,
} from '../src/escolher/selection';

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

test('P0-1 Lista existente e recarga: preserva chave v1, IDs 2026/2022, Legends e variantes na edição e texto', () => {
  const storage = createMemoryStorage({
    'arenacards:lista-do-cliente:v1': JSON.stringify({
      '2026-BRA1': 2,
      '2026-LM': 1,
      '2026-LM-ouro': 1,
      '2022-ARG20': 1,
      '2022-EXTRA01-bordo': 1,
    }),
  });

  withMockLocalStorage(storage, () => {
    const loaded = readSelectionState();
    assert.equal(loaded.storageOk, true);
    assert.deepEqual(loaded.selection, {
      '2026-BRA1': 2,
      '2026-LM': 1,
      '2026-LM-ouro': 1,
      '2022-ARG20': 1,
      '2022-EXTRA01-bordo': 1,
    });

    const edited = changeQuantity(loaded.selection, '2026-LM-ouro', 1);
    assert.equal(saveSelection(edited), true);

    const reloaded = readSelectionState();
    assert.equal(reloaded.storageOk, true);
    assert.deepEqual(reloaded.selection, {
      '2026-BRA1': 2,
      '2026-LM': 1,
      '2026-LM-ouro': 2,
      '2022-ARG20': 1,
      '2022-EXTRA01-bordo': 1,
    });

    const entries = listEntries(reloaded.selection);
    const text = formatRequest(entries);
    assert.match(text, /Copa 2026:/);
    assert.match(text, /LM — Lionel Messi \(Extra Sticker Legend\) · Lilás/);
    assert.match(text, /2x LM — Lionel Messi \(Extra Sticker Legend\) · Ouro/);
    assert.match(text, /2x BRA1 — Escudo do Brasil \(BRA1\)/);
    assert.match(text, /Copa 2022:/);
    assert.match(text, /EXTRA01 — Lionel Messi \(Extra Sticker Legend\) · Bordô/);
    assert.match(text, /ARG20 — Lionel Messi/);
  });
});

test('P0-2 Armazenamento indisponível: leitura/escrita bloqueada sinaliza storageOk=false e não sobrescreve no mount', () => {
  const readBlocked: Storage = {
    length: 0,
    clear() {},
    getItem() {
      throw new Error('SecurityError');
    },
    key() {
      return null;
    },
    removeItem() {},
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };

  withMockLocalStorage(readBlocked, () => {
    const state = readSelectionState();
    assert.equal(state.storageOk, false);
    assert.deepEqual(state.selection, {});
    assert.equal(saveSelection({ '2026-BRA1': 1 }), false);
  });

  // Invariante estrutural: main.tsx inicializa com readSelectionState e não grava de volta no mount.
  const mainSource = readFileSync(new URL('../src/escolher/main.tsx', import.meta.url), 'utf8');
  assert.match(mainSource, /const \{ selection, storageOk \} = readSelectionState\(\);/);
  assert.match(mainSource, /if \(selection === initialStorage\.selection\) return;/);
});

test('P0-3 Importação e parser unificado: bra1 x2, invalido99, BRA1 x123, Legends e 2018 com sufixos', () => {
  // 1) Multiplicador sufixado + token desconhecido explícito
  const mixed = parseSelection('bra1 x2, invalido99', '2026');
  assert.deepEqual(
    mixed.items.map((item) => [item.sticker.id, item.quantity]),
    [['2026-BRA1', 2]],
  );
  assert.deepEqual(mixed.unrecognized, ['INVALIDO99']);

  // 2) Código regular + Legend da mesma edição com multiplicadores
  const regularAndLegend = parseSelection('BRA1 x2, LM Ouro x3, 2x LM Lilás', '2026');
  assert.deepEqual(regularAndLegend.unrecognized, []);
  assert.deepEqual(
    Object.fromEntries(regularAndLegend.items.map((item) => [item.sticker.id, item.quantity])),
    { '2026-BRA1': 2, '2026-LM-ouro': 3, '2026-LM': 2 },
  );

  // 3) Quantidade fora de faixa (0 ou >= 100) NÃO pode degradar silenciosamente para 1 unidade
  for (const invalid of ['BRA1 x123', '123x BRA1', '0x BRA1', 'BRA1 x0', 'LM Ouro x123', '123x LM Ouro']) {
    const parsed = parseSelection(invalid, '2026');
    assert.deepEqual(parsed.items, [], `não deve adicionar 1 unidade para "${invalid}"`);
    assert.ok(parsed.unrecognized.length > 0, `deve reportar não reconhecido para "${invalid}"`);
  }

  // 4) Paridade no parser compartilhado (parseStickerInput)
  const sharedValid = parseStickerInput('bra1 x2, 25x ARG17, Bellingham', '2026');
  assert.deepEqual(
    Object.fromEntries(sharedValid.items.map((item) => [item.sticker.code, item.quantity])),
    { BRA1: 2, ARG17: 25, ENG11: 1 },
  );
  const sharedInvalid = parseStickerInput('BRA1 x123, 123x ARG17', '2026');
  assert.deepEqual(sharedInvalid.items, []);
  assert.equal(sharedInvalid.unrecognized.length, 2);

  // 5) Copa 2018: preservar sufixos válidos (355x) e suportar multiplicadores sem degradar 355 x123
  const parsed2018 = parseSelection('355x, 355 x2, 355x x2, 355 x123, 999x 288', '2018');
  assert.deepEqual(
    Object.fromEntries(parsed2018.items.map((item) => [item.sticker.id, item.quantity])),
    { '2018-355X': 3, '2018-355': 2 },
  );
  assert.deepEqual(parsed2018.unrecognized, ['355 X123', '999X 288']);
});

test('P0-4 Mercado Livre (?canal=ml): detecção case-insensitive e zero vazamento no modo onlyCopy', () => {
  assert.equal(isMercadoLivreChannel('?canal=ml'), true);
  assert.equal(isMercadoLivreChannel('?canal=ML'), true);
  assert.equal(isMercadoLivreChannel('?canal=%20ml%20&foo=1'), true);
  assert.equal(isMercadoLivreChannel('?canal=direto'), false);
  assert.equal(isMercadoLivreChannel(''), false);

  const sendSource = readFileSync(new URL('../src/escolher/SendStep.tsx', import.meta.url), 'utf8');
  assert.match(sendSource, /if \(onlyCopy \|\| submitting\) return;/);
  assert.match(sendSource, /\{!onlyCopy && \(/);
  assert.match(sendSource, /const whatsappAlternative = !onlyCopy &&/);
  assert.match(sendSource, /const activeSubmitted = !onlyCopy && submitted/);
});

test('P0-5 Canal direto: payload preserva id/rarity/cor sem valores fictícios, timeout explícito e guarda 8000 chars', () => {
  const entries = listEntries({ '2026-BRA1': 2, '2026-LM': 1, '2026-LM-ouro': 3 });
  const request = formatRequest(entries);
  const delivery: DeliveryDraft = {
    ...emptyDelivery,
    name: 'Carlos Colecionador',
    phone: '(11) 98765-4321',
  };
  const message = formatDirectRequest(request, delivery, 6);
  const key = buildIdempotencyKey('sig-teste-p0');

  const payload = buildDirectOrderPayload({
    delivery,
    entries,
    primaryEdition: '2026',
    message,
    count: 6,
    hasLocalAttachments: false,
    attachmentNames: [],
    idempotencyKey: key,
    rarityLabel: (rarity) => rarityLabel(rarity as Parameters<typeof rarityLabel>[0]),
  });

  assert.equal(payload.idempotencyKey, key);
  assert.equal(payload.items.length, 3);
  const lmBase = payload.items.find((item) => item.id === '2026-LM');
  const lmOuro = payload.items.find((item) => item.id === '2026-LM-ouro');
  assert.ok(lmBase && lmOuro);
  assert.equal(lmBase.rarity, 'base');
  assert.equal(lmOuro.rarity, 'ouro');
  assert.match(lmBase.nome, /Lilás/);
  assert.match(lmOuro.nome, /Ouro/);
  // Nenhum valor fictício hardcoded no payload do cliente
  for (const item of payload.items) {
    assert.equal('precoVenda' in item, false);
    assert.equal('disponivel' in item, false);
  }

  assert.equal(MAX_DIRECT_MESSAGE_LENGTH, 8000);
  assert.ok(DIRECT_REQUEST_TIMEOUT_MS >= 10_000 && DIRECT_REQUEST_TIMEOUT_MS <= 30_000);

  const sendSource = readFileSync(new URL('../src/escolher/SendStep.tsx', import.meta.url), 'utf8');
  assert.match(sendSource, /MAX_DIRECT_MESSAGE_LENGTH/);
  assert.match(sendSource, /DIRECT_REQUEST_TIMEOUT_MS/);
  assert.match(sendSource, /timedOut\s*\|\|\s*!controller\.signal\.aborted\)\s*uncertainSubmission\(\)/);
  assert.match(sendSource, /onCopy\(message\)/);
});

test('P0-6 Acessibilidade: SearchDialog e IntakeDialog restauram foco ao fechar sem navegação', () => {
  for (const rel of ['../src/escolher/SearchDialog.tsx', '../src/escolher/IntakeDialog.tsx']) {
    const source = readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.match(source, /openerRef\.current = document\.activeElement instanceof HTMLElement/, rel);
    assert.match(source, /if \(!navigatedRef\.current && opener && opener\.isConnected\)/, rel);
  }
});
