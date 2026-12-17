import type { StickerItem, LegendRarity } from '../types/sticker';

export interface LegendPlayerDef {
  code: string;
  name: string;
  teamCode: string;
  teamName: string;
  flag: string;
  isSuperstar: boolean;
}

export const LEGENDS_2026_PLAYERS: LegendPlayerDef[] = [
  { code: 'LM', name: 'Lionel Messi', teamCode: 'ARG', teamName: 'Argentina', flag: '🇦🇷', isSuperstar: true },
  { code: 'CR', name: 'Cristiano Ronaldo', teamCode: 'POR', teamName: 'Portugal', flag: '🇵🇹', isSuperstar: true },
  { code: 'VJ', name: 'Vinícius Júnior', teamCode: 'BRA', teamName: 'Brasil', flag: '🇧🇷', isSuperstar: true },
  { code: 'KM', name: 'Kylian Mbappé', teamCode: 'FRA', teamName: 'França', flag: '🇫🇷', isSuperstar: true },
  { code: 'EH', name: 'Erling Haaland', teamCode: 'NOR', teamName: 'Noruega', flag: '🇳🇴', isSuperstar: true },
  { code: 'LY', name: 'Lamine Yamal', teamCode: 'ESP', teamName: 'Espanha', flag: '🇪🇸', isSuperstar: true },
  { code: 'JB', name: 'Jude Bellingham', teamCode: 'ENG', teamName: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', isSuperstar: true },
  { code: 'MS', name: 'Mohamed Salah', teamCode: 'EGY', teamName: 'Egito', flag: '🇪🇬', isSuperstar: true },
  { code: 'FW', name: 'Florian Wirtz', teamCode: 'GER', teamName: 'Alemanha', flag: '🇩🇪', isSuperstar: false },
  { code: 'LMO', name: 'Luka Modrić', teamCode: 'CRO', teamName: 'Croácia', flag: '🇭🇷', isSuperstar: true },
  { code: 'HS', name: 'Heung-min Son', teamCode: 'KOR', teamName: 'Coreia do Sul', flag: '🇰🇷', isSuperstar: false },
  { code: 'AD', name: 'Alphonso Davies', teamCode: 'CAN', teamName: 'Canadá', flag: '🇨🇦', isSuperstar: false },
  { code: 'LD', name: 'Luis Díaz', teamCode: 'COL', teamName: 'Colômbia', flag: '🇨🇴', isSuperstar: false },
  { code: 'MC', name: 'Moisés Caicedo', teamCode: 'ECU', teamName: 'Equador', flag: '🇪🇨', isSuperstar: false },
  { code: 'AH', name: 'Achraf Hakimi', teamCode: 'MAR', teamName: 'Marrocos', flag: '🇲🇦', isSuperstar: false },
  { code: 'CG', name: 'Cody Gakpo', teamCode: 'NED', teamName: 'Holanda', flag: '🇳🇱', isSuperstar: false },
  { code: 'JD', name: 'Jérémy Doku', teamCode: 'BEL', teamName: 'Bélgica', flag: '🇧🇪', isSuperstar: false },
  { code: 'RJ', name: 'Raúl Jiménez', teamCode: 'MEX', teamName: 'México', flag: '🇲🇽', isSuperstar: false },
  { code: 'CP', name: 'Christian Pulisic', teamCode: 'USA', teamName: 'Estados Unidos', flag: '🇺🇸', isSuperstar: false },
  { code: 'FV', name: 'Federico Valverde', teamCode: 'URU', teamName: 'Uruguai', flag: '🇺🇾', isSuperstar: false },
];

export const LEGENDS_2022_PLAYERS: LegendPlayerDef[] = [
  { code: 'EXTRA01', name: 'Lionel Messi', teamCode: 'ARG', teamName: 'Argentina', flag: '🇦🇷', isSuperstar: true },
  { code: 'EXTRA02', name: 'Cristiano Ronaldo', teamCode: 'POR', teamName: 'Portugal', flag: '🇵🇹', isSuperstar: true },
  { code: 'EXTRA03', name: 'Neymar Jr.', teamCode: 'BRA', teamName: 'Brasil', flag: '🇧🇷', isSuperstar: true },
  { code: 'EXTRA04', name: 'Kylian Mbappé', teamCode: 'FRA', teamName: 'França', flag: '🇫🇷', isSuperstar: true },
  { code: 'EXTRA05', name: 'Luka Modrić', teamCode: 'CRO', teamName: 'Croácia', flag: '🇭🇷', isSuperstar: true },
  { code: 'EXTRA06', name: 'Robert Lewandowski', teamCode: 'POL', teamName: 'Polônia', flag: '🇵🇱', isSuperstar: true },
  { code: 'EXTRA07', name: 'Kevin De Bruyne', teamCode: 'BEL', teamName: 'Bélgica', flag: '🇧🇪', isSuperstar: true },
  { code: 'EXTRA08', name: 'Son Heung-min', teamCode: 'KOR', teamName: 'Coreia do Sul', flag: '🇰🇷', isSuperstar: false },
  { code: 'EXTRA09', name: 'Luis Suárez', teamCode: 'URU', teamName: 'Uruguai', flag: '🇺🇾', isSuperstar: false },
  { code: 'EXTRA10', name: 'Christian Eriksen', teamCode: 'DEN', teamName: 'Dinamarca', flag: '🇩🇰', isSuperstar: false },
  { code: 'EXTRA11', name: 'Guillermo Ochoa', teamCode: 'MEX', teamName: 'México', flag: '🇲🇽', isSuperstar: false },
  { code: 'EXTRA12', name: 'Raphaël Varane', teamCode: 'FRA', teamName: 'França', flag: '🇫🇷', isSuperstar: false },
  { code: 'EXTRA13', name: 'Sadio Mané', teamCode: 'SEN', teamName: 'Senegal', flag: '🇸🇳', isSuperstar: false },
  { code: 'EXTRA14', name: 'Almoez Ali', teamCode: 'QAT', teamName: 'Catar', flag: '🇶🇦', isSuperstar: false },
  { code: 'EXTRA15', name: 'Jude Bellingham', teamCode: 'ENG', teamName: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', isSuperstar: true },
  { code: 'EXTRA16', name: 'Gavi', teamCode: 'ESP', teamName: 'Espanha', flag: '🇪🇸', isSuperstar: false },
  { code: 'EXTRA17', name: 'Alphonso Davies', teamCode: 'CAN', teamName: 'Canadá', flag: '🇨🇦', isSuperstar: false },
  { code: 'EXTRA18', name: 'Dušan Vlahović', teamCode: 'SRB', teamName: 'Sérvia', flag: '🇷🇸', isSuperstar: false },
  { code: 'EXTRA19', name: 'Giovanni Reyna', teamCode: 'USA', teamName: 'Estados Unidos', flag: '🇺🇸', isSuperstar: false },
  { code: 'EXTRA20', name: 'Ryan Gravenberch', teamCode: 'NED', teamName: 'Holanda', flag: '🇳🇱', isSuperstar: false },
];

export const RARITY_PRICING: Record<LegendRarity, { label: string; price: number; colorClass: string; badge: string }> = {
  base: { label: 'Base', price: 10.0, colorClass: 'border-slate-500 text-slate-300', badge: '⚪ Base' },
  bordo: { label: 'Bordô', price: 15.0, colorClass: 'border-rose-700 text-rose-400 bg-rose-950/20', badge: '🍷 Bordô' },
  bronze: { label: 'Bronze', price: 25.0, colorClass: 'border-amber-700 text-amber-500 bg-amber-950/20', badge: '🥉 Bronze' },
  prata: { label: 'Prata', price: 50.0, colorClass: 'border-slate-300 text-slate-100 bg-slate-800/40', badge: '🥈 Prata' },
  ouro: { label: 'Ouro', price: 120.0, colorClass: 'border-yellow-400 text-yellow-300 bg-yellow-950/30', badge: '🥇 Ouro' },
};

export function buildLegends2026Stickers(): StickerItem[] {
  return LEGENDS_2026_PLAYERS.map((player) => ({
    id: `2026-${player.code}`,
    code: player.code,
    name: `${player.name} (Extra Sticker Legend)`,
    teamCode: player.teamCode,
    teamName: player.teamName,
    edition: '2026',
    number: 0,
    type: 'legend',
    isFoil: false,
    basePrice: player.isSuperstar ? 12.0 : 10.0,
    flag: player.flag,
    rarity: 'base',
  }));
}

export function buildLegends2022Stickers(): StickerItem[] {
  return LEGENDS_2022_PLAYERS.map((player) => ({
    id: `2022-${player.code}`,
    code: player.code,
    name: `${player.name} (Extra Sticker Legend)`,
    teamCode: player.teamCode,
    teamName: player.teamName,
    edition: '2022',
    number: 0,
    type: 'legend',
    isFoil: false,
    basePrice: player.isSuperstar ? 15.0 : 12.0,
    flag: player.flag,
    rarity: 'bordo',
  }));
}
