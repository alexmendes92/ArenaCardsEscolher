import test, { type TestContext } from 'node:test';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { IncomingMessage } from 'node:http';
import { hashAdminPassword, LoginRateLimiter, parseCookies, resolveRequestIp } from '../server/auth';
import { parseBrlToCents } from '../server/csv';
import { createPricesServer } from '../server/index';

function snapshotFixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'ac-prices-'));
  const file = join(dir, 'precos.json');
  t.after(() => {
    if (existsSync(file)) unlinkSync(file);
    if (existsSync(dir)) rmdirSync(dir);
  });
  return { dir, file, read: () => JSON.parse(readFileSync(file, 'utf8')) };
}

async function startTestServer(options: { autoSeed?: boolean; snapshotPath?: string; isProduction?: boolean } = {}) {
  const password = 'senha-segura-teste-2026';
  const instance = createPricesServer({
    dbPath: ':memory:',
    autoSeed: options.autoSeed,
    snapshotPath: options.snapshotPath ?? null,
    auth: {
      passwordHash: hashAdminPassword(password),
      sessionSecret: 'test-session-secret-0123456789abcdef',
      isProduction: options.isProduction ?? false,
    },
  });
  await new Promise<void>((resolve) => instance.server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = instance.server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    password,
    close: instance.close,
    db: instance.db,
  };
}

test('GET /api/precos responde com ETag, 304 e nunca expõe custos', async () => {
  const srv = await startTestServer();
  try {
    const res1 = await fetch(`${srv.baseUrl}/api/precos`);
    assert.equal(res1.status, 200);
    const etag = res1.headers.get('etag');
    assert.ok(etag);
    const text = await res1.text();
    assert.equal(text.includes('cost'), false);
    const body = JSON.parse(text) as {
      showPublicPrices: boolean;
      items: Record<string, unknown>;
    };
    assert.equal(body.showPublicPrices, false);
    assert.equal(Object.keys(body.items).length, 2693);

    const res304 = await fetch(`${srv.baseUrl}/api/precos`, {
      headers: { 'If-None-Match': etag },
    });
    assert.equal(res304.status, 304);
  } finally {
    await srv.close();
  }
});

