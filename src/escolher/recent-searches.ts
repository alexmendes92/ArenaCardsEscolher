import { normalize } from './catalog';

const KEY = 'arenacards:buscas-recentes:v1';
const MAX_RECENT = 6;

function validList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    const norm = normalize(trimmed);
    if (norm.length < 2 || seen.has(norm)) continue;
    seen.add(norm);
    out.push(trimmed);
    if (out.length >= MAX_RECENT) break;
  }
  return out;
}

export function readRecent(): string[] {
  try {
    if (typeof globalThis.localStorage === 'undefined') return [];
    const raw = globalThis.localStorage.getItem(KEY);
    if (!raw) return [];
    return validList(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function pushRecent(term: string): string[] {
  const trimmed = term.trim();
  const norm = normalize(trimmed);
  if (norm.length < 2) return readRecent();
  const current = readRecent().filter((item) => normalize(item) !== norm);
  const next = [trimmed, ...current].slice(0, MAX_RECENT);
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(KEY, JSON.stringify(next));
    }
  } catch {
    // WebViews restritas ou quota cheia não devem quebrar a busca.
  }
  return next;
}

export function clearRecent(): void {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.removeItem(KEY);
    }
  } catch {
    // Ignora falha de armazenamento.
  }
}
