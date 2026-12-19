// Recorte local de catalog.generated.json. IDs, fotos e cores seguem a edição do cromo.
const teams = {
  ARG: ['Argentina', 'ar.webp'], BRA: ['Brasil', 'br.webp'], GER: ['Alemanha', 'de.svg'],
  CRO: ['Croácia', 'hr.webp'], BEL: ['Bélgica', 'be.svg'], ENG: ['Inglaterra', 'gb-eng.svg'],
  POR: ['Portugal', 'pt.webp'], FRA: ['França', 'fr.svg'], ESP: ['Espanha', 'es.webp']
}
const card = (year, code, name, country = code.slice(0, 3), type = 'normal', color = '') => {
  const [team, file] = teams[country]
  const suffix = !color || color === 'Lilás' ? '' : '-' + color.toLowerCase()
  const id = year + '-' + code + suffix
  const path = type === 'legend' ? 'md/' + id : year === '2026' ? 'destaques-2026/' + code : id
  return { id, year, code, name, team, color, type, flag: '../../../src/escolher/flags/' + file,
    src: '../../../public/fotos/' + path + '.webp' }
}
const legends = (code, name, country) => ['Lilás', 'Bronze', 'Prata', 'Ouro'].map(
  color => card('2026', code, name, country, 'legend', color)
)
const messi = legends('LM', 'Lionel Messi', 'ARG')
const cola = [
  ['C1', 'Serge Gnabry', 'GER'], ['C2', 'Emiliano Martínez', 'ARG'],
  ['C3', 'Kevin De Bruyne', 'BEL'], ['C4', 'Luka Modrić', 'CRO'], ['C5', 'Declan Rice', 'ENG']
].map(([code, name, team]) => card('2022', code, name, team, 'coca'))
const cards = [
  ...[
    ['ARG17', 'Lionel Messi'], ['BRA1', 'Escudo do Brasil'], ['BRA14', 'Vinicius Júnior'],
    ['BRA19', 'Raphinha'], ['FRA20', 'Kylian Mbappe'], ['POR15', 'Cristiano Ronaldo'],
    ['ARG1', 'Escudo da Argentina']
  ].map(([code, name]) => card('2026', code, name)),
  ...[
    ['ARG20', 'Lionel Messi'], ['BRA1', 'Seleção do Brasil'], ['BRA2', 'Escudo do Brasil'],
    ['BRA14', 'Lucas Paquetá'], ['BRA17', 'Neymar Jr'], ['BRA19', 'Richarlison'],
    ['POR18', 'Cristiano Ronaldo'], ['FRA19', 'Kylian Mbappé'], ['CRO13', 'Luka Modrić'],
    ['GER16', 'Serge Gnabry'], ['ARG3', 'Emiliano Martínez'], ['BEL11', 'Kevin De Bruyne'],
    ['ENG16', 'Declan Rice']
  ].map(([code, name]) => card('2022', code, name)),
  ...messi, ...legends('CR', 'Cristiano Ronaldo', 'POR'), ...legends('KM', 'Kylian Mbappé', 'FRA'),
  ...legends('LY', 'Lamine Yamal', 'ESP'), ...legends('LMO', 'Luka Modrić', 'CRO'), ...cola
]
const list = new Map()
const byId = id => cards.find(c => c.id === id)
const count = c => list.get(c.id) || 0
