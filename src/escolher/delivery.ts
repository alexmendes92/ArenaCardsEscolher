import { isPickup, PICKUP_ID, PICKUP_LABEL, PICKUP_NAME, PICKUP_SERVICE } from './pickup';
export type Address = {
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  uf: string;
};

export type DeliveryOption = { id: string; name: string; service: string; deliveryDays: number };
export type DeliveryDraft = {
  name: string;
  phone: string;
  address: Address;
  useAddress: boolean;
  addressIntent?: 'editing' | 'omit';
  rejectedCep: string;
  quote: { cep: string; quantity: number; options: DeliveryOption[] } | null;
  serviceId: string;
};

export const emptyAddress: Address = {
  cep: '', street: '', number: '', complement: '', neighborhood: '', city: '', uf: '',
};

export const emptyDelivery: DeliveryDraft = {
  name: '', phone: '', address: emptyAddress, useAddress: false, rejectedCep: '', quote: null, serviceId: '',
};

export const digits = (value: string) => value.replace(/\D/g, '');

export function formatCep(value: string) {
  const cep = digits(value).slice(0, 8);
  return cep.length > 5 ? cep.slice(0, 5) + '-' + cep.slice(5) : cep;
}

function phoneDigits(value: string) {
  const phone = digits(value);
  return (phone.length > 11 && phone.startsWith('55') ? phone.slice(2) : phone).slice(0, 11);
}

export function formatPhone(value: string) {
  const phone = phoneDigits(value);
  if (phone.length <= 2) return phone;
  const split = phone.length === 11 ? 7 : 6;
  return '(' + phone.slice(0, 2) + ') ' + phone.slice(2, split) +
    (phone.length > split ? '-' + phone.slice(split) : '');
}

export function validPhone(value: string) {
  return /^[1-9]\d(?:[2-5]\d{7}|9\d{8})$/.test(phoneDigits(value));
}

export function formatDays(days: number) {
  return days + (days === 1 ? ' dia útil' : ' dias úteis');
}

export function quoteFor(draft: DeliveryDraft, quantity: number) {
  return draft.quote?.cep === digits(draft.address.cep) &&
    draft.quote.quantity === Math.max(1, quantity) ? draft.quote : null;
}

export function readDeliveryOptions(value: unknown, cep: string): DeliveryOption[] {
  if (!value || typeof value !== 'object') return [];
  const data = value as { success?: boolean; cep?: string; fallback?: boolean; options?: unknown[] };
  if (data.success !== true || data.cep !== cep || data.fallback || !Array.isArray(data.options)) return [];
  const options = new Map<string, DeliveryOption>();
  for (const value of data.options) {
    if (!value || typeof value !== 'object') continue;
    const { id, name, service, deliveryDays } = value as Partial<DeliveryOption>;
    if (typeof id !== 'string' || typeof name !== 'string' || typeof service !== 'string' ||
      typeof deliveryDays !== 'number' || !Number.isInteger(deliveryDays) || !id.trim() || !name.trim() || !service.trim() || options.has(id)) continue;
    if (id === PICKUP_ID || service === PICKUP_SERVICE) {
      if (isPickup({ id, service, deliveryDays })) options.set(id, { id, name: PICKUP_NAME, service, deliveryDays });
      continue;
    }
    if (deliveryDays < 1 || deliveryDays > 180) continue;
    options.set(id, { id, name, service, deliveryDays });
  }
  return [...options.values()].sort((a, b) => a.deliveryDays - b.deliveryDays);
}

export function isCompleteAddress(address: Address): boolean {
  return Boolean(
    address.street.trim() &&
    address.number.trim() &&
    address.city.trim() &&
    address.uf.trim(),
  );
}

function formatConfirmedAddress(address: Address, useAddress: boolean): string {
  if (!isCompleteAddress(address) && !useAddress) return '';
  const street = address.street.trim();
  const number = address.number.trim();
  const city = address.city.trim();
  const uf = address.uf.trim();
  if (!street || !number || !city || !uf) return '';
  return [
    street + ', ' + number,
    address.complement.trim(),
    address.neighborhood.trim(),
    city + '/' + uf,
  ].filter(Boolean).join(' · ');
}

