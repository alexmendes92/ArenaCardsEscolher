import { createSnapshotPublisher } from './db/snapshot-publisher';
import { createMetrics } from './metrics';
import { realpathSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { stickersById } from '../src/escolher/catalog';
import {
  ADMIN_COOKIE_NAME,
  buildClearSessionCookie,
  buildSessionCookie,
  createSessionToken,
  isHttpsRequest,
  LoginRateLimiter,
  parseCookies,
  resolveAuthConfig,
  resolveRequestIp,
  verifyAdminCredentials,
  verifySessionToken,
  type AdminAuthConfig,
} from './auth';
import { applyCsvImportPlan, exportItemsToCsv, planCsvImport } from './csv';
import { nowIso, openPricesDb, type PricesDatabase } from './db/client';
import { DEFAULT_PRICE_RULES, runSeedOnce } from './db/seed-once';
import type { PricesHealthStatus, PricingStatus } from './db/types';
import { readBody, BadRequestError, parseJsonObject, parseNullableCents } from './price-input';

const MAX_JSON_BYTES = 128 * 1024;
const MAX_CSV_BYTES = 4 * 1024 * 1024;

function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string | string[]> = {},
  headOnly = false,
): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(payload, 'utf8')),
    ...extraHeaders,
  });
  if (headOnly) {
    res.end();
    return;
  }
  res.end(payload);
}

function sendNoStoreJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string | string[]> = {},
  headOnly = false,
): void {
  sendJson(
    res,
    status,
    body,
    {
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
    headOnly,
  );
}

function matchesIfNoneMatch(header: string | string[] | undefined, etag: string): boolean {
  if (!header) return false;
  const raw = Array.isArray(header) ? header.join(',') : header;
  return raw.split(',').some((part) => {
    const token = part.trim();
    if (token === '*') return true;
    return token.replace(/^W\//i, '') === etag;
  });
}

function isLoopbackSocket(remoteAddress: string | undefined): boolean {
  return (
    remoteAddress === '127.0.0.1' ||
    remoteAddress === '::1' ||
    remoteAddress === '::ffff:127.0.0.1'
  );
}

function isAllowedAdminOrigin(req: IncomingMessage, config: AdminAuthConfig): boolean {
  const originHeader = req.headers.origin;
  if (originHeader === undefined) return true;
  if (typeof originHeader !== 'string') return false;
  const trimmed = originHeader.trim();
  if (!trimmed) return false;

  let parsedOrigin: string;
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || parsed.origin !== trimmed) {
      return false;
    }
    parsedOrigin = parsed.origin.toLowerCase();
  } catch {
    return false;
  }

  const allowed = new Set<string>(['https://arenacards.com.br']);
  const configuredOrigin = process.env.PRICES_ADMIN_ORIGIN?.trim();
  if (configuredOrigin) {
    try {
      allowed.add(new URL(configuredOrigin).origin.toLowerCase());
    } catch {
      // Ignora valor de ambiente malformado.
    }
  }
  const host = typeof req.headers.host === 'string' ? req.headers.host.trim().toLowerCase() : '';
  if (host) {
    const proto = isHttpsRequest(req) ? 'https' : 'http';
    allowed.add(`${proto}://${host}`);
  }
  if (!config.isProduction && isLoopbackSocket(req.socket.remoteAddress)) {
    allowed.add('http://localhost:3201');
    allowed.add('http://127.0.0.1:3201');
  }
  return allowed.has(parsedOrigin);
}

export interface PricesServerOptions {
  db?: PricesDatabase;
  dbPath?: string;
  snapshotPath?: string | null;
  auth?: Partial<AdminAuthConfig>;
  autoSeed?: boolean;
  expectedItems?: number;
  expectedRules?: number;
}

