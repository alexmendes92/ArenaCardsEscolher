import { buildService } from './build-service.mjs';

await buildService({
  entryPoints: ['server/commerce/index.ts'],
  outdir: 'dist-commerce',
  target: 'node24',
});
