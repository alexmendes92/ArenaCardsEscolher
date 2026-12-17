import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { openAccountsDb } from '../server/accounts/db';
import { accountService, grantSchema } from '../server/accounts/service';
import { accountApi } from '../server/accounts/api';
import { createVault } from '../server/accounts/vault';
import { importOperational } from '../server/accounts/import';

test('Contas: conciliação, aprovação assistida, isolamento e sessão', async (t) => {
  const db = await openAccountsDb();
  t.after(() => db.close());
  const config = await db.query('SHOW max_parallel_workers_per_gather');
  assert.equal(config.rows[0].max_parallel_workers_per_gather, '0');
  const vault = createVault(randomBytes(32));
  const service = accountService(db, vault);
  const origin = 'http://localhost:3201';
  const api = accountApi(service, origin);
  const first = '11955550001',
    second = '11955550002';
  const source = {
    id: 'a',
    nome: 'Cliente exemplo',
    telefone_whatsapp: first,
    tipo_telefone: 'celular',
    whatsapp_valido: 'SIM',
    opt_out: 'NAO',
    endereco: 'Rua do Teste, 12',
    bairro: 'Centro',
    cidade: 'Cidade',
    uf: 'SP',
    cep: '01001000',
    origem_canal: 'arquivo',
    fontes: 'teste',
    total_pedidos: 1,
  };
  const rows = [source, { ...source, id: 'b', nome: 'Outra pessoa', telefone_whatsapp: '' }];
  const approved = {
    phone: first,
    customerId: 'operacional:a',
    evidence: 'recibo conferido',
    returning: false,
  };
  const issue = (changes: Partial<typeof approved> = {}) =>
    service.issue(grantSchema.parse({ ...approved, ...changes }));
  const address = {
    street: 'Rua de Entrega',
    number: '17',
    complement: '',
    neighborhood: 'Centro',
    city: 'Cidade',
    uf: 'SP',
    cep: '01001000',
  };
  const versions = new Map<string, string>();
  const call = (path: string, method = 'GET', data?: unknown, cookie = '', site = origin) =>
    api.request('/api/conta/' + path, {
      method,
      headers: {
        Origin: site,
        'X-Arena-Conta': '1',
        'Content-Type': 'application/json',
        Cookie: cookie,
        'X-Arena-Session': versions.get(cookie) ?? '',
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
  const profile = async (cookie: string) =>
    (await (await call('eu', 'GET', undefined, cookie)).json()).profile;
  async function login(phone: string, code: string) {
    const response = await call('entrar', 'POST', { phone, code });
    assert.equal(response.status, 200);
    const header = response.headers.get('set-cookie')!;
    assert.match(header, /HttpOnly/);
    assert.match(header, /SameSite=Strict/i);
    return header.split(';')[0];
  }
  await t.test('mesmos endereços, contatos e lotes repetidos não concedem acesso', async () => {
    assert.equal((await importOperational(db, vault, rows)).state, 'imported');
    assert.equal((await importOperational(db, vault, rows)).state, 'unchanged');
    await assert.rejects(importOperational(db, vault, [source, source]));
    const saved = (await db.query('SELECT * FROM ac_customer')).rows;
    assert.equal(saved.length, 2);
    assert.doesNotMatch(JSON.stringify(saved), /Cliente exemplo|Rua do Teste|11955550001/);
    assert.equal((await db.query('SELECT id FROM ac_account')).rows.length, 0);
    assert.equal(await profile(''), null);
    assert.equal((await call('enderecos/' + randomUUID(), 'PUT', address)).status, 401);
    assert.equal(
      (await call('solicitar', 'POST', { phone: first }, '', 'https://outro.invalid')).status,
      403
    );
    assert.equal((await call('solicitar', 'POST', { phone: '123' })).status, 400);
    for (const phone of [first, first, second]) {
      const requested = await call('solicitar', 'POST', { phone });
      assert.equal(requested.status, 202);
      assert.equal(requested.headers.get('cache-control'), 'private, no-store');
      assert.deepEqual(await requested.json(), { ok: true });
    }
    assert.equal((await service.pending()).length, 2);
    assert.equal((await service.lookup('+55' + first))[0].id, 'operacional:a');
    assert.deepEqual(await service.matches(), []);
    await importOperational(db, vault, [{ ...source, id: 'c' }]);
    assert.deepEqual(await service.matches(), [
      { first_id: 'operacional:a', second_id: 'operacional:c', reason: 'telefone' },
    ]);
  });
  let a = '',
    b = '';
  const id = randomUUID();
  await t.test('código errado, expirado, substituído ou concorrente não duplica conta', async () => {
    const old = await issue();
    await db.query("UPDATE ac_grant SET valid_until=now()-interval '1 minute'");
    assert.equal((await call('entrar', 'POST', { phone: first, code: old })).status, 401);
    const replaced = await issue();
    const code = await issue();
    assert.equal((await call('entrar', 'POST', { phone: first, code: replaced })).status, 401);
    assert.equal((await call('entrar', 'POST', { phone: second, code })).status, 401);
    const responses = await Promise.all([1, 2].map(() => call('entrar', 'POST', { phone: first, code })));
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 401]);
    a = responses
      .find((r) => r.ok)!
      .headers.get('set-cookie')!
      .split(';')[0];
    assert.equal((await profile(a)).legacyAddress.cep, '01001000');
    assert.equal((await service.pending()).length, 1);
    b = await login(second, await issue({ phone: second, customerId: '' }));
    assert.equal((await profile(b)).legacyAddress, null);
  });
  await t.test('controle de propriedade, edição e reimportação preservam o endereço confirmado', async () => {
    versions.set(a, (await profile(b)).version);
    assert.equal((await call('enderecos/' + id, 'PUT', address, a)).status, 409);
    versions.set(a, (await profile(a)).version);
    versions.set(b, (await profile(b)).version);
    assert.equal((await call('enderecos/' + id, 'PUT', { ...address, cep: '012' }, a)).status, 400);
    for (const number of ['16', '17'])
      assert.equal((await call('enderecos/' + id, 'PUT', { ...address, number }, a)).status, 200);
    assert.equal(
      (await call('enderecos/' + randomUUID(), 'PUT', { ...address, fromLegacy: true }, a)).status,
      409
    );
    assert.equal((await call('enderecos/' + id, 'PUT', address, b)).status, 404);
    await call('enderecos/' + id, 'DELETE', undefined, b);
    assert.deepEqual((await profile(b)).addresses, []);
    await importOperational(db, vault, [{ ...source, endereco: 'Outro destino' }]);
    assert.deepEqual((await profile(a)).addresses, [{ id, ...address }]);
    assert.equal((await profile(a)).legacyAddress.line, source.endereco);
    await call('enderecos/' + id, 'DELETE', undefined, a);
    assert.deepEqual((await profile(a)).addresses, []);
    assert.equal((await call('enderecos/' + id, 'PUT', { ...address, fromLegacy: true }, a)).status, 200);
    assert.equal((await profile(a)).legacyAddress, null);
    assert.equal(
      (await call('enderecos/' + randomUUID(), 'PUT', { ...address, number: '10', fromLegacy: true }, a))
        .status,
      409
    );
    assert.equal((await profile(a)).addresses.length, 1);
  });
  await t.test('pedidos repetidos têm limite e contatos antigos expiram', async () => {
    await db.query("UPDATE ac_request SET requested_at=now()-interval '8 days'");
    const limited = accountApi(service, origin);
    const ask = () =>
      limited.request('/api/conta/solicitar', {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Arena-Conta': '1' },
        body: JSON.stringify({ phone: first }),
      });
    for (let i = 0; i < 60; i++) assert.equal((await ask()).status, 202);
    assert.equal((await ask()).status, 429);
    assert.deepEqual(await service.pending(), ['+55' + first]);
  });
  await t.test('troca verificada revoga sessões e impede colisão de pessoas', async () => {
    await assert.rejects(issue());
    await assert.rejects(issue({ phone: second, returning: true }));
    await assert.rejects(issue({ customerId: 'operacional:b', returning: true }));
    const next = '11955550003';
    const session = await login(next, await issue({ phone: next, returning: true }));
    assert.equal(await profile(a), null);
    assert.equal((await profile(session)).phone, '+55' + next);
    await service.revoke('+55' + next, 'teste');
    assert.equal(await profile(session), null);
    assert.equal((await call('sair', 'POST', {}, b)).status, 200);
    assert.equal(await profile(b), null);
  });
});
