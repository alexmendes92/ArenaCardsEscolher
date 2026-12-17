import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { getAlbumProductById } from '../../src/escolher/albums';
import { stickersById, type PickerSticker } from '../../src/escolher/catalog';
import { nowIso, openPricesDb, type PricesDatabase } from './client';
import type { CatalogItemKind } from './types';

export interface DefaultRuleSpec {
  code: string;
  label: string;
  edition: string;
  collection: string;
  priceCents: number;
  costCents: number | null;
  sortOrder: number;
}

export const DEFAULT_PRICE_RULES: readonly DefaultRuleSpec[] = [
  // Copa 2026
  { code: '2026_comum', label: 'Copa 2026 · Figurinhas comuns', edition: '2026', collection: 'teams', priceCents: 150, costCents: 30, sortOrder: 10 },
  { code: '2026_foil', label: 'Copa 2026 · Escudos e brilhantes', edition: '2026', collection: 'specials', priceCents: 1000, costCents: 80, sortOrder: 20 },
  { code: '2026_coca', label: 'Copa 2026 · Série Coca-Cola', edition: '2026', collection: 'coca', priceCents: 850, costCents: 80, sortOrder: 30 },
  { code: '2026_legend_base', label: 'Copa 2026 · Legends Lilás', edition: '2026', collection: 'legends', priceCents: 2500, costCents: 500, sortOrder: 40 },
  { code: '2026_legend_bronze', label: 'Copa 2026 · Legends Bronze', edition: '2026', collection: 'legends', priceCents: 4500, costCents: 900, sortOrder: 41 },
  { code: '2026_legend_prata', label: 'Copa 2026 · Legends Prata', edition: '2026', collection: 'legends', priceCents: 12500, costCents: 2500, sortOrder: 42 },
  { code: '2026_legend_ouro', label: 'Copa 2026 · Legends Ouro', edition: '2026', collection: 'legends', priceCents: 45000, costCents: 9000, sortOrder: 43 },
  { code: '2026_album_vazio', label: 'Copa 2026 · Álbuns vazios', edition: '2026', collection: 'albums', priceCents: 5990, costCents: 2500, sortOrder: 50 },
  { code: '2026_album_completo', label: 'Copa 2026 · Álbuns completos e kit', edition: '2026', collection: 'albums', priceCents: 99900, costCents: 35000, sortOrder: 51 },

  // Copa 2022
  { code: '2022_comum', label: 'Copa 2022 · Figurinhas comuns', edition: '2022', collection: 'teams', priceCents: 200, costCents: 80, sortOrder: 110 },
  { code: '2022_foil', label: 'Copa 2022 · Escudos e brilhantes', edition: '2022', collection: 'specials', priceCents: 1000, costCents: 200, sortOrder: 120 },
  { code: '2022_coca', label: 'Copa 2022 · Série Coca-Cola', edition: '2022', collection: 'coca', priceCents: 1000, costCents: 200, sortOrder: 130 },
  { code: '2022_legend_bordo', label: 'Copa 2022 · Legends Bordô', edition: '2022', collection: 'legends', priceCents: 2500, costCents: 600, sortOrder: 140 },
  { code: '2022_legend_bronze', label: 'Copa 2022 · Legends Bronze', edition: '2022', collection: 'legends', priceCents: 4500, costCents: 1200, sortOrder: 141 },
  { code: '2022_legend_prata', label: 'Copa 2022 · Legends Prata', edition: '2022', collection: 'legends', priceCents: 9500, costCents: 2500, sortOrder: 142 },
  { code: '2022_legend_ouro', label: 'Copa 2022 · Legends Ouro', edition: '2022', collection: 'legends', priceCents: 24000, costCents: 6000, sortOrder: 143 },
  { code: '2022_album_vazio', label: 'Copa 2022 · Álbuns vazios', edition: '2022', collection: 'albums', priceCents: 6990, costCents: 3000, sortOrder: 150 },
  { code: '2022_album_completo', label: 'Copa 2022 · Álbuns completos e kit', edition: '2022', collection: 'albums', priceCents: 69900, costCents: 28000, sortOrder: 151 },

  // Copa 2018
  { code: '2018_comum', label: 'Copa 2018 · Figurinhas comuns', edition: '2018', collection: 'teams', priceCents: 200, costCents: 80, sortOrder: 210 },
  { code: '2018_update', label: 'Copa 2018 · Atualizações (*x)', edition: '2018', collection: 'teams', priceCents: 300, costCents: 100, sortOrder: 215 },
  { code: '2018_foil', label: 'Copa 2018 · Escudos e brilhantes', edition: '2018', collection: 'specials', priceCents: 1500, costCents: 300, sortOrder: 220 },
  { code: '2018_coca', label: 'Copa 2018 · Série Coca-Cola', edition: '2018', collection: 'coca', priceCents: 1000, costCents: 250, sortOrder: 230 },
  { code: '2018_album_vazio', label: 'Copa 2018 · Álbuns vazios', edition: '2018', collection: 'albums', priceCents: 8990, costCents: 4000, sortOrder: 250 },
  { code: '2018_album_completo', label: 'Copa 2018 · Álbuns completos e kit', edition: '2018', collection: 'albums', priceCents: 79900, costCents: 35000, sortOrder: 251 },
];