export function createPricesServer(options: PricesServerOptions = {}): {
  server: Server;
  db: PricesDatabase;
  close: () => Promise<void>;
} {
  const ownDb = !options.db;
  const db = options.db ?? openPricesDb(options.dbPath);
  if (options.autoSeed !== false) {
    runSeedOnce(db);
  }
  const expectedItems = options.expectedItems ?? stickersById.size;
  const expectedRules = options.expectedRules ?? DEFAULT_PRICE_RULES.length;
  const target = options.snapshotPath === undefined
    ? (options.db || options.dbPath ? null : process.env.PRICES_SNAPSHOT_PATH?.trim() || null)
    : options.snapshotPath;
  const snapshot = createSnapshotPublisher(db, target);

  function afterCommit(res: ServerResponse, data: Record<string, unknown>) {
    const publication = snapshot.publish();
    if (publication.state === 'pending') {
      sendNoStoreJson(res, 202, { ...data, saved: true, snapshot: publication });
      return;
    }
    sendNoStoreJson(res, 200, { ...data, success: true, snapshot: publication });
  }

  const authConfig = resolveAuthConfig(options.auth);
  const rateLimiter = new LoginRateLimiter();
  let shuttingDown = false;
  let closePromise: Promise<void> | null = null;

  /** Avalia integridade do catálogo SQLite e ciclo de vida do servidor sem vazar erros internos. */
  function evaluateHealth(): { httpStatus: number; body: PricesHealthStatus } {
    const uptimeSeconds = Math.floor(process.uptime());
    const timestamp = nowIso();
    try {
      const metrics = db.getHealthMetrics();
      const seeded =
        Boolean(metrics.settings.seedCompletedAt) &&
        metrics.totalItems >= expectedItems &&
        metrics.totalRules >= expectedRules;

      const base: Omit<PricesHealthStatus, 'ok' | 'status' | 'reason'> = {
        service: 'arenacards-escolher-prices',
        items: metrics.activeItems,
        expectedItems,
        rules: metrics.totalRules,
        version: metrics.settings.catalogVersion,
        showPublicPrices: metrics.settings.showPublicPrices,
        seeded,
        uptimeSeconds,
        timestamp,
      };

      if (shuttingDown) {
        return {
          httpStatus: 503,
          body: { ok: false, status: 'shutting_down', ...base, reason: 'server_shutting_down' },
        };
      }
      if (!seeded) {
        return {
          httpStatus: 503,
          body: { ok: false, status: 'degraded', ...base, reason: 'catalog_unseeded' },
        };
      }
      if (metrics.activeItems <= 0) {
        return {
          httpStatus: 503,
          body: { ok: false, status: 'degraded', ...base, reason: 'no_active_items' },
        };
      }
      return {
        httpStatus: 200,
        body: { ok: true, status: 'ok', ...base },
      };
    } catch (err) {
      console.error('[arenacards-escolher/prices] Falha no healthcheck:', err);
      return {
        httpStatus: 503,
        body: {
          ok: false,
          status: 'error',
          service: 'arenacards-escolher-prices',
          items: 0,
          expectedItems,
          rules: 0,
          version: 0,
          showPublicPrices: false,
          seeded: false,
          uptimeSeconds,
          timestamp,
          reason: 'database_error',
        },
      };
    }
  }

  function requireSession(req: IncomingMessage, res: ServerResponse): { actor: string } | null {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[ADMIN_COOKIE_NAME];
    const session = token ? verifySessionToken(token, authConfig.sessionSecret) : null;
    if (!session) {
      sendNoStoreJson(res, 401, { success: false, error: 'Sessão administrativa necessária.' });
      return null;
    }
    return { actor: session.actor };
  }

  const metrics = createMetrics(process.env.AC_UX_METRICS_DB, process.env.AC_UX_METRICS_ORIGIN);
  const server = createServer(async (req, res) => {
    try {
      const method = (req.method || 'GET').toUpperCase();
      const url = new URL(req.url || '/', 'http://localhost');
      const pathname = url.pathname.replace(/\/+$/, '') || '/';
      if (pathname === '/api/metricas-ux') return await metrics.handle(req, res);
      // --- Rotas públicas ---
      if ((method === 'GET' || method === 'HEAD') && pathname === '/api/precos/health') {
        const { httpStatus, body } = evaluateHealth();
        sendNoStoreJson(res, httpStatus, { ...body, snapshot: snapshot.status() }, {}, method === 'HEAD');
        return;
      }

      if ((method === 'GET' || method === 'HEAD') && pathname === '/api/precos/snapshot') {
        sendNoStoreJson(res, 200, snapshot.payload(), {}, method === 'HEAD');
        return;
      }

      if (method === 'GET' && pathname === '/api/precos') {
        const settings = db.getSettingsState();
        const etag = `"v${settings.catalogVersion}"`;
        if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
          res.writeHead(304, {
            ETag: etag,
            'Cache-Control': 'public, no-cache, must-revalidate',
          });
          res.end();
          return;
        }
        const payload = db.buildPublicPricesPayload();
        sendJson(res, 200, payload, {
          ETag: etag,
          'Cache-Control': 'public, no-cache, must-revalidate',
        });
        return;
      }

      // --- Defesa CSRF por Origin nas rotas mutáveis do admin ---
      if (
        (pathname === '/api/admin/precos' || pathname.startsWith('/api/admin/precos/')) &&
        method !== 'GET' &&
        method !== 'HEAD' &&
        !isAllowedAdminOrigin(req, authConfig)
      ) {
        sendNoStoreJson(res, 403, { success: false, error: 'Origem não autorizada.' });
        return;
      }

      // --- Autenticação admin ---
      if (method === 'POST' && pathname === '/api/admin/precos/login') {
        const ip = resolveRequestIp(req);
        const rate = rateLimiter.check(ip);
        if (!rate.allowed) {
          sendNoStoreJson(
            res,
            429,
            { success: false, error: 'Muitas tentativas. Aguarde alguns minutos.' },
            { 'Retry-After': String(rate.retryAfterSec) },
          );
          return;
        }

        const raw = await readBody(req, MAX_JSON_BYTES);
        let body: Record<string, unknown>;
        try {
          body = parseJsonObject(raw);
        } catch {
          sendNoStoreJson(res, 400, { success: false, error: 'JSON inválido.' });
          return;
        }

        const password = typeof body.password === 'string' ? body.password : '';
        if (!verifyAdminCredentials(password, authConfig)) {
          rateLimiter.recordFailure(ip);
          sendNoStoreJson(res, 401, { success: false, error: 'Senha inválida.' });
          return;
        }

        rateLimiter.clear(ip);
        const actor =
          typeof body.actor === 'string' && body.actor.trim()
            ? body.actor.trim().slice(0, 40)
            : 'admin';
        const token = createSessionToken(actor, authConfig.sessionSecret);
        const secure = authConfig.isProduction || isHttpsRequest(req);
        sendNoStoreJson(
          res,
          200,
          { success: true, actor },
          { 'Set-Cookie': buildSessionCookie(token, secure) },
        );
        return;
      }

      if (method === 'POST' && pathname === '/api/admin/precos/logout') {
        const secure = authConfig.isProduction || isHttpsRequest(req);
        sendNoStoreJson(
          res,
          200,
          { success: true },
          { 'Set-Cookie': buildClearSessionCookie(secure) },
        );
        return;
      }

      if (method === 'GET' && pathname === '/api/admin/precos/me') {
        const session = requireSession(req, res);
        if (!session) return;
        sendNoStoreJson(res, 200, { authenticated: true, actor: session.actor });
        return;
      }

      // --- Rotas administrativas protegidas ---
      if (pathname.startsWith('/api/admin/precos')) {
        const session = requireSession(req, res);
        if (!session) return;

        if (method === 'POST' && pathname === '/api/admin/precos/snapshot') {
          const state = snapshot.publish();
          if (state.state === 'current') sendNoStoreJson(res, 200, { snapshot: state });
          else sendNoStoreJson(res, state.state === 'disabled' ? 409 : 503,
            { snapshot: state, error: 'Publicação indisponível. Confira a configuração e as permissões do serviço.' });
          return;
        }

        if (method === 'GET' && pathname === '/api/admin/precos/overview') {
          sendNoStoreJson(res, 200, { ...db.getOverviewStats(), snapshot: snapshot.status() });
          return;
        }

        if (method === 'PATCH' && pathname === '/api/admin/precos/settings') {
          const raw = await readBody(req, MAX_JSON_BYTES);
          const body = parseJsonObject(raw);
          if (typeof body.showPublicPrices !== 'boolean') {
            sendNoStoreJson(res, 400, { success: false, error: 'Campo "showPublicPrices" deve ser booleano.' });
            return;
          }
          const reason = typeof body.reason === 'string' ? body.reason : '';
          const settings = db.updateShowPublicPrices(body.showPublicPrices, reason, session.actor);
          afterCommit(res, { settings });
          return;
        }

        const ruleMatch = pathname.match(/^\/api\/admin\/precos\/rules\/(\d+)$/);
        if (method === 'PATCH' && ruleMatch) {
          const ruleId = Number(ruleMatch[1]);
          if (!Number.isSafeInteger(ruleId) || ruleId <= 0) {
            throw new BadRequestError('Identificador de regra inválido.');
          }
          const raw = await readBody(req, MAX_JSON_BYTES);
          const body = parseJsonObject(raw);
          if (typeof body.priceCents !== 'number' || !Number.isInteger(body.priceCents)) {
            throw new BadRequestError('Campo "priceCents" deve ser inteiro em centavos.');
          }
          const priceCents = body.priceCents;
          const compareAtCents = parseNullableCents(body.compareAtCents, 'compareAtCents');
          const costCents = parseNullableCents(body.costCents, 'costCents');
          const label = typeof body.label === 'string' ? body.label : undefined;
          const reason = typeof body.reason === 'string' ? body.reason : undefined;
          const updated = db.updateRule(ruleId, {
            priceCents,
            compareAtCents,
            costCents,
            label,
            reason,
            actor: session.actor,
          });
          afterCommit(res, { rule: updated });
          return;
        }

        if (method === 'GET' && pathname === '/api/admin/precos/items') {
          const ruleIdParam = url.searchParams.get('ruleId');
          let ruleId: number | undefined;
          if (ruleIdParam !== null && ruleIdParam !== '') {
            const parsedRuleId = Number(ruleIdParam);
            if (!Number.isInteger(parsedRuleId) || parsedRuleId <= 0) {
              throw new BadRequestError('Parâmetro "ruleId" inválido.');
            }
            ruleId = parsedRuleId;
          }
          const statusParam = url.searchParams.get('pricingStatus');
          if (
            statusParam !== null &&
            statusParam !== '' &&
            statusParam !== 'all' &&
            statusParam !== 'priced' &&
            statusParam !== 'quote_only'
          ) {
            throw new BadRequestError('Parâmetro "pricingStatus" inválido.');
          }
          const result = db.listItems({
            q: url.searchParams.get('q') ?? undefined,
            edition: url.searchParams.get('edition') ?? undefined,
            collection: url.searchParams.get('collection') ?? undefined,
            teamCode: url.searchParams.get('teamCode') ?? undefined,
            ruleId,
            pricingStatus: (statusParam as PricingStatus | 'all' | null) ?? undefined,
            onlyOverrides: url.searchParams.get('onlyOverrides') === 'true',
            page: Number(url.searchParams.get('page') ?? '1') || 1,
            pageSize: Number(url.searchParams.get('pageSize') ?? '50') || 50,
          });
          sendNoStoreJson(res, 200, result);
          return;
        }

        const itemMatch = pathname.match(/^\/api\/admin\/precos\/items\/([^/]+)$/);
        if (method === 'PATCH' && itemMatch) {
          const itemId = decodeURIComponent(itemMatch[1]!);
          const raw = await readBody(req, MAX_JSON_BYTES);
          const body = parseJsonObject(raw);
          let nextRuleId: number | undefined;
          if (body.ruleId !== undefined) {
            if (typeof body.ruleId !== 'number' || !Number.isInteger(body.ruleId) || body.ruleId <= 0) {
              throw new BadRequestError('Campo "ruleId" deve ser um inteiro positivo.');
            }
            nextRuleId = body.ruleId;
          }
          let nextPricingStatus: PricingStatus | undefined;
          if (body.pricingStatus !== undefined) {
            if (body.pricingStatus !== 'priced' && body.pricingStatus !== 'quote_only') {
              throw new BadRequestError('Campo "pricingStatus" deve ser "priced" ou "quote_only".');
            }
            nextPricingStatus = body.pricingStatus;
          }
          const updated = db.updateItem(itemId, {
            ...(nextRuleId !== undefined ? { ruleId: nextRuleId } : {}),
            ...(body.overridePriceCents !== undefined
              ? { overridePriceCents: parseNullableCents(body.overridePriceCents, 'overridePriceCents') }
              : {}),
            ...(body.overrideCompareAtCents !== undefined
              ? {
                  overrideCompareAtCents: parseNullableCents(
                    body.overrideCompareAtCents,
                    'overrideCompareAtCents',
                  ),
                }
              : {}),
            ...(body.overrideCostCents !== undefined
              ? { overrideCostCents: parseNullableCents(body.overrideCostCents, 'overrideCostCents') }
              : {}),
            ...(nextPricingStatus !== undefined ? { pricingStatus: nextPricingStatus } : {}),
            reason: typeof body.reason === 'string' ? body.reason : undefined,
            actor: session.actor,
          });
          afterCommit(res, { item: updated });
          return;
        }

        if (method === 'GET' && pathname === '/api/admin/precos/history') {
          const limit = Number(url.searchParams.get('limit') ?? '60') || 60;
          sendNoStoreJson(res, 200, { entries: db.listHistory(limit) });
          return;
        }

        if (method === 'GET' && pathname === '/api/admin/precos/export.csv') {
          const csv = exportItemsToCsv(db.listAllItemsForExport());
          res.writeHead(200, {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="arenacards-precos.csv"',
            'Cache-Control': 'no-store',
          });
          res.end(csv);
          return;
        }

        if (method === 'POST' && pathname === '/api/admin/precos/import.csv') {
          const dryRun = url.searchParams.get('dryRun') === '1' || url.searchParams.get('dryRun') === 'true';
          const raw = await readBody(req, MAX_CSV_BYTES);
          const contentType = (req.headers['content-type'] || '').toLowerCase();
          let csvText = raw;
          let reason = 'Importação em lote via CSV';
          if (contentType.includes('application/json')) {
            const body = parseJsonObject(raw);
            csvText = typeof body.csv === 'string' ? body.csv : '';
            if (typeof body.reason === 'string' && body.reason.trim()) reason = body.reason.trim();
          }

          const plan = planCsvImport(db, csvText);
          if (dryRun) {
            sendNoStoreJson(res, 200, {
              success: plan.errors.length === 0,
              dryRun: true,
              totalRows: plan.totalRows,
              unchangedCount: plan.unchangedCount,
              changesCount: plan.changes.length,
              changesPreview: plan.changes.slice(0, 100),
              errors: plan.errors.slice(0, 100),
            });
            return;
          }

          if (plan.errors.length > 0) {
            sendNoStoreJson(res, 400, {
              success: false,
              error: `CSV contém ${plan.errors.length} erro(s). Corrija antes de aplicar.`,
              errors: plan.errors.slice(0, 100),
            });
            return;
          }

          const applied = applyCsvImportPlan(db, plan, reason, session.actor);
          afterCommit(res, {
            dryRun: false,
            appliedCount: applied.appliedCount,
            unchangedCount: plan.unchangedCount,
            catalogVersion: applied.catalogVersion,
          });
          return;
        }
      }

      sendNoStoreJson(res, 404, { success: false, error: 'Rota não encontrada.' });
    } catch (error) {
      if (error instanceof Error && error.message === 'PAYLOAD_TOO_LARGE') {
        sendNoStoreJson(res, 413, { success: false, error: 'Corpo da requisição excede o limite.' });
        return;
      }
      if (error instanceof BadRequestError) {
        sendNoStoreJson(res, 400, { success: false, error: error.message });
        return;
      }
      if (error instanceof SyntaxError) {
        sendNoStoreJson(res, 400, { success: false, error: 'JSON inválido.' });
        return;
      }
      if (error instanceof URIError) {
        sendNoStoreJson(res, 400, { success: false, error: 'Identificador inválido na URL.' });
        return;
      }
      console.error('[arenacards-escolher/prices] Erro interno ao processar requisição:', error);
      sendNoStoreJson(res, 500, { success: false, error: 'Serviço de preços indisponível.' });
    }
  });

  return {
    server,
    db,
    close: () => {
      if (closePromise) return closePromise;
      shuttingDown = true;
      closePromise = new Promise<void>((resolveClose, rejectClose) => {
        server.closeIdleConnections?.();
        server.close((err) => {
          metrics.close();
          if (ownDb) {
            try {
              db.close();
            } catch {
              // Ignora se já fechado.
            }
          }
          if (err) rejectClose(err);
          else resolveClose();
        });
      });
      return closePromise;
    },
  };
}

