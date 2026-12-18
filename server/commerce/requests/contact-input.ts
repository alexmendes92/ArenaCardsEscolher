import { PICKUP_ID, PICKUP_LABEL } from '../../../src/escolher/pickup';

const MAX_ITEMS = 600;

const MAX_ATTACHMENTS = 8;

const MAX_ATTACHMENT_NAME_LENGTH = 120;

export const VALID_COPA_YEARS = new Set(["2026", "2022", "2018"]);

export interface SanitizedRequestItem {
  code: string;
  nome: string;
  quantidade: number;
  edition: string;
  precoVenda: 0;
  disponivel: true;
}

export interface SanitizedDelivery {
  cep?: string;
  addressText?: string;
  serviceId?: string;
  serviceName?: string;
  deliveryDays?: number;
}

export function sanitizeSingleLine(raw: string): string {
  const collapsed = raw.replace(/[\r\n\t]+/g, " ");
  let clean = "";
  for (let i = 0; i < collapsed.length; i += 1) {
    const code = collapsed.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      clean += collapsed[i];
    }
  }
  return clean.trim();
}

export function sanitizeItems(rawItems: unknown, fallbackEdition: string): SanitizedRequestItem[] | null {
  if (rawItems === undefined || rawItems === null) return [];
  if (!Array.isArray(rawItems)) return null;
  if (rawItems.length > MAX_ITEMS) return null;

  const result: SanitizedRequestItem[] = [];
  for (const entry of rawItems) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;
    const rawCode = typeof obj.code === "string" ? obj.code : "";
    const code = sanitizeSingleLine(rawCode).slice(0, 40);
    if (!code) continue;

    const rawNome =
      typeof obj.nome === "string" ? obj.nome : typeof obj.name === "string" ? obj.name : "";
    const nome = sanitizeSingleLine(rawNome).slice(0, 120);

    const qtySource = obj.quantidade ?? obj.quantity ?? 1;
    const parsedQty = Number(qtySource);
    const quantidade = Number.isFinite(parsedQty)
      ? Math.min(99, Math.max(1, Math.trunc(parsedQty)))
      : 1;

    const rawEdition = typeof obj.edition === "string" ? obj.edition.trim() : "";
    const edition = VALID_COPA_YEARS.has(rawEdition) ? rawEdition : fallbackEdition;

    result.push({
      code,
      nome,
      quantidade,
      edition,
      precoVenda: 0,
      disponivel: true,
    });
  }

  return result;
}

export function sanitizeDelivery(
  rawDelivery: unknown
): { ok: true; value?: SanitizedDelivery } | { ok: false } {
  if (rawDelivery === undefined || rawDelivery === null) {
    return { ok: true, value: undefined };
  }
  if (typeof rawDelivery !== "object" || Array.isArray(rawDelivery)) {
    return { ok: false };
  }

  const obj = rawDelivery as Record<string, unknown>;
  const cepDigits = typeof obj.cep === "string" ? obj.cep.replace(/\D/g, "").slice(0, 8) : "";
  const cep = cepDigits.length === 8 ? cepDigits : undefined;

  const addressText =
    typeof obj.addressText === "string"
      ? sanitizeSingleLine(obj.addressText).slice(0, 300) || undefined
      : undefined;

  const serviceId =
    typeof obj.serviceId === "string"
      ? sanitizeSingleLine(obj.serviceId).slice(0, 64) || undefined
      : undefined;

  const serviceName =
    typeof obj.serviceName === "string"
      ? sanitizeSingleLine(obj.serviceName).slice(0, 120) || undefined
      : undefined;

  if (serviceId === PICKUP_ID) {
    if (obj.deliveryDays !== undefined && obj.deliveryDays !== 0) return { ok: false };
    return { ok: true, value: { serviceId: PICKUP_ID, serviceName: PICKUP_LABEL } };
  }
  const deliveryDays =
    typeof obj.deliveryDays === "number" &&
    Number.isInteger(obj.deliveryDays) &&
    obj.deliveryDays >= 1 &&
    obj.deliveryDays <= 180
      ? obj.deliveryDays
      : undefined;

  if (obj.deliveryDays !== undefined && deliveryDays === undefined) return { ok: false };
  if (
    cep === undefined &&
    addressText === undefined &&
    serviceId === undefined &&
    serviceName === undefined &&
    deliveryDays === undefined
  ) {
    return { ok: true, value: undefined };
  }

  return {
    ok: true,
    value: {
      cep,
      addressText,
      serviceId,
      serviceName,
      deliveryDays,
    },
  };
}

export function sanitizeAttachmentNames(rawNames: unknown): string[] | null {
  if (rawNames === undefined || rawNames === null) return [];
  if (!Array.isArray(rawNames)) return null;

  const result: string[] = [];
  for (const entry of rawNames) {
    if (result.length >= MAX_ATTACHMENTS) break;
    if (typeof entry !== "string") continue;
    const clean = sanitizeSingleLine(entry).slice(0, MAX_ATTACHMENT_NAME_LENGTH);
    if (clean) result.push(`Anexo local ${result.length + 1}`);
  }
  return result;
}