/** Preços iniciais sugeridos para os 17 produtos de álbuns/kits (ajustáveis em /admin/precos). */
const INITIAL_ALBUM_OVERRIDES_CENTS: Record<string, { priceCents: number; costCents: number }> = {
  '2026-COMP-DURA': { priceCents: 99900, costCents: 35000 },
  '2026-COMP-MOLE': { priceCents: 96900, costCents: 32000 },
  '2026-KIT-COMP': { priceCents: 94900, costCents: 30000 },
  '2026-ALB-DURA': { priceCents: 5990, costCents: 3000 },
  '2026-ALB-MOLE': { priceCents: 1990, costCents: 1000 },
  '2026-ALB-OURO': { priceCents: 9990, costCents: 5000 },
  '2026-ALB-PRATA': { priceCents: 8990, costCents: 4500 },

  '2022-COMP-DURA': { priceCents: 72900, costCents: 30000 },
  '2022-COMP-MOLE': { priceCents: 67900, costCents: 27000 },
  '2022-KIT-COMP': { priceCents: 64900, costCents: 25000 },
  '2022-ALB-DURA': { priceCents: 6990, costCents: 3500 },
  '2022-ALB-MOLE': { priceCents: 2490, costCents: 1200 },

  '2018-COMP-DURA': { priceCents: 84900, costCents: 38000 },
  '2018-COMP-MOLE': { priceCents: 79900, costCents: 35000 },
  '2018-KIT-COMP': { priceCents: 74900, costCents: 32000 },
  '2018-ALB-DURA': { priceCents: 8990, costCents: 4500 },
  '2018-ALB-MOLE': { priceCents: 3990, costCents: 2000 },
};

interface LegacyReferenceRow {
  id: string;
  copa: number;
  codigo_original: string;
  codigo_limpo: string;
  tipo: string;
  preco_custo: number;
  preco_venda: number;
}

function toCents(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}

function resolveKind(item: PickerSticker): CatalogItemKind {
  if (item.collection === 'albums') {
    const product = getAlbumProductById(item.id);
    if (!product) return 'album_empty';
    if (!product.includesAlbum) return 'kit';
    return product.includesStickers ? 'album_complete' : 'album_empty';
  }
  if (item.collection === 'legends') return 'legend';
  return 'sticker';
}

export function resolveRuleCodeForItem(item: PickerSticker): string {
  const { edition, collection } = item;
  if (collection === 'albums') {
    const product = getAlbumProductById(item.id);
    return product?.includesStickers ? `${edition}_album_completo` : `${edition}_album_vazio`;
  }
  if (collection === 'legends') {
    const rarity = item.rarity ?? (edition === '2022' ? 'bordo' : 'base');
    return `${edition}_legend_${rarity}`;
  }
  if (collection === 'coca') {
    return `${edition}_coca`;
  }
  if (item.isFoil) {
    return `${edition}_foil`;
  }
  if (edition === '2018' && /x$/i.test(item.code)) {
    return '2018_update';
  }
  return `${edition}_comum`;
}

