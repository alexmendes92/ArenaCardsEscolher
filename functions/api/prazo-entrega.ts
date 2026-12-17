import { readDeliveryOptions } from '../../src/escolher/delivery';

const quoteUrl = 'https://arenacards.com.br/api/prazo-entrega';
const headers = { 'Cache-Control': 'no-store' };
const MAX_BODY_BYTES = 512;
const MAX_QUANTITY = 100000;

export async function onRequestPost({ request }: { request: Request }) {
  let body: { toCep?: unknown; quantity?: unknown };
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
      return Response.json({ error: 'Requisição inválida.' }, { status: 400, headers });
    }
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: 'Requisição inválida.' }, { status: 400, headers });
  }
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    typeof body.toCep !== 'string' ||
    !/^\d{8}$/.test(body.toCep) ||
    typeof body.quantity !== 'number' ||
    !Number.isSafeInteger(body.quantity) ||
    body.quantity < 1 ||
    body.quantity > MAX_QUANTITY
  ) {
    return Response.json({ error: 'CEP ou quantidade inválidos.' }, { status: 400, headers });
  }
  const { toCep, quantity } = body;
  const forwardHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) forwardHeaders['X-Forwarded-For'] = clientIp;

  try {
    const upstream = await fetch(quoteUrl, {
      method: 'POST',
      headers: forwardHeaders,
      body: JSON.stringify({ toCep, quantity }),
      redirect: 'error',
      signal: AbortSignal.timeout(6500),
    });
    if (upstream.ok) {
      const options = readDeliveryOptions(await upstream.json(), toCep);
      if (options.length) return Response.json({ success: true, cep: toCep, options }, { headers });
    }
  } catch {
    // Sem prazo confirmado: a cotação do cliente ainda pode seguir.
  }
  return Response.json({ error: 'Prazo indisponível no momento.' }, { status: 503, headers });
}
