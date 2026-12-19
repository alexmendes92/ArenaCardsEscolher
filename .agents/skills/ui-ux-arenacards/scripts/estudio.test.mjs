import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { contrast, matrix, palette, root } from './cores.mjs';
import { brief, surfaces } from './direcoes.mjs';
import { acervo, board } from './estudio.mjs';
import { mockupBases, mockupFiles } from './mockups.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const skill = resolve(here, '..');
const command = (...args) => spawnSync(process.execPath, [join(here, 'estudio.mjs'), ...args], {
  encoding: 'utf8', cwd: here, windowsHide: true,
});

test('Roteiros mapeiam módulos reais e apresentam três leituras distintas', () => {
  const titles = new Set();
  for (const id of Object.keys(surfaces)) {
    const b = brief(id);
    assert.equal(b.ideas.length, 3);
    for (const [title, body] of b.ideas) {
      assert(!titles.has(title), title);
      titles.add(title);
      assert(body.length > 50, body);
    }
    for (const path of b.files) assert(existsSync(resolve(root, path)), path);
    for (const key of ['small', 'large', 'task', 'hint', 'test']) assert(b[key], id + ' · ' + key);
  }
  assert(titles.size >= 30);
});

test('Canal de cópia não herda instruções de envio e admin não aceita ml', () => {
  for (const id of Object.keys(surfaces).filter(id => id !== 'admin')) {
    assert.match(brief(id, 'ml').hint, /Sem links externos/);
  }
  assert.match(brief('envio', 'ml').hint, /Copiar lista/);
  assert.doesNotMatch(brief('envio', 'ml').hint, /Envie sua lista/);
  assert.match(brief('revisao', 'ml').hint, /Conferir mensagem/);
  assert.throws(() => brief('admin', 'ml'));
  assert.throws(() => brief('busca', 'outro'));
  assert.throws(() => brief('constructor'));
});

test('Contraste: extremos, inversão, aliases, limiar sem arredondar e entrada inválida', () => {
  const colors = palette();
  assert.equal(contrast(colors, '#FFFFFF', '#000000').ratio, 21);
  assert.equal(contrast(colors, 'bg', 'bg').ratio, 1);
  const a = contrast(colors, '--ac-cta-ink', 'cta-bg');
  assert.equal(a.ratio, contrast(colors, 'cta-bg', 'cta-ink').ratio);
  assert(a.ok);
  assert(!contrast(colors, '#FFFFFF', 'cta-bg').ok);
  assert(!contrast(colors, '#777777', '#FFFFFF').ok);
  assert(contrast(colors, '#777777', '#FFFFFF', 3).ok);
  assert.throws(() => contrast(colors, 'missing', 'bg'));
  assert.throws(() => contrast(colors, '#00000080', 'bg'));
});

test('Matrizes semânticas da vitrine e do admin passam nos respectivos CSS', () => {
  for (const admin of [false, true]) {
    const result = matrix(admin);
    assert(result.length >= 17);
    assert.deepEqual(result.filter(r => !r.ok), []);
  }
});

test('Acervo local reconhece acentos, ART, nomes, edição e variantes de Legends', async () => {
  const lookup = async q => (await acervo(q)).items.map(x => x.path);
  assert((await lookup('vinicius 2022')).includes('public/fotos/thumb/2022-BRA20.webp'));
  assert((await lookup('2022 messi ouro')).includes('public/fotos/thumb/2022-EXTRA01-ouro.webp'));
  assert((await lookup('2026 messi prata')).includes('public/fotos/thumb/2026-LM-prata.webp'));
  assert((await lookup('2026 BRA14')).includes('public/fotos/destaques-2026/BRA14.webp'));
  const icons = await acervo('collectoricon');
  assert(icons.items.some(item => item.path === 'src/escolher/CollectorIcons.tsx' && item.name === 'CollectorIcon'));
  assert((await lookup('categoryart')).includes('src/escolher/CategoryArt.tsx'));
  assert.equal((await acervo('collectoricon', 12, true)).total, 0);
  assert.equal((await acervo('', 2)).items.length, 2);
  assert.equal((await acervo('inexistente-zzzz')).total, 0);
});

