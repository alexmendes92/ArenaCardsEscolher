import { isIP } from 'node:net';
import { z } from 'zod';

export type Mode = 'local' | 'panel';
export type Modes = { contact: Mode; shipping: Mode };

// Não cair silenciosamente em uma fila sem operador se houver erro na configuração.
export function modes(contact?: string, shipping?: string, production = false): Modes {
  const mode = z.enum(['local', 'panel']);
  const read = production ? mode : mode.default('local');
  return { contact: read.parse(contact), shipping: read.parse(shipping) };
}

const receipt = z.object({
  success: z.literal(true),
  id: z.string().trim().min(1),
  protocol: z.string().trim().min(1),
  deduplicated: z.boolean().optional(),
});
const shipping = z.object({
  success: z.literal(true), cep: z.string(), fallback: z.boolean().optional(),
  options: z.array(z.object({
    id: z.string(), name: z.string(), service: z.string(), price: z.number().nonnegative(),
    formattedPrice: z.string(), deliveryDays: z.number().nonnegative(), description: z.string(),
  })).min(1),
});

// Destinos fixos e privados. Não repassar cookies, autenticação ou cadeias de IP do cliente.
async function send(route: 'request' | 'frete', body: string, ip?: string | null) {
  const headers = new Headers({ 'Content-Type': 'application/json', Accept: 'application/json' });
  if (ip && isIP(ip)) headers.set('X-Real-IP', ip);
  return fetch('http://127.0.0.1:3008/api/direct-sales/' + route, {
    method: 'POST', headers, body, redirect: 'error',
    signal: AbortSignal.timeout(route === 'request' ? 12000 : 6500),
  });
}

export async function panelContact(raw: string, ip: string | null) {
  const unavailable = () => Response.json({
    success: false, error: 'Não foi possível confirmar o recebimento. Confira antes de reenviar.',
  }, { status: 503 });
  try {
    const response = await send('request', raw, ip);
    const { status } = response;
    if (status !== 200 && status !== 201) {
      await response.body?.cancel();
      if (status === 429) {
        const wait = response.headers.get('retry-after') || '';
        return Response.json({ success: false, error: 'Muitas solicitações. Aguarde para tentar novamente.' },
          { status, headers: /^\d{1,6}$/.test(wait) ? { 'Retry-After': wait } : {} });
      }
      if (status === 400 || status === 413)
        return Response.json({ success: false, error: 'Confira os dados do pedido.' }, { status });
      return unavailable();
    }
    const parsed = receipt.safeParse(await response.json());
    return parsed.success ? Response.json(parsed.data, { status }) : unavailable();
  } catch {
    // Pode ter ocorrido commit no painel. Não repetir e não gravar outra solicitação.
    return unavailable();
  }
}

export async function panelQuote(toCep: string, quantity: number) {
  try {
    const response = await send('frete', JSON.stringify({ toCep, quantity }));
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error('Cotação indisponível');
    }
    const data = shipping.parse(await response.json());
    if (data.cep !== toCep) throw new Error('CEP divergente');
    return Response.json(data);
  } catch {
    return Response.json({ success: false, error: 'Não foi possível calcular o frete.' }, { status: 503 });
  }
}
