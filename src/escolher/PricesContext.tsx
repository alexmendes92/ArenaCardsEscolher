import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { PublicPricesPayload } from '../../server/db/types';
import {
  formatPriceBrl,
  isValidPublicPricesPayload,
  resolveItemPrice,
  summarizeSelectionPricing,
  type ResolvedItemPrice,
  type SelectionPriceSummary,
} from './pricing';
import type { SelectionEntry } from './selection';

export interface PricesContextValue {
  enabled: boolean;
  payload: PublicPricesPayload | null;
  priceFor: (itemId: string) => ResolvedItemPrice | null;
  summarize: (entries: SelectionEntry[]) => SelectionPriceSummary;
}

const DISABLED_PRICES: PricesContextValue = {
  enabled: false,
  payload: null,
  priceFor: () => null,
  summarize: () => ({
    pricedSubtotalCents: 0,
    pricedUnits: 0,
    quoteOnlyUnits: 0,
    quoteOnlyItems: 0,
    hasAnyPriced: false,
  }),
};

const PricesContext = createContext<PricesContextValue>(DISABLED_PRICES);

const LIVE_PRICES_TIMEOUT_MS = 3500;

function shouldRevalidateLivePrices(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('precos') === 'live') return true;
  const host = window.location.hostname.toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return false;
  return true;
}

/**
 * Carrega a tabela pública de preços no canal direto (offline-first com snapshot + revalidação em /api/precos).
 * Em `?canal=ml` (`onlyCopy === true`), nunca dispara fetch e mantém `enabled = false` de forma incondicional.
 */
export function PricesProvider({ onlyCopy, children }: { onlyCopy: boolean; children: ReactNode }) {
  const [payload, setPayload] = useState<PublicPricesPayload | null>(null);

  useEffect(() => {
    if (onlyCopy) return;
    let cancelled = false;
    const snapshotController = new AbortController();
    const snapshotTimeout = window.setTimeout(() => snapshotController.abort(), LIVE_PRICES_TIMEOUT_MS);
    let liveController: AbortController | null = null;
    let liveTimeoutId: number | undefined;

    async function fetchLivePrices() {
      liveController = new AbortController();
      const currentLive = liveController;
      liveTimeoutId = window.setTimeout(() => currentLive.abort(), LIVE_PRICES_TIMEOUT_MS);
      try {
        const res = await fetch('/api/precos', { signal: currentLive.signal });
        if (res.ok) {
          const data: unknown = await res.json();
          if (!cancelled && isValidPublicPricesPayload(data)) {
            setPayload(data);
          }
        }
      } catch {
        // Offline, timeout ou servidor indisponível: preserva o snapshot já carregado.
      } finally {
        window.clearTimeout(liveTimeoutId);
      }
    }

    async function loadOfflineFirst() {
      // 1. Snapshot estático primeiro (offline-first, instantâneo e sem 404 em preview/Pages).
      let loadedSnapshot = false;
      try {
        const snap = await fetch('/precos.snapshot.json', { cache: 'no-store', signal: snapshotController.signal });
        if (snap.ok) {
          const data: unknown = await snap.json();
          if (!cancelled && isValidPublicPricesPayload(data)) {
            setPayload(data);
            loadedSnapshot = true;
          }
        }
      } catch {
        // Snapshot indisponível: tenta API viva se aplicável.
      }

      window.clearTimeout(snapshotTimeout);
      if (cancelled) return;
      // 2. Em produção com backend /api/precos (ou quando snapshot falhou), revalida com timeout curto.
      if (!window.location.hostname.toLowerCase().endsWith('.pages.dev') && (shouldRevalidateLivePrices() || !loadedSnapshot)) {
        await fetchLivePrices();
      }
    }

    void loadOfflineFirst();
    return () => {
      cancelled = true;
      window.clearTimeout(snapshotTimeout);
      snapshotController.abort();
      window.clearTimeout(liveTimeoutId);
      liveController?.abort();
    };
  }, [onlyCopy]);

  const value = useMemo<PricesContextValue>(() => {
    if (onlyCopy || !payload || !payload.showPublicPrices) {
      return DISABLED_PRICES;
    }
    return {
      enabled: true,
      payload,
      priceFor: (itemId: string) => resolveItemPrice(payload, itemId),
      summarize: (entries: SelectionEntry[]) => summarizeSelectionPricing(payload, entries),
    };
  }, [onlyCopy, payload]);

  return <PricesContext.Provider value={value}>{children}</PricesContext.Provider>;
}

export function usePrices(): PricesContextValue {
  return useContext(PricesContext);
}

export function MiniSummary({ contents, entries }: { contents: string; entries: SelectionEntry[] }) {
  const prices = usePrices();
  const summary = prices.summarize(entries);
  return (
    <aside className="mini-summary" aria-label="Resumo da lista">
      <strong>{contents}</strong>
      {prices.enabled && entries.length > 0 && (
        <span>Subtotal estimado: <b>{summary.hasAnyPriced ? formatPriceBrl(summary.pricedSubtotalCents) : 'Sob consulta'}</b>
          {summary.hasAnyPriced && summary.quoteOnlyItems > 0 && ' + ' + summary.quoteOnlyItems + ' sob consulta'}
        </span>
      )}
    </aside>
  );
}

export function ItemPriceTag({
  itemId,
  quantity = 1,
  variant = 'inline',
}: {
  itemId: string;
  quantity?: number;
  variant?: 'inline' | 'tile' | 'album' | 'pill';
}) {
  const { enabled, priceFor } = usePrices();
  if (!enabled) return null;
  const resolved = priceFor(itemId);
  if (!resolved) return null;

  if (resolved.status === 'quote_only') {
    return (
      <span className={'item-price is-quote is-' + variant}>
        Sob consulta
      </span>
    );
  }

  const totalCents = resolved.priceCents * Math.max(1, quantity);
  const compareCents =
    resolved.compareAtCents !== null ? resolved.compareAtCents * Math.max(1, quantity) : null;

  return (
    <span className={'item-price is-' + variant}>
      {quantity === 1 && compareCents !== null && variant !== 'tile' && variant !== 'pill' && (
        <s className="item-price-old">{formatPriceBrl(compareCents)}</s>
      )}
      <span className="item-price-now">{quantity > 1 && quantity + ' × ' + formatPriceBrl(resolved.priceCents) + ' = '}{formatPriceBrl(totalCents)}</span>
    </span>
  );
}
