import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { sendToPanel } from './panel';

export type Support =
  | { kind: 'off' }
  | { kind: 'panel' }
  | { kind: 'relay'; url: URL; token: string };

export function configureSupport(mode?: string, url?: string, token?: string, production = false): Support {
  if (mode === 'relay') {
    if (!url || !token?.trim()) throw new Error('Integração incompleta.');
    const target = URL.parse(url);
    if (!target || target.protocol !== 'https:' || target.username || target.password)
      throw new Error('Configure um destino HTTPS sem credenciais na URL.');
    return { kind: 'relay', url: target, token: token.trim() };
  }
  if (url || token) throw new Error('Não combine destinos de atendimento.');
  if (mode === 'panel') return { kind: 'panel' };
  if (mode === 'off' || (!production && mode === undefined)) return { kind: 'off' };
  throw new Error('Defina AC_SUPPORT_MODE: panel, relay ou off.');
}

// Nem reconfiguração do relay nem ativação tardia podem exportar contatos antigos.
export function destinationFor(support: Support) {
  if (support.kind === 'off') return null;
  if (support.kind === 'panel') return 'panel';
  return 'relay:' + createHash('sha256').update(support.url.href).digest('hex');
}

const receipt = z.object({
  success: z.literal(true),
  id: z.string().trim().min(1).max(256),
  protocol: z.string().trim().min(1).max(256),
});

export async function forwardOne(db: DatabaseSync, support: Support) {
  if (support.kind === 'off') return;
  const row = db.prepare(`
    UPDATE requests SET state='sending'
    WHERE state='pending' AND id=(
      SELECT j.request_id FROM support_jobs j JOIN requests r ON r.id=j.request_id
      WHERE j.destination=? AND j.due<=? AND r.state='pending'
      ORDER BY j.due,j.rowid LIMIT 1
    ) RETURNING id,payload,protocol`).get(destinationFor(support)!, Date.now());
  if (!row) return;
  const job = db.prepare('SELECT client_ip,attempts FROM support_jobs WHERE request_id=?').get(row.id)!;
  function defer(seconds = 0) {
    const backoff = Math.min(300, 5 * 2 ** Math.min(Number(job.attempts), 6));
    const due = Date.now() + Math.max(backoff, seconds) * 1000;
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('UPDATE support_jobs SET attempts=attempts+1,due=? WHERE request_id=?').run(due,row!.id);
      db.prepare("UPDATE requests SET state='pending' WHERE id=?").run(row!.id);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  let response: Response;
  try {
    response = support.kind === 'panel'
      ? await sendToPanel(String(row.payload), String(row.protocol),
          typeof job.client_ip === 'string' ? job.client_ip : undefined)
      : await fetch(support.url, {
          method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + support.token },
          body: String(row.payload),
        });
  } catch (error) {
    // Apenas falhas anteriores à conexão são seguras para nova tentativa.
    const code = (error as {cause?: {code?: string}})?.cause?.code;
    if (code === 'ECONNREFUSED' || code === 'ENETUNREACH' || code === 'EHOSTUNREACH') {
      return defer();
    }
    return review(db, String(row.id));
  }

  // No contrato do painel, 429 ocorre antes de criar o atendimento.
  if (support.kind === 'panel' && response.status === 429) {
    const delay = response.headers.get('retry-after') || '';
    await response.body?.cancel().catch(() => {});
    return defer(/^\d{1,6}$/.test(delay) ? Number(delay) : 600);
  }
  const validStatus = support.kind === 'panel'
    ? response.status === 200 || response.status === 201
    : response.ok;
  if (!validStatus) {
    await response.body?.cancel().catch(() => {});
    return review(db, String(row.id));
  }
  const result = receipt.safeParse(await response.json().catch(() => null));
  if (!result.success) return review(db, String(row.id));
  db.prepare("UPDATE requests SET state='sent',external_id=?,external_protocol=? WHERE id=?")
    .run(result.data.id, result.data.protocol, row.id);
}

function review(db: DatabaseSync, id: string) {
  db.prepare("UPDATE requests SET state='review' WHERE id=?").run(id);
  throw new Error('Entrega não confirmada. Confira o atendimento antes de reenviar.');
}