function isMainModule(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return import.meta.url === pathToFileURL(resolve(entry)).href;
  }
}

if (isMainModule()) {
  const port = Number(process.env.PRICES_PORT || '3202');
  if (process.argv.length > 2 || !Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('Uso: npm run prices:server (sem argumentos, PRICES_PORT entre 1 e 65535).');
    process.exit(1);
  }
  const host = process.env.PRICES_HOST || '127.0.0.1';
  const instance = createPricesServer();
  let shuttingDownProcess = false;

  const handleSignal = (signal: NodeJS.Signals) => {
    if (shuttingDownProcess) return;
    shuttingDownProcess = true;
    console.log(`[arenacards-escolher/prices] Encerrando (${signal})...`);
    const forceTimer = setTimeout(() => {
      console.error('[arenacards-escolher/prices] Timeout ao drenar conexões; forçando saída.');
      process.exit(1);
    }, 5000);
    forceTimer.unref();

    void instance
      .close()
      .then(() => {
        clearTimeout(forceTimer);
        process.exit(0);
      })
      .catch((err) => {
        clearTimeout(forceTimer);
        console.error('[arenacards-escolher/prices] Erro ao encerrar servidor:', err);
        process.exit(1);
      });
  };

  process.once('SIGTERM', handleSignal);
  process.once('SIGINT', handleSignal);
  instance.server.on('error', (err) => {
    console.error('[arenacards-escolher/prices] Falha ao iniciar listener:', err);
    process.exit(1);
  });

  instance.server.listen(port, host, () => {
    console.log(`[arenacards-escolher/prices] Servidor pronto em http://${host}:${port}`);
  });
}
