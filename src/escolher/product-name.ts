import type { PickerSticker } from './catalog';

const masculine = new Set('MEX CAN QAT BRA HAI PAR ECU JPN EGY IRN URU SEN IRQ UZB PAN WAL PER'.split(' '));
const noArticle = new Set('MAR CUW CPV POR GHA CMR'.split(' '));

/** Identifica os títulos genéricos do álbum sem alterar os códigos usados na importação. */
export function productName({ teamCode, teamName, name, code, edition }: PickerSticker) {
  if (name === 'Escudo da seleção') {
    const article = teamCode === 'USA' ? 'dos' : masculine.has(teamCode) ? 'do'
      : noArticle.has(teamCode) ? 'de' : 'da';
    return 'Escudo ' + article + ' ' + teamName + ' (' + code + ')';
  }
  if (name === 'Foto da seleção') return name + ' — ' + teamName;
  if (/troféu|mascote/i.test(name)) {
    return name + ' · ' + code + (name.includes(edition) ? '' : ' · Copa ' + edition);
  }
  return name;
}
