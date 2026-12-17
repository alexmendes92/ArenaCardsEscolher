import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const artifacts = {
  site: ['dist', 'escolher/index.html', 'admin/precos/index.html'],
  accounts: ['dist-accounts', 'index.mjs', 'cli.mjs', 'schema.sql'],
  prices: ['dist-server', 'index.mjs', 'schema.sql'],
  commerce: ['dist-commerce', 'index.mjs'],
} as const;

export function plan(argv: string[]) {
  const args = [...argv];
  const operation = ['rollback','health'].includes(args[0]) ? args.shift() : 'publish';
  const [name, mode, ...extra] = args;
  if (!Object.hasOwn(artifacts, name) || extra.length ||
      (mode !== undefined && !['--apply','--dry-run'].includes(mode))) {
    throw new Error('Informe site, accounts, prices ou commerce e, opcionalmente, --dry-run ou --apply.');
  }
  const [dir, ...required] = artifacts[name as keyof typeof artifacts];
  return { name, operation, dir, required: required as string[], apply: mode === '--apply' };
}

export function verify({ name, dir, required }: ReturnType<typeof plan>) {
  if (!lstatSync(dir).isDirectory()) throw new Error('Diretório inválido');
  for (const filename of required) {
    const info = lstatSync(join(dir, filename));
    if (!info.isFile() || !info.size) throw new Error('Build incompleto: ' + filename);
  }
  for (const rel of readdirSync(dir, { recursive:true, encoding:'utf8' })) {
    const stat = lstatSync(join(dir, rel));
    if ((!stat.isFile() && !stat.isDirectory()) || /(^|[\\/])\.|[\r\n]|\.(sqlite.*|db|csv|pem|key|map|bak)$/i.test(rel) ||
        (name !== 'site' && !required.includes(rel))) throw new Error('Artefato não autorizado: ' + rel);
  }
}
