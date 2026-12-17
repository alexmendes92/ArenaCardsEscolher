import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

const rootDir = join(import.meta.dirname, '..');
const outDir = join(rootDir, 'dist-server');
mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: [join(rootDir, 'server', 'index.ts')],
  outfile: join(outDir, 'index.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  external: ['node:*'],
  sourcemap: false,
  logLevel: 'info',
});

copyFileSync(join(rootDir, 'server', 'db', 'schema.sql'), join(outDir, 'schema.sql'));
console.log('[build-server] dist-server/index.mjs + schema.sql prontos.');
