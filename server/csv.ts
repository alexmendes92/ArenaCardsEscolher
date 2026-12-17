import { nowIso, type PricesDatabase } from './db/client';
import type { CatalogItemRecord, PricingStatus } from './db/types';

export const CSV_HEADERS = [
  'id',
  'edition',
  'collection',
  'code',
  'name',
  'rule_code',
  'rule_price_brl',
  'override_price_brl',
  'override_compare_at_brl',
  'override_cost_brl',
  'pricing_status',
  'effective_price_brl',
] as const;

function formatCentsCsv(cents: number | null): string {
  if (cents === null) return '';
  return (cents / 100).toFixed(2).replace('.', ',');
}

function escapeCsvCell(value: string): string {
  if (/[;"\r\n,]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportItemsToCsv(items: CatalogItemRecord[]): string {
  const lines = [CSV_HEADERS.join(';')];
  for (const item of items) {
    const row = [
      item.id,
      item.edition,
      item.collection,
      item.code,
      item.name,
      item.ruleCode,
      formatCentsCsv(item.rulePriceCents),
      formatCentsCsv(item.overridePriceCents),
      formatCentsCsv(item.overrideCompareAtCents),
      formatCentsCsv(item.overrideCostCents),
      item.pricingStatus,
      formatCentsCsv(item.effectivePriceCents),
    ];
    lines.push(row.map(escapeCsvCell).join(';'));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseBrlToCents(raw: string): { ok: true; value: number | null } | { ok: false; error: string } {
  const cleaned = raw.trim().replace(/^R\$\s*/i, '');
  if (!cleaned) return { ok: true, value: null };
  // Suporta "1.234,56" (BR), "12,50" (BR), "12.50" (US) ou "12"
  let normalized = cleaned;
  if (normalized.includes(',') && normalized.includes('.')) {
    if (!/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(normalized)) {
      return { ok: false, error: `Valor monetário inválido: "${raw}"` };
    }
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return { ok: false, error: `Valor monetário inválido: "${raw}"` };
  }
  const value = Math.round(Number(normalized) * 100);
  if (!Number.isSafeInteger(value) || value < 0) {
    return { ok: false, error: `Valor fora do limite permitido: "${raw}"` };
  }
  return { ok: true, value };
}

export interface CsvPlannedChange {
  line: number;
  id: string;
  name: string;
  ruleId: number;
  ruleCode: string;
  overridePriceCents: number | null;
  overrideCompareAtCents: number | null;
  overrideCostCents: number | null;
  pricingStatus: PricingStatus;
  before: {
    ruleCode: string;
    overridePriceCents: number | null;
    overrideCompareAtCents: number | null;
    overrideCostCents: number | null;
    pricingStatus: PricingStatus;
    effectivePriceCents: number | null;
  };
  afterEffectivePriceCents: number | null;
}

export interface CsvImportPlan {
  totalRows: number;
  unchangedCount: number;
  changes: CsvPlannedChange[];
  errors: Array<{ line: number; id?: string; message: string }>;
}

export function planCsvImport(pricesDb: PricesDatabase, rawCsv: string): CsvImportPlan {
  const text = rawCsv.replace(/^\uFEFF/, '');
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      totalRows: 0,
      unchangedCount: 0,
      changes: [],
      errors: [{ line: 1, message: 'CSV vazio ou sem linhas de dados.' }],
    };
  }

  const headerLine = lines[0]!;
  const delimiter = headerLine.split(';').length >= headerLine.split(',').length ? ';' : ',';
  const headers = parseCsvLine(headerLine, delimiter).map((h) => h.toLowerCase().trim());

  const col = (name: string) => headers.indexOf(name);
  const idxId = col('id');
  if (idxId === -1) {
    return {
      totalRows: 0,
      unchangedCount: 0,
      changes: [],
      errors: [{ line: 1, message: 'Coluna obrigatória "id" não encontrada no cabeçalho.' }],
    };
  }

  const idxRule = col('rule_code');
  const idxOverridePrice = col('override_price_brl');
  const idxOverrideCompare = col('override_compare_at_brl');
  const idxOverrideCost = col('override_cost_brl');
  const idxStatus = col('pricing_status');

  const rulesByCode = new Map(pricesDb.listRulesWithStats().map((r) => [r.code, r]));
  const itemsById = new Map(pricesDb.listAllItemsForExport().map((item) => [item.id, item]));
  const seenIds = new Set<string>();

  const changes: CsvPlannedChange[] = [];
  const errors: CsvImportPlan['errors'] = [];
  let unchangedCount = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const cells = parseCsvLine(lines[i]!, delimiter);
    const id = (cells[idxId] ?? '').trim();
    if (!id) {
      errors.push({ line: lineNo, message: 'ID vazio.' });
      continue;
    }
    if (seenIds.has(id)) {
      errors.push({ line: lineNo, id, message: `ID duplicado no CSV: ${id}` });
      continue;
    }
    seenIds.add(id);

    const existing = itemsById.get(id);
    if (!existing) {
      errors.push({ line: lineNo, id, message: `Item inexistente no catálogo: ${id}` });
      continue;
    }

    let nextRuleCode = existing.ruleCode;
    let nextRuleId = existing.ruleId;
    let nextRulePriceCents = existing.rulePriceCents;
    if (idxRule !== -1 && cells[idxRule]?.trim()) {
      const targetCode = cells[idxRule]!.trim();
      const targetRule = rulesByCode.get(targetCode);
      if (!targetRule) {
        errors.push({ line: lineNo, id, message: `Regra desconhecida: "${targetCode}"` });
        continue;
      }
      nextRuleCode = targetRule.code;
      nextRuleId = targetRule.id;
      nextRulePriceCents = targetRule.priceCents;
    }

    let nextOverridePrice = existing.overridePriceCents;
    if (idxOverridePrice !== -1) {
      const parsed = parseBrlToCents(cells[idxOverridePrice] ?? '');
      if (!parsed.ok) {
        errors.push({ line: lineNo, id, message: `override_price_brl: ${parsed.error}` });
        continue;
      }
      if (parsed.value !== null && parsed.value <= 0) {
        errors.push({ line: lineNo, id, message: 'override_price_brl deve ser maior que zero ou vazio.' });
        continue;
      }
      nextOverridePrice = parsed.value;
    }

    let nextOverrideCompare = existing.overrideCompareAtCents;
    if (idxOverrideCompare !== -1) {
      const parsed = parseBrlToCents(cells[idxOverrideCompare] ?? '');
      if (!parsed.ok) {
        errors.push({ line: lineNo, id, message: `override_compare_at_brl: ${parsed.error}` });
        continue;
      }
      if (parsed.value !== null && parsed.value <= 0) {
        errors.push({ line: lineNo, id, message: 'override_compare_at_brl deve ser maior que zero ou vazio.' });
        continue;
      }
      nextOverrideCompare = parsed.value;
    }

    let nextOverrideCost = existing.overrideCostCents;
    if (idxOverrideCost !== -1) {
      const parsed = parseBrlToCents(cells[idxOverrideCost] ?? '');
      if (!parsed.ok) {
        errors.push({ line: lineNo, id, message: `override_cost_brl: ${parsed.error}` });
        continue;
      }
      nextOverrideCost = parsed.value;
    }

    let nextStatus: PricingStatus = existing.pricingStatus;
    if (idxStatus !== -1 && cells[idxStatus]?.trim()) {
      const rawStatus = cells[idxStatus]!.trim().toLowerCase();
      if (rawStatus === 'priced' || rawStatus === 'quote_only') {
        nextStatus = rawStatus;
      } else {
        errors.push({
          line: lineNo,
          id,
          message: `pricing_status inválido: "${cells[idxStatus]}" (use "priced" ou "quote_only").`,
        });
        continue;
      }
    }

    const effectivePrice = nextStatus === 'quote_only' ? null : (nextOverridePrice ?? nextRulePriceCents);
    if (
      nextOverrideCompare !== null &&
      effectivePrice !== null &&
      nextOverrideCompare <= effectivePrice
    ) {
      errors.push({
        line: lineNo,
        id,
        message: 'override_compare_at_brl deve ser maior que o preço efetivo.',
      });
      continue;
    }

    const changed =
      nextRuleId !== existing.ruleId ||
      nextOverridePrice !== existing.overridePriceCents ||
      nextOverrideCompare !== existing.overrideCompareAtCents ||
      nextOverrideCost !== existing.overrideCostCents ||
      nextStatus !== existing.pricingStatus;

    if (!changed) {
      unchangedCount += 1;
      continue;
    }

    changes.push({
      line: lineNo,
      id,
      name: existing.name,
      ruleId: nextRuleId,
      ruleCode: nextRuleCode,
      overridePriceCents: nextOverridePrice,
      overrideCompareAtCents: nextOverrideCompare,
      overrideCostCents: nextOverrideCost,
      pricingStatus: nextStatus,
      before: {
        ruleCode: existing.ruleCode,
        overridePriceCents: existing.overridePriceCents,
        overrideCompareAtCents: existing.overrideCompareAtCents,
        overrideCostCents: existing.overrideCostCents,
        pricingStatus: existing.pricingStatus,
        effectivePriceCents: existing.effectivePriceCents,
      },
      afterEffectivePriceCents: effectivePrice,
    });
  }

  return {
    totalRows: lines.length - 1,
    unchangedCount,
    changes,
    errors,
  };
}

export function applyCsvImportPlan(
  pricesDb: PricesDatabase,
  plan: CsvImportPlan,
  reason = 'Importação em lote via CSV',
  actor = 'admin',
): { appliedCount: number; catalogVersion: number } {
  if (plan.errors.length > 0) {
    throw new Error(`CSV contém ${plan.errors.length} erro(s); corrija antes de aplicar.`);
  }
  if (plan.changes.length === 0) {
    return { appliedCount: 0, catalogVersion: pricesDb.getSettingsState().catalogVersion };
  }

  return pricesDb.transaction(() => {
    const now = nowIso();
    const stmt = pricesDb.db.prepare(
      `UPDATE catalog_items
       SET rule_id = ?, override_price_cents = ?, override_compare_at_cents = ?,
           override_cost_cents = ?, pricing_status = ?, updated_at = ?
       WHERE id = ?`,
    );

    for (const change of plan.changes) {
      stmt.run(
        change.ruleId,
        change.overridePriceCents,
        change.overrideCompareAtCents,
        change.overrideCostCents,
        change.pricingStatus,
        now,
        change.id,
      );
    }

    const catalogVersion = pricesDb.bumpCatalogVersion(now);
    pricesDb.appendLog({
      targetType: 'csv_import',
      targetId: `batch_${plan.changes.length}`,
      oldValue: { count: plan.changes.length, sample: plan.changes.slice(0, 5).map((c) => ({ id: c.id, before: c.before })) },
      newValue: {
        count: plan.changes.length,
        sample: plan.changes.slice(0, 5).map((c) => ({
          id: c.id,
          ruleCode: c.ruleCode,
          overridePriceCents: c.overridePriceCents,
          pricingStatus: c.pricingStatus,
        })),
      },
      reason,
      actor,
      createdAt: now,
    });

    return { appliedCount: plan.changes.length, catalogVersion };
  });
}
