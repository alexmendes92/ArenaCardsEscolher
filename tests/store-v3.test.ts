import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { stickersById } from '../src/escolher/catalog';
import { localCoverFor } from '../src/escolher/coverPhotos';
import { albumSlots, albumStorageKey, loadAlbum, progressOf, saveAlbum } from '../src/escolher/physical-album';
import { ALBUM_EDITION_SPECS } from '../src/escolher/albums';
import { createMetrics } from '../server/metrics';
import { buildDeliveryPayload, emptyDelivery, fitsDirectBody, formatDirectRequest } from '../src/escolher/delivery';
import { mergePurchase, parsePurchaseList } from '../src/escolher/purchase-list';
import { summarizeSelectionPricing } from '../src/escolher/pricing';
import { formatRequest, isMercadoLivreChannel, listEntries, readSelectionState, saveSelection } from '../src/escolher/selection';
import { readRoute, storeURL } from '../src/escolher/store-route';

test('loja começa em 2026 sem tomar a edição do álbum; links seguros e reversíveis', () => {
  const home = readRoute('', false, true);
  assert.equal(home.edition, '2026');
  assert.equal(home.collection, 'teams');
  assert.equal(home.step, 1);
  assert.equal(readRoute('?modo=meu-album', false, true).edition, '2026');
  for (const q of ['?copa=2022&secao=albuns&tipo=kit', '?copa=2022&secao=legends&cor=bordo',
    '?copa=2026&secao=especiais&tipo=escudos', '?modo=meu-album&copa=2026&pagina=BRA',
    '?time=BRA&etapa=revisar', '?acao=colar', '?secao=legends&cor=lilas', '?copa=2022&secao=paises']) {
    const route = readRoute(q, false, true);
    const url = storeURL(route, false, '/escolher/');
    assert.deepEqual(readRoute(new URL(url, 'http://localhost').search, false, true), route);
  }
  assert.equal(readRoute('?etapa=enviar', false, false).step, 1);
  assert.equal(readRoute('?copa=1111&time=XXX&secao=fake', false, true).page, null);
  const ml = isMercadoLivreChannel('?canal=x&canal=%20ML%20');
  assert.ok(ml);
  const directory = readRoute('?canal=%20ML%20&secao=paises', ml, false);
  assert.equal(directory.directory, true);
  assert.equal(storeURL(directory, ml), '/?canal=ml&secao=paises');
  assert.equal(readRoute('?secao=paises&time=BRA', ml, false).directory, false);
  const review = readRoute('?etapa=enviar&nome=Teste', ml, true);
  assert.equal(review.step, 2);
  assert.equal(storeURL(review, ml), '/?canal=ml&etapa=revisar');
});

test('catálogo abre nas avulsas e ignora rotas antigas de coleção', () => {
  for (const ml of [true, false]) {
    const home = readRoute('', ml, false);
    assert.equal(home.collection, 'teams');
    assert.deepEqual(readRoute('?secao=albuns', ml, false), home);
    assert.deepEqual(readRoute('?modo=meu-album', ml, false), home);
    assert.deepEqual(readRoute('?acao=colar', ml, false), { ...home, paste: true });
  }
  assert.deepEqual(parsePurchaseList('KIT-COMP, BRA1', '2026').items.map(i => i.sticker.code), ['BRA1']);
});

test('readSelectionState e saveSelection preservam arenacards:meu-album:v1 intacta e isolada da lista de compra', () => {
  const previousDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new Map<string, string>();
  const albumPayload = JSON.stringify({
    edition: '2022',
    counts: { '2022-BRA1': 1, '2022-BRA17': 3 },
  });
  store.set('arenacards:meu-album:v1', albumPayload);
  store.set('arenacards:lista-do-cliente:v1', JSON.stringify({ '2026-BRA14': 2 }));

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    },
  });

  try {
    const initial = readSelectionState();
    assert.equal(initial.storageOk, true);
    assert.deepEqual(initial.selection, { '2026-BRA14': 2 });
    assert.equal(store.get('arenacards:meu-album:v1'), albumPayload);

    assert.equal(saveSelection({ '2026-ARG10': 1, '2022-BRA5': 4 }), true);
    assert.deepEqual(readSelectionState().selection, { '2026-ARG10': 1, '2022-BRA5': 4 });
    assert.equal(store.get('arenacards:meu-album:v1'), albumPayload);

    assert.equal(saveSelection({}), true);
    assert.deepEqual(readSelectionState().selection, {});
    assert.equal(store.get('arenacards:meu-album:v1'), albumPayload);

    const current = loadAlbum();
    assert.equal(current.available, true);
    assert.deepEqual(current.album, JSON.parse(albumPayload));
    assert.equal(saveAlbum({ edition: '2018', counts: current.album.counts }), true);
    assert.deepEqual(loadAlbum().album, { edition: '2018', counts: current.album.counts });
    assert.deepEqual(readSelectionState().selection, {});
    store.set(albumStorageKey, '{');
    assert.equal(loadAlbum().available, false);
    assert.equal(store.get(albumStorageKey), '{');

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get: () => { throw new Error('Armazenamento bloqueado'); },
    });
    assert.equal(loadAlbum().available, false);
    assert.equal(saveAlbum(current.album), false);
  } finally {
    if (previousDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', previousDescriptor);
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  }
});

