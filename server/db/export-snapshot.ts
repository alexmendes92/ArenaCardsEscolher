import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { basename, dirname, join } from 'node:path';
import { openPricesDb, type PricesDatabase } from './client';
import { runSeedOnce } from './seed-once';

export const DEFAULT_SNAPSHOT_PATH = join(
  import.meta.dirname,
  '..',
  '..',
  'public',
  'precos.snapshot.json',
);

export function exportPublicPricesSnapshot(
  pricesDb: PricesDatabase,
  targetPath = DEFAULT_SNAPSHOT_PATH,
) {
  const payload = pricesDb.buildPublicPricesPayload();
  const json = JSON.stringify(payload);
  if (!targetPath.endsWith('.json')) throw new Error('Destino do snapshot deve ser JSON.');
  mkdirSync(dirname(targetPath), { recursive: true });
  const temporary = targetPath + '.' + randomUUID() + '.tmp';
  const fd = openSync(temporary, 'wx', 0o644);
  try {
    try {
      writeFileSync(fd, json);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    if (readFileSync(temporary, 'utf8') !== json) throw new Error('Snapshot incompleto.');
    renameSync(temporary, targetPath);
  } catch (error) {
    unlinkSync(temporary);
    throw error;
  }
  return {
    payload,
    bytes: Buffer.byteLength(json, 'utf8'),
    itemCount: Object.keys(payload.items).length,
    ruleCount: Object.keys(payload.rules).length,
  };
}

if (basename(process.argv[1] ?? '') === 'export-snapshot.ts') {
  if (process.env.npm_config_dry_run || process.argv.length > 2) {
    console.error('Uso: npm run prices:snapshot (sem argumentos).');
    process.exit(1);
  }
  const db = openPricesDb();
  try {
    runSeedOnce(db);
    const result = exportPublicPricesSnapshot(db);
    console.log(
      `Snapshot exportado: ${result.itemCount} itens, ${result.ruleCount} regras (${(result.bytes / 1024).toFixed(1)} KB).`,
    );
  } finally {
    db.close();
  }
}
