#!/usr/bin/env node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { contrast, matrix, palette, root } from './cores.mjs';
import { brief, surfaces } from './direcoes.mjs';
import { createMockup, mockupBases } from './mockups.mjs';

const usage = `Estúdio ArenaCards · execute na pasta do app
  node .agents/skills/ui-ux-arenacards/scripts/estudio.mjs <comando>
  mapa                                       superfícies disponíveis
  brief <superfície> [--canal direto|ml]      três composições, texto, fontes e teste
  acervo [busca] [--limite 12]               arquivos locais e arte reutilizável
  contraste [tinta fundo] [--admin] [--ui]    matriz ou par de tokens / "#RRGGBB"
  prancha [--busca termo]                    gera HTML offline com acervo em scratch/
  mockup                                     lista bases editáveis e disponibilidade
  mockup <slug> [--base nome] [--docs]       inicia estudo em scratch/mockups/ ou docs/mockups/
  --json                                     resultado para automações
Ex.: contraste cta-ink cta-bg · contraste --ui -- --ac-focus-ring --ac-bg`;

const read = path => readFileSync(resolve(root, path), 'utf8');
const catalog = () => JSON.parse(read('src/escolher/catalog.generated.json'));
const normalize = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export async function acervo(query = '', limit = 12, imagesOnly = false) {
  const names = new Map();
  for (const [year, items] of Object.entries(catalog())) {
    for (const { code, name } of items) names.set(year + '-' + code, name);
  }
  // Os Extras de 2022 não constam na lista principal gerada.
  const { LEGENDS_2022_PLAYERS, LEGENDS_2026_PLAYERS } = await import('../../../../src/data/legends-catalog.ts');
  for (const [year, players] of [[2022, LEGENDS_2022_PLAYERS], [2026, LEGENDS_2026_PLAYERS]]) {
    for (const { code, name } of players) names.set(year + '-' + code, name);
  }
  const results = [];
  for (const dir of ['src/escolher', 'src/escolher/flags', 'public/fotos/thumb', 'public/fotos/destaques-2026']) {
    for (const entry of readdirSync(resolve(root, dir), { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = entry.name;
      const path = dir + '/' + file;
      if (!imagesOnly && /(?:Art|Icons)\.tsx$/.test(file)) {
        for (const [, name] of read(path).matchAll(/export (?:function|const) (\w+)/g)) {
          results.push({ name, path, type: 'React' });
        }
      } else if (/\.(?:svg|webp|png)$/i.test(file)) {
        const id = (dir.endsWith('/destaques-2026') ? '2026-' : '') + file.replace(/\.\w+$/, '');
        const item = names.get(id.replace(/-(bordo|bronze|prata|ouro)$/, ''));
        results.push({ name: item ? id + ' · ' + item : id, path, type: 'imagem' });
      }
    }
  }
  const words = normalize(query).trim().split(/\s+/);
  const hits = results.filter(row => {
    const target = normalize(row.name + ' ' + row.path);
    return words.every(word => target.includes(word));
  });
  return { total: hits.length, items: hits.slice(0, limit).map(row => ({
    ...row, bytes: statSync(resolve(root, row.path)).size,
  })) };
}

export async function board(search) {
  const data = (path, mime) => 'data:' + mime + ';base64,' + readFileSync(resolve(root, path)).toString('base64');
  const colors = Object.entries(palette()).map(([key, hex]) => '--ac-' + key + ':' + hex + ';').join('');
  const fonts = [['space-grotesk', 700], ['plus-jakarta-sans', 400], ['plus-jakarta-sans', 600], ['plus-jakarta-sans', 700]]
    .map(([family, weight]) => {
      const url = data('public/fonts/' + family + '-latin-' + weight + '.woff2', 'font/woff2');
      return `@font-face{font-family:${family};font-weight:${weight};font-display:swap;src:url("${url}")}`;
    }).join('\n');
  const licenses = ['space-grotesk', 'plus-jakarta-sans'].map(id => read('public/fonts/OFL-' + id + '.txt'));
  const cards = catalog()['2022'].filter(c => /^BRA\d+$/.test(c.code)).map(({code, name}) => {
    if (!/^BRA(?:[1-9]|1\d|20)$/.test(code)) throw new Error('Código inesperado: ' + code);
    const path = 'public/fotos/thumb/2022-' + code + '.webp';
    return { code, name: ({ BRA1: 'Seleção', BRA2: 'Escudo' })[code] ?? name,
      photo: existsSync(resolve(root, path)) ? data(path, 'image/webp') : null };
  });
  if (new Set(cards.map(c => c.code)).size !== 20 || cards.length !== 20) {
    throw new Error('Revise a amostra: esperava BRA1 a BRA20 da edição 2022.');
  }
  const refs = Object.keys(surfaces).map(id => brief(id));
  // Mantém a prancha portátil sem embutir toda a biblioteca de fotografias.
  const terms = search === undefined ? ['album-', 'messi'] : [search];
  const sets = await Promise.all(terms.map(term => acervo(term, 24, true)));
  const images = sets.flatMap(set => set.items).map(({ path, name, bytes }) => {
    const mime = path.endsWith('.svg') ? 'image/svg+xml' : path.endsWith('.png') ? 'image/png' : 'image/webp';
    return { path, name, bytes, src: data(path, mime) };
  });
  if (!images.length) throw new Error('Nenhuma imagem local para a prancha. Consulte “acervo” e tente outra busca.');
  const total = sets.reduce((sum, set) => sum + set.total, 0);
  const payload = { cards, refs, pairs: matrix(), licenses, images, total };
  const template = readFileSync(new URL('../assets/prancha.html', import.meta.url), 'utf8');
  const vars = {
    css: fonts + '\n:root{' + colors + '}',
    logo: data('public/favicon.svg', 'image/svg+xml'),
    flag: data('src/escolher/flags/br.webp', 'image/webp'),
    data: JSON.stringify(payload).replaceAll('<', '\\u003c'),
  };
  return template.replace(/@@(css|logo|flag|data)@@/g, (_, key) => vars[key]);
}

export function scratch(prefix) {
  const base = resolve(root, 'scratch');
  mkdirSync(base, { recursive: true });
  return mkdtempSync(join(base, prefix + '-'));
}

async function main() {
  const { values: opts, positionals: [command, ...args] } = parseArgs({
    allowPositionals: true,
    options: { canal: { type: 'string' }, limite: { type: 'string' },
      base: { type: 'string' }, docs: { type: 'boolean' },
      busca: { type: 'string' }, admin: { type: 'boolean' }, ui: { type: 'boolean' },
      json: { type: 'boolean' }, help: { type: 'boolean' } },
  });
  if (opts.help || !command) return console.log(usage);
  const allowed = { mapa: [], brief: ['canal'], acervo: ['limite'], contraste: ['admin', 'ui'], prancha: ['busca'], mockup: ['base', 'docs'] };
  if (!Object.hasOwn(allowed, command)) throw new Error(usage);
  for (const key of Object.keys(opts)) {
    if (key !== 'json' && !allowed[command].includes(key)) throw new Error('Opção inválida para ' + command + ': --' + key);
  }
  const print = (data, text) => console.log(opts.json ? JSON.stringify(data, null, 2) : text);
  if (command === 'mapa' && !args.length) {
    const rows = Object.entries(surfaces).map(([id, {title}]) => ({ id, title }));
    return print(rows, rows.map(r => r.id.padEnd(12) + r.title).join('\n'));
  }
  if (command === 'brief' && args.length === 1) {
    const b = brief(args[0], opts.canal);
    return print(b, ['# ' + b.title + ' · ' + b.context, b.task, '',
      ...b.ideas.map(([name, idea], i) => 'ABC'[i] + ' · ' + name + ' — ' + idea),
      '', '390 × 844: ' + b.small, '1366 × 860: ' + b.large, b.hint, 'Verifique: ' + b.test,
      'Fontes: ' + b.files.join(' · ')].join('\n'));
  }
  if (command === 'acervo' && args.length <= 1) {
    const limit = Number(opts.limite ?? 12);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('Use --limite de 1 a 100.');
    const found = await acervo(args[0], limit);
    return print(found, [found.total + ' correspondência(s) locais',
      ...found.items.map(r => r.name + ' · ' + r.path + ' (' + (r.bytes / 1024).toFixed(1) + ' KiB)')].join('\n'));
  }
  if (command === 'contraste' && (args.length === 2 || (!args.length && !opts.ui))) {
    const rows = args.length ? [contrast(palette(opts.admin), ...args, opts.ui ? 3 : 4.5)] : matrix(opts.admin);
    if (rows.some(r => !r.ok)) process.exitCode = 1;
    return print(rows, rows.map(r => [r.ok ? 'OK' : 'FAIL', r.ink, '/', r.paper, r.ratio + ':1', '(mín. ' + r.min + ')'].join(' ')).join('\n'));
  }
  if (command === 'mockup') {
    if (!args.length && opts.base === undefined && !opts.docs) {
      const bases = mockupBases();
      return print(bases, bases.map(b => b.id.padEnd(23) + b.title + (b.available ? '' : ' (ausente)')).join('\n'));
    }
    if (args.length !== 1) throw new Error('Informe um nome de pasta: mockup <slug> [--base nome] [--docs].');
    const result = createMockup(args[0], opts.base, opts.docs);
    return print(result, result.path);
  }
  if (command === 'prancha' && !args.length) {
    const html = await board(opts.busca);
    const path = join(scratch('estudio'), 'index.html');
    writeFileSync(path, html, { flag: 'wx' });
    return print({ path }, path);
  }
  throw new Error(usage);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(); } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
