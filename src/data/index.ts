import type { StickerItem, TeamGroup, CopaEdition } from '../types/sticker';
import { buildTeams2026Groups } from './teams-2026';
import { PANINI_LOGO_2026, FIFA_SPECIALS_2026, COCA_COLA_2026 } from './specials-2026';
import { buildLegends2026Stickers, buildLegends2022Stickers } from './legends-catalog';
import { buildTeams2022Groups, SPECIALS_2022 } from './teams-2022';

export const TEAMS_2026 = buildTeams2026Groups();
export const LEGENDS_2026 = buildLegends2026Stickers();
export const TEAMS_2022 = buildTeams2022Groups();
export const LEGENDS_2022 = buildLegends2022Stickers();

// Coleção completa de todos os cromos de 2026
export const ALL_STICKERS_2026: StickerItem[] = [
  PANINI_LOGO_2026,
  ...FIFA_SPECIALS_2026,
  ...COCA_COLA_2026,
  ...LEGENDS_2026,
  ...TEAMS_2026.flatMap((t) => t.stickers),
];

// Coleção completa de todos os cromos de 2022
export const ALL_STICKERS_2022: StickerItem[] = [
  ...SPECIALS_2022,
  ...LEGENDS_2022,
  ...TEAMS_2022.flatMap((t) => t.stickers),
];

// Mapa rápido normalizado de Código -> StickerItem
const catalogMap2026 = new Map<string, StickerItem>();
const catalogMap2022 = new Map<string, StickerItem>();

for (const s of ALL_STICKERS_2026) {
  const code = s.code.toUpperCase();
  catalogMap2026.set(code, s);
  catalogMap2026.set(s.id.toUpperCase(), s);

  // Zeros à esquerda automáticos (ex: BRA1 -> BRA01)
  const zeroPadded = code.replace(/^([A-Z]+)(\d)$/, '$10$2');
  if (zeroPadded !== code) {
    catalogMap2026.set(zeroPadded, s);
  }

  // Se for FWC, mapeia também como FW (ex: FWC1 -> FW1 e FW01)
  if (code.startsWith('FWC')) {
    const fwCode = code.replace(/^FWC/, 'FW');
    catalogMap2026.set(fwCode, s);
    const fwZero = fwCode.replace(/^([A-Z]+)(\d)$/, '$10$2');
    if (fwZero !== fwCode) {
      catalogMap2026.set(fwZero, s);
    }
  }
}

for (const s of ALL_STICKERS_2022) {
  const code = s.code.toUpperCase();
  catalogMap2022.set(code, s);
  catalogMap2022.set(s.id.toUpperCase(), s);

  const zeroPadded = code.replace(/^([A-Z]+)(\d)$/, '$10$2');
  if (zeroPadded !== code) {
    catalogMap2022.set(zeroPadded, s);
  }
  const unpadded = code.replace(/^([A-Z]+)0+(\d+)$/, '$1$2');
  if (unpadded !== code) {
    catalogMap2022.set(unpadded, s);
  }
}

export function findStickerByCode(
  code: string,
  edition: CopaEdition = '2026'
): StickerItem | undefined {
  if (!code) return undefined;
  let clean = code.trim().toUpperCase().replace(/^R?\d{4}-?/, '');

  // Normalização de zeros à esquerda (ex: BRA05 -> BRA5, FWC02 -> FWC2, CC03 -> CC3, EXTRA01 -> EXTRA1)
  const strippedZero = clean.replace(/^(EXTRA|[A-Z]{2,4})0+(\d+)$/, '$1$2');

  const map = edition === '2026' ? catalogMap2026 : catalogMap2022;
  const yearPrefix = edition === '2026' ? '2026-' : '2022-';

  return (
    map.get(clean) ||
    map.get(strippedZero) ||
    map.get(`${yearPrefix}${clean}`) ||
    map.get(`${yearPrefix}${strippedZero}`)
  );
}

export function getAllStickersForEdition(edition: CopaEdition): StickerItem[] {
  return edition === '2026' ? ALL_STICKERS_2026 : ALL_STICKERS_2022;
}

export function getTeamGroupsForEdition(edition: CopaEdition): TeamGroup[] {
  return edition === '2026' ? TEAMS_2026 : TEAMS_2022;
}
