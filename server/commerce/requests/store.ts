import { DatabaseSync } from 'node:sqlite';

export function openStore(file: string) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS limits (
      bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS limits_expiry ON limits(expires);
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, protocol TEXT NOT NULL, created INTEGER NOT NULL,
      idem TEXT, digest TEXT NOT NULL, payload TEXT NOT NULL, alert TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT 'pending', external_id TEXT, external_protocol TEXT
    );
    CREATE INDEX IF NOT EXISTS request_idem ON requests(idem,created);
    CREATE INDEX IF NOT EXISTS request_digest ON requests(digest,created);
    CREATE INDEX IF NOT EXISTS request_queue ON requests(state,created);
  `);
  return db;
}