/** Gera uma chave ASCII determinística (12..40 chars) para idempotência do conteúdo atual. */
export function buildIdempotencyKey(signature: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < signature.length; i++) {
    const code = signature.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + ((i + 1) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(36).padStart(7, '0');
  const part2 = (h2 >>> 0).toString(36).padStart(7, '0');
  const len = signature.length.toString(36);
  return 'req_' + part1 + '_' + part2 + '_' + len;
}

export function buildDeliveryPayload(delivery: DeliveryDraft, count: number) {
  const { address, useAddress, rejectedCep, serviceId } = delivery;
  const cepDigits = digits(address.cep);
  const cepValid = cepDigits.length === 8 && cepDigits !== rejectedCep;
  const option = quoteFor(delivery, count)?.options.find((item) => item.id === serviceId);
  if (isPickup(option)) {
    return { payload: { serviceId: PICKUP_ID, serviceName: PICKUP_LABEL }, summary: PICKUP_LABEL };
  }
  const addressText = delivery.addressIntent ? '' : formatConfirmedAddress(address, useAddress);

  const payload: {
    cep?: string;
    addressText?: string;
    serviceId?: string;
    serviceName?: string;
    deliveryDays?: number;
  } = {};
  if (cepValid) payload.cep = cepDigits;
  if (addressText) payload.addressText = addressText;
  if (option) {
    payload.serviceId = option.id;
    payload.serviceName = option.name;
    payload.deliveryDays = option.deliveryDays;
  }

  const summary = [
    cepValid && 'CEP ' + address.cep,
    addressText,
    option && option.name + ' (' + formatDays(option.deliveryDays) + ')',
  ].filter(Boolean).join(' · ');

  return {
    payload: Object.keys(payload).length > 0 ? payload : undefined,
    summary,
  };
}

export const MAX_DIRECT_MESSAGE_LENGTH = 8000;
export const MAX_DIRECT_ORDER_ITEMS = 600;
// Mesmo limite em bytes da API do painel; contar caracteres não basta com nomes acentuados.
export function fitsDirectBody(body: string) {
  return new TextEncoder().encode(body).byteLength <= 64 * 1024;
}

export const DIRECT_REQUEST_TIMEOUT_MS = 15_000;

export type DirectOrderItemPayload = {
  id: string;
  code: string;
  nome: string;
  quantidade: number;
  edition: string;
  rarity?: string;
};

export function buildDirectOrderPayload(params: {
  delivery: DeliveryDraft;
  entries: Array<{
    sticker: {
      id: string;
      code: string;
      name: string;
      edition: string;
      type?: string;
      rarity?: string;
    };
    quantity: number;
  }>;
  primaryEdition: string;
  message: string;
  count: number;
  hasLocalAttachments: boolean;
  attachmentNames: string[];
  idempotencyKey: string;
  rarityLabel: (rarity: string) => string;
}) {
  const { payload: deliveryPayload } = buildDeliveryPayload(params.delivery, params.count);
  if (params.entries.length > MAX_DIRECT_ORDER_ITEMS || params.message.length > MAX_DIRECT_MESSAGE_LENGTH) {
    throw new RangeError('Lista maior que o limite do envio automático.');
  }
  const items: DirectOrderItemPayload[] = params.entries.map(({ sticker, quantity }) => ({
    id: sticker.id,
    code: sticker.code,
    nome:
      sticker.type === 'legend' && sticker.rarity
        ? sticker.name + ' · ' + params.rarityLabel(sticker.rarity)
        : sticker.name,
    quantidade: quantity,
    edition: sticker.edition,
    ...(sticker.rarity ? { rarity: sticker.rarity } : {}),
  }));
  return {
    customerName: params.delivery.name.trim(),
    phone: params.delivery.phone.trim(),
    message: params.message,
    anoCopa: params.primaryEdition,
    items,
    ...(deliveryPayload ? { delivery: deliveryPayload } : {}),
    hasLocalAttachments: params.hasLocalAttachments,
    attachmentNames: params.attachmentNames,
    idempotencyKey: params.idempotencyKey,
  };
}

export function formatDirectRequest(
  request: string,
  draft: DeliveryDraft,
  quantity: number,
  priceFooter = '',
) {
  if (!request) return request;
  const { address, useAddress, name, phone, serviceId } = draft;
  const option = quoteFor(draft, quantity)?.options.find((item) => item.id === serviceId);
  const cep = digits(address.cep);
  const zip = cep.length === 8 && cep !== draft.rejectedCep ? 'CEP: ' + address.cep : '';
  const addressSummary = draft.addressIntent ? '' : formatConfirmedAddress(address, useAddress);
  const delivery = isPickup(option) ? PICKUP_LABEL : [
    zip,
    addressSummary,
    option && 'Opção de envio: ' + option.name + ' (' + formatDays(option.deliveryDays) + ' após a postagem, a confirmar)',
  ].filter(Boolean).join('\n');
  const contact = name.trim().length > 1 && validPhone(phone) ? name.trim() + '\nTelefone: ' + phone : '';
  return [
    request,
    priceFooter.trim(),
    delivery && 'Entrega:\n' + delivery,
    contact && 'Contato:\n' + contact,
  ].filter(Boolean).join('\n\n');
}