test('rotas admin exigem sessão, autenticam com cookie HttpOnly e atualizam regra/item/flag', async t => {
  const snapshot = snapshotFixture(t);
  const srv = await startTestServer({ snapshotPath: snapshot.file });
  try {
    const unauth = await fetch(`${srv.baseUrl}/api/admin/precos/overview`);
    assert.equal(unauth.status, 401);

    const badLogin = await fetch(`${srv.baseUrl}/api/admin/precos/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'errada' }),
    });
    assert.equal(badLogin.status, 401);

    const login = await fetch(`${srv.baseUrl}/api/admin/precos/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: srv.password, actor: 'operador-teste' }),
    });
    assert.equal(login.status, 200);
    const setCookie = login.headers.get('set-cookie') ?? '';
    assert.match(setCookie, /ac_prices_session=/);
    assert.match(setCookie, /HttpOnly/i);
    const cookie = setCookie.split(';')[0]!;

    // Liga exibição pública
    const toggleRes = await fetch(`${srv.baseUrl}/api/admin/precos/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ showPublicPrices: true, reason: 'Liberar preços no site' }),
    });
    assert.equal(toggleRes.status, 200);
    assert.equal(snapshot.read().showPublicPrices, true);
    const version = snapshot.read().version;
    const rule = await fetch(srv.baseUrl + '/api/admin/precos/rules/1', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ priceCents: 1280, compareAtCents: null, costCents: null, reason: 'Teste de snapshot' }),
    });
    assert.equal(rule.status, 200);
    assert.ok(snapshot.read().version > version);
    assert.ok(Object.values(snapshot.read().rules).some(entry => Array.isArray(entry) && entry[0] === 1280));

    // Atualiza override individual + status quote_only
    const itemRes = await fetch(`${srv.baseUrl}/api/admin/precos/items/2026-BRA1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        overridePriceCents: 1890,
        overrideCompareAtCents: 2490,
        overrideCostCents: 200,
        reason: 'Escudo Brasil destaque',
      }),
    });
    assert.equal(itemRes.status, 200);
    const published = snapshot.read();
    assert.equal(published.version, srv.db.getSettingsState().catalogVersion);
    assert.equal(published.items['2026-BRA1'].p, 1890);
    assert.doesNotMatch(JSON.stringify(published), /cost|margin|actor/i);
    const publicSnapshot = await fetch(srv.baseUrl + '/api/precos/snapshot');
    assert.equal(publicSnapshot.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await publicSnapshot.json(), published);
    assert.deepEqual(readdirSync(snapshot.dir), ['precos.json']);
    const itemBody = (await itemRes.json()) as { item: { effectivePriceCents: number; marginPercent: number } };
    assert.equal(itemBody.item.effectivePriceCents, 1890);
    assert.ok(itemBody.item.marginPercent > 80);

    // Confere refletido em /api/precos sem custo
    const pub = (await (await fetch(`${srv.baseUrl}/api/precos`)).json()) as {
      showPublicPrices: boolean;
      items: Record<string, unknown>;
    };
    assert.equal(pub.showPublicPrices, true);
    assert.deepEqual(pub.items['2026-BRA1'], { r: '2026_foil', p: 1890, c: 2490 });

    // Histórico gravou as duas operações
    const hist = (await (
      await fetch(`${srv.baseUrl}/api/admin/precos/history?limit=10`, { headers: { Cookie: cookie } })
    ).json()) as { entries: Array<{ targetId: string }> };
    assert.ok(hist.entries.some((e) => e.targetId === '2026-BRA1'));
    assert.ok(hist.entries.some((e) => e.targetId === 'show_public_prices'));
  } finally {
    await srv.close();
  }
});

