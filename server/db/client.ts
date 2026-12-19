import { mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { BadRequestError } from '../price-input';
import type {
  AppSettingsState,
  CatalogItemKind,
  CatalogItemRecord,
  DbHealthMetrics,
  PriceChangeLogRecord,
  PriceRuleRecord,
  PriceRuleWithStats,
  PricingStatus,
  PublicPricesPayload,
} from './types';

const SCHEMA_SQL = readFileSync(join(import.meta.dirname, 'schema.sql'), 'utf8');

export const DEFAULT_DB_PATH =
  basename(import.meta.dirname) === 'dist-server'
    ? join(import.meta.dirname, '..', 'data', 'prices.sqlite')
    : join(import.meta.dirname, '..', '..', 'data', 'prices.sqlite');

export function nowIso(): string {
  return new Date().toISOString();
}

export function resolveDbPath(override?: string): string {
  return override || process.env.PRICES_DB_PATH || DEFAULT_DB_PATH;
}

export function computeMarginPercent(priceCents: number | null, costCents: number | null): number | null {
  if (priceCents === null || priceCents <= 0 || costCents === null || costCents < 0) return null;
  const margin = ((priceCents - costCents) / priceCents) * 100;
  return Math.round(margin * 10) / 10;
}

function asNumber(value: unknown): number {
  return typeof value === 'bigint' ? Number(value) : Number(value);
}

function asNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  return asNumber(value);
}

function asString(value: unknown): string {
  return String(value ?? '');
}

function asNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return String(value);
}

export interface UpdateRuleInput {
  priceCents: number;
  compareAtCents: number | null;
  costCents: number | null;
  label?: string;
  reason?: string;
  actor?: string;
}

export interface UpdateItemInput {
  ruleId?: number;
  overridePriceCents?: number | null;
  overrideCompareAtCents?: number | null;
  overrideCostCents?: number | null;
  pricingStatus?: PricingStatus;
  isActive?: boolean;
  reason?: string;
  actor?: string;
}

export interface ListItemsQuery {
  q?: string;
  edition?: string;
  collection?: string;
  teamCode?: string;
  ruleId?: number;
  pricingStatus?: PricingStatus | 'all';
  onlyOverrides?: boolean;
  page?: number;
  pageSize?: number;
}

export class PricesDatabase {
  readonly db: DatabaseSync;
  readonly dbPath: string;

