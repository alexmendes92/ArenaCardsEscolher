import { Pool, type QueryResultRow } from 'pg';
import { readFile } from 'node:fs/promises';

export interface Queries {
  query<T extends QueryResultRow = QueryResultRow>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}
export interface AccountsDb extends Queries {
  transaction<T>(work: (tx: Queries) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export async function openAccountsDb(directory?: string, url?: string): Promise<AccountsDb> {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  if (!url) {
    const { PGlite } = await import('@electric-sql/pglite');
    const local = new PGlite(directory);
    // O runtime WASM não inicia workers do PostgreSQL. Evite planos Gather em bases reais.
    await local.exec('SET max_parallel_workers_per_gather = 0');
    await local.exec(schema);
    return local;
  }
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 8000 });
  pool.on('error', () => console.error('Conexão ociosa de contas interrompida.'));
  try {
    await pool.query(schema);
  } catch(error) {
    await pool.end();
    throw error;
  }
  return {
    query: (sql, params) => pool.query(sql, params),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work(client);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}
