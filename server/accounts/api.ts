import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { z } from 'zod';
import { AccountError, accountService, addressSchema, phoneSchema } from './service';

type Service = ReturnType<typeof accountService>;
const credentials = z
  .object({
    phone: phoneSchema,
    code: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[0-9a-f]{30}$/),
  })
  .strict();
const cookie = 'ac_customer_v1';
const path = '/api/conta';
export function accountApi(service: Service, origin: string) {
  const app = new Hono<{ Variables: { account: string } }>().basePath(path);
  const secure = origin.startsWith('https://');
  const options = { path, httpOnly: true, sameSite: 'Strict' as const, secure };
  const failures = new Map<string, { count: number; until: number }>();
  let requestWindow = 0,
    requestCount = 0;
  app.onError((error, c) => {
    if (error instanceof AccountError) return c.json({ error: error.message }, error.status);
    if (error instanceof SyntaxError || error instanceof z.ZodError)
      return c.json({ error: 'Confira os campos informados.' }, 400);
    return c.json({ error: 'Conta indisponível. Tente novamente.' }, 503);
  });
  app.use('*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    c.header('X-Content-Type-Options', 'nosniff');
    if (
      c.req.header('X-Arena-Conta') !== '1' ||
      (c.req.method !== 'GET' &&
        (c.req.header('Origin') !== origin ||
          c.req.header('Content-Type')?.split(';')[0] !== 'application/json'))
    )
      throw new AccountError(403, 'Origem inválida.');
    await next();
  });
  app.use('*', bodyLimit({ maxSize: 8192, onError: (c) => c.json({ error: 'Dados muito extensos.' }, 413) }));
  app.get('/eu', async (c) => {
    const id = await service.session(getCookie(c, cookie));
    if (!id) return c.json({ profile: null });
    return c.json({ profile: await service.profile(id) });
  });
  app.post('/solicitar', async (c) => {
    const { phone } = z
      .object({ phone: phoneSchema })
      .strict()
      .parse(await c.req.json());
    // Teto local da fila; o proxy também deve limitar por origem de rede em produção.
    const now = Date.now();
    if (now >= requestWindow) {
      requestWindow = now + 60000;
      requestCount = 0;
    }
    if (++requestCount > 60) throw new AccountError(429, 'Aguarde um minuto antes de solicitar novamente.');
    await service.request(phone);
    return c.json({ ok: true }, 202);
  });
  app.post('/entrar', async (c) => {
    const { phone, code } = credentials.parse(await c.req.json());
    const now = Date.now();
    for (const [number, item] of failures) if (item.until < now) failures.delete(number);
    const attempt = failures.get(phone) ?? { count: 0, until: now + 60000 };
    if (attempt.count >= 6 || failures.size >= 5000)
      throw new AccountError(429, 'Aguarde um minuto antes de tentar novamente.');
    attempt.count++;
    failures.set(phone, attempt);
    const token = await service.redeem(phone, code);
    failures.delete(phone);
    setCookie(c, cookie, token, { ...options, maxAge: 30 * 86400 });
    return c.json({ ok: true });
  });
  app.post('/sair', async (c) => {
    await service.logout(getCookie(c, cookie) ?? '');
    deleteCookie(c, cookie, options);
    return c.json({ ok: true });
  });
  app.use('/enderecos/*', async (c, next) => {
    const id = await service.session(getCookie(c, cookie));
    if (!id) throw new AccountError(401, 'Entre novamente para continuar.');
    // Uma outra aba pode ter trocado o cookie desde a abertura do formulário.
    if (!(await service.isCurrent(id, c.req.header('X-Arena-Session'))))
      throw new AccountError(409, 'A sessão mudou. Feche e reabra Minha conta.');
    c.set('account', id);
    await next();
  });
  app.put('/enderecos/:id', async (c) => {
    const id = z.uuid().parse(c.req.param('id'));
    await service.save(c.get('account'), addressSchema.parse(await c.req.json()), id);
    return c.json({ ok: true });
  });
  app.delete('/enderecos/:id', async (c) => {
    await service.remove(c.get('account'), z.uuid().parse(c.req.param('id')));
    return c.json({ ok: true });
  });
  return app;
}
