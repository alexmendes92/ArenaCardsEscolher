// Gera o bookmarklet "ArenaCards · UI Capture" a partir de tools/ui-capture/capture.js.
// Uso: npm run capture:build   (saída em tools/ui-capture/dist/, ignorada pelo git)
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { minifySync } from 'rolldown/utils';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const outDir = join(here, 'dist');
const SCAN_DIRS = ['src/escolher', 'src/lib'];
const PLACEHOLDER = '/*__INDEX__*/ null';

const toRel = (abs) => relative(appRoot, abs).replace(/\\/g, '/');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'flags' || entry.name === 'node_modules') continue;
      out.push(...walk(abs));
    } else if (/\.(tsx|ts|css)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      out.push(abs);
    }
  }
  return out;
}

const lineAt = (text, index) => {
  let line = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
};

// Seletores CSS: texto antes de cada "{" (ignora declarações e comentários).
function cssClasses(text) {
  const found = new Map();
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  let start = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '{') {
      const selector = clean.slice(start, i);
      if (!/^\s*@/.test(selector)) {
        for (const m of selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
          if (!found.has(m[1])) found.set(m[1], lineAt(clean, start + m.index));
        }
      }
      start = i + 1;
    } else if (ch === '}' || ch === ';') {
      start = i + 1;
    }
  }
  return found;
}

// Componentes React definidos no arquivo (função/const com inicial maiúscula).
function components(text) {
  const found = new Map();
  const patterns = [
    /^[ \t]*(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Z][A-Za-z0-9_]*)\s*[<(]/gm,
    /^[ \t]*(?:export\s+)?const\s+([A-Z][A-Za-z0-9_]*)\s*(?::[^=\n]+)?=\s*(?:memo|forwardRef|lazy|\(|function|async)/gm,
  ];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) if (!found.has(m[1])) found.set(m[1], lineAt(text, m.index));
  }
  return found;
}

// Tokens de string literal no TSX (candidatos a className), com linha da 1ª ocorrência.
function literalTokens(text) {
  const found = new Map();
  const add = (chunk, index) => {
    for (const m of chunk.matchAll(/[A-Za-z_-][\w-]*/g)) {
      if (!found.has(m[0])) found.set(m[0], lineAt(text, index + m.index));
    }
  };
  for (const m of text.matchAll(/(['"])((?:\\.|(?!\1)[^\\\n])*)\1/g)) add(m[2], m.index + 1);
  for (const m of text.matchAll(/`((?:\\.|[^`\\])*)`/g)) add(m[1], m.index + 1);
  return found;
}

const files = SCAN_DIRS.flatMap((d) => walk(join(appRoot, d))).sort();
const fileIds = new Map();
const fileId = (rel) => {
  if (!fileIds.has(rel)) fileIds.set(rel, fileIds.size);
  return fileIds.get(rel);
};

const comps = {};
const classes = {};
const cssByFile = [];
const tsxByFile = [];
for (const abs of files) {
  const rel = toRel(abs);
  const text = readFileSync(abs, 'utf8');
  if (rel.endsWith('.css')) cssByFile.push([rel, cssClasses(text)]);
  if (rel.endsWith('.tsx')) {
    tsxByFile.push([rel, literalTokens(text)]);
    for (const [name, line] of components(text)) if (!comps[name]) comps[name] = [fileId(rel), line];
  }
}
for (const [rel, found] of cssByFile) {
  for (const [cls, line] of found) {
    classes[cls] ??= {};
    (classes[cls].c ??= []).push([fileId(rel), line]);
  }
}
for (const [rel, tokens] of tsxByFile) {
  for (const [token, line] of tokens) {
    if (!classes[token]) continue;
    (classes[token].t ??= []).push([fileId(rel), line]);
  }
}

const index = {
  builtAt: new Date().toISOString(),
  files: [...fileIds.keys()],
  comps,
  classes,
};

const source = readFileSync(join(here, 'capture.js'), 'utf8');
if (!source.includes(PLACEHOLDER)) {
  console.error(`[capture:build] Marcador ${PLACEHOLDER} não encontrado em capture.js`);
  process.exit(1);
}
const withIndex = source.replace(PLACEHOLDER, JSON.stringify(index));

const result = minifySync('capture.js', withIndex, { compress: true, mangle: true });
if (result.errors && result.errors.length) {
  console.error('[capture:build] Erros de minificação:');
  for (const err of result.errors) console.error(' -', err.message || err);
  process.exit(1);
}
const code = result.code.trim().replace(/;$/, '');
const bookmarklet = `javascript:${`void ${code}`.replace(/%/g, '%25').replace(/#/g, '%23').replace(/\r?\n/g, '%0A')}`;

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const install = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Instalar · ArenaCards UI Capture</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f4ec;color:#101a15;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:620px;padding:32px;background:#fdfcf8;border:1px solid #d5d1c3;border-radius:16px;box-shadow:0 12px 32px #0f352714}
h1{margin:0 0 8px;font-size:24px}
a.bm{display:inline-block;margin:16px 0;padding:12px 18px;border-radius:10px;background:#0f3527;color:#cce854;font-weight:700;text-decoration:none;cursor:grab}
ol{padding-left:20px}
code{background:#eae7dc;padding:1px 5px;border-radius:4px;font-size:14px}
button{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #837f70;background:#fff;font:inherit;cursor:pointer}
small{color:#55645c}
</style>
</head>
<body>
<main>
<h1>ArenaCards · UI Capture</h1>
<p>Arraste o botão abaixo para a barra de favoritos (Ctrl+Shift+B mostra a barra).</p>
<a class="bm" href="${escapeHtml(bookmarklet)}" title="Arraste para os favoritos">🎯 AC Capture</a>
<ol>
<li>Abra <code>http://localhost:3201/escolher/</code> (ou o site publicado).</li>
<li>Clique no favorito: o modo de marcação começa sozinho (Alt+C liga/desliga).</li>
<li>Clique no elemento, escolha o tipo de edição, descreva o que mudar ou teste texto/CSS ao vivo.</li>
<li>Copie o prompt (Ctrl+Enter) e cole no Antigravity.</li>
</ol>
<p><button type="button" id="copy">Copiar código do favorito</button> <small id="msg"></small></p>
<p><small>Versão gerada em ${index.builtAt} · ${Object.keys(comps).length} componentes · ${Object.keys(classes).length} classes indexadas · ${bookmarklet.length.toLocaleString('pt-BR')} caracteres.</small></p>
</main>
<script>
document.getElementById('copy').addEventListener('click', function () {
  var href = document.querySelector('a.bm').getAttribute('href');
  navigator.clipboard.writeText(href).then(function () { document.getElementById('msg').textContent = 'Copiado. Crie um favorito e cole no campo URL.'; });
});
</script>
</body>
</html>
`;

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'ui-capture.min.js'), `${code};\n`);
writeFileSync(join(outDir, 'bookmarklet.txt'), bookmarklet);
writeFileSync(join(outDir, 'instalar.html'), install);

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`[capture:build] ${files.length} arquivos lidos · ${Object.keys(comps).length} componentes · ${Object.keys(classes).length} classes (índice ${kb(JSON.stringify(index).length)})`);
console.log(`[capture:build] bookmarklet: ${kb(bookmarklet.length)} → ${toRel(join(outDir, 'bookmarklet.txt'))}`);
console.log(`[capture:build] instalar: ${toRel(join(outDir, 'instalar.html'))}`);
