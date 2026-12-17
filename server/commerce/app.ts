import type { DatabaseSync } from 'node:sqlite';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { contact, MAX_BODY_BYTES } from './requests/contact';
import { quote } from './delivery/quote';
import { destinationFor, type Support } from './integrations/relay';
import { queueStatus } from './requests/store';

export function commerce(db: DatabaseSync, token?: string, support: Support = {kind:'off'}) {
  const destination = destinationFor(support);
  const app = new Hono();
  app.use('*', async (c,next) => {
    await next();
    c.header('Cache-Control', 'no-store');
    c.header('X-Arena-Service', 'commerce');
  });
  app.onError((_,c) => c.json({success:false,error:'Serviço indisponível.'},503));
  app.get('/health', c => {
    return c.json({ok:true, contact:'local', shipping:'local', support:support.kind,
      quotes:token ? 'superfrete' : 'estimate', queue:queueStatus(db)});
  });
  const limit = (maxSize: number) => bodyLimit({maxSize, onError: c =>
    c.json({success:false,error:'Corpo da requisição muito grande.'},413)});
  app.post('/api/solicitar-contato', limit(MAX_BODY_BYTES), c => contact(c.req.raw,db,destination));
  app.post('/api/prazo-entrega', limit(512), async c =>
    quote(await c.req.json().catch(() => null), token));
  for (const path of ['/api/solicitar-contato', '/api/prazo-entrega']) {
    app.all(path, c => {
      c.header('Allow', 'POST');
      return c.json({success:false,error:'Use POST.'},405);
    });
  }
  return app;
}
