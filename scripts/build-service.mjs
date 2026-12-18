import { copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '..');

// Cada serviço continua gerando um artefato independente, sem abrir bancos.
export async function buildService({ entryPoints, outdir, target, schema, external, banner }) {
  await build({
    absWorkingDir: root,
    entryPoints,
    outdir,
    outExtension: { '.js': '.mjs' },
    bundle: true,
    platform: 'node',
    format: 'esm',
    target,
    external,
    banner,
    sourcemap: false,
    logLevel: 'info',
  });
  if (schema) copyFileSync(resolve(root, schema), resolve(root, outdir, 'schema.sql'));
}
