import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { PublicPricesPayload } from '../server/db/types';
import { parseInputToCents } from '../src/admin/api';
import { stickersById } from '../src/escolher/catalog';
import { emptyDelivery, formatDirectRequest } from '../src/escolher/delivery';
import {
  formatDirectPriceFooter,
  formatPriceBrl,
  resolveItemPrice,
  summarizeSelectionPricing,
} from '../src/escolher/pricing';
import { formatRequest, isMercadoLivreChannel, parseSelection } from '../src/escolher/selection';

const samplePayload: PublicPricesPayload = {
  version: 3,
  generatedAt: '2026-12-15T00:00:00.000Z',
  showPublicPrices: true,
  rules: {
    '2026_comum': [200],
    '2026_foil': [1200, 1500],
    '2026_legend_ouro': [45000],
    '2026_album_completo': [99900],
  },
  items: {
    '2026-BRA2': '2026_comum',
    '2026-BRA1': { r: '2026_foil', p: 1890, c: 2490 },
    '2026-LM-ouro': { r: '2026_legend_ouro', s: 'quote' },
    '2026-COMP-DURA': '2026_album_completo',
  },
};

test('resolveItemPrice respeita flag showPublicPrices, herança, override e sob consulta', () => {
  assert.deepEqual(resolveItemPrice(samplePayload, '2026-BRA2'), {
    status: 'priced',
    priceCents: 200,
    compareAtCents: null,
  });
  assert.deepEqual(resolveItemPrice(samplePayload, '2026-BRA1'), {
    status: 'priced',
    priceCents: 1890,
    compareAtCents: 2490,
  });
  assert.deepEqual(resolveItemPrice(samplePayload, '2026-LM-ouro'), {
    status: 'quote_only',
  });

  const disabledPayload: PublicPricesPayload = { ...samplePayload, showPublicPrices: false };
  assert.equal(resolveItemPrice(disabledPayload, '2026-BRA1'), null);
  assert.equal(resolveItemPrice(null, '2026-BRA1'), null);
});

test('summarizeSelectionPricing calcula subtotal misto e formatDirectPriceFooter preserva round-trip', () => {
  const entries = [
    { sticker: stickersById.get('2026-BRA2')!, quantity: 3 }, // 3 * 200 = 600
    { sticker: stickersById.get('2026-BRA1')!, quantity: 1 }, // 1890
    { sticker: stickersById.get('2026-LM-ouro')!, quantity: 1 }, // Sob consulta
  ];

  const summary = summarizeSelectionPricing(samplePayload, entries);
  assert.equal(summary.pricedSubtotalCents, 2490);
  assert.equal(summary.pricedUnits, 4);
  assert.equal(summary.quoteOnlyItems, 1);
  assert.equal(summary.quoteOnlyUnits, 1);

  const footer = formatDirectPriceFooter(summary);
  assert.match(footer, /frete a calcular/);
  for (const pickupSummary of [summary, { ...summary, quoteOnlyItems: 0 }, { ...summary, hasAnyPriced: false }]) {
    const pickup = formatDirectPriceFooter(pickupSummary, true);
    assert.match(pickup, /retirada a combinar/);
    assert.doesNotMatch(pickup, /frete|postagem|mesmo dia/);
  }
  assert.match(footer, /Subtotal estimado: R\$\s*24,90 \+ 1 item sob consulta/);

  // formatRequest (usado em ?canal=ml) nunca contém preços
  const mlText = formatRequest(entries);
  assert.equal(mlText.includes('R$'), false);
  assert.equal(mlText.includes('Subtotal'), false);

  // formatDirectRequest inclui a linha final apenas quando fornecido o footer no canal direto
  const directText = formatDirectRequest(mlText, emptyDelivery, 5, footer);
  assert.match(directText, /Subtotal estimado: R\$\s*24,90/);

  // Round-trip do parser com a lista de códigos preservada intacta
  const reparsed = parseSelection(mlText, '2026');
  assert.equal(reparsed.items.length, 3);
  assert.equal(formatPriceBrl(2490).replace(/\u00A0/g, ' '), 'R$ 24,90');
});

test('detecção de canal ML permanece ativa para bloquear qualquer preço externo', () => {
  assert.equal(isMercadoLivreChannel('?canal=ml'), true);
  assert.equal(isMercadoLivreChannel('?canal=ML'), true);
  assert.equal(isMercadoLivreChannel(''), false);
});

test('resolveItemPrice rejeita chaves de protótipo e preços inválidos; PricesContext é offline-first com timeout', () => {
  assert.equal(resolveItemPrice(samplePayload, 'toString'), null);
  assert.equal(resolveItemPrice(samplePayload, 'constructor'), null);
  assert.equal(resolveItemPrice(samplePayload, '__proto__'), null);

  const malformed: PublicPricesPayload = {
    ...samplePayload,
    rules: { bad_rule: [0, 100], inverted_promo: [500, 300] },
    items: {
      '2026-BRA2': 'bad_rule',
      '2026-BRA3': 'inverted_promo',
    },
  };
  assert.equal(resolveItemPrice(malformed, '2026-BRA2'), null);
  assert.deepEqual(resolveItemPrice(malformed, '2026-BRA3'), {
    status: 'priced',
    priceCents: 500,
    compareAtCents: null,
  });

  assert.equal(parseInputToCents('1.234,56'), 123456);
  assert.throws(() => parseInputToCents('1.2.3,45'));

  const ctxSource = readFileSync(new URL('../src/escolher/PricesContext.tsx', import.meta.url), 'utf8');
  assert.match(ctxSource, /if \(onlyCopy\) return;/);
  assert.match(ctxSource, /LIVE_PRICES_TIMEOUT_MS/);
  assert.ok(
    ctxSource.indexOf('/precos.snapshot.json') < ctxSource.indexOf('/api/precos') ||
      ctxSource.includes('loadOfflineFirst'),
    'PricesContext deve operar offline-first com snapshot antes da revalidação',
  );
});
