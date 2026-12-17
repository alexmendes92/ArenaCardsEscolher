import { readFile, stat } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { projectOperational } from '../server/accounts/operational';
import { runtime } from '../server/accounts/runtime';
import { importOperational } from '../server/accounts/import';
import { openAccountsDb } from '../server/accounts/db';
import { createVault } from '../server/accounts/vault';

async function main() {
  const [file, flag, ...extra] = process.argv.slice(2);
  const apply = flag === '--apply';
  if (!file || file.startsWith('-') || extra.length || (flag !== undefined && !apply) ||
      (apply && (process.env.npm_config_dry_run || process.env.AC_COUNTS_DATABASE_URL))) {
    throw new Error('argumentos');
  }
  if ((await stat(file)).size > 64 * 1024 * 1024) throw new Error('limite');
  const source = projectOperational(JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, '')));
  if (!apply) {
    const db = await openAccountsDb();
    try {
      console.log(await importOperational(db, createVault(randomBytes(32)), source, true));
    } finally { await db.close(); }
    return;
  }
  const local = await runtime();
  try {
    console.log(await importOperational(local.db, local.vault, source));
  } finally { await local.close(); }
}

main().catch(() => {
  console.error('Falha na importação. Uso: npm run accounts:sync -- <arquivo.json> [--apply]. Confira contrato, chave e banco local.');
  process.exitCode = 1;
});
