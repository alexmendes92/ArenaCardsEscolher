import { z } from 'zod';

const id = z.string().trim().min(1);
const nullable = z.string().nullable();
const contract = z.strictObject({
  version: z.literal(1),
  customers: z.array(z.strictObject({
    id: id.refine(value => !value.startsWith('contato:')),
    name: z.string(), phone: nullable, address: nullable, city: nullable,
    state: nullable, zipCode: nullable, orderCount: z.number().int().nonnegative(),
  })),
  contacts: z.array(z.strictObject({
    id, name: z.string(), phone: nullable, email: nullable, status: z.literal('CLIENTE'),
  })),
});

export function projectOperational(input: unknown) {
  const { customers: rows, contacts: manual } = contract.parse(input);
  const projected = rows.map((r) => ({
    id: r.id,
    nome: r.name,
    telefone_whatsapp: r.phone || '',
    tipo_telefone: 'desconhecido',
    whatsapp_valido: 'NAO_VERIFICADO',
    opt_out: 'DESCONHECIDO',
    endereco: r.address || '',
    cidade: r.city || '',
    bairro: '',
    uf: r.state || '',
    cep: r.zipCode || '',
    origem_canal: 'operacional',
    fontes: 'Customer',
    total_pedidos: r.orderCount,
  }));
  const contacts = manual.map((r) => ({
    id: 'contato:' + r.id,
    nome: r.name,
    email: r.email || '',
    telefone_whatsapp: r.phone || '',
    tipo_telefone: 'desconhecido',
    whatsapp_valido: 'NAO_VERIFICADO',
    opt_out: 'DESCONHECIDO',
    endereco: '',
    cidade: '',
    bairro: '',
    uf: '',
    cep: '',
    origem_canal: 'manual',
    fontes: 'Contact',
    total_pedidos: 0,
  }));
  const records = [...projected, ...contacts];
  if (new Set(records.map(row => row.id)).size !== records.length) throw new Error("ID duplicado.");
  return records.sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
