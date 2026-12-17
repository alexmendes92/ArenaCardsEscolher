import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import type { AccountsDb } from './db';
import { brazilPhone, type Vault } from './vault';

const row = z.object({
  id: z.string().trim().min(1),
  nome: z.string(),
  email: z.string().optional(),
  telefone_whatsapp: z.string(),
  tipo_telefone: z.string(),
  whatsapp_valido: z.string(),
  opt_out: z.string(),
  endereco: z.string(),
  bairro: z.string(),
  cidade: z.string(),
  uf: z.string(),
  cep: z.string(),
  origem_canal: z.string(),
  fontes: z.string(),
  total_pedidos: z.number().int().nonnegative(),
});
export type Candidate = ReturnType<typeof candidate>;
function candidate(r: z.infer<typeof row>) {
  return {
    name: r.nome,
    email: r.email || '',
    phone: r.telefone_whatsapp,
    type: r.tipo_telefone,
    reportedWhatsapp: r.whatsapp_valido,
    optOut: r.opt_out,
    channel: r.origem_canal,
    sources: r.fontes,
    buyer: r.total_pedidos > 0,
    legacyAddress:
      r.endereco || r.cidade || r.uf || r.cep || r.bairro
        ? { line: r.endereco, neighborhood: r.bairro, city: r.cidade, uf: r.uf, cep: r.cep }
        : null,
  };
}

export async function importCustomers(db: AccountsDb, vault: Vault, file: string, dryRun: boolean) {
  const fileBytes = await readFile(file);
  const digest = createHash('sha256').update(fileBytes).digest('hex');
  const records = z
    .object({ clientes: z.array(row).min(1) })
    .parse(JSON.parse(fileBytes.toString('utf8').replace(/^\uFEFF/, ''))).clientes;
  if (records.some((r) => r.id.startsWith('operacional:'))) throw new Error('ID de origem reservado.');
  return importRecords(db, vault, records, digest, dryRun);
}

// Apenas importação interna via SSH: admite as duas origens já conciliadas, sem contas ou sessões.
export async function importSnapshot(db: AccountsDb, vault: Vault, bytes: Buffer) {
  const digest = createHash('sha256').update('snapshot-v1:').update(bytes).digest('hex');
  const records = z.array(row.strict()).min(1).parse(JSON.parse(bytes.toString('utf8')));
  return importRecords(db, vault, records, digest, false);
}

type SourceRow = z.output<typeof row>;
export async function importOperational(db: AccountsDb, vault: Vault, source: unknown, dryRun = false) {
  const records = z
    .array(row)
    .min(1)
    .parse(source)
    .map((r) => ({ ...r, id: 'operacional:' + r.id }));
  const digest = createHash('sha256').update('operacional:').update(JSON.stringify(records)).digest('hex');
  return importRecords(db, vault, records, digest, dryRun);
}
async function importRecords(
  db: AccountsDb,
  vault: Vault,
  records: SourceRow[],
  digest: string,
  dryRun: boolean
) {
  if (new Set(records.map((r) => r.id)).size !== records.length) throw new Error('IDs de origem duplicados.');
  const counts = {
    customers: records.length,
    addresses: records.filter((r) => r.endereco.trim()).length,
    phones: records.filter((r) => r.telefone_whatsapp.trim()).length,
    compatible: records.filter((r) => brazilPhone(r.telefone_whatsapp)).length,
    buyers: records.filter((r) => r.total_pedidos > 0).length,
  };
  if (dryRun) return { ...counts, state: 'simulation' };
  return db.transaction(async (tx) => {
    const batch = await tx.query(
      'INSERT INTO ac_batch(digest,rows) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING digest',
      [digest, records.length]
    );
    if (!batch.rows.length) return { ...counts, state: 'unchanged' };
    for (let start = 0; start < records.length; start += 200) {
      const chunk = records.slice(start, start + 200).map((r) => {
        const value = candidate(r),
          phone = brazilPhone(r.telefone_whatsapp);
        return {
          id: r.id,
          payload: vault.seal('crm:' + r.id, value),
          hint: phone ? vault.key('phone', phone) : null,
          fingerprint: vault.key('row', JSON.stringify(value)),
        };
      });
      await tx.query(
        `INSERT INTO ac_customer(id,payload,phone_hint,fingerprint,batch)
        SELECT id,payload,hint,fingerprint,$2 FROM jsonb_to_recordset($1::jsonb)
        AS j(id text,payload text,hint text,fingerprint text)
        ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,phone_hint=excluded.phone_hint,
        fingerprint=excluded.fingerprint,batch=excluded.batch WHERE ac_customer.fingerprint<>excluded.fingerprint`,
        [JSON.stringify(chunk), digest]
      );
    }
    return { ...counts, state: 'imported' };
  });
}
