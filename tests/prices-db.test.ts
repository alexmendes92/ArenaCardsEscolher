import test from 'node:test';
import assert from 'node:assert/strict';
import { stickersById } from '../src/escolher/catalog';
import { openPricesDb } from '../server/db/client';
import { runSeedOnce } from '../server/db/seed-once';

test('seed-once cobre 100% dos 2.693 itens do catálogo e é idempotente', () => {
  const db = openPricesDb(':memory:');
  try {
    const first = runSeedOnce(db);
    assert.equal(first.skipped, false);
    assert.equal(first.itemsSeeded, stickersById.size);
    assert.equal(first.itemsSeeded, 2693);

    const second = runSeedOnce(db);
    assert.equal(second.skipped, true);

    const overview = db.getOverviewStats();
    assert.equal(overview.totals.totalItems, 2693);
    assert.equal(overview.totals.pricedItems, 2693);
    assert.equal(overview.totals.quoteOnlyItems, 0);
    assert.equal(overview.settings.showPublicPrices, false);

    // Todos os IDs do catálogo do front existem no banco com preço efetivo > 0
    for (const id of stickersById.keys()) {
      const item = db.getItemById(id);
      assert.ok(item, `Item ausente no SQLite: ${id}`);
      assert.ok(
        item.effectivePriceCents !== null && item.effectivePriceCents > 0,
        `Item sem preço efetivo positivo: ${id}`,
      );
    }
  } finally {
    db.close();
  }
});

test('seed corrige colisão 2026-LM (Legend Roxa != comum R$ 5) e typo 2026-KSA12', () => {
  const db = openPricesDb(':memory:');
  try {
    runSeedOnce(db);

    const messiRoxa = db.getItemById('2026-LM');
    assert.ok(messiRoxa);
    assert.equal(messiRoxa.kind, 'legend');
    assert.equal(messiRoxa.ruleCode, '2026_legend_base');
    assert.ok(
      (messiRoxa.effectivePriceCents ?? 0) >= 2500,
      `2026-LM não pode cair no preço de comum R$ 5,00 (obtido: ${messiRoxa.effectivePriceCents})`,
    );

    const messiOuro = db.getItemById('2026-LM-ouro');
    assert.ok(messiOuro);
    assert.equal(messiOuro.ruleCode, '2026_legend_ouro');
    assert.ok((messiOuro.effectivePriceCents ?? 0) >= 45000);

    const ksa12 = db.getItemById('2026-KSA12');
    assert.ok(ksa12);
    assert.equal(ksa12.ruleCode, '2026_comum');
    assert.equal(ksa12.effectivePriceCents, 150);

    const album2026 = db.getItemById('2026-COMP-DURA');
    assert.ok(album2026);
    assert.equal(album2026.kind, 'album_complete');
    assert.equal(album2026.effectivePriceCents, 99900);

    const legend2022 = db.getItemById('2022-EXTRA01-ouro');
    assert.ok(legend2022);
    assert.equal(legend2022.ruleCode, '2022_legend_ouro');
    assert.equal(legend2022.effectivePriceCents, 24000);
  } finally {
    db.close();
  }
});

test('editar regra propaga só para itens sem override e preserva overrides individuais', () => {
  const db = openPricesDb(':memory:');
  try {
    runSeedOnce(db, { useLegacyReference: false });
    const rule = db.getRuleByCode('2026_comum');
    assert.ok(rule);

    // Define override manual para BRA20 e deixa BRA2 herdando a regra
    db.updateItem('2026-BRA20', {
      overridePriceCents: 1200,
      overrideCompareAtCents: 1500,
      overrideCostCents: 100,
      reason: 'Craque destaque',
    });

    db.updateRule(rule.id, {
      priceCents: 250,
      compareAtCents: 300,
      costCents: 40,
      reason: 'Reajuste sazonal comuns 2026',
    });

    const inherited = db.getItemById('2026-BRA2');
    assert.ok(inherited);
    assert.equal(inherited.effectivePriceCents, 250);
    assert.equal(inherited.effectiveCompareAtCents, 300);

    const overridden = db.getItemById('2026-BRA20');
    assert.ok(overridden);
    assert.equal(overridden.effectivePriceCents, 1200);
    assert.equal(overridden.effectiveCompareAtCents, 1500);
    assert.equal(overridden.marginPercent, 91.7);

    // Status Sob consulta anula effectivePriceCents mas preserva override se voltar para priced
    db.updateItem('2026-LM-ouro', { pricingStatus: 'quote_only', reason: 'Raridade extrema' });
    const quoteOnly = db.getItemById('2026-LM-ouro');
    assert.ok(quoteOnly);
    assert.equal(quoteOnly.pricingStatus, 'quote_only');
    assert.equal(quoteOnly.effectivePriceCents, null);
  } finally {
    db.close();
  }
});

test('payload público nunca expõe custos, margens ou logs internos', () => {
  const db = openPricesDb(':memory:');
  try {
    runSeedOnce(db);
    db.updateItem('2026-LM-ouro', { pricingStatus: 'quote_only' });
    const payload = db.buildPublicPricesPayload();
    const raw = JSON.stringify(payload);

    assert.equal(Object.keys(payload.items).length, 2693);
    assert.equal(payload.showPublicPrices, false);
    assert.equal(raw.includes('cost'), false, 'Payload público não pode conter campos de custo');
    assert.equal(raw.includes('margin'), false, 'Payload público não pode conter margem');
    assert.deepEqual(payload.items['2026-LM-ouro'], { r: '2026_legend_ouro', s: 'quote' });
  } finally {
    db.close();
  }
});
