import assert from 'node:assert/strict';
import test from 'node:test';
import { destination, panelHref, positionOf, readPanel, validPanel } from '../src/escolher/journey';

test('as cinco etapas da loja podem ser restauradas pela URL', () => {
  for (const position of [1, 2, 3, 4, 5] as const) {
    const { step, panel } = destination(position, false);
    const href = new URL(panelHref('/escolher/?edicao=2026#lista', panel), 'https://example.org');
    assert.equal(href.searchParams.get('edicao'), '2026');
    assert.equal(href.hash, '#lista');
    assert.equal(positionOf(step, validPanel(step, readPanel(href.search), true, false)), position);
  }
});

test('Mercado Livre termina na cópia e não aceita opções de entrega', () => {
  for (const position of [3, 4, 5] as const) {
    assert.deepEqual(destination(position, true), { step: 2, panel: 'copiar' });
  }
  assert.equal(validPanel(2, 'detalhes', true, true), null);
  assert.equal(validPanel(3, 'entrega', true, true), null);
  assert.equal(validPanel(2, 'copiar', true, false), null);
});

test('uma fase inválida ou sem lista não pode pular a revisão', () => {
  assert.equal(validPanel(2, 'detalhes', false, false), null);
  assert.equal(validPanel(3, 'entrega', false, false), null);
  assert.equal(validPanel(1, 'copiar', true, true), null);
  assert.equal(readPanel('?fase=invalida'), null);
  assert.equal(panelHref('/?canal=ml&fase=copiar', null), '/?canal=ml');
  assert.equal(panelHref('/?fase=detalhes', 'entrega'), '/?fase=entrega');
});
