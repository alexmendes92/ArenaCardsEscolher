import { build } from 'esbuild';
await build({
  entryPoints: ['server/commerce/index.ts'], outfile: 'dist-commerce/index.mjs',
  bundle: true, platform: 'node', format: 'esm', target: 'node24', logLevel: 'info',
});
