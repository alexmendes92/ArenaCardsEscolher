import { createHash, randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { isIP } from 'node:net';
import {
  VALID_COPA_YEARS,
  type SanitizedRequestItem,
  type SanitizedDelivery,
  sanitizeSingleLine,
  sanitizeItems,
  sanitizeDelivery,
  sanitizeAttachmentNames,
} from './contact-input';

export const MAX_BODY_BYTES = 64 * 1024;

export const MAX_MESSAGE_LENGTH = 8000;
const MAX_ALERT_PREVIEW_LENGTH = 600;

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutos
const RATE_LIMIT_MAX_REQUESTS = 10;
const IDEMPOTENCY_TTL_MS = 30 * 60 * 1000; // 30 minutos
const MESSAGE_DEDUP_TTL_MS = 5 * 60 * 1000; // 5 minutos
const BR_LOCAL_PHONE_REGEX = /^[1-9]\d(?:[2-5]\d{7}|9\d{8})$/;
const IDEMPOTENCY_KEY_REGEX = /^[A-Za-z0-9_-]{8,80}$/;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function jsonNoStore(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(body, {
    status,
    headers: {
      ...NO_STORE_HEADERS,
      ...extraHeaders,
    },
  });
}

function extractBrLocalPhone(raw: string): string | null {
  if (raw.length > 40 || raw.includes("@")) return null;
  const digits = raw.replace(/\D/g, "");
  const local =
    (digits.length === 12 || digits.length === 13) && digits.startsWith("55")
      ? digits.slice(2)
      : digits;
  return BR_LOCAL_PHONE_REGEX.test(local) ? local : null;
}

function formatBrPhoneDisplay(localPhone: string): string {
  const split = localPhone.length === 11 ? 7 : 6;
  return `(${localPhone.slice(0, 2)}) ${localPhone.slice(2, split)}-${localPhone.slice(split)}`;
}

function buildOperatorAlertText(params: {
  protocol: string;
  customerName: string;
  displayPhone: string;
  normalizedPhone: string;
  anoCopa: string;
  items: SanitizedRequestItem[];
  delivery?: SanitizedDelivery;
  hasLocalAttachments: boolean;
  attachmentNames: string[];
  message: string;
}): string {
  const totalUnits = params.items.reduce((sum, item) => sum + item.quantidade, 0);
  const unitLabel = params.items.some(({ code }) => /^(?:KIT|ALB|COMP)-/i.test(code))
    ? "unidade(s)"
    : "figurinha(s)";
  const editions = [...new Set(params.items.map((item) => item.edition || params.anoCopa))];
  const editionLabel = editions.length > 1
    ? "Copas " + editions.slice(0, -1).join(", ") + " e " + editions.at(-1)
    : "Copa " + (editions[0] || params.anoCopa);
  const itemsLine =
    params.items.length > 0
      ? `Itens: ${totalUnits} ${unitLabel} (${params.items.length} código(s)) · ${editionLabel}`
      : `Itens: lista livre/anexos · Copa ${params.anoCopa}`;

  const attachmentLine =
    params.attachmentNames.length > 0
      ? `Anexos locais (${params.attachmentNames.length}): ${params.attachmentNames.join(", ")}`
      : params.hasLocalAttachments
        ? "Anexos locais: sim (cliente enviará na conversa)"
        : null;

  const deliveryParts = [
    params.delivery?.cep ? `CEP ${params.delivery.cep}` : null,
    params.delivery?.serviceName
      ? params.delivery.deliveryDays !== undefined
        ? `${params.delivery.serviceName} (${params.delivery.deliveryDays} dia(s) úteis)`
        : params.delivery.serviceName
      : null,
    params.delivery?.addressText || null,
  ].filter(Boolean);

  const preview =
    params.message.length > MAX_ALERT_PREVIEW_LENGTH
      ? `${params.message.slice(0, MAX_ALERT_PREVIEW_LENGTH)}…`
      : params.message;

  const lines = [
    `🆕 Novo pedido direto #${params.protocol}`,
    `Cliente: ${params.customerName}`,
    `Telefone: ${params.displayPhone}`,
    `WhatsApp: https://wa.me/${params.normalizedPhone}`,
    itemsLine,
    attachmentLine,
    deliveryParts.length > 0 ? `Entrega: ${deliveryParts.join(" · ")}` : null,
    "",
    "Resumo do pedido:",
    preview,
  ].filter((line): line is string => line !== null);

  return lines.join("\n");
}

export async function contact(req: Request, db: DatabaseSync, destination: string | null = null) {
  try {
    const contentLengthHeader = req.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
        return jsonNoStore(
          { success: false, error: "Pedido excede o limite máximo de 64 KB." },
          413
        );
      }
    }

    let rawText: string;
    try {
      rawText = await req.text();
    } catch {
      return jsonNoStore({ success: false, error: "Não foi possível ler a requisição." }, 400);
    }

    if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
      return jsonNoStore({ success: false, error: "Pedido excede o limite máximo de 64 KB." }, 413);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return jsonNoStore({ success: false, error: "JSON inválido." }, 400);
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonNoStore({ success: false, error: "Corpo da requisição inválido." }, 400);
    }

    const body = parsed as Record<string, unknown>;

    // 1. Validar customerName (2..100 chars)
    if (typeof body.customerName !== "string") {
      return jsonNoStore(
        { success: false, error: "Informe um nome válido (entre 2 e 100 caracteres)." },
        400
      );
    }
    const customerName = sanitizeSingleLine(body.customerName);
    if (customerName.length < 2 || customerName.length > 100) {
      return jsonNoStore(
        { success: false, error: "Informe um nome válido (entre 2 e 100 caracteres)." },
        400
      );
    }

    // 2. Validar phone BR e normalizar
    if (typeof body.phone !== "string") {
      return jsonNoStore(
        { success: false, error: "Informe um telefone brasileiro válido com DDD." },
        400
      );
    }
    const localPhone = extractBrLocalPhone(body.phone);
    if (!localPhone) {
      return jsonNoStore(
        { success: false, error: "Informe um telefone brasileiro válido com DDD." },
        400
      );
    }
    const normalizedPhone = "55" + localPhone;
    const displayPhone = formatBrPhoneDisplay(localPhone);

    // 3. Validar message (1..8000 chars)
    if (typeof body.message !== "string") {
      return jsonNoStore(
        { success: false, error: "A mensagem do pedido deve ter entre 1 e 8000 caracteres." },
        400
      );
    }
    const message = body.message.trim();
    if (message.length < 1 || message.length > MAX_MESSAGE_LENGTH) {
      return jsonNoStore(
        { success: false, error: "A mensagem do pedido deve ter entre 1 e 8000 caracteres." },
        400
      );
    }

    // 4. Validar opcionais: anoCopa, items, delivery, anexos e idempotencyKey
    const rawAnoCopa = typeof body.anoCopa === "string" ? body.anoCopa.trim() : "";
    const anoCopa = VALID_COPA_YEARS.has(rawAnoCopa) ? rawAnoCopa : "2026";

    const items = sanitizeItems(body.items, anoCopa);
    if (items === null) {
      return jsonNoStore(
        { success: false, error: "Lista de itens inválida ou acima de 600 itens." },
        400
      );
    }

    const deliveryResult = sanitizeDelivery(body.delivery);
    if (!deliveryResult.ok) {
      return jsonNoStore({ success: false, error: "Dados de entrega inválidos." }, 400);
    }
    const delivery = deliveryResult.value;

    const attachmentNames = sanitizeAttachmentNames(body.attachmentNames);
    if (attachmentNames === null) {
      return jsonNoStore({ success: false, error: "Lista de anexos inválida." }, 400);
    }
    const hasLocalAttachments = Boolean(body.hasLocalAttachments) || attachmentNames.length > 0;

    let idempotencyKey: string | null = null;
    if (
      body.idempotencyKey !== undefined &&
      body.idempotencyKey !== null &&
      body.idempotencyKey !== ""
    ) {
      if (typeof body.idempotencyKey !== "string") {
        return jsonNoStore({ success: false, error: "Chave de idempotência inválida." }, 400);
      }
      const trimmedKey = body.idempotencyKey.trim();
      if (!IDEMPOTENCY_KEY_REGEX.test(trimmedKey)) {
        return jsonNoStore({ success: false, error: "Chave de idempotência inválida." }, 400);
      }
      idempotencyKey = trimmedKey;
    }

    const now = Date.now();
    // Only the loopback reverse proxy sets X-Real-IP. Do not trust forwarded chains.
    const ip = req.headers.get("x-real-ip") || "local";
    const hash = (key: string) => createHash("sha256").update(key).digest("hex");
    const digest = hash(normalizedPhone + ":" + message);
    const key = idempotencyKey ? hash(idempotencyKey) : null;

    // No await between lock and commit; other processes serialize on the same file.
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare("DELETE FROM limits WHERE expires <= ?").run(now);
      const buckets = [hash("ip:" + ip), hash("phone:" + normalizedPhone)];
      const blocked = db.prepare(
        "SELECT max(expires) AS until FROM limits WHERE bucket IN (?, ?) AND count >= ?"
      ).get(...buckets, RATE_LIMIT_MAX_REQUESTS);
      if (blocked?.until) {
        db.exec("COMMIT");
        return jsonNoStore({success:false, error:"Muitas solicitações em pouco tempo. Aguarde alguns minutos ou envie pelo WhatsApp."},
          429, {"Retry-After": String(Math.ceil((Number(blocked.until) - now) / 1000))});
      }
      const consume = db.prepare("INSERT INTO limits VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET count=count+1");
      for (const bucket of buckets) consume.run(bucket, now + RATE_LIMIT_WINDOW_MS);
      const duplicate = db.prepare(
        "SELECT id, protocol FROM requests WHERE idem=? AND created>? ORDER BY created DESC LIMIT 1"
      ).get(key, now - IDEMPOTENCY_TTL_MS) ?? db.prepare(
        "SELECT id, protocol FROM requests WHERE digest=? AND created>? ORDER BY created DESC LIMIT 1"
      ).get(digest, now - MESSAGE_DEDUP_TTL_MS);
      if (duplicate) {
        db.exec("COMMIT");
        return jsonNoStore({success:true, ...duplicate, deduplicated:true});
      }
      const id = randomUUID();
      const protocol = id.slice(-6).toUpperCase();
      const payload = { customerName, phone: normalizedPhone, message, anoCopa, items,
        delivery, hasLocalAttachments, attachmentNames, idempotencyKey: idempotencyKey ?? id };
      const alert = buildOperatorAlertText({ ...payload, protocol, displayPhone, normalizedPhone });
      db.prepare("INSERT INTO requests(id, protocol, created, idem, digest, payload, alert, state) VALUES(?,?,?,?,?,?,?,?)")
        .run(id, protocol, now, key, digest, JSON.stringify(payload), alert, destination ? 'pending' : 'local');
      if (destination) {
        // A solicitação e o trabalho de atendimento precisam sobreviver juntos.
        db.prepare("INSERT INTO support_jobs(request_id,destination,client_ip,due) VALUES(?,?,?,?)")
          .run(id, destination, destination === 'panel' && isIP(ip) ? ip : null, now);
      }
      db.exec("COMMIT");
      return jsonNoStore({ success: true, id, protocol }, 201);
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } catch {
    console.error("Falha ao registrar solicitação de contato.");
    return jsonNoStore({success:false, error:"Não foi possível registrar seu pedido agora. Tente novamente ou envie pelo WhatsApp."}, 503);
  }
}
