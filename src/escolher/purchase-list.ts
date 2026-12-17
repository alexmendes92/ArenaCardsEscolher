import { editions, stickersById, type Edition } from './catalog';
import { maxQuantity, parseSelection, type Selection, type SelectionEntry } from './selection';

export function parsePurchaseList(raw: string, base: Edition, selection: Selection = {}) {
  const entries = new Map<string, SelectionEntry>();
  const limits = new Set<string>();
  const pending: string[] = [];
  const suggestedTokens = new Set<string>();
  const suggestions: { token: string; edition: Edition; item: SelectionEntry }[] = [];
  let year = base;
  let lines: string[] = [];
  let explicit = false;
  let unsupported = '';
  function flush() {
    if (unsupported) {
      pending.push([unsupported, ...lines].join('\n'));
      unsupported = '';
      lines = [];
      return;
    }
    if (!lines.length) return;
    // C4 é código oficial de 2022, mas o parser legado também o aceita como CC4 em 2026.
    // Um cabeçalho explícito vence. Sem ele, a escolha é do cliente.
    const input = lines.join('\n');
    const checked = explicit || year !== '2026' ? input : input.replace(
      /\b(?:(\d{1,2})[x*][ \t]*)?C(\d{1,2})(?:[ \t]*[x*](\d{1,2}))?\b/gi,
      (token: string, before: string, n: string, after: string) => {
        const current = stickersById.get('2026-CC' + Number(n));
        const earlier = stickersById.get('2022-C' + Number(n));
        const quantity = Number(before ?? after ?? '1');
        if (!current || !earlier || !quantity || (before && after)) return token;
        // Guardar cada ocorrência antes do próximo cabeçalho, mas exibir só um par de opções.
        pending.push(token);
        if (!suggestedTokens.has(token)) {
          suggestedTokens.add(token);
          for (const sticker of [earlier, current]) {
            suggestions.push({ token, edition: sticker.edition, item: { sticker, quantity } });
          }
        }
        return ' ';
      });
    const parsed = parseSelection(checked, year, id => limits.add(id));
    lines = [];
    for (const { sticker, quantity } of parsed.items) {
      if (sticker.collection === 'albums') { pending.push(sticker.code); continue; }
      const total = quantity + (entries.get(sticker.id)?.quantity ?? 0);
      if ((selection[sticker.id] ?? 0) + total > maxQuantity) limits.add(sticker.id);
      entries.set(sticker.id, { sticker, quantity: Math.min(maxQuantity, total) });
    }
    for (const token of parsed.unrecognized) {
      pending.push(explicit ? 'Copa ' + year + ':\n' + token : token);
      if (explicit || suggestedTokens.has(token)) continue;
      suggestedTokens.add(token);
      if (!/^(?:\d{1,2}x\s*)?(?:[a-z]{1,5}\d{1,3}|\d{1,3}X?)$/i.test(token)) continue;
      const matches = editions.filter(e => e !== year).flatMap(edition => {
        const result = parseSelection(token, edition);
        return result.items.length === 1 && result.items[0].sticker.collection !== 'albums' && !result.unrecognized.length ? [{ token, edition, item: result.items[0] }] : [];
      });
      if (matches.length === 1) suggestions.push(matches[0]);
    }
  }
  for (const line of raw.split(/\r?\n/)) {
    const header = line.match(/^\s*Copa\s+(\d{4})\s*:\s*(.*)$/i);
    if (!header) { lines.push(line); continue; }
    flush();
    const supported = editions.find(y => y === header[1]);
    if (!supported) {
      unsupported = line;
      continue;
    }
    year = supported;
    explicit = true;
    if (header[2]) lines.push(header[2]);
  }
  flush();
  const items: SelectionEntry[] = [];
  for (const { sticker, quantity } of entries.values()) {
    const available = maxQuantity - (selection[sticker.id] ?? 0);
    if (available > 0) items.push({ sticker, quantity: Math.min(available, quantity) });
  }
  return { items, unrecognized: pending, suggestions, limits: [...limits] };
}

export function mergePurchase(selection: Selection, entries: SelectionEntry[]) {
  const next = { ...selection };
  for (const { sticker, quantity } of entries) next[sticker.id] = Math.min(maxQuantity, (next[sticker.id] ?? 0) + quantity);
  return next;
}
