import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');

export function palette(admin = false) {
  const path = admin ? 'src/admin/admin.css' : 'src/escolher/style.css';
  const css = readFileSync(resolve(root, path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const colors = {};
  for (const [, block] of css.matchAll(/:root\s*\{([^{}]*)\}/g)) {
    for (const [, key, hex] of block.matchAll(/--ac-([\w-]+)\s*:\s*(#[\da-f]{6})\s*(?:;|$)/gi)) {
      colors[key] = hex;
    }
  }
  if (!colors.bg) throw new Error('Não encontrei cores sólidas em :root de ' + path);
  return colors;
}

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(part => {
    const c = parseInt(part, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(colors, ink, paper, min = 4.5) {
  const [fg, bg] = [ink, paper].map(key => {
    const hex = colors[key.replace(/^--ac-/, '')] ?? key;
    if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error('Use token --ac-* existente ou #RRGGBB. Recebido: ' + key);
    return hex;
  });
  const [a, b] = [luminance(fg), luminance(bg)];
  const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  return { ink, paper, fg, bg, ratio: +ratio.toFixed(3), min, ok: ratio >= min };
}

export function matrix(admin = false) {
  const colors = palette(admin);
  const danger = admin ? 'danger' : 'feedback-danger';
  const gold = admin ? 'gold' : 'brand-accent';
  const pairs = [
    ['ink', 'bg'], ['ink', 'surface'], ['ink-muted', 'surface'], ['ink-muted', 'bg'],
    ['ink-muted', 'surface-muted'], ['cta-ink', 'cta-bg'], ['cta-ink', 'cta-hover'],
    ['surface', 'brand-primary'], ['legend-ink', 'legend-bg'], [gold + '-ink', gold + '-bg'],
    [danger, 'surface'], [danger + '-ink', danger + '-bg'],
    ['border-strong', 'surface', 3], ['border-strong', 'bg', 3],
    ['focus-ring', 'bg', 3], ['focus-ring', 'surface', 3], ['cta-bg', 'brand-primary', 3],
  ];
  return pairs.map(pair => contrast(colors, ...pair));
}