test('sete códigos, oito unidades em três Copas; ida e volta pela mensagem original', () => {
  const result = parsePurchaseList('Copa 2026:\n2x BRA1, BRA2, BRA3, ARG1\nCopa 2022: ARG20, BRA5\nCopa 2018: 10', '2018');
  assert.equal(result.items.length, 7);
  assert.equal(result.items.reduce((n, i) => n + i.quantity, 0), 8);
  assert.deepEqual(result.unrecognized, []);
  const saved = mergePurchase({}, result.items);
  assert.equal(saved['2026-BRA1'], 2);
  assert.equal(saved['2018-10'], 1);
  const again = parsePurchaseList(formatRequest(listEntries(saved)), '2026');
  assert.deepEqual(mergePurchase({}, again.items), saved);
  assert.deepEqual(again.unrecognized, []);
});

test('código de outra edição e abreviação ambígua ficam pendentes; cabeçalho é soberano', () => {
  const result = parsePurchaseList('BRA1, C4, EXTRA01, XYZ99', '2026');
  assert.deepEqual(result.items.map(i => i.sticker.id), ['2026-BRA1']);
  assert.deepEqual(result.suggestions.map(s => s.item.sticker.id).sort(), ['2022-C4', '2022-EXTRA01-bordo', '2026-CC4']);
  assert.ok(result.unrecognized.includes('XYZ99'));
  const blocks = parsePurchaseList('Copa 2022: C4\nCopa 2002: BRA2\nCopa 2026: BRA1', '2026');
  assert.deepEqual(mergePurchase({}, blocks.items), { '2022-C4': 1, '2026-BRA1': 1 });
  assert.deepEqual(blocks.unrecognized, ['Copa 2002: BRA2']);
  assert.deepEqual(parsePurchaseList('Copa 2022: ZZZ99', '2026').unrecognized, ['Copa 2022:\nZZZ99']);
});

test('soma duplicatas, preserva cores e considera a lista atual ao aplicar o teto', () => {
  const saved = { '2026-BRA1': 98 };
  const parsed = parsePurchaseList('BRA1, BRA1, LM ouro, LM lilás', '2026', saved);
  assert.deepEqual(parsed.limits, ['2026-BRA1']);
  assert.deepEqual(mergePurchase(saved, parsed.items), { '2026-BRA1': 99, '2026-LM-ouro': 1, '2026-LM': 1 });
  assert.equal(saved['2026-BRA1'], 98);
  assert.equal(parsed.items.find(i => i.sticker.id === '2026-BRA1')?.quantity, 1);
  assert.equal(parsePurchaseList('BRA1', '2026', { '2026-BRA1': 99 }).items.length, 0);
  const pending = parsePurchaseList('C4, C4\nCopa 2022: ZZZ99', '2026');
  assert.deepEqual(pending.unrecognized, ['C4', 'C4', 'Copa 2022:\nZZZ99']);
  assert.equal(pending.suggestions.length, 2);
  assert.deepEqual(parsePurchaseList('99x BRA1, BRA1', '2026').limits, ['2026-BRA1']);
});

test('preços incompletos não anunciam subtotal integral nem tratam itens ausentes como grátis', () => {
  const entries = listEntries({ '2026-BRA1': 1, '2026-BRA2': 3 });
  const summary = summarizeSelectionPricing({
    version: 3, generatedAt: '2026-12-15T00:00:00.000Z', showPublicPrices: true,
    rules: { comum: [200] }, items: { '2026-BRA1': 'comum' },
  }, entries);
  assert.equal(summary.pricedSubtotalCents, 200);
  assert.equal(summary.pricedUnits, 1);
  assert.equal(summary.quoteOnlyItems, 1);
  assert.equal(summary.quoteOnlyUnits, 3);
  assert.equal(summarizeSelectionPricing(null, entries).quoteOnlyItems, 0);
});

