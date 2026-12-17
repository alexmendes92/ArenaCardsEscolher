import type { TeamGroup, StickerItem } from '../types/sticker';

interface Team2022Def {
  code: string;
  name: string;
  flag: string;
}

export const TEAMS_2022_LIST: Team2022Def[] = [
  { code: 'QAT', name: 'Catar', flag: '🇶🇦' },
  { code: 'ECU', name: 'Equador', flag: '🇪🇨' },
  { code: 'SEN', name: 'Senegal', flag: '🇸🇳' },
  { code: 'NED', name: 'Holanda', flag: '🇳🇱' },
  { code: 'ENG', name: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { code: 'IRN', name: 'Irã', flag: '🇮🇷' },
  { code: 'USA', name: 'Estados Unidos', flag: '🇺🇸' },
  { code: 'WAL', name: 'País de Gales', flag: '🏴󠁧󠁢󠁷󠁬󠁳󠁿' },
  { code: 'ARG', name: 'Argentina', flag: '🇦🇷' },
  { code: 'KSA', name: 'Arábia Saudita', flag: '🇸🇦' },
  { code: 'MEX', name: 'México', flag: '🇲🇽' },
  { code: 'POL', name: 'Polônia', flag: '🇵🇱' },
  { code: 'FRA', name: 'França', flag: '🇫🇷' },
  { code: 'AUS', name: 'Austrália', flag: '🇦🇺' },
  { code: 'DEN', name: 'Dinamarca', flag: '🇩🇰' },
  { code: 'TUN', name: 'Tunísia', flag: '🇹🇳' },
  { code: 'ESP', name: 'Espanha', flag: '🇪🇸' },
  { code: 'CRC', name: 'Costa Rica', flag: '🇨🇷' },
  { code: 'GER', name: 'Alemanha', flag: '🇩🇪' },
  { code: 'JPN', name: 'Japão', flag: '🇯🇵' },
  { code: 'BEL', name: 'Bélgica', flag: '🇧🇪' },
  { code: 'CAN', name: 'Canadá', flag: '🇨🇦' },
  { code: 'MAR', name: 'Marrocos', flag: '🇲🇦' },
  { code: 'CRO', name: 'Croácia', flag: '🇭🇷' },
  { code: 'BRA', name: 'Brasil', flag: '🇧🇷' },
  { code: 'SRB', name: 'Sérvia', flag: '🇷🇸' },
  { code: 'SUI', name: 'Suíça', flag: '🇨🇭' },
  { code: 'CMR', name: 'Camarões', flag: '🇨🇲' },
  { code: 'POR', name: 'Portugal', flag: '🇵🇹' },
  { code: 'GHA', name: 'Gana', flag: '🇬🇭' },
  { code: 'URU', name: 'Uruguai', flag: '🇺🇾' },
  { code: 'KOR', name: 'Coreia do Sul', flag: '🇰🇷' },
];

export function buildTeams2022Groups(): TeamGroup[] {
  return TEAMS_2022_LIST.map((team, idx) => {
    const line = Math.floor(idx / 8) + 1;
    const col = (idx % 8) + 1;
    const rackCoordinate = `2022-L${line}-C${col}`;

    const stickers: StickerItem[] = Array.from({ length: 20 }, (_, i) => {
      const num = i + 1;
      const code = `${team.code}${num}`;
      const isFoil = num === 1;

      let price = 2.0; // comum 2022
      if (isFoil) {
        price = ['BRA', 'ARG', 'FRA', 'GER', 'POR'].includes(team.code) ? 8.0 : 4.0;
      } else {
        if (team.code === 'BRA' && [2, 17, 20].includes(num)) price = 6.0; // Alisson, Neymar, Vini Jr
        else if (team.code === 'ARG' && num === 20) price = 8.0; // Messi
        else if (team.code === 'POR' && num === 18) price = 8.0; // Cristiano Ronaldo
        else if (team.code === 'FRA' && num === 20) price = 8.0; // Mbappé
      }

      return {
        id: `2022-${code}`,
        code,
        name: isFoil ? `Emblema ${team.name}` : `${team.name} #${num}`,
        teamCode: team.code,
        teamName: team.name,
        edition: '2022',
        number: num,
        type: isFoil ? 'foil' : 'comum',
        isFoil,
        basePrice: price,
        rackCoordinate,
        flag: team.flag,
      };
    });

    return {
      code: team.code,
      name: team.name,
      flag: team.flag,
      rackCoordinate,
      line,
      column: col,
      stickers,
    };
  });
}

export const SPECIALS_2022: StickerItem[] = [
  { id: '2022-00', code: '00', name: 'Panini Logo 2022', teamCode: 'FWC', teamName: 'Panini', edition: '2022', number: 0, type: 'foil', isFoil: true, basePrice: 8.0, flag: '🏆' },
  ...Array.from({ length: 29 }, (_, i) => {
    const num = i + 1;
    return {
      id: `2022-FWC${num}`,
      code: `FWC${num}`,
      name: `FWC ${num} (Especial 2022)`,
      teamCode: 'FWC',
      teamName: 'Especiais FIFA 2022',
      edition: '2022' as const,
      number: num,
      type: 'foil' as const,
      isFoil: true,
      basePrice: 8.0,
      flag: '🏆',
    };
  }),
  ...Array.from({ length: 8 }, (_, i) => {
    const num = i + 1;
    return {
      id: `2022-C${num}`,
      code: `C${num}`,
      name: `Coca-Cola C${num}`,
      teamCode: 'COCA',
      teamName: 'Coca-Cola 2022',
      edition: '2022' as const,
      number: num,
      type: 'coca' as const,
      isFoil: false,
      basePrice: 7.5,
      flag: '🥤',
    };
  }),
];
