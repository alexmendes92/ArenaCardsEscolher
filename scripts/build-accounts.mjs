import { buildService } from './build-service.mjs';

await buildService({
  entryPoints: ['server/accounts/index.ts', 'server/accounts/cli.ts'],
  outdir: 'dist-accounts',
  target: 'node22',
  schema: 'server/accounts/schema.sql',
  external: ['node:*', 'pg-native', '@electric-sql/pglite'],
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
