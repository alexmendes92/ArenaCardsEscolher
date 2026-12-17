import { serve } from '@hono/node-server';
import { commerce } from './app';
import { openStore } from './requests/store';
import { forwardOne } from './integrations/relay';

process.umask(0o077);
const file = process.env.AC_COMMERCE_DB;
if (process.env.NODE_ENV === 'production' && !file?.startsWith('/'))
  throw new Error('Defina AC_COMMERCE_DB absoluto e privado.');
const db = openStore(file || 'data/commerce.sqlite');
const relay = process.env.AC_RELAY_URL;
const credential = process.env.AC_RELAY_TOKEN;
if (relay || credential) {
  if (!relay || !credential?.trim() || new URL(relay).protocol !== 'https:')
    throw new Error('Integração incompleta.');
  const url = new URL(relay);
  const poll = async () => {
    try { await forwardOne(db,url,credential); }
    catch { console.error('Confira a fila de integração de contatos.'); }
    setTimeout(poll, 5000).unref();
  };
  void poll();
}
const app = commerce(db, process.env.AC_SUPERFRETE_TOKEN);
serve({fetch:app.fetch, hostname:'127.0.0.1', port:3204});
