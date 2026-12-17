import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequestPost as prazoOnRequestPost } from '../functions/api/prazo-entrega';
import { onRequestPost as solicitarOnRequestPost } from '../functions/api/solicitar-contato';

function jsonRequest(body: string, url = 'https://arenacards.com.br/api/test') {
  return new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
}

test('prazo-entrega valida payload, CEP, quantidade e retorna Cache-Control: no-store', async () => {
  const invalidJson = await prazoOnRequestPost({ request: jsonRequest('{') });
  assert.equal(invalidJson.status, 400);
  assert.equal(invalidJson.headers.get('Cache-Control'), 'no-store');

  const oversized = await prazoOnRequestPost({
    request: jsonRequest(JSON.stringify({ toCep: '01310100', quantity: 1, pad: 'a'.repeat(520) })),
  });
  assert.equal(oversized.status, 400);
  assert.equal(oversized.headers.get('Cache-Control'), 'no-store');

  const arrayBody = await prazoOnRequestPost({ request: jsonRequest('[]') });
  assert.equal(arrayBody.status, 400);

  const badCep = await prazoOnRequestPost({
    request: jsonRequest(JSON.stringify({ toCep: '01310-100', quantity: 1 })),
  });
  assert.equal(badCep.status, 400);

  const badQty = await prazoOnRequestPost({
    request: jsonRequest(JSON.stringify({ toCep: '01310100', quantity: 0 })),
  });
  assert.equal(badQty.status, 400);

  const hugeQty = await prazoOnRequestPost({
    request: jsonRequest(JSON.stringify({ toCep: '01310100', quantity: 100001 })),
  });
  assert.equal(hugeQty.status, 400);
});

test('solicitar-contato valida limites, campos obrigatórios e retorna Cache-Control: no-store', async () => {
  const invalidJson = await solicitarOnRequestPost({ request: jsonRequest('{') });
  assert.equal(invalidJson.status, 400);
  assert.equal(invalidJson.headers.get('Cache-Control'), 'no-store');

  const oversized = await solicitarOnRequestPost({
    request: jsonRequest(JSON.stringify({ customerName: 'Maria', phone: '11987654321', message: 'a'.repeat(65 * 1024) })),
  });
  assert.equal(oversized.status, 413);
  assert.equal(oversized.headers.get('Cache-Control'), 'no-store');

  const arrayBody = await solicitarOnRequestPost({ request: jsonRequest('[]') });
  assert.equal(arrayBody.status, 400);

  const shortName = await solicitarOnRequestPost({
    request: jsonRequest(JSON.stringify({ customerName: 'A', phone: '(11) 98765-4321', message: 'BRA1' })),
  });
  assert.equal(shortName.status, 400);

  const invalidPhone = await solicitarOnRequestPost({
    request: jsonRequest(JSON.stringify({ customerName: 'Maria Silva', phone: '(11) 12345-4321', message: 'BRA1' })),
  });
  assert.equal(invalidPhone.status, 400);

  const emptyMessage = await solicitarOnRequestPost({
    request: jsonRequest(JSON.stringify({ customerName: 'Maria Silva', phone: '(11) 98765-4321', message: '   ' })),
  });
  assert.equal(emptyMessage.status, 400);

  const longMessage = await solicitarOnRequestPost({
    request: jsonRequest(JSON.stringify({ customerName: 'Maria Silva', phone: '(11) 98765-4321', message: 'x'.repeat(8001) })),
  });
  assert.equal(longMessage.status, 400);

  // Erro vazio/whitespace vindo do upstream cai no fallback legível
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ success: false, error: '   ' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;
  try {
    const emptyErr = await solicitarOnRequestPost({
      request: jsonRequest(JSON.stringify({ customerName: 'Maria Silva', phone: '(11) 98765-4321', message: 'BRA1' })),
    });
    assert.equal(emptyErr.status, 400);
    const body = (await emptyErr.json()) as { error?: string };
    assert.equal(body.error, 'Confira seus dados e tente novamente.');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
