import assert from 'node:assert/strict';
import test from 'node:test';
import { readRoute } from '../src/escolher/store-route';
import { destination, panelHref, positionOf, readPanel, validPanel } from '../src/escolher/journey';

test('as quatro etapas da loja podem ser restauradas pela URL', () => {
  for (const position of [1, 2, 3, 4] as const) {
    const { step, panel } = destination(position, false);
    const href = new URL(panelHref('/escolher/?edicao=2026#lista', panel), 'https://example.org');
    assert.equal(href.searchParams.get('edicao'), '2026');
    assert.equal(href.hash, '#lista');
    assert.equal(positionOf(step, validPanel(step, readPanel(href.search), true, false)), position);
  }
});

test('Mercado Livre termina na cópia e não aceita opções de entrega', () => {
  for (const position of [3, 4] as const) {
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

test('Detalhes é um atalho legado para os complementos na revisão, nunca uma etapa do ML', () => {
  assert.equal(positionOf(2, validPanel(2, 'detalhes', true, false)), 2);
  assert.deepEqual(destination(3, false), { step: 3, panel: 'entrega' });
  assert.deepEqual(destination(4, false), { step: 3, panel: null });
  assert.deepEqual(destination(3, true), { step: 2, panel: 'copiar' });
});

test('um link antigo só deve abrir complementos no canal direto e com conteúdo', () => {
  assert.equal(readRoute('?fase=detalhes', false, true).step, 2);
  assert.equal(readRoute('?fase=detalhes', false, false).step, 1);
  assert.equal(readRoute('?fase=detalhes', true, true).step, 1);
  for (const phase of ['entrega', 'detalhes', 'copiar']) {
    const url = '?etapa=enviar&fase=' + phase;
    const route = readRoute(url, true, true);
    assert.equal(route.step, 2);
    assert.equal(validPanel(route.step, readPanel(url), true, true), phase === 'copiar' ? 'copiar' : null);
  }
});
