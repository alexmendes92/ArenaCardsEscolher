import { serve } from '@hono/node-server';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { accountApi } from './api';
import { runtime } from './runtime';
import { accountService, AccountError, grantSchema, phoneSchema } from './service';

// Somente no terminal interativo do operador. A API HTTP não emite códigos.
async function operator(service: ReturnType<typeof accountService>, stop: () => void) {
  const terminal = createInterface({ input: stdin, output: stdout });
  const ask = async (label: string) => (await terminal.question(label)).trim();
  const display = (s: string) => s.replace(/[\x00-\x1f\x7f-\x9f]/g, '');
  terminal.on('SIGINT', () => {
    terminal.close();
    stop();
  });
  try {
    while (true) {
      const action = await ask('pendentes | dispensar | buscar | conferir | emitir | revogar | sair > ');
      if (action === 'sair') {
        stop();
        break;
      }
      if (action === 'pendentes') {
        const phones = await service.pending();
        stdout.write(phones.length ? phones.join('\n') + '\n' : 'Nenhuma solicitação pendente.\n');
        continue;
      }
      if (action === 'conferir') {
        const pairs = await service.matches();
        for (const pair of pairs)
          stdout.write(display(pair.first_id + ' · ' + pair.second_id + ' · ' + pair.reason) + '\n');
        stdout.write(pairs.length + ' indício(s). Nunca unir por telefone ou ID sem validar a origem.\n');
        continue;
      }
      if (!['buscar', 'emitir', 'revogar', 'dispensar'].includes(action)) continue;
      try {
        const phone = phoneSchema.parse(await ask('WhatsApp com DDD: '));
        if (action === 'dispensar') {
          await service.dismiss(phone);
          stdout.write('Pedido retirado da fila, sem alteração de acesso.\n');
          continue;
        }
        if (action === 'buscar') {
          const found = await service.lookup(phone);
          for (const item of found) stdout.write(display(item.id + ' · ' + item.name) + '\n');
          stdout.write(found.length + ' candidato(s). Telefone não prova titularidade.\n');
          continue;
        }
        const reference = await ask('Referência interna da conferência (sem dados pessoais): ');
        if (reference.length < 3) continue;
        if (action === 'revogar') {
          await service.revoke(phone, reference);
          stdout.write('Sessões, pedidos e códigos invalidados.\n');
          continue;
        }
        const customerId = await ask('ID exato da origem conferida (vazio = sem histórico): ');
        const returning =
          (await ask('Continuidade da conta anterior comprovada por outra via? [sim/não] ')) === 'sim';
        if (
          (customerId || returning) &&
          (await ask('Identidade e vínculo confirmados independentemente do número? [sim/não] ')) !== 'sim'
        )
          continue;
        if ((await ask('Enviar manualmente ao WhatsApp informado e confirmado? [sim/não] ')) !== 'sim')
          continue;
        const code = await service.issue(
          grantSchema.parse({ phone, customerId, returning, evidence: reference })
        );
        stdout.write('Código único · 15 min · entregue só ao titular: ' + code + '\n');
      } catch (error) {
        stdout.write(
          (error instanceof AccountError ? error.message : 'Confira os dados e a disponibilidade do banco.') +
            '\n'
        );
      }
    }
  } finally {
    terminal.close();
  }
}

async function main() {
  const [, , mode, extra] = process.argv;
  if (extra !== undefined || (mode !== undefined && mode !== 'operator')) {
    console.error('Uso: npm run accounts:server ou npm run accounts:operator (sem argumentos).');
    process.exitCode = 1;
    return;
  }
  if (mode === 'operator' && (!stdin.isTTY || !stdout.isTTY)) {
    console.error('Use um terminal interativo para executar accounts:operator.');
    process.exitCode = 1;
    return;
  }
  const origin = process.env.AC_COUNTS_ORIGIN || 'http://localhost:3201';
  const site = new URL(origin);
  if (
    site.origin !== origin ||
    (site.protocol !== 'https:' &&
      !(
        site.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(site.hostname) &&
        process.env.NODE_ENV !== 'production'
      ))
  )
    throw new Error('Origem inválida.');
  const { db, vault, close } = await runtime();
  const service = accountService(db, vault);
  if (mode === 'operator') {
    try {
      await operator(service, () => {});
    } finally {
      await close();
    }
    return;
  }
  const app = accountApi(service, origin);
  const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 3203 });
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    server.close(() => {
      void close().then(() => process.exit(process.exitCode || 0));
    });
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  server.once('error', () => {
    process.exitCode = 1;
    console.error('Porta de contas indisponível.');
    stop();
  });
  server.once('listening', () => {
    console.log('API local de contas · 127.0.0.1:3203');
    if (stdin.isTTY && stdout.isTTY) void operator(service, stop).catch(stop);
    else console.log('Sem terminal interativo: emissão de códigos desativada neste processo.');
  });
}
main().catch((error) => {
  console.error('Não foi possível iniciar o servidor de contas.', error.code ?? error.name);
  process.exitCode = 1;
});
