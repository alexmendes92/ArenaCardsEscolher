import { serve } from '@hono/node-server';
import { commerce } from './app';
import { openStore, recoverInterrupted } from './requests/store';
import { configureSupport, forwardOne } from './integrations/relay';

process.umask(0o077);
const production = process.env.NODE_ENV === 'production';
const file = process.env.AC_COMMERCE_DB;
if (production && !file?.startsWith('/'))
  throw new Error('Defina AC_COMMERCE_DB absoluto e privado.');
const support = configureSupport(process.env.AC_SUPPORT_MODE, process.env.AC_RELAY_URL,
  process.env.AC_RELAY_TOKEN, production);
const db = openStore(file || 'data/commerce.sqlite');
const app = commerce(db, process.env.AC_SUPERFRETE_TOKEN?.trim(), support);

let stopping = false;
async function poll() {
  if (stopping) return;
  try { await forwardOne(db, support); }
  catch { console.error('Confira a fila de integração de contatos.'); }
  if (!stopping) setTimeout(poll, 1000).unref();
}

const server = serve({fetch:app.fetch, hostname:'127.0.0.1', port:3204}, () => {
  if (recoverInterrupted(db)) console.warn('Atendimento interrompido. Confira a fila privada.');
  if (support.kind !== 'off') void poll();
});

// Deixar a resposta do atendimento em curso terminar antes de encerrar.
for (const signal of ['SIGTERM','SIGINT']) {
  process.once(signal, () => {
    stopping = true;
    server.close();
  });
}
