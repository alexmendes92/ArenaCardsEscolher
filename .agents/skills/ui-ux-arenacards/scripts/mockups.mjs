import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { palette, root } from './cores.mjs';
import { LEGENDS_2026_PLAYERS } from '../../../../src/data/legends-catalog.ts';

const library = join(root, 'docs/mockups');
const starter = fileURLToPath(new URL('../assets/mockup/', import.meta.url));

// Só fontes dos estudos conhecidos. Não copiar capturas, arquivos privados ou a pasta inteira.
const sources = {
  estudio: ['Legends · arquibancada, súmula e mostruário do kit', 'prancha.css prancha.js telas.css telas.js'],
  'boas-vindas': ['Capas e portas de entrada', 'estudio.css estudio.js telas.css edicao.css edicao.js amostra.js bola.svg cromos.svg prancheta.svg taca.svg'],
  'primeira-tela-mobile': ['Três vitrines em iframes', 'prancha.css recursos.js tela.css tela.js tela.html tema.css'],
  selecoes: ['Países e figurinhas', 'prancha.css telas.css catalogo.js fluxos.js'],
  'por-grupo': ['Variações de uma direção', 'grupos.css grupos.js ../selecoes/prancha.css ../selecoes/catalogo.js'],
  legends: ['Comparação de raridades', 'legends.css legends.js jogadores.js ../selecoes/prancha.css'],
  revisao: ['Celular, desktop e ML', 'amostra.js prancha.css revisao.js tela.css tela.html tema.css'],
  entrega: ['Jornada responsiva em três modos', 'entrega.css entrega.js caminhao.svg cromos.svg sacola.svg'],
  ajuda: ['Família de páginas e guias', 'ajuda.css ajuda.js ../selecoes/prancha.css'],
};

function inputs(id) {
  const dir = id === 'estudio' ? starter : join(library, id);
  return ['index.html', ...sources[id][1].split(' ')].map(name => ({
    source: join(dir, name), target: name.replace('../selecoes/', ''),
  }));
}

export function mockupBases() {
  return Object.entries(sources).map(([id, [title]]) => ({
    id, title, available: inputs(id).every(({ source }) => existsSync(source)),
  }));
}

function sample() {
  const flags = { ARG: 'ar.webp', BRA: 'br.webp', POR: 'pt.webp', FRA: 'fr.svg', NOR: 'no.svg', ESP: 'es.webp' };
  return ['LM', 'VJ', 'CR', 'KM', 'EH', 'LY'].map(code => {
    const player = LEGENDS_2026_PLAYERS.find(item => item.code === code);
    if (!player || !flags[player.teamCode]) throw new Error('Confira a Legend de 2026: ' + code);
    return { code, name: player.name, country: player.teamName, flag: flags[player.teamCode] };
  });
}

// No estudo original, a galeria de revisão aponta para 20 PNGs de uma versão antiga.
// Na cópia, mostrar a tela editável, sem a barra do estúdio, no mesmo link de ampliação.
function liveReview(files) {
  const html = files.get('index.html');
  const preview = /'<img alt="" class="tela" src="[^\r\n]+\.png">'/;
  if (!preview.test(html)) {
    if (html.includes('.png')) throw new Error('Confira o formato das prévias em revisao/index.html.');
    return;
  }
  files.set('index.html', html.replace(preview, `'<span class="tela"></span>'
        const frame = document.createElement('iframe')
        frame.src = a.href.replace('?studio&', '?')
        frame.inert = true
        frame.title = titulo
        frame.width = desktop ? 1440 : 390
        frame.height = desktop ? 900 : 844
        a.querySelector('.tela').append(frame)`));
  files.set('prancha.css', files.get('prancha.css') + `
.tela { position: relative; overflow: hidden; container-type: inline-size }
.tela iframe { position: absolute; inset: 0; border: 0; pointer-events: none; transform-origin: top left;
  transform: scale(calc(100cqw / 390px)) }
.desktop .tela iframe { transform: scale(calc(100cqw / 1440px)) }
`);
}

export function mockupFiles(id = 'estudio') {
  if (!Object.hasOwn(sources, id)) throw new Error('Base desconhecida. Liste as opções com “mockup”.');
  const files = new Map();
  for (const { source, target } of inputs(id)) {
    if (!existsSync(source)) throw new Error(`Falta ${source}. Use a base estudio ou uma referência disponível.`);
    const text = readFileSync(source, 'utf8');
    // As referências de grupo, Legends e ajuda importam a prancha de seleções.
    files.set(target, target === 'index.html' ? text.replaceAll('../selecoes/', '') : text);
  }
  if (id === 'revisao') liveReview(files);
  if (id === 'estudio') {
    const tokens = Object.entries(palette()).map(([key, value]) => `  --ac-${key}: ${value};`);
    files.set('tema.css', ':root {\n' + tokens.join('\n') + '\n}\n');
    files.set('amostra.js', 'const cromos = ' + JSON.stringify(sample(), null, 2) + ';\n');
  }
  return files;
}

export function createMockup(slug, base = 'estudio', docs = false) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || /^(?:con|prn|aux|nul|com\d|lpt\d)$/.test(slug)) {
    throw new Error('Use um slug como lista-de-trocas (letras minúsculas, números e hífens).');
  }
  const files = mockupFiles(base);
  // A mesma profundidade preserva ../../../public e ../../../src sem exigir servidor.
  const parent = docs ? library : join(root, 'scratch/mockups');
  mkdirSync(parent, { recursive: true });
  const dir = docs ? join(parent, slug) : mkdtempSync(join(parent, slug + '-'));
  if (docs) {
    if (existsSync(dir)) throw new Error('Pasta já existente; escolha outro slug: ' + dir);
    mkdirSync(dir);
  }
  for (const [name, text] of files) writeFileSync(join(dir, name), text, { flag: 'wx' });
  return { path: join(dir, 'index.html'), base, files: [...files.keys()] };
}