test('envio respeita 64 KiB do painel em UTF-8 além do limite de caracteres da mensagem', () => {
  assert.equal(fitsDirectBody('á'.repeat(32768)), true);
  assert.equal(fitsDirectBody('á'.repeat(32768) + 'a'), false);
});

test('editar ou desistir do endereço não o anexa à mensagem nem ao protocolo', () => {
  const draft = { ...emptyDelivery, address: { ...emptyDelivery.address, street: 'Rua de Teste', number: '12', city: 'Teste', uf: 'SP' } };
  for (const intent of ['editing', 'omit'] as const) {
    const value = { ...draft, addressIntent: intent };
    assert.equal(buildDeliveryPayload(value, 2).payload?.addressText, undefined);
    assert.doesNotMatch(formatDirectRequest('Lista', value, 2), /Rua de Teste/);
  }
  assert.match(buildDeliveryPayload({ ...draft, useAddress: true }, 2).payload?.addressText ?? '', /Rua de Teste/);
});

test('métricas opcionais aceitam apenas um evento conhecido e persistem somente a soma diária', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'ac-ux-'));
  const path = join(folder, 'events.sqlite');
  const origin = 'http://localhost:3201';
  const metrics = createMetrics(path, origin);
  const off = createMetrics();
  const server = createServer((req, res) => void (req.url === '/off' ? off : metrics).handle(req, res));
  try {
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    const url = 'http://127.0.0.1:' + addr.port;
    const send = async (data: object, source = origin, endpoint = '/') => (await fetch(url + endpoint, {
      method: 'POST', headers: { origin: source, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    })).status;
    assert.equal(await send({ event: 'landing' }, origin, '/off'), 404);
    assert.equal(await send({ event: 'review' }, 'http://invalid.test'), 403);
    assert.equal(await send({ event: 'unknown' }), 400);
    assert.equal(await send({ event: 'landing', term: 'BRA1' }), 400);
    assert.equal(await send({ event: 'a'.repeat(130) }), 413);
    assert.equal(await send({ event: 'review' }), 204);
    assert.equal(await send({ event: 'review' }), 204);
    const db = new DatabaseSync(path, { readOnly: true });
    try {
      const rows = db.prepare('SELECT * FROM ux_daily').all();
      assert.equal(rows.length, 1);
      assert.deepEqual(Object.keys(rows[0]), ['day', 'event', 'total']);
      assert.equal(rows[0].event, 'review');
      assert.equal(rows[0].total, 2);
    } finally { db.close(); }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    metrics.close();
    rmSync(folder, { recursive: true, force: true });
  }
});

test('Meu Álbum conta só as posições físicas de cada edição e permite desfazer a última colada', () => {
  for (const edition of ['2018', '2022', '2026'] as const) {
    const slots = albumSlots(edition);
    const total = ALBUM_EDITION_SPECS[edition].stickerCount;
    assert.equal(slots.length, total);
    assert.equal(new Set(slots.map(item => item.id)).size, total);
    const counts = Object.fromEntries(slots.slice(1).map(item => [item.id, 1]));
    counts[slots[1].id] = 3;
    Object.assign(counts, { '2018-583X': 2, '2026-LM-ouro': 4, '2022-C4': 6, '2026-KIT-COMP': 2 });
    const incomplete = { pasted: total - 1, missing: 1, duplicates: 2 };
    assert.deepEqual(progressOf(slots, counts), incomplete);
    counts[slots[0].id] = 1;
    assert.deepEqual(progressOf(slots, counts), { pasted: total, missing: 0, duplicates: 2 });
    delete counts[slots[0].id];
    assert.deepEqual(progressOf(slots, counts), incomplete);
  }
});

test('as fotos de reserva dos destaques existem localmente e correspondem à edição do cromo', () => {
  const teams = new Set<string>();
  for (const item of stickersById.values()) {
    const url = localCoverFor(item);
    if (!url) continue;
    assert.equal(item.edition, '2026');
    assert.equal(url, '/fotos/destaques-2026/' + item.code + '.webp');
    assert.ok(existsSync(join(import.meta.dirname, '..', 'public', url)), url);
    if (item.collection === 'teams') teams.add(item.teamCode);
  }
  assert.equal(teams.size, ALBUM_EDITION_SPECS['2026'].teamsCount);
});
