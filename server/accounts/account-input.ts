import { z } from 'zod';
import { brazilPhone } from './vault';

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
