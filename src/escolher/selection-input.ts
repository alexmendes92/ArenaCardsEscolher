import { parseStickerInput } from '../lib/parser';
import type { LegendRarity } from '../types/sticker';
import { findAlbumProductByCode } from './albums';
import { editions, getCatalogForPicker, legendId, normalize, stickersById } from './catalog';
import type { Edition, PickerSticker } from './catalog';
import { isValidQuantity, maxQuantity, type SelectionEntry } from './selection-model';

const codesByEdition: Record<'2022' | '2026', Map<string, PickerSticker>> = {
  '2022': new Map(getCatalogForPicker('2022').flatMap(sticker =>
    (sticker.aliases ?? []).map(alias => [alias.toUpperCase(), sticker] as const))),
  '2026': new Map(getCatalogForPicker('2026').flatMap(sticker =>
    (sticker.aliases ?? []).map(alias => [alias.toUpperCase(), sticker] as const))),
};
const idsByEdition: Record<Edition, Map<string, PickerSticker>> = {
  '2018': new Map(),
  '2022': new Map(),
  '2026': new Map(),
};
for (const sticker of stickersById.values()) {
  idsByEdition[sticker.edition].set(sticker.id.toUpperCase(), sticker);
}
const editionHeaderPattern = /^Copa\s+(2026|2022|2018)\s*:$/i;
const formatBoilerplatePattern = /^(?:Ol[aá],\s*ArenaCards!\s*Gostaria de cotar\b.*|Podem confirmar disponibilidade e valor,\s*por favor\??|Subtotal estimado:.*|Valores sob consulta\b.*)$/i;
const rarityWords: Record<string, LegendRarity> = {
  base: 'base',
  lilas: 'base',
  roxa: 'base',
  bordo: 'bordo',
  bronze: 'bronze',
  prata: 'prata',
  ouro: 'ouro',
};

// Os atalhos do parser compartilhado não têm a mesma numeração em todas as edições.
// Resolver nomes pelo álbum escolhido, nunca pelo número de outra Copa.
function indexPlayers(edition: Edition) {
  const names = new Map<string, string | null>();
  for (const sticker of getCatalogForPicker(edition)) {
    if (sticker.collection !== 'teams' || sticker.name.endsWith('da seleção')) continue;
    const name = normalize(sticker.name);
    for (const key of new Set([name.replace(/\s/g, ''), name.split(' ').at(-1)!])) {
      names.set(key, names.has(key) ? null : sticker.code);
    }
  }
  return names;
}

function cleanLookupKey(value: string) {
  return normalize(value).replace(/[^a-z0-9]/g, '');
}

function defaultLegendRarity(edition: '2022' | '2026'): LegendRarity {
  return edition === '2022' ? 'bordo' : 'base';
}

function indexLegends(edition: '2022' | '2026') {
  const byCode = new Map<string, PickerSticker>();
  const byName = new Map<string, PickerSticker | null>();
  const baseRarity = defaultLegendRarity(edition);
  for (const sticker of getCatalogForPicker(edition)) {
    if (sticker.type !== 'legend' || (sticker.rarity ?? baseRarity) !== baseRarity) continue;
    const upperCode = sticker.code.toUpperCase();
    byCode.set(upperCode, sticker);
    const unpadded = upperCode.replace(/^([A-Z]+)0+(\d+)$/, '$1$2');
    if (unpadded !== upperCode) byCode.set(unpadded, sticker);

    const player = normalize(sticker.name.replace(/\s*\([^)]+\)$/, ''));
    const last = cleanLookupKey(player.split(/\s+/).at(-1) ?? '');
    const stockKey = sticker.aliases?.[1]?.split('-')[1];
    const keys = new Set<string>([cleanLookupKey(player)]);
    if (last.length >= 3) keys.add(last);
    if (sticker.alternateName) keys.add(cleanLookupKey(sticker.alternateName));
    if (stockKey) keys.add(cleanLookupKey(stockKey));
    for (const key of keys) {
      if (key) byName.set(key, byName.has(key) ? null : sticker);
    }
  }
  return { byCode, byName };
}

const players = { '2018': indexPlayers('2018'), '2022': indexPlayers('2022'), '2026': indexPlayers('2026') };
const legendsByEdition = { '2022': indexLegends('2022'), '2026': indexLegends('2026') };
const aliases = new Map(Object.entries({
  vini: 'vinicius', vinijr: 'vinicius', viniciusjunior: 'vinicius', viniciusjr: 'vinicius',
  neymar: 'neymarjr', neymarjunior: 'neymarjr', njr: 'neymarjr',
  cr7: 'cristianoronaldo', cristiano: 'cristianoronaldo',
  lamine: 'lamineyamal', debruyne: 'kevindebruyne',
  lewa: 'robertlewandowski', gioreyna: 'giovannireyna',
}));

