import type { PublicPricesPayload } from '../../server/db/types';
import type { SelectionEntry } from './selection';

export type ResolvedItemPrice =
  | { status: 'priced'; priceCents: number; compareAtCents: number | null }
  | { status: 'quote_only' };

export interface SelectionPriceSummary {
  pricedSubtotalCents: number;
  pricedUnits: number;
  quoteOnlyUnits: number;
  quoteOnlyItems: number;
  hasAnyPriced: boolean;
}

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPriceBrl(cents: number): string {
  return brlFormatter.format(cents / 100);
}

export function isValidPublicPricesPayload(data: unknown): data is PublicPricesPayload {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const candidate = data as Partial<PublicPricesPayload>;
  return (
    typeof candidate.version === 'number' &&
    Number.isFinite(candidate.version) &&
    typeof candidate.generatedAt === 'string' &&
    typeof candidate.showPublicPrices === 'boolean' &&
    Boolean(candidate.rules) &&
    typeof candidate.rules === 'object' &&
    !Array.isArray(candidate.rules) &&
    Boolean(candidate.items) &&
    typeof candidate.items === 'object' &&
    !Array.isArray(candidate.items)
  );
}

export function resolveItemPrice(
  payload: PublicPricesPayload | null,
  itemId: string,
): ResolvedItemPrice | null {
  if (!payload || !payload.showPublicPrices) return null;
  if (!Object.prototype.hasOwnProperty.call(payload.items, itemId)) return null;
  const entry = payload.items[itemId];
  if (!entry) return null;

  if (typeof entry === 'string') {
    if (!Object.prototype.hasOwnProperty.call(payload.rules, entry)) return null;
    const rule = payload.rules[entry];
    if (!rule || typeof rule[0] !== 'number' || !Number.isFinite(rule[0]) || rule[0] <= 0) return null;
    const compareAtCents =
      typeof rule[1] === 'number' && Number.isFinite(rule[1]) && rule[1] > rule[0] ? rule[1] : null;
    return {
      status: 'priced',
      priceCents: rule[0],
      compareAtCents,
    };
  }

  if (entry.s === 'quote') {
    return { status: 'quote_only' };
  }

  const rule = Object.prototype.hasOwnProperty.call(payload.rules, entry.r) ? payload.rules[entry.r] : undefined;
  const priceCents = typeof entry.p === 'number' ? entry.p : rule?.[0];
  if (typeof priceCents !== 'number' || !Number.isFinite(priceCents) || priceCents <= 0) return null;

  const rawCompare =
    entry.c !== undefined
      ? entry.c
      : typeof rule?.[1] === 'number'
        ? rule[1]
        : null;
  const compareAtCents =
    typeof rawCompare === 'number' && Number.isFinite(rawCompare) && rawCompare > priceCents
      ? rawCompare
      : null;

  return {
    status: 'priced',
    priceCents,
    compareAtCents,
  };
}

export function summarizeSelectionPricing(
  payload: PublicPricesPayload | null,
  entries: readonly SelectionEntry[],
): SelectionPriceSummary {
  let pricedSubtotalCents = 0;
  let pricedUnits = 0;
  let quoteOnlyUnits = 0;
  let quoteOnlyItems = 0;

  if (!payload || !payload.showPublicPrices) {
    return {
      pricedSubtotalCents: 0,
      pricedUnits: 0,
      quoteOnlyUnits: 0,
      quoteOnlyItems: 0,
      hasAnyPriced: false,
    };
  }

  for (const { sticker, quantity } of entries) {
    if (quantity <= 0) continue;
    const resolved = resolveItemPrice(payload, sticker.id);
    // Um catálogo de preços parcial não torna o restante da lista gratuito.
    if (!resolved || resolved.status === 'quote_only') {
      quoteOnlyItems += 1;
      quoteOnlyUnits += quantity;
    } else {
      pricedSubtotalCents += resolved.priceCents * quantity;
      pricedUnits += quantity;
    }
  }

  return {
    pricedSubtotalCents,
    pricedUnits,
    quoteOnlyUnits,
    quoteOnlyItems,
    hasAnyPriced: pricedUnits > 0,
  };
}

export function formatDirectPriceFooter(summary: SelectionPriceSummary, pickup = false): string {
  const note = pickup ? 'retirada a combinar, a confirmar no atendimento' : 'frete a calcular, a confirmar no atendimento';
  if (!summary.hasAnyPriced && summary.quoteOnlyItems === 0) return '';
  if (!summary.hasAnyPriced) {
    return `Valores sob consulta (${note}).`;
  }
  const formatted = formatPriceBrl(summary.pricedSubtotalCents);
  if (summary.quoteOnlyItems > 0) {
    const label = summary.quoteOnlyItems === 1 ? '1 item sob consulta' : `${summary.quoteOnlyItems} itens sob consulta`;
    return `Subtotal estimado: ${formatted} + ${label} (${note}).`;
  }
  return `Subtotal estimado: ${formatted} (${note}).`;
}
