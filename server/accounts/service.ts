import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { AccountsDb, Queries } from './db';
import type { Candidate } from './import';
import { brazilPhone, type Vault } from './vault';

export class AccountError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 429,
    message: string
  ) {
    super(message);
  }
}
export const phoneSchema = z.string().max(32).transform(brazilPhone).pipe(z.string());
export const addressSchema = z
  .object({
    street: z.string().trim().min(1).max(180),
    number: z.string().trim().min(1).max(20),
    complement: z.string().trim().max(120),
    neighborhood: z.string().trim().max(100),
    city: z.string().trim().min(1).max(100),
    uf: z.enum(
      'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ') as [
        string,
        ...string[],
      ]
    ),
    fromLegacy: z.literal(true).optional(),
    cep: z.string().regex(/^\d{8}$/),
  })
  .strict();
export const grantSchema = z.object({
  phone: phoneSchema,
  customerId: z.string().trim().max(160),
  evidence: z.string().trim().min(3).max(250),
  returning: z.boolean(),
});
const deny = () => new AccountError(401, 'Número ou código inválido ou expirado.');
async function serializeChanges(tx: Queries) {
  // Curta e rara: serializa emissão/resgate inclusive quando a conta ainda não existe.
  await tx.query('LOCK TABLE ac_grant IN SHARE ROW EXCLUSIVE MODE');
}

