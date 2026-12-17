import type { CSSProperties } from 'react';
import { SPECIALS_PAGE_CODE } from './catalog';
import { COUNTRY_THEMES_EAST } from './country-themes-east';
import type {
  ConfedFilter,
  Confederation,
  CountryPattern,
  CountryThemeData,
  TeamPaletteTokens,
} from './country-themes-types';
import { COUNTRY_THEMES_WEST } from './country-themes-west';

export type { ConfedFilter, Confederation, CountryPattern, CountryThemeData, TeamPaletteTokens };

export const COUNTRY_THEMES: Record<string, CountryThemeData> = {
  ...COUNTRY_THEMES_WEST,
  ...COUNTRY_THEMES_EAST,
};

// Paleta editorial dedicada para a página de abertura do álbum (Especiais / FWC),
// mantida fora de COUNTRY_THEMES para preservar a integridade estrita das 58 seleções.
export const SPECIALS_THEME: TeamPaletteTokens = {
  pattern: 'rays',
  bannerBg: '#0f3527',
  bannerBg2: '#3a2b07',
  bannerAccent: '#f7d459',
  surfaceTint: '#fcf9ee',
  borderTint: '#dfc982',
  solidBg: '#0f3527',
  solidHover: '#164634',
  solidInk: '#f7d459',
  solidMuted: '#f2e8c4',
  badgeBg: '#f5c842',
  badgeInk: '#0f3527',
  progressColor: '#b67c10',
  stripes: ['#0f3527', '#f5c842', '#b67c10'],
};

type CountryCssVars = CSSProperties & Record<`--team-${string}`, string>;

const styleCache = new WeakMap<TeamPaletteTokens, CSSProperties>();

export function getCountryTheme(teamCode?: string): CountryThemeData | undefined {
  if (!teamCode) return undefined;
  return COUNTRY_THEMES[teamCode];
}

export function getAlbumPageTheme(pageCode?: string): TeamPaletteTokens | undefined {
  if (!pageCode) return undefined;
  if (pageCode === SPECIALS_PAGE_CODE) return SPECIALS_THEME;
  return COUNTRY_THEMES[pageCode];
}

export function getCountryStyle(theme?: TeamPaletteTokens): CSSProperties | undefined {
  if (!theme) return undefined;
  let style = styleCache.get(theme);
  if (!style) {
    const vars: CountryCssVars = {
      '--team-banner-bg': theme.bannerBg,
      '--team-banner-bg-2': theme.bannerBg2,
      '--team-banner-accent': theme.bannerAccent,
      '--team-surface': theme.surfaceTint,
      '--team-border': theme.borderTint,
      '--team-solid-bg': theme.solidBg,
      '--team-solid-hover': theme.solidHover,
      '--team-solid-ink': theme.solidInk,
      '--team-solid-muted': theme.solidMuted,
      '--team-badge-bg': theme.badgeBg,
      '--team-badge-ink': theme.badgeInk,
      '--team-progress': theme.progressColor,
      '--team-stripe-1': theme.stripes[0],
      '--team-stripe-2': theme.stripes[1],
      '--team-stripe-3': theme.stripes[2],
    };
    style = vars;
    styleCache.set(theme, style);
  }
  return style;
}

export function matchesConfedFilter(teamCode: string, filter: ConfedFilter, pickedCount: number): boolean {
  if (filter === 'all') return true;
  if (filter === 'picked') return pickedCount > 0;
  const confed = getCountryTheme(teamCode)?.confederation;
  if (filter === 'americas') return confed === 'CONMEBOL' || confed === 'CONCACAF';
  if (filter === 'europe') return confed === 'UEFA';
  if (filter === 'africa') return confed === 'CAF';
  if (filter === 'asia-oceania') return confed === 'AFC' || confed === 'OFC';
  return true;
}
