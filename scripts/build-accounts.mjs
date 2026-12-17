import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const outdir = join(root, 'dist-accounts');
mkdirSync(outdir, { recursive: true });
await build({
  entryPoints: ['index', 'cli'].map(name => join(root, 'server', 'accounts', name + '.ts')),
  outdir,
  outExtension: { '.js': '.mjs' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  target: 'node22',
  external: ['node:*', 'pg-native', '@electric-sql/pglite'],
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  sourcemap: false,
  logLevel: 'info',
});
copyFileSync(join(root, 'server', 'accounts', 'schema.sql'), join(outdir, 'schema.sql'));
