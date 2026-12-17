import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { editions, getTeamGroupsForPicker } from '../src/escolher/catalog';
import {
  COUNTRY_THEMES,
  SPECIALS_THEME,
  getAlbumPageTheme,
  getCountryStyle,
  getCountryTheme,
  matchesConfedFilter,
} from '../src/escolher/country-themes';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_CONFEDS = new Set(['CONMEBOL', 'CONCACAF', 'UEFA', 'CAF', 'AFC', 'OFC']);
const VALID_PATTERNS = new Set([
  'diamond',
  'stripes-vertical',
  'stripes-hoops',
  'checkers',
  'chevron',
  'zellige',
  'origami',
  'nordic-cross',
  'sash',
  'rays',
]);

const EXPECTED_TITLES: Record<string, number> = {
  BRA: 5,
  GER: 4,
  ARG: 3,
  FRA: 2,
  URU: 2,
  ENG: 1,
  ESP: 1,
};

function channelLuminance(byte: number): number {
  const srgb = byte / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string, label: string): number {
  assert.match(hex, HEX_RE, `${label}: cor hex inválida "${hex}" (esperado #rrggbb)`);
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

function contrastRatio(fg: string, bg: string, label: string): number {
  const l1 = relativeLuminance(fg, `${label} fg`);
  const l2 = relativeLuminance(bg, `${label} bg`);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('todas as 58 seleções das Copas 2026, 2022 e 2018 possuem identidade completa em COUNTRY_THEMES', () => {
  const catalogCodes = new Set<string>();
  for (const edition of editions) {
    const groups = getTeamGroupsForPicker(edition);
    const missing = groups.map((g) => g.code).filter((code) => !COUNTRY_THEMES[code]);
    assert.deepEqual(missing, [], `Seleções sem tema na Copa ${edition}: ${missing.join(', ')}`);
    for (const group of groups) catalogCodes.add(group.code);
  }

  assert.equal(catalogCodes.size, 58, 'O catálogo das 3 Copas deve somar exatamente 58 seleções únicas');
  assert.deepEqual(
    Object.keys(COUNTRY_THEMES).sort(),
    [...catalogCodes].sort(),
    'COUNTRY_THEMES deve cobrir exatamente as 58 seleções sem sobras ou faltas',
  );

  for (const [code, theme] of Object.entries(COUNTRY_THEMES)) {
    assert.equal(theme.code, code, `${code}: theme.code divergente`);
    assert.ok(theme.nickname.trim().length >= 2, `${code}: nickname vazio`);
    assert.ok(theme.motto.trim().length >= 8 && theme.motto.length <= 62, `${code}: motto fora do limite (${theme.motto.length} chars)`);
    assert.doesNotMatch(theme.motto, /https?:\/\/|wa\.me|R\$|\bwhatsapp\b/i, `${code}: motto contém link ou preço proibido`);
    assert.ok(VALID_CONFEDS.has(theme.confederation), `${code}: confederação inválida ${theme.confederation}`);
    assert.ok(VALID_PATTERNS.has(theme.pattern), `${code}: pattern inválido ${theme.pattern}`);
    assert.equal(theme.stripes.length, 3, `${code}: stripes deve ter 3 cores`);
    for (const [idx, stripe] of theme.stripes.entries()) {
      assert.match(stripe, HEX_RE, `${code}: stripes[${idx}] inválido (${stripe})`);
    }
    assert.match(theme.borderTint, HEX_RE, `${code}: borderTint inválido (${theme.borderTint})`);
    assert.match(theme.progressColor, HEX_RE, `${code}: progressColor inválido (${theme.progressColor})`);
  }
});

test('contraste matemático WCAG 2.2 AA (>= 4.5 e surfaceTint >= 11) aprovado nas 58 seleções', () => {
  const violations: string[] = [];

  for (const [code, theme] of Object.entries(COUNTRY_THEMES)) {
    const pairs: [string, string, string, number][] = [
      ['#ffffff vs bannerBg', '#ffffff', theme.bannerBg, 4.5],
      ['#ffffff vs bannerBg2', '#ffffff', theme.bannerBg2, 4.5],
      ['bannerAccent vs bannerBg', theme.bannerAccent, theme.bannerBg, 4.5],
      ['#172821 vs surfaceTint', '#172821', theme.surfaceTint, 11.0],
      ['solidInk vs solidBg', theme.solidInk, theme.solidBg, 4.5],
      ['solidInk vs solidHover', theme.solidInk, theme.solidHover, 4.5],
      ['solidMuted vs solidBg', theme.solidMuted, theme.solidBg, 4.5],
      ['badgeInk vs badgeBg', theme.badgeInk, theme.badgeBg, 4.5],
    ];

    for (const [label, fg, bg, minRatio] of pairs) {
      const ratio = contrastRatio(fg, bg, `${code} (${label})`);
      if (ratio < minRatio) {
        violations.push(`${code} [${label}]: ${fg} sobre ${bg} = ${ratio.toFixed(2)} (mínimo ${minRatio})`);
      }
    }
  }

  assert.deepEqual(violations, [], `Violações de contraste WCAG detectadas:\n${violations.join('\n')}`);
});

test('títulos mundiais FIFA exatos e utilitários de estilo/filtro', () => {
  for (const [code, theme] of Object.entries(COUNTRY_THEMES)) {
    const expected = EXPECTED_TITLES[code] ?? 0;
    assert.equal(theme.titles, expected, `${code}: esperado ${expected} título(s), recebido ${theme.titles}`);
  }

  assert.equal(getCountryTheme(undefined), undefined);
  assert.equal(getCountryTheme('FWC'), undefined);
  assert.equal(getCountryStyle(undefined), undefined);

  const braTheme = getCountryTheme('BRA');
  assert.ok(braTheme);
  const style = getCountryStyle(braTheme) as Record<string, string>;
  const expectedVars = [
    '--team-banner-bg',
    '--team-banner-bg-2',
    '--team-banner-accent',
    '--team-surface',
    '--team-border',
    '--team-solid-bg',
    '--team-solid-hover',
    '--team-solid-ink',
    '--team-solid-muted',
    '--team-badge-bg',
    '--team-badge-ink',
    '--team-progress',
    '--team-stripe-1',
    '--team-stripe-2',
    '--team-stripe-3',
  ];
  for (const cssVar of expectedVars) {
    assert.match(style[cssVar] ?? '', HEX_RE, `Variável CSS ausente ou inválida: ${cssVar}`);
  }

  assert.equal(matchesConfedFilter('BRA', 'americas', 0), true);
  assert.equal(matchesConfedFilter('MEX', 'americas', 0), true);
  assert.equal(matchesConfedFilter('FRA', 'europe', 0), true);
  assert.equal(matchesConfedFilter('MAR', 'africa', 0), true);
  assert.equal(matchesConfedFilter('JPN', 'asia-oceania', 0), true);
  assert.equal(matchesConfedFilter('NZL', 'asia-oceania', 0), true);
  assert.equal(matchesConfedFilter('AUS', 'asia-oceania', 0), true);
  assert.equal(matchesConfedFilter('BRA', 'picked', 0), false);
  assert.equal(matchesConfedFilter('BRA', 'picked', 3), true);
});

test('SPECIALS_THEME mantém contraste WCAG 2.2 AA sem poluir COUNTRY_THEMES', () => {
  assert.equal('FWC' in COUNTRY_THEMES, false);
  assert.equal(getCountryTheme('FWC'), undefined);
  assert.equal(getAlbumPageTheme('FWC'), SPECIALS_THEME);
  assert.equal(getAlbumPageTheme('BRA'), getCountryTheme('BRA'));
  assert.equal(getAlbumPageTheme(undefined), undefined);

  const pairs: [string, string, string, number][] = [
    ['#ffffff vs bannerBg', '#ffffff', SPECIALS_THEME.bannerBg, 4.5],
    ['#ffffff vs bannerBg2', '#ffffff', SPECIALS_THEME.bannerBg2, 4.5],
    ['bannerAccent vs bannerBg', SPECIALS_THEME.bannerAccent, SPECIALS_THEME.bannerBg, 4.5],
    ['#172821 vs surfaceTint', '#172821', SPECIALS_THEME.surfaceTint, 11.0],
    ['solidInk vs solidBg', SPECIALS_THEME.solidInk, SPECIALS_THEME.solidBg, 4.5],
    ['solidInk vs solidHover', SPECIALS_THEME.solidInk, SPECIALS_THEME.solidHover, 4.5],
    ['solidMuted vs solidBg', SPECIALS_THEME.solidMuted, SPECIALS_THEME.solidBg, 4.5],
    ['badgeInk vs badgeBg', SPECIALS_THEME.badgeInk, SPECIALS_THEME.badgeBg, 4.5],
  ];
  for (const [label, fg, bg, minRatio] of pairs) {
    const ratio = contrastRatio(fg, bg, `SPECIALS (${label})`);
    assert.ok(ratio >= minRatio, `SPECIALS [${label}]: ${ratio.toFixed(2)} < ${minRatio}`);
  }

  const style = getCountryStyle(SPECIALS_THEME) as Record<string, string>;
  assert.match(style['--team-banner-bg'] ?? '', HEX_RE);
  assert.match(style['--team-stripe-2'] ?? '', HEX_RE);
});

test('.album-photo trava a célula de grid e impede overflow vertical em retratos, horizontais e sideways', () => {
  const css = readFileSync(new URL('../src/escolher/country-themes.css', import.meta.url), 'utf8');
  assert.match(css, /\.album-photo\s*\{[^}]*--album-photo-h:\s*104px[^}]*grid-template:\s*minmax\(0,\s*1fr\)\s*\/\s*minmax\(0,\s*1fr\)/s);
  assert.match(css, /\.album-photo\s+\.photo-frame\s*\{[^}]*height:\s*100%[^}]*min-height:\s*0[^}]*aspect-ratio:\s*auto/s);
  assert.match(css, /\.album-photo\s+\.photo-frame\.sideways\s*\{[^}]*width:\s*min\(100%,\s*var\(--album-photo-h\)\)[^}]*aspect-ratio:\s*1/s);
});
