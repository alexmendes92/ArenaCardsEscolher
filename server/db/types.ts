export type PricingStatus = 'priced' | 'quote_only';

export type CatalogItemKind =
  | 'sticker'
  | 'legend'
  | 'album_empty'
  | 'album_complete'
  | 'kit'
  | 'pack'
  | 'box';

export interface PriceRuleRecord {
  id: number;
  code: string;
  label: string;
  edition: string;
  collection: string;
  priceCents: number;
  compareAtCents: number | null;
  costCents: number | null;
  sortOrder: number;
  updatedAt: string;
}

export interface PriceRuleWithStats extends PriceRuleRecord {
  totalItems: number;
  inheritedItems: number;
  overriddenItems: number;
  quoteOnlyItems: number;
}

export interface CatalogItemRecord {
  id: string;
  edition: string;
  collection: string;
  kind: CatalogItemKind;
  code: string;
  name: string;
  teamCode: string;
  teamName: string;
  rarity: string | null;
  isFoil: boolean;
  ruleId: number;
  ruleCode: string;
  ruleLabel: string;
  rulePriceCents: number;
  ruleCompareAtCents: number | null;
  ruleCostCents: number | null;
  overridePriceCents: number | null;
  overrideCompareAtCents: number | null;
  overrideCostCents: number | null;
  pricingStatus: PricingStatus;
  isActive: boolean;
  effectivePriceCents: number | null;
  effectiveCompareAtCents: number | null;
  effectiveCostCents: number | null;
  marginPercent: number | null;
  updatedAt: string;
}

export interface PriceChangeLogRecord {
  id: number;
  targetType: 'rule' | 'item' | 'setting' | 'csv_import' | 'seed';
  targetId: string;
  oldJson: string | null;
  newJson: string | null;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface PublicPricesPayload {
  version: number;
  generatedAt: string;
  showPublicPrices: boolean;
  /** ruleCode -> [priceCents] ou [priceCents, compareAtCents] */
  rules: Record<string, [number] | [number, number]>;
  /**
   * itemId -> tupla compacta ou código da regra:
   * - string: herda integralmente a regra (ex.: "2026_comum")
   * - objeto: sobrescrita/status específico ({ r: ruleCode, p?: priceCents, c?: compareAtCents, s?: 'quote' })
   */
  items: Record<
    string,
    string | { r: string; p?: number; c?: number | null; s?: 'quote' }
  >;
}

export interface AppSettingsState {
  showPublicPrices: boolean;
  catalogVersion: number;
  seedCompletedAt: string | null;
}

export type PricesServiceHealthState = 'ok' | 'degraded' | 'shutting_down' | 'error';

export interface PricesHealthStatus {
  ok: boolean;
  status: PricesServiceHealthState;
  service: 'arenacards-escolher-prices';
  items: number;
  expectedItems: number;
  rules: number;
  version: number;
  showPublicPrices: boolean;
  seeded: boolean;
  uptimeSeconds: number;
  timestamp: string;
  reason?: string;
}

export interface DbHealthMetrics {
  totalItems: number;
  activeItems: number;
  totalRules: number;
  settings: AppSettingsState;
}