function playerCode(token: string, edition: Edition) {
  const key = normalize(token).replace(/\s/g, '');
  const name = aliases.get(key) ?? key;
  return name === 'vinicius'
    ? players[edition].get('viniciusjunior') ?? players[edition].get('viniciusjr')
    : players[edition].get(name);
}

function resolveLegend(token: string, edition: '2022' | '2026'): PickerSticker | undefined {
  const index = legendsByEdition[edition];
  const trimmed = token.trim();
  const normalizedCode = trimmed.toUpperCase().replace(new RegExp(`^${edition}-`), '');
  const byCode = index.byCode.get(normalizedCode);
  if (byCode) return byCode;
  const key = cleanLookupKey(trimmed);
  const aliased = aliases.get(key) ?? key;
  if (aliased === 'vinicius') {
    return index.byName.get('viniciusjunior')
      ?? index.byName.get('viniciusjr')
      ?? index.byCode.get('VJ');
  }
  return index.byName.get(aliased) ?? undefined;
}

function parseQuantityValue(rawQty: string): number | null {
  if (!/^\d+$/.test(rawQty)) return null;
  const parsed = Number(rawQty);
  return isValidQuantity(parsed) ? parsed : null;
}

function strip2018Token(rawToken: string): string {
  return rawToken.replace(/^[([{"']+|[.,!?;:)\]}"']+$/g, '').replace(/^2018-(?=[A-Z0-9])/i, '');
}

function parse2018(
  chunk: string,
  add: (id: string, quantity: number, token: string) => void,
  addUnrecognized: (token: string) => void,
) {
  // 355 e 355x são cromos distintos. Não confundir o sufixo de atualização com uma quantidade.
  const tokens = chunk
    .toUpperCase()
    .split(/\s+/)
    .map(strip2018Token)
    .filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    let token = tokens[i];
    let quantity = 1;

    // Multiplicador prefixado (ex.: "2x 355", "2x355x", "123x 355", "0x 355")
    const prefixMult = token.match(/^(\d+)[X*](.*)$/);
    if (prefixMult && !stickersById.has('2018-' + token)) {
      const qty = parseQuantityValue(prefixMult[1]);
      const target = (prefixMult[2] || tokens[i + 1] || '').replace(/^2018-(?=[A-Z0-9])/i, '');
      if (!prefixMult[2] && tokens[i + 1]) i++;
      if (qty === null) {
        addUnrecognized(prefixMult[2] ? token : [token, target].filter(Boolean).join(' '));
        continue;
      }
      quantity = qty;
      token = target || token;
    } else if (/^\d+$/.test(token) && tokens[i + 1] && /^[X*]$/i.test(tokens[i + 1]) && tokens[i + 2]) {
      // Forma espaçada "2 x 355" ou "123 x 355"
      const qty = parseQuantityValue(token);
      const rawPair = token + ' ' + tokens[i + 1] + ' ' + tokens[i + 2];
      const target = tokens[i + 2].replace(/^2018-(?=[A-Z0-9])/i, '');
      i += 2;
      if (qty === null) {
        addUnrecognized(rawPair);
        continue;
      }
      quantity = qty;
      token = target;
    } else {
      // Multiplicador sufixado (ex.: "355 x2", "355x x2", "355 x 2", "355 x123")
      const next = tokens[i + 1];
      const trailAttached = next?.match(/^[X*](\d+)$/);
      if (trailAttached) {
        const qty = parseQuantityValue(trailAttached[1]);
        i++;
        if (qty === null) {
          addUnrecognized(token + ' ' + next);
          continue;
        }
        quantity = qty;
      } else if (next && /^[X*]$/.test(next) && tokens[i + 2] && /^\d+$/.test(tokens[i + 2])) {
        const qty = parseQuantityValue(tokens[i + 2]);
        const rawGroup = token + ' ' + next + ' ' + tokens[i + 2];
        i += 2;
        if (qty === null) {
          addUnrecognized(rawGroup);
          continue;
        }
        quantity = qty;
      }
    }

    add('2018-' + token, quantity, token);
  }
}

// Tente o sufixo primeiro, como no texto exportado. A entrada livre também aceita “ouro LM”.
function coloredLegendId(value: string, edition: '2022' | '2026') {
  function lookup(player: string, color: string) {
    const word = normalize(color);
    const rarity = word === 'base' ? defaultLegendRarity(edition) : rarityWords[word];
    if (!rarity) return;
    const sticker = resolveLegend(player, edition);
    return sticker && legendId(sticker, rarity);
  }

  const suffix = value.match(/^(.+?)\s+(\S+)$/);
  if (!suffix) return;
  const id = lookup(suffix[1], suffix[2]);
  if (id) return id;
  const prefix = value.match(/^(\S+)\s+(.+)$/);
  return prefix && lookup(prefix[2], prefix[1]);
}

function extractEdgeMultiplier(chunk: string, edition: Edition) {
  function multiplier(raw: string, rest: string) {
    const quantity = parseQuantityValue(raw);
    return { quantity: quantity ?? 0, rest: rest.trim(), invalid: quantity === null };
  }

  const lead = chunk.match(/^(\d+)\s*[x*]\s*(.+)$/i);
  if (lead && !(edition === '2018' && stickersById.has('2018-' + chunk.toUpperCase()))) {
    return multiplier(lead[1], lead[2]);
  }
  const trail = chunk.match(/^(.+?)\s+[x*]\s*(\d+)$/i);
  return trail ? multiplier(trail[2], trail[1]) : { quantity: 1, rest: chunk, invalid: false };
}

export function parseSelection(raw: string, edition: Edition, onLimit?: (id: string) => void) {
  const items = new Map<string, SelectionEntry>();
  const unrecognized = new Set<string>();
  function add(id: string, quantity: number, token: string) {
    const sticker = stickersById.get(id);
    if (!sticker || quantity < 1) unrecognized.add(token);
    else {
      const total = (items.get(id)?.quantity ?? 0) + quantity;
      if (total > maxQuantity) onLimit?.(id);
      items.set(id, { sticker, quantity: Math.min(maxQuantity, total) });
    }
  }

  const lines = raw.split(/\r?\n+/);
  const chunks: string[] = [];
  let sectionEdition: Edition | null = null;
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const headerMatch = trimmed.match(editionHeaderPattern);
    if (headerMatch) {
      sectionEdition = headerMatch[1] as Edition;
      continue;
    }
    if (formatBoilerplatePattern.test(trimmed)) continue;
    if (sectionEdition && sectionEdition !== edition) {
      const codePart = trimmed.split(' — ')[0]?.trim() || trimmed;
      unrecognized.add(`Copa ${sectionEdition}: ${codePart}`);
      continue;
    }
    if (trimmed.includes(' — ')) {
      chunks.push(trimmed);
    } else {
      for (const block of trimmed.split(/[|;]+/)) {
        for (const piece of block.split(/[,]+/)) {
          chunks.push(piece);
        }
      }
    }
  }

  const groups: string[][] = [[]];
  for (const part of chunks) {
    // Uma linha copiada contém código e nome: não contar o mesmo jogador duas vezes.
    const [input, description] = part.trim().split(' — ');
    // Só as Legends têm uma cor depois do nome; em especiais esse campo pode ser um código.
    const color = description?.includes('(Extra Sticker Legend)') ? description.split(' · ')[1] : undefined;
    let chunk = (color ? input + ' ' + color : input).trim();
    if (!chunk) continue;

    const edge = extractEdgeMultiplier(chunk, edition);
    const leadQty = edge.quantity;
    const leadRest = edge.rest;

    const directById = idsByEdition[edition].get(leadRest.replace(/^[([{"']+|[.,!?;:)\]}"']+$/g, '').toUpperCase());
    if (directById) {
      if (edge.invalid) unrecognized.add(part.trim());
      else add(directById.id, leadQty, part.trim());
      continue;
    }

    const album = findAlbumProductByCode(leadRest, edition);
    if (album) {
      if (edge.invalid) unrecognized.add(part.trim());
      else add(album.id, leadQty, part.trim());
      continue;
    }

    if (edition !== '2018') {
      const legend = coloredLegendId(leadRest, edition);
      if (legend) {
        if (edge.invalid) unrecognized.add(part.trim());
        else add(legend, leadQty, part.trim());
        continue;
      }
    }

    const byName = playerCode(leadRest, edition);
    if (byName) {
      if (edge.invalid) unrecognized.add(part.trim());
      else add(edition + '-' + byName, leadQty, part.trim());
      continue;
    }
    if (editions.some(year => playerCode(leadRest, year))) {
      unrecognized.add(edge.invalid ? part.trim() : leadRest);
      continue;
    }

    if (edition === '2018') {
      const copied = description && input.match(/^(\d{1,2})x\s+(\w+)$/i);
      if (copied) {
        add('2018-' + copied[2].toUpperCase(), Number(copied[1]), copied[2]);
        continue;
      }
      parse2018(chunk, add, (token) => unrecognized.add(token));
      continue;
    }
    chunk = chunk.replace(
      new RegExp(`\\b(?:(\\d+)\\s*[x*]\\s*)?(${edition}-[A-Za-z0-9-]+)(?:\\s*[x*]\\s*(\\d+))?\\b`, 'gi'),
      (token, preQty, idCode, postQty) => {
        const sticker = idsByEdition[edition].get(String(idCode).toUpperCase());
        if (!sticker) return token;
        const rawQty = preQty ?? postQty;
        const qty = rawQty ? parseQuantityValue(rawQty) : 1;
        if (qty === null || (preQty && postQty)) {
          unrecognized.add(token.trim());
          return ' ';
        }
        add(sticker.id, qty, token.trim());
        return ' ';
      },
    );
    if (!chunk.trim()) continue;
    if (edition === '2026') {
      // Resolver a referência inteira antes de converter "Roxa" em "base".
      chunk = chunk.replace(
        /\b(?:(\d+)\s*[x*]\s*)?(KAS12|LEG(?:\d+|-\w+)-\w+)(?:\s*[x*]\s*(\d+))?\b/gi,
        (token, preQty, code, postQty) => {
          const rawQty = preQty ?? postQty;
          const qty = rawQty ? parseQuantityValue(rawQty) : 1;
          if (qty === null || (preQty && postQty)) {
            unrecognized.add(token.trim());
            return ' ';
          }
          const sticker = codesByEdition['2026'].get(code.toUpperCase());
          if (sticker) add(sticker.id, qty, token);
          else unrecognized.add(token);
          return ' ';
        },
      );
      chunk = chunk.replace(/\b(lil[aá]s|roxa)\b/gi, 'base');
    } else {
      chunk = chunk.replace(
        /\b(?:(\d+)\s*[x*]\s*)?((?:2022-)?EXTRA(?:\d{1,2}|-[A-Z0-9]+)-(?:BORD[OÔ]|BASE|BRONZE|PRATA|OURO))(?:\s*[x*]\s*(\d+))?\b/gi,
        (token, preQty, code, postQty) => {
          const rawQty = preQty ?? postQty;
          const qty = rawQty ? parseQuantityValue(rawQty) : 1;
          if (qty === null || (preQty && postQty)) {
            unrecognized.add(token.trim());
            return ' ';
          }
          const key = normalize(code)
            .toUpperCase()
            .replace(/^2022-/, '')
            .replace(/^EXTRA(\d)-/, 'EXTRA0$1-')
            .replace(/-BASE$/, '-BORDO');
          const sticker = codesByEdition['2022'].get(key);
          if (sticker) add(sticker.id, qty, token);
          else unrecognized.add(token);
          return ' ';
        },
      );
      // O parser compartilhado só entende prefixos de 2 a 4 letras. Em 2022 a Coca usa apenas C.
      chunk = chunk.replace(
        /\b(?:(\d+)\s*[x*]\s*)?C\s*0*(\d+)(?:\s*[x*]\s*(\d+))?\b/gi,
        (token, preQty, num, postQty) => {
          const rawQty = preQty ?? postQty;
          const qty = rawQty ? parseQuantityValue(rawQty) : 1;
          if (qty === null || (preQty && postQty)) {
            unrecognized.add(token.trim());
            return ' ';
          }
          add('2022-C' + num, qty, token);
          return ' ';
        },
      );
    }
    chunk = chunk.replace(/\b([1-9]\d?)\s*([x*])\s*(?=[A-Za-z0-9])/g, '$1$2');
    if (!chunk.trim()) continue;
    if (/\b(base|bronze|prata|ouro|bord[oô])\b/i.test(chunk) && groups.at(-1)?.length) groups.push([]);
    groups.at(-1)?.push(chunk);
  }
  for (const group of groups) {
    if (edition === '2018' || !group.length) continue;
    const parsed = parseStickerInput(group.join(', '), edition);
    parsed.unrecognized.forEach((code) => unrecognized.add(code));
    for (const item of parsed.items) {
      const { sticker, originalToken, quantity } = item;
      if (sticker.type === 'legend') {
        const rawRarity = item.rarity ?? defaultLegendRarity(edition);
        const rarity = edition === '2022' && rawRarity === 'base' ? 'bordo' : rawRarity;
        add(legendId(sticker, rarity), quantity, originalToken);
      } else if (/^[A-Z]+$|^CR7$/i.test(originalToken)) {
        const resolved = playerCode(originalToken, edition);
        add(resolved ? edition + '-' + resolved : '', quantity, originalToken);
      } else {
        add(sticker.id, quantity, originalToken);
      }
    }
  }
  return { items: [...items.values()], unrecognized: [...unrecognized] };
}
