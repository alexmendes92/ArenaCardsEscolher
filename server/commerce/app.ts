import type { DatabaseSync } from 'node:sqlite';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { contact, MAX_BODY_BYTES } from './requests/contact';
import { quote } from './delivery/quote';

export function commerce(db: DatabaseSync, token?: string) {
  const app = new Hono();
  app.use('*', async (c,next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });
  app.onError((_,c) => c.json({success:false,error:'Serviço indisponível.'},503));
  app.get('/health', c => {
    db.prepare('SELECT id FROM requests LIMIT 1').get();
    return c.json({ok:true});
  });
  const limit = (maxSize: number) => bodyLimit({maxSize, onError: c =>
    c.json({success:false,error:'Corpo da requisição muito grande.'},413)});
  app.post('/api/solicitar-contato', limit(MAX_BODY_BYTES), c => contact(c.req.raw,db));
  app.post('/api/prazo-entrega', limit(512), async c =>
    quote(await c.req.json().catch(() => null), token));
  return app;
}