test('Prancha incorpora os dados e as fontes sem URL de rede ou marcador pendente', async () => {
  const html = await board();
  assert.doesNotMatch(html, /@@\w+@@|(?:src|href)="https?:|url\(["']?https?:/);
  const payload = JSON.parse(html.match(/id="data">([^<]+)<\/script>/)[1]);
  assert.equal(payload.refs.length, Object.keys(surfaces).length);
  assert.equal(payload.cards.length, 20);
  assert.equal(payload.licenses.length, 2);
  assert(payload.cards.every(c => c.photo?.startsWith('data:image/webp;base64,')));
  assert.equal(payload.pairs.length, matrix().length);
  assert(payload.images.some(img => img.path.endsWith('album-2022.webp')));
});

test('Galeria da prancha filtra por nome e cor, limita imagens e rejeita busca vazia de resultados', async () => {
  const gallery = async term => JSON.parse((await board(term)).match(/id="data">([^<]+)<\/script>/)[1]).images;
  const images = await gallery('messi ouro');
  assert.equal(images.length, 2);
  assert(images.every(img => img.path.includes('-ouro.webp')));
  assert.equal((await gallery('2022')).length, 24);
  await assert.rejects(board('sem-imagem-zzzz'), /Nenhuma imagem/);
});

test('Mockup independente dos estudos locais usa o catálogo, tokens e fontes do checkout', () => {
  const files = mockupFiles();
  const html = files.get('index.html');
  const ids = [...html.matchAll(/<article id="([\w-]+)" data-nome=/g)].map(m => m[1]);
  assert.deepEqual(ids, ['album', 'sumula', 'craque']);
  assert.match(files.get('tema.css'), new RegExp('--ac-brand-primary: ' + palette()['brand-primary']));
  const players = JSON.parse(files.get('amostra.js').split(' = ')[1].trim().slice(0, -1));
  assert.equal(new Set(players.map(p => p.code)).size, 6);
  for (const { code, name, flag } of players) {
    assert(name);
    for (const suffix of ['', '-bronze', '-prata', '-ouro']) {
      const file = `2026-${code}${suffix}.webp`;
      for (const dir of ['', 'thumb']) {
        assert(existsSync(join(root, 'public/fotos', dir, file)), join(dir, file));
      }
    }
    assert(existsSync(join(root, 'src/escolher/flags', flag)), flag);
  }
  for (const [name, content] of files) {
    assert.doesNotMatch(content, /(?:src|href)="https?:|url\(["']?https?:|localStorage|sessionStorage|fetch\(/, name);
    for (const [, url] of content.matchAll(/url\(['"]?(\.\.\/\.\.\/\.\.\/[^'")]+)/g)) {
      assert(existsSync(join(root, url.slice(9))), url);
    }
  }
});

test('Bases instaladas geram fontes editáveis sem PNG antigo nem dependência de outra prancha', () => {
  const result = command('mockup', '--json');
  assert.equal(result.status, 0, result.stderr);
  const bases = JSON.parse(result.stdout);
  assert.deepEqual(bases, mockupBases());
  assert.equal(bases.length, 9);
  for (const { id, available } of bases) {
    if (!available) {
      assert.throws(() => mockupFiles(id), /Falta/);
      continue;
    }
    const files = mockupFiles(id);
    const html = files.get('index.html');
    assert.doesNotMatch(html, /\.\.\/selecoes\//);
    for (const [, src] of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+\.(?:js|css))"/g)) {
      assert(files.has(src), id + ': ' + src);
    }
    if (id === 'revisao') {
      assert.match(html, /iframe/);
      assert.doesNotMatch(html, /class="tela" src=[^\n]*\.png/);
    }
  }
});

test('CLI de mockup limita pastas, bases e opções antes de gravar', () => {
  for (const slug of ['..', '../teste', 'a\\b', 'C:/fora', 'nul', 'com1', 'teste.']) {
    assert.equal(command('mockup', slug).status, 2, slug);
  }
  assert.equal(command('mockup', 'teste', '--base', 'constructor').status, 2);
  assert.equal(command('mockup', '--docs').status, 2);
  assert.equal(command('prancha', '--docs').status, 2);
});

test('CLI produz JSON fora da pasta do app e sinaliza reprovação ou erro', () => {
  const good = command('brief', 'selecao', '--json');
  assert.equal(good.status, 0, good.stderr);
  assert.equal(JSON.parse(good.stdout).ideas.length, 3);
  assert.equal(command('contraste', '#FFFFFF', 'cta-bg').status, 1);
  assert.equal(command('contraste', '--ui', '--', '--ac-focus-ring', '--ac-bg').status, 0);
  assert.equal(command('brief', 'admin', '--canal', 'ml').status, 2);
  assert.equal(command('acervo', '--limite', '0').status, 2);
  assert.equal(command('mapa', '--admin').status, 2);
});

test('Identidade, links locais, exemplos e blocos Markdown da skill', () => {
  const main = join(skill, 'SKILL.md');
  const refs = join(skill, 'references');
  assert.match(readFileSync(main, 'utf8'), /^---\r?\nname: ui-ux-arenacards\r?\ndescription: >-/);
  const files = [main, ...readdirSync(refs).filter(f => f.endsWith('.md')).map(f => join(refs, f))];
  for (const path of files) {
    const doc = readFileSync(path, 'utf8');
    assert.equal((doc.match(/^```/gm) ?? []).length % 2, 0, path);
    assert.doesNotMatch(doc, /§|@@(?:css|logo|flag|data)@@/);
    for (const [, link] of doc.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
      if (/^https?:/.test(link)) continue;
      assert(existsSync(resolve(dirname(path), link)), path + ': ' + link);
    }
  }
})