function loadLegacyReferenceMap(referenceDir?: string): {
  byId: Map<string, LegacyReferenceRow>;
  byEditionAndCode: Map<string, LegacyReferenceRow>;
  loadedCount: number;
} {
  const baseDir = referenceDir ?? process.env.AC_PRICE_REFERENCE_DIR;
  const byId = new Map<string, LegacyReferenceRow>();
  const byEditionAndCode = new Map<string, LegacyReferenceRow>();
  let loadedCount = 0;

  if (!baseDir) return { byId, byEditionAndCode, loadedCount };
  for (const year of [2026, 2022, 2018]) {
    const filePath = join(baseDir, `estoque_${year}_padronizado.json`);
    if (!existsSync(filePath)) continue;
    try {
      const rows = JSON.parse(readFileSync(filePath, 'utf8')) as LegacyReferenceRow[];
      for (const row of rows) {
        if (!row || typeof row.id !== 'string') continue;
        byId.set(row.id.toUpperCase(), row);
        if (row.codigo_original) {
          byEditionAndCode.set(`${year}:${row.codigo_original.trim().toUpperCase()}`, row);
        }
        if (row.codigo_limpo) {
          byEditionAndCode.set(`${year}:${row.codigo_limpo.trim().toUpperCase()}`, row);
        }
        loadedCount += 1;
      }
    } catch {
      // Seed continua funcionando com as regras padrão se o diretório legado não existir.
    }
  }

  return { byId, byEditionAndCode, loadedCount };
}

/**
 * Resolve o registro legado correto para a importação one-shot,
 * evitando a colisão `2026-LM` (comum R$ 5) vs `2026-LEG04-ROXA` (Legend R$ 50)
 * e corrigindo o typo `2026-KAS12` -> `2026-KSA12`.
 */
function findLegacyReferenceForItem(
  item: PickerSticker,
  refs: ReturnType<typeof loadLegacyReferenceMap>,
): LegacyReferenceRow | undefined {
  if (item.collection === 'albums') return undefined;

  if (item.collection === 'legends') {
    for (const alias of item.aliases ?? []) {
      const hit = refs.byEditionAndCode.get(`${item.edition}:${alias.toUpperCase()}`);
      if (hit && hit.tipo === 'legend') return hit;
    }
    return undefined;
  }

  const direct = refs.byId.get(item.id.toUpperCase());
  if (direct) return direct;

  for (const alias of item.aliases ?? []) {
    const hit = refs.byEditionAndCode.get(`${item.edition}:${alias.toUpperCase()}`);
    if (hit) return hit;
  }
  return undefined;
}

export interface SeedResult {
  skipped: boolean;
  rulesSeeded: number;
  itemsSeeded: number;
  legacyMatches: number;
  overriddenItems: number;
}

