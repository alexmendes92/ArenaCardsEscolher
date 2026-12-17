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
    CREATE TABLE IF NOT EXISTS support_jobs (
      request_id TEXT PRIMARY KEY REFERENCES requests(id),
      destination TEXT NOT NULL, client_ip TEXT, attempts INTEGER NOT NULL DEFAULT 0,
      due INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS jobs_due ON support_jobs(destination,due);
    CREATE TRIGGER IF NOT EXISTS finish_support AFTER UPDATE OF state ON requests
    WHEN NEW.state IN ('sent','review') BEGIN
      DELETE FROM support_jobs WHERE request_id=NEW.id;
    END;
  `);
  return db;
}

// Apenas na inicialização do processo único, após obter a porta exclusiva.
// Um envio interrompido pode já ter sido recebido: requer conciliação.
export function recoverInterrupted(db: DatabaseSync) {
  return db.prepare("UPDATE requests SET state='review' WHERE state='sending'").run().changes;
}

export function queueStatus(db: DatabaseSync) {
  const count = db.prepare('SELECT count(*) AS total FROM requests WHERE state=?');
  return {
    pending: count.get('pending')?.total,
    sending: count.get('sending')?.total,
    review: count.get('review')?.total,
  };
}
