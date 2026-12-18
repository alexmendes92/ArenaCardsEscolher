import { buildService } from './build-service.mjs';

await buildService({
  entryPoints: ['server/index.ts'],
  outdir: 'dist-server',
  target: 'node22',
  schema: 'server/db/schema.sql',
  external: ['node:*'],
});
console.log('[build-server] dist-server/index.mjs + schema.sql prontos.');