  constructor(dbPath = resolveDbPath()) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec(SCHEMA_SQL);
    this.ensureDefaultSettings();
  }

  close(): void {
    this.db.close();
  }

  transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Ignora erro secundário se a transação já foi encerrada.
      }
      throw error;
    }
  }

  private ensureDefaultSettings(): void {
    const now = nowIso();
    const stmt = this.db.prepare(
      'INSERT OR IGNORE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)',
    );
    stmt.run('show_public_prices', 'false', now);
    stmt.run('catalog_version', '1', now);
  }

  getSetting(key: string): string | null {
    const row = this.db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
    return row ? asString(row.value) : null;
  }

  setSetting(key: string, value: string, now = nowIso()): void {
    this.db
      .prepare(
        `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      )
      .run(key, value, now);
  }

  bumpCatalogVersion(now = nowIso()): number {
    const current = Number(this.getSetting('catalog_version') ?? '1');
    const next = Number.isFinite(current) && current >= 1 ? Math.trunc(current) + 1 : 2;
    this.setSetting('catalog_version', String(next), now);
    return next;
  }

  getSettingsState(): AppSettingsState {
    return {
      showPublicPrices: this.getSetting('show_public_prices') === 'true',
      catalogVersion: Math.max(1, Number(this.getSetting('catalog_version') ?? '1') || 1),
      seedCompletedAt: this.getSetting('seed_completed_at'),
    };
  }

  /** Coleta métricas resumidas de integridade do catálogo para o endpoint de saúde. */
  getHealthMetrics(): DbHealthMetrics {
    const settings = this.getSettingsState();
    const row = this.db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM catalog_items) AS total_items,
          (SELECT COUNT(*) FROM catalog_items WHERE is_active = 1) AS active_items,
          (SELECT COUNT(*) FROM price_rules) AS total_rules`,
      )
      .get();
    return {
      totalItems: row ? asNumber(row.total_items) : 0,
      activeItems: row ? asNumber(row.active_items) : 0,
      totalRules: row ? asNumber(row.total_rules) : 0,
      settings,
    };
  }

  updateShowPublicPrices(enabled: boolean, reason = '', actor = 'admin'): AppSettingsState {
    return this.transaction(() => {
      const prev = this.getSettingsState();
      const now = nowIso();
      this.setSetting('show_public_prices', enabled ? 'true' : 'false', now);
      const nextVersion = this.bumpCatalogVersion(now);
      this.appendLog({
        targetType: 'setting',
        targetId: 'show_public_prices',
        oldValue: { showPublicPrices: prev.showPublicPrices },
        newValue: { showPublicPrices: enabled },
        reason: reason || (enabled ? 'Exibição pública ligada' : 'Exibição pública desligada'),
        actor,
        createdAt: now,
      });
      return {
        showPublicPrices: enabled,
        catalogVersion: nextVersion,
        seedCompletedAt: prev.seedCompletedAt,
      };
    });
  }

  appendLog(entry: {
    targetType: PriceChangeLogRecord['targetType'];
    targetId: string;
    oldValue: unknown;
    newValue: unknown;
    reason?: string;
    actor?: string;
    createdAt?: string;
  }): void {
    this.db
      .prepare(
        `INSERT INTO price_change_log (target_type, target_id, old_json, new_json, reason, actor, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        entry.targetType,
        entry.targetId,
        entry.oldValue === undefined ? null : JSON.stringify(entry.oldValue),
        entry.newValue === undefined ? null : JSON.stringify(entry.newValue),
        (entry.reason ?? '').trim().slice(0, 300),
        (entry.actor ?? 'admin').trim().slice(0, 80),
        entry.createdAt ?? nowIso(),
      );
  }

  listRulesWithStats(): PriceRuleWithStats[] {
    const rows = this.db
      .prepare(
        `SELECT
          r.id, r.code, r.label, r.edition, r.collection,
          r.price_cents, r.compare_at_cents, r.cost_cents, r.sort_order, r.updated_at,
          COUNT(i.id) AS total_items,
          SUM(CASE WHEN i.id IS NOT NULL AND i.override_price_cents IS NULL AND i.pricing_status = 'priced' THEN 1 ELSE 0 END) AS inherited_items,
          SUM(CASE WHEN i.override_price_cents IS NOT NULL OR i.override_compare_at_cents IS NOT NULL THEN 1 ELSE 0 END) AS overridden_items,
          SUM(CASE WHEN i.pricing_status = 'quote_only' THEN 1 ELSE 0 END) AS quote_only_items
        FROM price_rules r
        LEFT JOIN catalog_items i ON i.rule_id = r.id AND i.is_active = 1
        GROUP BY r.id
        ORDER BY r.sort_order ASC, r.id ASC`,
      )
      .all();

    return rows.map((row) => ({
      id: asNumber(row.id),
      code: asString(row.code),
      label: asString(row.label),
      edition: asString(row.edition),
      collection: asString(row.collection),
      priceCents: asNumber(row.price_cents),
      compareAtCents: asNullableNumber(row.compare_at_cents),
      costCents: asNullableNumber(row.cost_cents),
      sortOrder: asNumber(row.sort_order),
      updatedAt: asString(row.updated_at),
      totalItems: asNumber(row.total_items),
      inheritedItems: asNumber(row.inherited_items),
      overriddenItems: asNumber(row.overridden_items),
      quoteOnlyItems: asNumber(row.quote_only_items),
    }));
  }

  getRuleById(id: number): PriceRuleRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, code, label, edition, collection, price_cents, compare_at_cents, cost_cents, sort_order, updated_at
         FROM price_rules WHERE id = ?`,
      )
      .get(id);
    if (!row) return null;
    return {
      id: asNumber(row.id),
      code: asString(row.code),
      label: asString(row.label),
      edition: asString(row.edition),
      collection: asString(row.collection),
      priceCents: asNumber(row.price_cents),
      compareAtCents: asNullableNumber(row.compare_at_cents),
      costCents: asNullableNumber(row.cost_cents),
      sortOrder: asNumber(row.sort_order),
      updatedAt: asString(row.updated_at),
    };
  }

  getRuleByCode(code: string): PriceRuleRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, code, label, edition, collection, price_cents, compare_at_cents, cost_cents, sort_order, updated_at
         FROM price_rules WHERE code = ?`,
      )
      .get(code);
    if (!row) return null;
    return {
      id: asNumber(row.id),
      code: asString(row.code),
      label: asString(row.label),
      edition: asString(row.edition),
      collection: asString(row.collection),
      priceCents: asNumber(row.price_cents),
      compareAtCents: asNullableNumber(row.compare_at_cents),
      costCents: asNullableNumber(row.cost_cents),
      sortOrder: asNumber(row.sort_order),
      updatedAt: asString(row.updated_at),
    };
  }

  updateRule(id: number, input: UpdateRuleInput): PriceRuleWithStats {
    if (!Number.isInteger(input.priceCents) || input.priceCents <= 0) {
      throw new BadRequestError('O preço da regra deve ser um valor positivo em centavos.');
    }
    if (
      input.compareAtCents !== null &&
      (!Number.isInteger(input.compareAtCents) || input.compareAtCents <= input.priceCents)
    ) {
      throw new BadRequestError('O preço promocional "de" deve ser maior que o preço de venda.');
    }
    if (
      input.costCents !== null &&
      (!Number.isInteger(input.costCents) || input.costCents < 0)
    ) {
      throw new BadRequestError('O custo da regra deve ser maior ou igual a zero.');
    }

    return this.transaction(() => {
      const existing = this.getRuleById(id);
      if (!existing) throw new BadRequestError('Regra não encontrada.');

      const now = nowIso();
      const nextLabel = input.label?.trim() || existing.label;
      this.db
        .prepare(
          `UPDATE price_rules
           SET label = ?, price_cents = ?, compare_at_cents = ?, cost_cents = ?, updated_at = ?
           WHERE id = ?`,
        )
        .run(nextLabel, input.priceCents, input.compareAtCents, input.costCents, now, id);

      this.bumpCatalogVersion(now);
      this.appendLog({
        targetType: 'rule',
        targetId: existing.code,
        oldValue: {
          label: existing.label,
          priceCents: existing.priceCents,
          compareAtCents: existing.compareAtCents,
          costCents: existing.costCents,
        },
        newValue: {
          label: nextLabel,
          priceCents: input.priceCents,
          compareAtCents: input.compareAtCents,
          costCents: input.costCents,
        },
        reason: input.reason || 'Atualização de regra',
        actor: input.actor || 'admin',
        createdAt: now,
      });

      const updated = this.listRulesWithStats().find((rule) => rule.id === id);
      if (!updated) throw new Error('Falha ao recarregar regra atualizada.');
      return updated;
    });
  }

  private mapItemRow(row: Record<string, unknown>): CatalogItemRecord {
    const rulePriceCents = asNumber(row.rule_price_cents);
    const ruleCompareAtCents = asNullableNumber(row.rule_compare_at_cents);
    const ruleCostCents = asNullableNumber(row.rule_cost_cents);
    const overridePriceCents = asNullableNumber(row.override_price_cents);
    const overrideCompareAtCents = asNullableNumber(row.override_compare_at_cents);
    const overrideCostCents = asNullableNumber(row.override_cost_cents);
    const pricingStatus = asString(row.pricing_status) as PricingStatus;

    const effectivePriceCents =
      pricingStatus === 'quote_only' ? null : (overridePriceCents ?? rulePriceCents);

    let effectiveCompareAtCents: number | null = null;
    if (pricingStatus === 'priced' && effectivePriceCents !== null) {
      const candidate =
        overrideCompareAtCents !== null
          ? overrideCompareAtCents
          : overridePriceCents === null
            ? ruleCompareAtCents
            : null;
      if (candidate !== null && candidate > effectivePriceCents) {
        effectiveCompareAtCents = candidate;
      }
    }

    const effectiveCostCents = overrideCostCents ?? ruleCostCents;

    return {
      id: asString(row.id),
      edition: asString(row.edition),
      collection: asString(row.collection),
      kind: asString(row.kind) as CatalogItemKind,
      code: asString(row.code),
      name: asString(row.name),
      teamCode: asString(row.team_code),
      teamName: asString(row.team_name),
      rarity: asNullableString(row.rarity),
      isFoil: asNumber(row.is_foil) === 1,
      ruleId: asNumber(row.rule_id),
      ruleCode: asString(row.rule_code),
      ruleLabel: asString(row.rule_label),
      rulePriceCents,
      ruleCompareAtCents,
      ruleCostCents,
      overridePriceCents,
      overrideCompareAtCents,
      overrideCostCents,
      pricingStatus,
      isActive: asNumber(row.is_active) === 1,
      effectivePriceCents,
      effectiveCompareAtCents,
      effectiveCostCents,
      marginPercent: computeMarginPercent(effectivePriceCents, effectiveCostCents),
      updatedAt: asString(row.updated_at),
    };
  }

  getItemById(id: string): CatalogItemRecord | null {
    const row = this.db
      .prepare(
        `SELECT
          i.*, r.code AS rule_code, r.label AS rule_label,
          r.price_cents AS rule_price_cents, r.compare_at_cents AS rule_compare_at_cents,
          r.cost_cents AS rule_cost_cents
        FROM catalog_items i
        JOIN price_rules r ON r.id = i.rule_id
        WHERE i.id = ?`,
      )
      .get(id);
    return row ? this.mapItemRow(row) : null;
  }

  listItems(query: ListItemsQuery = {}): {
    items: CatalogItemRecord[];
    total: number;
    page: number;
    pageSize: number;
  } {
    const where: string[] = ['i.is_active = 1'];
    const params: SQLInputValue[] = [];

    if (query.edition && query.edition !== 'all') {
      where.push('i.edition = ?');
      params.push(query.edition);
    }
    if (query.collection && query.collection !== 'all') {
      where.push('i.collection = ?');
      params.push(query.collection);
    }
    if (query.teamCode && query.teamCode !== 'all') {
      where.push('UPPER(i.team_code) = UPPER(?)');
      params.push(query.teamCode);
    }
    if (typeof query.ruleId === 'number' && Number.isInteger(query.ruleId) && query.ruleId > 0) {
      where.push('i.rule_id = ?');
      params.push(query.ruleId);
    }
    if (query.pricingStatus && query.pricingStatus !== 'all') {
      where.push('i.pricing_status = ?');
      params.push(query.pricingStatus);
    }
    if (query.onlyOverrides) {
      where.push('(i.override_price_cents IS NOT NULL OR i.override_compare_at_cents IS NOT NULL OR i.override_cost_cents IS NOT NULL)');
    }
    if (query.q && query.q.trim()) {
      const term = `%${query.q.trim().toLowerCase()}%`;
      where.push(
        '(LOWER(i.id) LIKE ? OR LOWER(i.code) LIKE ? OR LOWER(i.name) LIKE ? OR LOWER(i.team_name) LIKE ? OR LOWER(r.code) LIKE ?)',
      );
      params.push(term, term, term, term, term);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRow = this.db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM catalog_items i
         JOIN price_rules r ON r.id = i.rule_id
         ${whereSql}`,
      )
      .get(...params);
    const total = countRow ? asNumber(countRow.total) : 0;

    const pageSize = Math.min(200, Math.max(1, Math.trunc(query.pageSize ?? 50)));
    const page = Math.max(1, Math.trunc(query.page ?? 1));
    const offset = (page - 1) * pageSize;

    const rows = this.db
      .prepare(
        `SELECT
          i.*, r.code AS rule_code, r.label AS rule_label,
          r.price_cents AS rule_price_cents, r.compare_at_cents AS rule_compare_at_cents,
          r.cost_cents AS rule_cost_cents
        FROM catalog_items i
        JOIN price_rules r ON r.id = i.rule_id
        ${whereSql}
        ORDER BY i.edition DESC,
          CASE i.collection
            WHEN 'albums' THEN 0
            WHEN 'legends' THEN 1
            WHEN 'specials' THEN 2
            WHEN 'coca' THEN 3
            ELSE 4
          END ASC,
          i.team_name ASC,
          i.id ASC
        LIMIT ? OFFSET ?`,
      )
      .all(...params, pageSize, offset);

    return {
      items: rows.map((row) => this.mapItemRow(row)),
      total,
      page,
      pageSize,
    };
  }

  listAllItemsForExport(): CatalogItemRecord[] {
    const rows = this.db
      .prepare(
        `SELECT
          i.*, r.code AS rule_code, r.label AS rule_label,
          r.price_cents AS rule_price_cents, r.compare_at_cents AS rule_compare_at_cents,
          r.cost_cents AS rule_cost_cents
        FROM catalog_items i
        JOIN price_rules r ON r.id = i.rule_id
        WHERE i.is_active = 1
        ORDER BY i.edition DESC, i.collection ASC, i.id ASC`,
      )
      .all();
    return rows.map((row) => this.mapItemRow(row));
  }

  updateItem(id: string, input: UpdateItemInput): CatalogItemRecord {
    return this.transaction(() => {
      const existing = this.getItemById(id);
      if (!existing) throw new BadRequestError(`Item não encontrado: ${id}`);

      const nextRuleId = input.ruleId ?? existing.ruleId;
      const rule = this.getRuleById(nextRuleId);
      if (!rule) throw new BadRequestError('Regra informada não existe.');

      const nextOverridePrice =
        input.overridePriceCents !== undefined ? input.overridePriceCents : existing.overridePriceCents;
      const nextOverrideCompare =
        input.overrideCompareAtCents !== undefined
          ? input.overrideCompareAtCents
          : existing.overrideCompareAtCents;
      const nextOverrideCost =
        input.overrideCostCents !== undefined ? input.overrideCostCents : existing.overrideCostCents;
      const nextStatus = input.pricingStatus ?? existing.pricingStatus;
      const nextActive = input.isActive !== undefined ? input.isActive : existing.isActive;

      if (nextOverridePrice !== null && (!Number.isInteger(nextOverridePrice) || nextOverridePrice <= 0)) {
        throw new BadRequestError('Override de preço deve ser um valor inteiro positivo em centavos.');
      }
      const effectivePrice = nextOverridePrice ?? rule.priceCents;
      if (
        nextOverrideCompare !== null &&
        (!Number.isInteger(nextOverrideCompare) || nextOverrideCompare <= effectivePrice)
      ) {
        throw new BadRequestError('O preço promocional "de" deve ser maior que o preço de venda efetivo.');
      }
      if (nextOverrideCost !== null && (!Number.isInteger(nextOverrideCost) || nextOverrideCost < 0)) {
        throw new BadRequestError('O custo individual deve ser maior ou igual a zero.');
      }
      if (nextStatus !== 'priced' && nextStatus !== 'quote_only') {
        throw new BadRequestError('Status de precificação inválido.');
      }

      const now = nowIso();
      this.db
        .prepare(
          `UPDATE catalog_items
           SET rule_id = ?, override_price_cents = ?, override_compare_at_cents = ?,
               override_cost_cents = ?, pricing_status = ?, is_active = ?, updated_at = ?
           WHERE id = ?`,
        )
        .run(
          nextRuleId,
          nextOverridePrice,
          nextOverrideCompare,
          nextOverrideCost,
          nextStatus,
          nextActive ? 1 : 0,
          now,
          id,
        );

      this.bumpCatalogVersion(now);
      this.appendLog({
        targetType: 'item',
        targetId: id,
        oldValue: {
          ruleCode: existing.ruleCode,
          overridePriceCents: existing.overridePriceCents,
          overrideCompareAtCents: existing.overrideCompareAtCents,
          overrideCostCents: existing.overrideCostCents,
          pricingStatus: existing.pricingStatus,
        },
        newValue: {
          ruleCode: rule.code,
          overridePriceCents: nextOverridePrice,
          overrideCompareAtCents: nextOverrideCompare,
          overrideCostCents: nextOverrideCost,
          pricingStatus: nextStatus,
        },
        reason: input.reason || 'Ajuste individual de item',
        actor: input.actor || 'admin',
        createdAt: now,
      });

      const updated = this.getItemById(id);
      if (!updated) throw new Error('Falha ao recarregar item atualizado.');
      return updated;
    });
  }

  listHistory(limit = 60): PriceChangeLogRecord[] {
    const safeLimit = Math.min(200, Math.max(1, Math.trunc(limit)));
    const rows = this.db
      .prepare(
        `SELECT id, target_type, target_id, old_json, new_json, reason, actor, created_at
         FROM price_change_log
         ORDER BY id DESC
         LIMIT ?`,
      )
      .all(safeLimit);

    return rows.map((row) => ({
      id: asNumber(row.id),
      targetType: asString(row.target_type) as PriceChangeLogRecord['targetType'],
      targetId: asString(row.target_id),
      oldJson: asNullableString(row.old_json),
      newJson: asNullableString(row.new_json),
      reason: asString(row.reason),
      actor: asString(row.actor),
      createdAt: asString(row.created_at),
    }));
  }

  getOverviewStats(): {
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
  } {
    const settings = this.getSettingsState();
    const row = this.db
      .prepare(
        `SELECT
          COUNT(*) AS total_items,
          SUM(CASE WHEN i.pricing_status = 'priced' THEN 1 ELSE 0 END) AS priced_items,
          SUM(CASE WHEN i.pricing_status = 'quote_only' THEN 1 ELSE 0 END) AS quote_only_items,
          SUM(CASE WHEN i.override_price_cents IS NOT NULL OR i.override_compare_at_cents IS NOT NULL THEN 1 ELSE 0 END) AS overridden_items,
          SUM(CASE WHEN COALESCE(i.override_cost_cents, r.cost_cents) IS NOT NULL AND COALESCE(i.override_cost_cents, r.cost_cents) > 0 THEN 1 ELSE 0 END) AS with_cost_items,
          SUM(CASE WHEN i.pricing_status = 'priced' AND (
            (i.override_compare_at_cents IS NOT NULL AND i.override_compare_at_cents > COALESCE(i.override_price_cents, r.price_cents))
            OR (i.override_price_cents IS NULL AND i.override_compare_at_cents IS NULL AND r.compare_at_cents IS NOT NULL AND r.compare_at_cents > r.price_cents)
          ) THEN 1 ELSE 0 END) AS with_promo_items
        FROM catalog_items i
        JOIN price_rules r ON r.id = i.rule_id
        WHERE i.is_active = 1`,
      )
      .get();

    return {
      settings,
      totals: {
        totalItems: row ? asNumber(row.total_items) : 0,
        pricedItems: row ? asNumber(row.priced_items) : 0,
        quoteOnlyItems: row ? asNumber(row.quote_only_items) : 0,
        overriddenItems: row ? asNumber(row.overridden_items) : 0,
        withCostItems: row ? asNumber(row.with_cost_items) : 0,
        withPromoItems: row ? asNumber(row.with_promo_items) : 0,
      },
      rules: this.listRulesWithStats(),
    };
  }

  /**
   * Serializa apenas dados públicos de precificação.
   * Nunca inclui custos (`cost_cents`), margens ou logs internos.
   */
  buildPublicPricesPayload(): PublicPricesPayload {
    const settings = this.getSettingsState();
    const rulesRows = this.db
      .prepare('SELECT id, code, price_cents, compare_at_cents FROM price_rules ORDER BY id ASC')
      .all();

    const rules: PublicPricesPayload['rules'] = {};
    const ruleById = new Map<number, { code: string; priceCents: number; compareAtCents: number | null }>();

    for (const row of rulesRows) {
      const id = asNumber(row.id);
      const code = asString(row.code);
      const priceCents = asNumber(row.price_cents);
      const compareAtCents = asNullableNumber(row.compare_at_cents);
      ruleById.set(id, { code, priceCents, compareAtCents });
      rules[code] =
        compareAtCents !== null && compareAtCents > priceCents
          ? [priceCents, compareAtCents]
          : [priceCents];
    }

    const itemRows = this.db
      .prepare(
        `SELECT id, rule_id, override_price_cents, override_compare_at_cents, pricing_status
         FROM catalog_items
         WHERE is_active = 1
         ORDER BY id ASC`,
      )
      .all();

    const items: PublicPricesPayload['items'] = {};
    for (const row of itemRows) {
      const id = asString(row.id);
      const rule = ruleById.get(asNumber(row.rule_id));
      if (!rule) continue;
      const status = asString(row.pricing_status) as PricingStatus;
      const overridePrice = asNullableNumber(row.override_price_cents);
      const overrideCompare = asNullableNumber(row.override_compare_at_cents);

      if (status === 'quote_only') {
        items[id] = { r: rule.code, s: 'quote' };
        continue;
      }

      if (overridePrice === null && overrideCompare === null) {
        items[id] = rule.code;
        continue;
      }

      const effectivePrice = overridePrice ?? rule.priceCents;
      const entry: { r: string; p?: number; c?: number | null } = { r: rule.code };
      if (overridePrice !== null) entry.p = overridePrice;
      if (overrideCompare !== null && overrideCompare > effectivePrice) {
        entry.c = overrideCompare;
      } else if (overridePrice !== null) {
        // Quando há override de preço sem override promocional, não herda "de/por" da regra.
        entry.c = null;
      }
      items[id] = entry;
    }

    return {
      version: settings.catalogVersion,
      generatedAt: nowIso(),
      showPublicPrices: settings.showPublicPrices,
      rules,
      items,
    };
  }
}

export function openPricesDb(dbPath?: string): PricesDatabase {
  return new PricesDatabase(resolveDbPath(dbPath));
}
