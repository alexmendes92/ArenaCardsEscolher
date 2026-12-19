import type {
  AppSettingsState,
  CatalogItemRecord,
  PriceChangeLogRecord,
  PriceRuleWithStats,
  PricingStatus,
} from '../../server/db/types';

import type { SnapshotStatus } from '../../server/db/snapshot-publisher';

export interface OverviewResponse {
  snapshot: SnapshotStatus;
  settings: AppSettingsState;
  totals: {
    totalItems: number;
    pricedItems: number;
    quoteOnlyItems: number;
    overriddenItems: number;
    withCostItems: number;
    withPromoItems: number;
  };
  rules: PriceRuleWithStats[];
}

export interface ItemsPageResponse {
  items: CatalogItemRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CsvDryRunResponse {
  success: boolean;
  dryRun: true;
  totalRows: number;
  unchangedCount: number;
  changesCount: number;
  changesPreview: Array<{
    line: number;
    id: string;
    name: string;
    ruleCode: string;
    overridePriceCents: number | null;
    pricingStatus: PricingStatus;
    before: { effectivePriceCents: number | null; pricingStatus: PricingStatus };
    afterEffectivePriceCents: number | null;
  }>;
  errors: Array<{ line: number; id?: string; message: string }>;
}

export function formatCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '—';
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function parseInputToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/^R\$\s*/i, '');
  if (!cleaned) return null;
  let normalized = cleaned;
  if (normalized.includes(',') && normalized.includes('.')) {
    if (!/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(normalized)) {
      throw new Error(`Valor inválido: "${raw}"`);
    }
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    throw new Error(`Valor inválido: "${raw}"`);
  }
  return Math.round(Number(normalized) * 100);
}

let unauthorizedHandler: (() => void) | null = null;

export function onAdminUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      credentials: 'same-origin',
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(15000),
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new Error('Tempo limite excedido ao comunicar com o servidor de preços.');
    }
    throw err;
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    if (res.status === 401 && !url.endsWith('/login') && !url.endsWith('/me')) {
      unauthorizedHandler?.();
    }
    throw new Error(data.error || `Erro HTTP ${res.status}`);
  }
  return data;
}

export const adminApi = {
  me: () => requestJson<{ authenticated: boolean; actor: string }>('/api/admin/precos/me'),
  login: (password: string, actor = 'admin') =>
    requestJson<{ success: boolean; actor: string }>('/api/admin/precos/login', {
      method: 'POST',
      body: JSON.stringify({ password, actor }),
    }),
  logout: () => requestJson<{ success: boolean }>('/api/admin/precos/logout', { method: 'POST', body: '{}' }),
  publishSnapshot: () => requestJson<{ snapshot: SnapshotStatus }>('/api/admin/precos/snapshot', {
    method: 'POST', body: '{}',
  }),
  overview: () => requestJson<OverviewResponse>('/api/admin/precos/overview'),
  togglePublicPrices: (showPublicPrices: boolean, reason: string) =>
    requestJson<{ success?: boolean; saved?: boolean; snapshot: SnapshotStatus; settings: AppSettingsState }>('/api/admin/precos/settings', {
      method: 'PATCH',
      body: JSON.stringify({ showPublicPrices, reason }),
    }),
  updateRule: (
    ruleId: number,
    payload: { priceCents: number; compareAtCents: number | null; costCents: number | null; reason: string },
  ) =>
    requestJson<{ success?: boolean; saved?: boolean; snapshot: SnapshotStatus; rule: PriceRuleWithStats }>(`/api/admin/precos/rules/${ruleId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listItems: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return requestJson<ItemsPageResponse>(`/api/admin/precos/items?${qs}`);
  },
  updateItem: (
    id: string,
    payload: {
      ruleId?: number;
      overridePriceCents?: number | null;
      overrideCompareAtCents?: number | null;
      overrideCostCents?: number | null;
      pricingStatus?: PricingStatus;
      reason?: string;
    },
  ) =>
    requestJson<{ success?: boolean; saved?: boolean; snapshot: SnapshotStatus; item: CatalogItemRecord }>(
      `/api/admin/precos/items/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    ),
  history: (limit = 60) =>
    requestJson<{ entries: PriceChangeLogRecord[] }>(`/api/admin/precos/history?limit=${limit}`),
  dryRunCsv: (csv: string) =>
    requestJson<CsvDryRunResponse>('/api/admin/precos/import.csv?dryRun=1', {
      method: 'POST',
      body: JSON.stringify({ csv }),
    }),
  applyCsv: (csv: string, reason: string) =>
    requestJson<{ success?: boolean; saved?: boolean; snapshot: SnapshotStatus; appliedCount: number; unchangedCount: number }>(
      '/api/admin/precos/import.csv',
      {
        method: 'POST',
        body: JSON.stringify({ csv, reason }),
      },
    ),
};