export function runSeedOnce(
  pricesDb: PricesDatabase,
  options: { forceReset?: boolean; referenceDir?: string; useLegacyReference?: boolean } = {},
): SeedResult {
  const alreadySeeded = pricesDb.getSetting('seed_completed_at');
  const existingCountRow = pricesDb.db.prepare('SELECT COUNT(*) AS c FROM catalog_items').get();
  const existingCount = Number(existingCountRow?.c ?? 0);

  if (alreadySeeded && existingCount > 0 && !options.forceReset) {
    return {
      skipped: true,
      rulesSeeded: 0,
      itemsSeeded: existingCount,
      legacyMatches: 0,
      overriddenItems: 0,
    };
  }

  const refs =
    options.useLegacyReference === false
      ? { byId: new Map<string, LegacyReferenceRow>(), byEditionAndCode: new Map<string, LegacyReferenceRow>(), loadedCount: 0 }
      : loadLegacyReferenceMap(options.referenceDir);

  return pricesDb.transaction(() => {
    const now = nowIso();

    if (options.forceReset) {
      pricesDb.db.exec('DELETE FROM catalog_items; DELETE FROM price_rules; DELETE FROM price_change_log;');
    }

    const upsertRule = pricesDb.db.prepare(
      `INSERT INTO price_rules (code, label, edition, collection, price_cents, compare_at_cents, cost_cents, sort_order, updated_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)
       ON CONFLICT(code) DO UPDATE SET
         label = excluded.label,
         edition = excluded.edition,
         collection = excluded.collection,
         sort_order = excluded.sort_order`,
    );

    for (const rule of DEFAULT_PRICE_RULES) {
      upsertRule.run(
        rule.code,
        rule.label,
        rule.edition,
        rule.collection,
        rule.priceCents,
        rule.costCents,
        rule.sortOrder,
        now,
      );
    }

    const ruleRows = pricesDb.db
      .prepare('SELECT id, code, price_cents, cost_cents FROM price_rules')
      .all();
    const ruleMap = new Map<string, { id: number; priceCents: number; costCents: number | null }>();
    for (const row of ruleRows) {
      ruleMap.set(String(row.code), {
        id: Number(row.id),
        priceCents: Number(row.price_cents),
        costCents: row.cost_cents === null ? null : Number(row.cost_cents),
      });
    }

    const insertItem = pricesDb.db.prepare(
      `INSERT INTO catalog_items (
        id, edition, collection, kind, code, name, team_code, team_name, rarity, is_foil,
        rule_id, override_price_cents, override_compare_at_cents, override_cost_cents,
        pricing_status, is_active, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 'priced', 1, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        team_code = excluded.team_code,
        team_name = excluded.team_name,
        rarity = excluded.rarity,
        is_foil = excluded.is_foil,
        kind = excluded.kind,
        updated_at = excluded.updated_at`,
    );

    let itemsSeeded = 0;
    let legacyMatches = 0;
    let overriddenItems = 0;

    for (const item of stickersById.values()) {
      const ruleCode = resolveRuleCodeForItem(item);
      const rule = ruleMap.get(ruleCode);
      if (!rule) throw new Error(`Regra padrão ausente para ${item.id}: ${ruleCode}`);

      let overridePriceCents: number | null = null;
      let overrideCostCents: number | null = null;

      const albumDefault = INITIAL_ALBUM_OVERRIDES_CENTS[item.id];
      if (albumDefault) {
        if (albumDefault.priceCents !== rule.priceCents) {
          overridePriceCents = albumDefault.priceCents;
        }
        if (albumDefault.costCents !== rule.costCents) {
          overrideCostCents = albumDefault.costCents;
        }
      } else {
        const legacy = findLegacyReferenceForItem(item, refs);
        if (legacy) {
          legacyMatches += 1;
          const legacyPrice = toCents(legacy.preco_venda);
          const legacyCost = toCents(legacy.preco_custo);
          if (legacyPrice !== null && legacyPrice !== rule.priceCents) {
            overridePriceCents = legacyPrice;
          }
          if (legacyCost !== null && legacyCost !== rule.costCents) {
            overrideCostCents = legacyCost;
          }
        }
      }

      if (overridePriceCents !== null) overriddenItems += 1;

      insertItem.run(
        item.id,
        item.edition,
        item.collection,
        resolveKind(item),
        item.code,
        item.name,
        item.teamCode,
        item.teamName,
        item.rarity ?? null,
        item.isFoil ? 1 : 0,
        rule.id,
        overridePriceCents,
        overrideCostCents,
        now,
      );
      itemsSeeded += 1;
    }

    pricesDb.setSetting('seed_completed_at', now, now);
    pricesDb.setSetting('show_public_prices', 'false', now);
    pricesDb.bumpCatalogVersion(now);
    pricesDb.appendLog({
      targetType: 'seed',
      targetId: 'initial_catalog',
      oldValue: null,
      newValue: {
        rulesSeeded: DEFAULT_PRICE_RULES.length,
        itemsSeeded,
        legacyMatches,
        overriddenItems,
      },
      reason: 'Carga inicial única (one-shot) do catálogo independente ArenaCards Escolher',
      actor: 'seed-once',
      createdAt: now,
    });

    return {
      skipped: false,
      rulesSeeded: DEFAULT_PRICE_RULES.length,
      itemsSeeded,
      legacyMatches,
      overriddenItems,
    };
  });
}

if (basename(process.argv[1] ?? '') === 'seed-once.ts') {
  const args = process.argv.slice(2);
  if (process.env.npm_config_dry_run || args.length > 1 || (args.length === 1 && args[0] !== '--force-reset')) {
    console.error('Uso: npm run prices:seed [-- --force-reset]');
    process.exit(1);
  }
  const forceReset = args[0] === '--force-reset';
  const db = openPricesDb();
  try {
    const result = runSeedOnce(db, { forceReset });
    console.log(
      result.skipped
        ? `Seed ignorado (banco já inicializado com ${result.itemsSeeded} itens). Use --force-reset apenas localmente.`
        : `Seed concluído: ${result.rulesSeeded} regras, ${result.itemsSeeded} itens (${result.legacyMatches} referenciados, ${result.overriddenItems} overrides).`,
    );
  } finally {
    db.close();
  }
}