test('CSV export -> dryRun -> commit atômico -> rejeição atômica em erro', async t => {
  const snapshot = snapshotFixture(t);
  const srv = await startTestServer({ snapshotPath: snapshot.file });
  const initial = snapshot.read();
  try {
    const login = await fetch(`${srv.baseUrl}/api/admin/precos/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: srv.password }),
    });
    const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]!;

    const exportRes = await fetch(`${srv.baseUrl}/api/admin/precos/export.csv`, {
      headers: { Cookie: cookie },
    });
    assert.equal(exportRes.status, 200);
    const csv = await exportRes.text();
    assert.match(csv, /^(\uFEFF)?id;edition;collection;/);
    assert.ok(csv.includes('2026-COMP-DURA;2026;albums;'));

    // Dry-run com 2 alterações válidas
    const sampleCsv = [
      'id;rule_code;override_price_brl;override_compare_at_brl;override_cost_brl;pricing_status',
      '2026-BRA1;2026_foil;19,90;24,90;1,50;priced',
      '2026-LM-ouro;2026_legend_ouro;;;;quote_only',
    ].join('\n');

    const dry = (await (
      await fetch(`${srv.baseUrl}/api/admin/precos/import.csv?dryRun=1`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/csv', Cookie: cookie },
        body: sampleCsv,
      })
    ).json()) as { success: boolean; changesCount: number; errors: unknown[] };
    assert.equal(dry.success, true);
    assert.equal(dry.changesCount, 2);
    assert.equal(dry.errors.length, 0);
    assert.deepEqual(snapshot.read(), initial);

    // Commit
    const commit = await fetch(`${srv.baseUrl}/api/admin/precos/import.csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv', Cookie: cookie },
      body: sampleCsv,
    });
    assert.equal(commit.status, 200);
    const published = snapshot.read();
    assert.ok(published.version > initial.version);
    assert.equal(published.items['2026-BRA1'].p, 1990);
    assert.equal(srv.db.getItemById('2026-BRA1')?.effectivePriceCents, 1990);
    assert.equal(srv.db.getItemById('2026-LM-ouro')?.pricingStatus, 'quote_only');

    // CSV com 1 linha boa e 1 linha ruim falha atomicamente (não aplica a linha boa)
    const badCsv = [
      'id;override_price_brl',
      '2026-BRA2;99,90',
      '2026-ID-INEXISTENTE;10,00',
    ].join('\n');
    const badRes = await fetch(`${srv.baseUrl}/api/admin/precos/import.csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv', Cookie: cookie },
      body: badCsv,
    });
    assert.equal(badRes.status, 400);
    assert.deepEqual(snapshot.read(), published);
    assert.notEqual(srv.db.getItemById('2026-BRA2')?.effectivePriceCents, 9990);
  } finally {
    await srv.close();
  }
});

test('hardening server: cookies malformados, URI inválida, JSON null/booleanos, weak ETag, CSV zero e rate limit', async () => {
  assert.deepEqual(parseCookies('bad=%E0%A4%A; ok=abc%201'), { bad: '%E0%A4%A', ok: 'abc 1' });
  assert.equal(parseBrlToCents('1.2.3,45').ok, false);
  assert.deepEqual(parseBrlToCents('1.234,56'), { ok: true, value: 123456 });

  const loopbackReq = {
    socket: { remoteAddress: '127.0.0.1' },
    headers: { 'x-forwarded-for': '203.0.113.1, 198.51.100.7' },
  } as unknown as IncomingMessage;
  assert.equal(resolveRequestIp(loopbackReq), '198.51.100.7');

  const directReq = {
    socket: { remoteAddress: '198.51.100.9' },
    headers: { 'x-forwarded-for': '203.0.113.1', 'x-real-ip': '203.0.113.2' },
  } as unknown as IncomingMessage;
  assert.equal(resolveRequestIp(directReq), '198.51.100.9');

  const limiter = new LoginRateLimiter();
  for (let i = 0; i < 10; i++) limiter.recordFailure('10.0.0.1', 1000);
  assert.equal(limiter.check('10.0.0.1', 1000).allowed, false);
  assert.equal(limiter.check('10.0.0.1', 1000 + 16 * 60 * 1000).allowed, true);

  const srv = await startTestServer();
  try {
    // Weak ETag e lista de ETags retornam 304
    const pub = await fetch(`${srv.baseUrl}/api/precos`);
    const etag = pub.headers.get('etag')!;
    const weakRes = await fetch(`${srv.baseUrl}/api/precos`, {
      headers: { 'If-None-Match': `W/${etag}` },
    });
    assert.equal(weakRes.status, 304);

    // Cookie com % malformado retorna 401 (nunca 500)
    const badCookieUnauth = await fetch(`${srv.baseUrl}/api/admin/precos/overview`, {
      headers: { Cookie: 'trash=%E0%A4%A' },
    });
    assert.equal(badCookieUnauth.status, 401);

    const login = await fetch(`${srv.baseUrl}/api/admin/precos/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: srv.password }),
    });
    const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]!;

    // Cookie válido acompanhado de cookie terceiro malformado autentica normalmente
    const okWithBadSibling = await fetch(`${srv.baseUrl}/api/admin/precos/me`, {
      headers: { Cookie: `analytics=%E0%A4%A; ${cookie}` },
    });
    assert.equal(okWithBadSibling.status, 200);

    // JSON null/array e validações retornam 400 (nunca 500)
    const nullLogin = await fetch(`${srv.baseUrl}/api/admin/precos/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'null',
    });
    assert.equal(nullLogin.status, 400);

    const nullSettings = await fetch(`${srv.baseUrl}/api/admin/precos/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: 'null',
    });
    assert.equal(nullSettings.status, 400);

    const boolRulePrice = await fetch(`${srv.baseUrl}/api/admin/precos/rules/1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ priceCents: true, compareAtCents: null, costCents: null }),
    });
    assert.equal(boolRulePrice.status, 400);

    const negCompare = await fetch(`${srv.baseUrl}/api/admin/precos/rules/1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ priceCents: 200, compareAtCents: -5, costCents: null }),
    });
    assert.equal(negCompare.status, 400);

    const badUri = await fetch(`${srv.baseUrl}/api/admin/precos/items/%E0%A4%A`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ pricingStatus: 'priced' }),
    });
    assert.equal(badUri.status, 400);

    const badStatusQuery = await fetch(`${srv.baseUrl}/api/admin/precos/items?pricingStatus=invalido`, {
      headers: { Cookie: cookie },
    });
    assert.equal(badStatusQuery.status, 400);

    // CSV com override_compare_at_brl=0,00 + quote_only retorna 400 (evita CHECK constraint 500)
    const zeroCompareCsv = [
      'id;override_compare_at_brl;pricing_status',
      '2026-BRA1;0,00;quote_only',
    ].join('\n');
    const zeroCompareRes = await fetch(`${srv.baseUrl}/api/admin/precos/import.csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv', Cookie: cookie },
      body: zeroCompareCsv,
    });
    assert.equal(zeroCompareRes.status, 400);
  } finally {
    await srv.close();
  }
});

test('GET e HEAD /api/precos/health validam contrato completo, toleram item desativado e não vazam dados internos', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/precos/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const raw = await res.text();
    assert.equal(raw.includes('cost'), false);
    assert.equal(raw.includes('margin'), false);
    assert.equal(raw.includes('sqlite'), false);

    const body = JSON.parse(raw) as {
      ok: boolean;
      status: string;
      service: string;
      items: number;
      expectedItems: number;
      rules: number;
      version: number;
      showPublicPrices: boolean;
      seeded: boolean;
      uptimeSeconds: number;
      timestamp: string;
      reason?: string;
    };
    assert.equal(body.ok, true);
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'arenacards-escolher-prices');
    assert.equal(body.items, 2693);
    assert.equal(body.expectedItems, 2693);
    assert.equal(body.rules, 24);
    assert.equal(body.seeded, true);
    assert.ok(body.version >= 1);
    assert.equal(body.showPublicPrices, false);
    assert.ok(body.uptimeSeconds >= 0);
    assert.ok(!Number.isNaN(Date.parse(body.timestamp)));
    assert.equal(body.reason, undefined);

    const headRes = await fetch(`${srv.baseUrl}/api/precos/health`, { method: 'HEAD' });
    assert.equal(headRes.status, 200);
    assert.equal(headRes.headers.get('cache-control'), 'no-store');
    assert.ok(Number(headRes.headers.get('content-length')) > 0);
    assert.equal(await headRes.text(), '');

    // Desativar 1 item individual reduz activeItems sem invalidar seeded nem derrubar healthcheck
    srv.db.updateItem('2026-BRA1', { isActive: false, reason: 'Teste desativação unitária' });
    const afterDeactivate = await fetch(`${srv.baseUrl}/api/precos/health`);
    assert.equal(afterDeactivate.status, 200);
    const bodyAfter = (await afterDeactivate.json()) as {
      ok: boolean;
      items: number;
      expectedItems: number;
      seeded: boolean;
    };
    assert.equal(bodyAfter.ok, true);
    assert.equal(bodyAfter.items, 2692);
    assert.equal(bodyAfter.expectedItems, 2693);
    assert.equal(bodyAfter.seeded, true);
  } finally {
    await srv.close();
  }
});

test('GET /api/precos/health retorna 503 degraded quando catálogo não está semeado', async () => {
  const srv = await startTestServer({ autoSeed: false });
  try {
    const res = await fetch(`${srv.baseUrl}/api/precos/health`);
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const body = (await res.json()) as {
      ok: boolean;
      status: string;
      seeded: boolean;
      reason?: string;
      items: number;
    };
    assert.equal(body.ok, false);
    assert.equal(body.status, 'degraded');
    assert.equal(body.seeded, false);
    assert.equal(body.reason, 'catalog_unseeded');
    assert.equal(body.items, 0);
  } finally {
    await srv.close();
  }
});

test('GET /api/precos/health retorna 503 error sem vazar detalhes internos se o SQLite falhar', async () => {
  const srv = await startTestServer();
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    srv.db.close();
    const res = await fetch(`${srv.baseUrl}/api/precos/health`);
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const raw = await res.text();
    assert.equal(raw.includes('SQLITE'), false);
    assert.equal(raw.includes('DatabaseSync'), false);
    const body = JSON.parse(raw) as {
      ok: boolean;
      status: string;
      reason?: string;
    };
    assert.equal(body.ok, false);
    assert.equal(body.status, 'error');
    assert.equal(body.reason, 'database_error');
  } finally {
    console.error = originalConsoleError;
    await srv.close();
  }
});

test('falha de publicação preserva commit e expõe pendência; só admin republica sem alterar versão', async t => {
  const snapshot = snapshotFixture(t);
  const srv = await startTestServer({ snapshotPath: snapshot.file });
  try {
    const request = (path: string, init?: RequestInit) => fetch(srv.baseUrl + '/api/' + path, init);
    const publish = 'admin/precos/snapshot';
    assert.equal((await request(publish, { method: 'POST' })).status, 401);
    const login = await request('admin/precos/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: srv.password, actor: 'admin' }),
    });
    const headers = { Cookie: login.headers.get('set-cookie')!.split(';')[0]!, 'Content-Type': 'application/json' };
    // Simula perda do diretório gravável depois de publicar com sucesso.
    unlinkSync(snapshot.file);
    rmdirSync(snapshot.dir);
    writeFileSync(snapshot.dir, 'bloqueado', { flag: 'wx' });
    try {
      const result = await request('admin/precos/settings', {
        method: 'PATCH', headers, body: JSON.stringify({ showPublicPrices: true, reason: 'Teste de falha' }),
      });
      assert.equal(result.status, 202);
      const body = await result.json();
      assert.equal(body.saved, true);
      assert.equal(body.success, undefined);
      assert.equal(body.snapshot.state, 'pending');
      assert.equal(srv.db.getSettingsState().showPublicPrices, true);
      for (const path of ['precos/health', 'admin/precos/overview']) {
        const res = await request(path, { headers });
        assert.equal((await res.json()).snapshot.state, 'pending');
      }
      assert.equal((await (await request('precos/snapshot')).json()).showPublicPrices, true);
      const failed = await request(publish, { method: 'POST', headers });
      assert.equal(failed.status, 503);
      assert.ok(!(await failed.text()).includes(snapshot.dir));
    } finally {
      unlinkSync(snapshot.dir);
    }
    const version = srv.db.getSettingsState().catalogVersion;
    const retry = await request(publish, { method: 'POST', headers });
    assert.equal(retry.status, 200);
    assert.equal((await retry.json()).snapshot.state, 'current');
    assert.equal(snapshot.read().version, version);
    assert.equal(srv.db.getSettingsState().catalogVersion, version);
    assert.deepEqual(snapshot.read(), await (await request('precos/snapshot')).json());
  } finally {
    await srv.close();
  }
});

test('defesa Origin CSRF, BadRequestError explícito (400) e sanitização de falhas internas (500)', async () => {
  const srv = await startTestServer();
  const prodSrv = await startTestServer({ isProduction: true });
  const originalConsoleError = console.error;
  const loggedErrors: unknown[][] = [];
  console.error = (...args: unknown[]) => {
    loggedErrors.push(args);
  };
  try {
    // 1. Cross-origin / Origin: null bloqueados com 403 antes de login, CSV, settings ou logout
    for (const badOrigin of ['https://atacante.exemplo', 'null', 'https://arenacards.com.br.atacante.exemplo']) {
      const blockedLogin = await fetch(`${srv.baseUrl}/api/admin/precos/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: badOrigin },
        body: JSON.stringify({ password: srv.password }),
      });
      assert.equal(blockedLogin.status, 403, `Origin ${badOrigin} deveria retornar 403`);
      assert.equal(blockedLogin.headers.get('set-cookie'), null);
    }

    // Login com Origin legítima (mesmo host:port e proxy Vite dev localhost:3201 fora de produção)
    const validLogin = await fetch(`${srv.baseUrl}/api/admin/precos/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: srv.baseUrl },
      body: JSON.stringify({ password: srv.password }),
    });
    assert.equal(validLogin.status, 200);
    const cookie = (validLogin.headers.get('set-cookie') ?? '').split(';')[0]!;

    const devProxyPatch = await fetch(`${srv.baseUrl}/api/admin/precos/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: 'http://localhost:3201' },
      body: JSON.stringify({ showPublicPrices: true, reason: 'Dev proxy Vite' }),
    });
    assert.equal(devProxyPatch.status, 200);

    // Em modo produção, localhost:3201 não recebe passe livre de dev
    const prodBlockedDevOrigin = await fetch(`${prodSrv.baseUrl}/api/admin/precos/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3201' },
      body: JSON.stringify({ password: prodSrv.password }),
    });
    assert.equal(prodBlockedDevOrigin.status, 403);

    // CSRF cross-origin em rota autenticada (inclusive text/csv sem preflight) é barrado sem mutar banco
    const csrfCsv = await fetch(`${srv.baseUrl}/api/admin/precos/import.csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv', Cookie: cookie, Origin: 'https://evil.example' },
      body: 'id;override_price_brl\n2026-BRA1;999,00\n',
    });
    assert.equal(csrfCsv.status, 403);
    assert.notEqual(srv.db.getItemById('2026-BRA1')?.effectivePriceCents, 99900);

    // 2. BadRequestError explícito retorna 400 em validações de regra e item
    const unknownRule = await fetch(`${srv.baseUrl}/api/admin/precos/rules/999999`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: srv.baseUrl },
      body: JSON.stringify({ priceCents: 500, compareAtCents: null, costCents: null }),
    });
    assert.equal(unknownRule.status, 400);

    const invalidPromo = await fetch(`${srv.baseUrl}/api/admin/precos/rules/1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: srv.baseUrl },
      body: JSON.stringify({ priceCents: 1000, compareAtCents: 900, costCents: null }),
    });
    assert.equal(invalidPromo.status, 400);

    const invalidItemStatus = await fetch(`${srv.baseUrl}/api/admin/precos/items/2026-BRA1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: srv.baseUrl },
      body: JSON.stringify({ pricingStatus: 'desconhecido' }),
    });
    assert.equal(invalidItemStatus.status, 400);

    const unknownItem = await fetch(`${srv.baseUrl}/api/admin/precos/items/2026-NAO-EXISTE`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: srv.baseUrl },
      body: JSON.stringify({ pricingStatus: 'quote_only' }),
    });
    assert.equal(unknownItem.status, 400);

    // 3. Erro interno inesperado (ex.: SQLite fechado) retorna 500 sanitizado e loga no servidor
    srv.db.close();
    const internalErr = await fetch(`${srv.baseUrl}/api/admin/precos/overview`, {
      headers: { Cookie: cookie },
    });
    assert.equal(internalErr.status, 500);
    assert.equal(internalErr.headers.get('cache-control'), 'no-store');
    const raw500 = await internalErr.text();
    assert.equal(raw500.includes('SQLITE'), false);
    assert.equal(raw500.includes('DatabaseSync'), false);
    assert.equal(raw500.includes('closed'), false);
    assert.deepEqual(JSON.parse(raw500), {
      success: false,
      error: 'Serviço de preços indisponível.',
    });
    assert.ok(loggedErrors.length >= 1);
  } finally {
    console.error = originalConsoleError;
    await srv.close();
    await prodSrv.close();
  }
});
