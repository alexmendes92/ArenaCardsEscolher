import { validPhone } from '../../src/escolher/delivery';

const requestUrl = 'https://arenacards.com.br/api/solicitar-contato';
const headers = { 'Cache-Control': 'no-store' };
const MAX_BODY_BYTES = 64 * 1024;

type DirectRequestBody = {
  customerName?: unknown;
  phone?: unknown;
  message?: unknown;
  anoCopa?: unknown;
  items?: unknown;
  delivery?: unknown;
  hasLocalAttachments?: unknown;
  attachmentNames?: unknown;
  idempotencyKey?: unknown;
};

export async function onRequestPost({ request }: { request: Request }) {
  let body: DirectRequestBody;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
      return Response.json(
        { success: false, error: 'O pedido excedeu o tamanho máximo permitido.' },
        { status: 413, headers },
      );
    }
    body = JSON.parse(text) as DirectRequestBody;
  } catch {
    return Response.json({ success: false, error: 'Requisição inválida.' }, { status: 400, headers });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ success: false, error: 'Requisição inválida.' }, { status: 400, headers });
  }

  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
  if (customerName.length < 2 || customerName.length > 100) {
    return Response.json({ success: false, error: 'Informe seu nome completo.' }, { status: 400, headers });
  }

  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  if (!validPhone(phone)) {
    return Response.json(
      { success: false, error: 'Informe um telefone válido com DDD.' },
      { status: 400, headers },
    );
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (message.length < 1 || message.length > 8000) {
    return Response.json(
      { success: false, error: 'A mensagem do pedido está vazia ou excede o limite.' },
      { status: 400, headers },
    );
  }

  const payload: Record<string, unknown> = { customerName, phone, message };
  if (body.anoCopa === '2026' || body.anoCopa === '2022' || body.anoCopa === '2018') {
    payload.anoCopa = body.anoCopa;
  }
  if (Array.isArray(body.items)) payload.items = body.items;
  if (body.delivery && typeof body.delivery === 'object' && !Array.isArray(body.delivery)) {
    payload.delivery = body.delivery;
  }
  if (typeof body.hasLocalAttachments === 'boolean') {
    payload.hasLocalAttachments = body.hasLocalAttachments;
  }
  if (Array.isArray(body.attachmentNames)) {
    payload.attachmentNames = body.attachmentNames
      .filter((name): name is string => typeof name === 'string')
      .map((name) => name.trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 8)
      .map((_, index) => `Anexo local ${index + 1}`);
  }
  if (typeof body.idempotencyKey === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(body.idempotencyKey)) {
    payload.idempotencyKey = body.idempotencyKey;
  }

  const forwardHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
  // O IP é determinado na origem pelo proxy confiável, nunca por X-Forwarded-For do cliente.

  try {
    const upstream = await fetch(requestUrl, {
      method: 'POST',
      headers: forwardHeaders,
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });

    let data: { success?: boolean; id?: unknown; protocol?: unknown; deduplicated?: unknown; error?: unknown } | null = null;
    try {
      data = await upstream.json();
    } catch {
      data = null;
    }

    if (upstream.ok && data?.success === true && typeof data.id === 'string' && typeof data.protocol === 'string') {
      return Response.json(
        {
          success: true,
          id: data.id,
          protocol: data.protocol,
          ...(data.deduplicated === true ? { deduplicated: true } : {}),
        },
        { status: upstream.status === 200 ? 200 : 201, headers },
      );
    }

    if (upstream.status === 400 || upstream.status === 413 || upstream.status === 429) {
      const fallbackError = upstream.status === 429
        ? 'Muitas tentativas em poucos minutos. Aguarde um instante ou envie pelo WhatsApp.'
        : 'Confira seus dados e tente novamente.';
      return Response.json(
        {
          success: false,
          error: typeof data?.error === 'string' && data.error.trim() ? data.error.trim() : fallbackError,
        },
        { status: upstream.status, headers },
      );
    }
  } catch {
    // Falha de rede ou timeout: retorna erro explícito (fail-visible) para o cliente usar fallback.
  }

  return Response.json(
    {
      success: false,
      error: 'Não foi possível registrar seu pedido agora. Tente novamente ou envie pelo WhatsApp.',
    },
    { status: 503, headers },
  );
}
