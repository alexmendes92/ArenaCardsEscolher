import { runtime } from './runtime';
import { importCustomers, importSnapshot, type Candidate } from './import';
import { openAccountsDb } from './db';
import { createVault } from './vault';
import { randomBytes } from 'node:crypto';

async function run() {
  const [operation, file, extra] = process.argv.slice(2);
  if (operation === 'simulate' || operation === 'import') {
    if (!file?.trim() || file.startsWith('-') || extra !== undefined || (operation === 'import' && process.env.npm_config_dry_run)) {
      console.error('Uso: npm run accounts:' + operation + ' -- "<arquivo.json>"');
      process.exitCode = 1;
      return;
    }
  } else if ((operation !== 'check' && operation !== 'snapshot') || file !== undefined) {
    console.error('Operação de contas inválida ou com argumentos extras.');
    process.exitCode = 1;
    return;
  }
  if (operation === 'simulate') {
    const db = await openAccountsDb();
    try {
      console.log(await importCustomers(db, createVault(randomBytes(32)), file, true));
    } finally {
      await db.close();
    }
    return;
  }
  const { db, vault, close } = await runtime();
  try {
    if (operation === 'snapshot') {
      if (process.stdin.isTTY || !process.env.AC_COUNTS_DATABASE_URL) throw new Error('Use o canal privado.');
      const parts: Buffer[] = [];
      let size = 0;
      for await (const part of process.stdin) {
        size += part.length;
        if (size > 64 * 1024 * 1024) throw new Error('Limite do lote excedido.');
        parts.push(part);
      }
      console.log(await importSnapshot(db, vault, Buffer.concat(parts)));
    }
    if (operation === 'import') console.log(await importCustomers(db, vault, file, false));
    const rows = await db.query('SELECT id,payload,fingerprint,phone_hint FROM ac_customer');
    const bySource = new Map<
      string,
      { records: number; phones: number; compatible: number; addresses: number; partial: number }
    >();
    const counts = { customers: rows.rows.length, phones: 0, addresses: 0, accounts: 0 };
    for (const row of rows.rows) {
      const customer = vault.read<Candidate>('crm:' + row.id, row.payload);
      if (vault.key('row', JSON.stringify(customer)) !== row.fingerprint)
        throw new Error('Falha de integridade.');
      const source = row.id.startsWith('operacional:contato:')
        ? 'Contact'
        : row.id.startsWith('operacional:')
          ? 'Customer'
          : 'Arquivo';
      const metrics = bySource.get(source) ?? {
        records: 0,
        phones: 0,
        compatible: 0,
        addresses: 0,
        partial: 0,
      };
      metrics.records++;
      if (customer.phone.trim()) {
        counts.phones++;
        metrics.phones++;
      }
      if (row.phone_hint) metrics.compatible++;
      if (customer.legacyAddress?.line.trim()) {
        counts.addresses++;
        metrics.addresses++;
      } else if (customer.legacyAddress) metrics.partial++;
      bySource.set(source, metrics);
    }
    counts.accounts = (await db.query('SELECT count(*)::int AS n FROM ac_account')).rows[0].n;
    console.table(Object.fromEntries(bySource));
    console.log(
      'Números compatíveis distintos:',
      new Set(rows.rows.map((row) => row.phone_hint).filter(Boolean)).size
    );
    console.log(
      'Indícios para revisão:',
      (await db.query('SELECT reason,count(*)::int AS pairs FROM ac_possible_match GROUP BY reason')).rows
    );
    console.log('Integridade conferida:', counts);
  } finally {
    await close();
  }
}
run().catch((error) => {
  console.error(
    'Operação não concluída.',
    error instanceof Error && error.message.startsWith('Banco local ocupado')
      ? error.message
      : 'Verifique o arquivo, a chave e o banco de contas.',
    error?.code ?? error?.name
  );
  process.exitCode = 1;
});
