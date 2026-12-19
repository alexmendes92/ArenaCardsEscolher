import type { Edition, PickerSticker } from './catalog';
import type { CatalogFilters, ShopCollection } from './shopping';

// Um destaque por seleção, com trios temáticos nas páginas especiais.
const featuredNumbers: Readonly<Record<string, number>> = { ARG: 17, ESP: 15, FRA: 20, POR: 15 };

const leadCode = (team: string) => team + (featuredNumbers[team] ?? 14);
const coverUrl = (code: string) => '/fotos/destaques-2026/' + code + '.webp';

// As fotos dos destaques também estão disponíveis localmente se a CDN falhar.
export function localCoverFor({ edition, collection, teamCode, code }: PickerSticker) {
  if (edition !== '2026') return;
  if ((collection === 'teams' && code === leadCode(teamCode)) ||
      ['ARG1', 'BRA1', 'BRA19', 'FWC8'].includes(code)) return coverUrl(code);
}

export function coverPhotos(
  edition: Exclude<Edition, '2018'>,
  collection: ShopCollection,
  team: string,
  color: CatalogFilters['color'],
) {
  if (collection === 'legends') {
    const players = edition === '2026' ? ['LM', 'VJ', 'CR'] : ['EXTRA01', 'EXTRA03', 'EXTRA02'];
    const mix = ['prata', 'ouro', 'bronze'];
    return players.map((code, i) => {
      const variant = color === 'all' ? mix[i] : color;
      const suffix = variant === 'base' || variant === 'bordo'
        ? (edition === '2022' ? '-bordo' : '')
        : '-' + variant;
      return '/fotos/md/' + edition + '-' + code + suffix + '.webp?v=hd1';
    });
  }

  if (edition === '2022') {
    const codes = collection === 'specials' ? ['ARG1', 'FWC1', 'BRA1']
      : collection === 'coca' ? ['C1', 'C2', 'C6']
      : team === 'ARG' ? ['BRA17', 'ARG20', 'POR18']
      : team === 'POR' ? ['ARG20', 'POR18', 'BRA17']
      : ['ARG20', team === 'FRA' ? 'FRA19' : team + '17', 'POR18'];
    return codes.map(code => '/fotos/2022-' + code + '.webp');
  }

  const lead = leadCode(team);
  const codes = collection === 'specials' ? ['ARG1', 'FWC8', 'BRA1']
    : collection === 'coca' ? ['ESP15', 'FWC_H1', 'BRA19']
    : team === 'BRA' ? ['ARG17', lead, 'POR15']
    : [team === 'ESP' ? 'ARG17' : 'ESP15', lead, team === 'FRA' ? 'POR15' : 'FRA20'];
  return codes.map(coverUrl);
}
