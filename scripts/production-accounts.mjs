// A conexão usa o host e a identidade da VPS do projeto, exigindo a chave de host já conhecida.
import { sshArgs } from './lib/ssh.ts';
import { spawnSync } from 'node:child_process';
import { runtime } from '../server/accounts/runtime.ts';



async function snapshot() {
  if (process.env.AC_COUNTS_DATABASE_URL) throw new Error('Use a base local como origem.');
  const { db, vault, close } = await runtime();
  try {
    const { rows } = await db.query('SELECT id,payload,fingerprint FROM ac_customer ORDER BY id');
    if (!rows.length) throw new Error('Base vazia.');
    // Só candidatos. Não exportar credenciais, hashes, chaves locais, sessões ou endereços de contas.
    const candidates = rows.map(row => {
      const c = vault.read('crm:' + row.id, row.payload);
      if (vault.key('row', JSON.stringify(c)) !== row.fingerprint) throw new Error('Falha de integridade.');
      const address = c.legacyAddress;
      return {
        id: row.id, nome: c.name, email: c.email, telefone_whatsapp: c.phone, tipo_telefone: c.type,
        whatsapp_valido: c.reportedWhatsapp, opt_out: c.optOut, endereco: address?.line || '',
        cidade: address?.city || '', bairro: address?.neighborhood || '', uf: address?.uf || '',
        cep: address?.cep || '', origem_canal: c.channel, fontes: c.sources, total_pedidos: Number(c.buyer),
      };
    });
    return Buffer.from(JSON.stringify(candidates));
  } finally {
    await close();
  }
}

async function main() {
  const mode = process.argv[2];
  if (process.env.npm_config_dry_run || process.argv.length !== 3 || !['operator', 'snapshot'].includes(mode)) {
    console.error('accounts:publish e accounts:operator:prod não aceitam argumentos. Nenhuma conexão iniciada.');
    process.exitCode = 1;
    return;
  }
  const interactive = mode === 'operator';
  if (interactive && (!process.stdin.isTTY || !process.stdout.isTTY)) throw new Error('Use um terminal.');
  const input = interactive ? undefined : await snapshot();
  try {
    const result = spawnSync('ssh', [
      ...sshArgs(interactive),
      'sudo -n /usr/local/sbin/arenacards-contas ' + mode,
    ], { input, stdio: interactive ? 'inherit' : ['pipe','inherit','inherit'] });
    if (result.status !== 0) throw new Error('Comando remoto não concluído.');
  } finally {
    input?.fill(0);
  }
}
main().catch(() => {
  console.error('Não foi possível executar a operação privada de contas. Verifique o terminal, a base e o SSH.');
  process.exitCode = 1;
});
