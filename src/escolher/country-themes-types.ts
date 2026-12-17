export type Confederation = 'CONMEBOL' | 'CONCACAF' | 'UEFA' | 'CAF' | 'AFC' | 'OFC';

export type CountryPattern =
  | 'diamond'
  | 'stripes-vertical'
  | 'stripes-hoops'
  | 'checkers'
  | 'chevron'
  | 'zellige'
  | 'origami'
  | 'nordic-cross'
  | 'sash'
  | 'rays';

export interface TeamPaletteTokens {
  pattern: CountryPattern;
  bannerBg: string;
  bannerBg2: string;
  bannerAccent: string;
  surfaceTint: string;
  borderTint: string;
  solidBg: string;
  solidHover: string;
  solidInk: string;
  solidMuted: string;
  badgeBg: string;
  badgeInk: string;
  progressColor: string;
  stripes: readonly [string, string, string];
}

export interface CountryThemeData extends TeamPaletteTokens {
  code: string;
  nickname: string;
  confederation: Confederation;
  titles: number;
  hostEditions?: readonly ('2018' | '2022' | '2026')[];
  debutEdition?: '2018' | '2022' | '2026';
  motto: string;
}

export type ConfedFilter = 'all' | 'picked' | 'americas' | 'europe' | 'africa' | 'asia-oceania';