export function accountService(db: AccountsDb, vault: Vault) {
  const audit = (tx: Queries, action: string, phone: string, evidence: string) =>
    tx.query('INSERT INTO ac_review(id,action,phone_key,evidence) VALUES($1,$2,$3,$4)', [
      randomUUID(),
      action,
      phone,
      vault.seal('review', evidence),
    ]);
  return {
    async request(phone: string) {
      const key = vault.key('phone', phone);
      await db.query("DELETE FROM ac_request WHERE requested_at<now()-interval '7 days'");
      await db.query(
        `INSERT INTO ac_request(phone_key,phone) VALUES($1,$2)
        ON CONFLICT(phone_key) DO UPDATE SET requested_at=now() WHERE ac_request.requested_at<now()-interval '1 day'`,
        [key, vault.seal('request:' + key, phone)]
      );
    },
    async pending() {
      await db.query(`DELETE FROM ac_request WHERE requested_at<now()-interval '7 days'`);
      const rows = await db.query('SELECT phone_key,phone FROM ac_request ORDER BY requested_at LIMIT 30');
      return rows.rows.map((r) => vault.read<string>('request:' + r.phone_key, r.phone));
    },
    async matches() {
      return (
        await db.query('SELECT first_id,second_id,reason FROM ac_possible_match ORDER BY first_id,second_id')
      ).rows;
    },
    async dismiss(phone: string) {
      await db.query('DELETE FROM ac_request WHERE phone_key=$1', [vault.key('phone', phone)]);
    },
    async lookup(phone: string) {
      const rows = await db.query('SELECT id,payload FROM ac_customer WHERE phone_hint=$1', [
        vault.key('phone', phone),
      ]);
      return rows.rows.map((r) => ({ id: r.id, name: vault.read<Candidate>('crm:' + r.id, r.payload).name }));
    },
    async issue(input: z.output<typeof grantSchema>) {
      const key = vault.key('phone', input.phone);
      return db.transaction(async (tx) => {
        await serializeChanges(tx);
        const candidate = input.customerId
          ? (await tx.query('SELECT payload FROM ac_customer WHERE id=$1', [input.customerId])).rows[0]
          : null;
        if (input.customerId && !candidate) throw new AccountError(404, 'ID de origem não encontrado.');
        const { rows } = await tx.query('SELECT * FROM ac_account WHERE phone_key=$1 OR customer_id=$2', [
          key,
          input.customerId || null,
        ]);
        const current = rows[0];
        if (rows.length > 1 || (current?.customer_id && current.customer_id !== input.customerId))
          throw new AccountError(409, 'Vínculo em conflito. Nenhum acesso concedido.');
        if (current && !input.returning)
          throw new AccountError(409, 'Conta existente: confirme a continuidade por evidência independente.');
        const old = candidate ? vault.read<Candidate>('crm:' + input.customerId, candidate.payload) : null;
        const approved = vault.seal('profile:' + key, {
          phone: input.phone,
          name: old?.name ?? '',
          legacyAddress: old?.legacyAddress ?? null,
        });
        const code = randomBytes(15).toString('hex');
        await tx.query(
          'DELETE FROM ac_grant WHERE valid_until<=now() OR phone_key=$1 OR customer_id=$2 OR expected_account=$3',
          [key, input.customerId || null, current?.id || null]
        );
        await tx.query(
          `INSERT INTO ac_grant(digest,phone_key,customer_id,expected_account,expected_generation,approved_customer,valid_until)
          VALUES($1,$2,$3,$4,$5,$6,now()+interval '15 minutes')`,
          [
            vault.key('grant', code),
            key,
            input.customerId || null,
            current?.id || null,
            current?.generation || null,
            approved,
          ]
        );
        await tx.query('DELETE FROM ac_request WHERE phone_key=$1', [key]);
        await audit(tx, 'issue', key, input.evidence);
        return code;
      });
    },
    async revoke(phone: string, evidence: string) {
      const key = vault.key('phone', phone);
      await db.transaction(async (tx) => {
        await serializeChanges(tx);
        await tx.query(
          'DELETE FROM ac_grant WHERE phone_key=$1 OR expected_account IN (SELECT id FROM ac_account WHERE phone_key=$1)',
          [key]
        );
        await tx.query(
          'DELETE FROM ac_session WHERE account_id IN (SELECT id FROM ac_account WHERE phone_key=$1)',
          [key]
        );
        await tx.query('DELETE FROM ac_request WHERE phone_key=$1', [key]);
        await audit(tx, 'revoke', key, evidence);
      });
    },
    async redeem(phone: string, code: string) {
      const key = vault.key('phone', phone);
      return db.transaction(async (tx) => {
        await serializeChanges(tx);
        const grant = (
          await tx.query('SELECT * FROM ac_grant WHERE digest=$1 AND phone_key=$2 AND valid_until>now()', [
            vault.key('grant', code),
            key,
          ])
        ).rows[0];
        if (!grant) throw deny();
        const current = (
          await tx.query('SELECT * FROM ac_account WHERE phone_key=$1 OR customer_id=$2', [
            key,
            grant.customer_id,
          ])
        ).rows;
        if (current.length > 1 || (current[0]?.generation ?? null) !== grant.expected_generation)
          throw deny();
        const id = grant.expected_account || randomUUID();
        if (grant.expected_account) {
          await tx.query(
            'UPDATE ac_account SET phone_key=$2,customer_id=COALESCE($3,customer_id),generation=$4,approved_customer=$5 WHERE id=$1',
            [id, key, grant.customer_id, randomUUID(), grant.approved_customer]
          );
          await tx.query('DELETE FROM ac_session WHERE account_id=$1', [id]);
        } else
          await tx.query(
            'INSERT INTO ac_account(id,phone_key,customer_id,generation,approved_customer) VALUES($1,$2,$3,$4,$5)',
            [id, key, grant.customer_id, randomUUID(), grant.approved_customer]
          );
        await tx.query('DELETE FROM ac_session WHERE expires<=now()');
        const token = randomBytes(32).toString('hex');
        await tx.query("INSERT INTO ac_session VALUES($1,$2,now()+interval '30 days')", [
          vault.key('session', token),
          id,
        ]);
        await tx.query('DELETE FROM ac_grant WHERE digest=$1', [grant.digest]);
        await audit(tx, 'redeem', key, 'Ativação assistida concluída');
        return token;
      });
    },
    async session(token: string | undefined) {
      if (!token || !/^[a-f0-9]{64}$/.test(token)) return;
      return (
        await db.query<{ id: string }>(
          `SELECT account_id AS id FROM ac_session WHERE digest=$1 AND expires>now()`,
          [vault.key('session', token)]
        )
      ).rows[0]?.id;
    },
    async logout(token: string) {
      await db.query('DELETE FROM ac_session WHERE digest=$1', [vault.key('session', token)]);
    },
    async isCurrent(id: string, version: string | undefined) {
      if (!version) return false;
      const result = await db.query('SELECT generation FROM ac_account WHERE id=$1', [id]);
      return version === result.rows[0]?.generation;
    },
    async profile(id: string) {
      const account = (
        await db.query('SELECT phone_key,generation,approved_customer FROM ac_account WHERE id=$1', [id])
      ).rows[0];
      const profile = vault.read<Pick<Candidate, 'name' | 'phone' | 'legacyAddress'>>(
        'profile:' + account.phone_key,
        account.approved_customer
      );
      const addresses = (
        await db.query('SELECT id,payload FROM ac_address WHERE account_id=$1 ORDER BY id', [id])
      ).rows.map((a) => ({
        id: a.id,
        ...vault.read<z.output<typeof addressSchema>>('address:' + id + ':' + a.id, a.payload),
      }));
      return {
        ...profile,
        version: account.generation,
        addresses,
        legacyAddress: addresses.some((a) => a.fromLegacy) ? null : profile.legacyAddress,
      };
    },
    async save(id: string, value: z.output<typeof addressSchema>, addressId: string) {
      await db.transaction(async (tx) => {
        await tx.query('SELECT id FROM ac_account WHERE id=$1 FOR UPDATE', [id]);
        const others = await tx.query('SELECT id,payload FROM ac_address WHERE account_id=$1 AND id<>$2', [
          id,
          addressId,
        ]);
        if (others.rows.length >= 20)
          throw new AccountError(409, 'Você já tem 20 endereços. Edite ou remova um deles.');
        const fields = (a: typeof value) =>
          [a.cep, a.street, a.number, a.complement, a.neighborhood, a.city, a.uf].map((s) =>
            s.trim().toLocaleLowerCase('pt-BR')
          );
        const proposed = fields(value);
        for (const a of others.rows) {
          const saved = vault.read<typeof value>('address:' + id + ':' + a.id, a.payload);
          if ((value.fromLegacy && saved.fromLegacy) || fields(saved).every((s, i) => s === proposed[i]))
            throw new AccountError(409, 'Endereço já salvo. Volte à lista para editar.');
        }
        const result = await tx.query(
          `INSERT INTO ac_address(id,account_id,payload) VALUES($1,$2,$3)
        ON CONFLICT(id) DO UPDATE SET payload=excluded.payload WHERE ac_address.account_id=excluded.account_id RETURNING id`,
          [addressId, id, vault.seal('address:' + id + ':' + addressId, value)]
        );
        if (!result.rows.length) throw new AccountError(404, 'Endereço não encontrado.');
      });
    },
    async remove(id: string, addressId: string) {
      await db.query('DELETE FROM ac_address WHERE account_id=$1 AND id=$2', [id, addressId]);
    },
  };
}
