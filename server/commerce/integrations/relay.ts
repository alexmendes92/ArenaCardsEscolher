import type { DatabaseSync } from 'node:sqlite';

// Opt-in relay. Never resend an ambiguous POST automatically: the receiver may have
// already accepted it and its idempotency window may have expired.
export async function forwardOne(db: DatabaseSync, url: URL, token: string) {
  if (url.protocol !== 'https:' || url.username || url.password || !token.trim())
    throw new Error('Configure destino HTTPS e credencial do integrador.');
  const row = db.prepare(`
    UPDATE requests SET state='sending'
    WHERE id=(SELECT id FROM requests WHERE state='pending' ORDER BY created LIMIT 1)
    RETURNING id,payload`).get();
  if (!row) return;
  try {
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: String(row.payload),
    });
    const data = await response.json();
    if (!response.ok || data?.success !== true || typeof data.id !== 'string' || !data.id ||
        typeof data.protocol !== 'string' || !data.protocol) throw new Error('Sem recibo');
    db.prepare("UPDATE requests SET state='sent',external_id=?,external_protocol=? WHERE id=?")
      .run(data.id, data.protocol, row.id);
  } catch {
    db.prepare("UPDATE requests SET state='review' WHERE id=?").run(row.id);
    throw new Error('Entrega não confirmada. Conferir fila privada antes de reenviar.');
  }
}
