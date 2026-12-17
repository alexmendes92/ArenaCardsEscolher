// Verificação local, sem iniciar serviços nem abrir bancos ou links externos.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';

const app = resolve(import.meta.dirname, '..');
const read = (file) => readFileSync(resolve(app, file), 'utf8');
const contract = 'server/accounts/README.md';
const documents = [
  'catalog/README.md', 'docs/servicos.md', 'docs/deploy.md', 'README.md', 'AGENTS.md', 'GEMINI.md', '.agents/skills/akita-arenacards/references/arena.md',
  'docs/manutencao.md', 'docs/plano-acesso-whatsapp-crm.md', 'docs/plano-evolucao-funil.md',
  'docs/arquitetura-escala-web-apk.md', 'docs/visao-geral-do-sistema.md',
  'docs/service-blueprint.md', contract,
];
const scripts = new Set(Object.keys(JSON.parse(read('package.json')).scripts));
const errors = [];
const commands = new Set();
let links = 0;

for (const file of documents) {
  const lines = read(file).split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    const at = file + ':' + (index + 1);
    for (const [, href] of line.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^https?:\/\/(?:www\.)?google\.com\/search\?/i.test(href)) errors.push(at + ': substitua a busca por um link direto');
      if (/^(?:[a-z]+:|#|\/)/i.test(href)) continue;
      const target = decodeURIComponent(href.split(/[?#]/, 1)[0]);
      const dest = resolve(app, dirname(file), target);
      if (!dest.startsWith(app + sep) || !existsSync(dest)) errors.push(at + ': link inexistente: ' + href);
      links++;
    }
    for (const [, name] of line.matchAll(/\bnpm (?:--prefix "[^"]+" )?run ([\w:-]+)/g)) {
      if (!scripts.has(name)) errors.push(at + ': script desconhecido: ' + name);
      commands.add(name);
    }
  }
}

// Compara nos dois sentidos: um contrato novo ou removido precisa de revisão.
function compare(file, actual, documented) {
  if (!actual.size) errors.push(file + ': nenhuma declaração reconhecida; revise o verificador.');
  for (const item of actual) {
    if (!documented.has(item)) errors.push(contract + ': falta documentar ' + item + ' de ' + file);
  }
  for (const item of documented) {
    if (!actual.has(item)) errors.push(contract + ': ' + item + ' não encontrado em ' + file);
  }
}

const api = 'server/accounts/api.ts';
const sql = 'server/accounts/schema.sql';
const guide = read(contract);
const routes = new Set(Array.from(
  read(api).matchAll(/\bapp\.(get|post|put|delete|patch)\(\s*['"]([^'"]+)['"]/g),
  ([, method, path]) => method.toUpperCase() + ' ' + path,
));
const objects = new Set(Array.from(
  read(sql).matchAll(/^\s*CREATE\s+(?:OR REPLACE\s+)?(?:TABLE|VIEW)\s+(?:IF NOT EXISTS\s+)?(ac_\w+)/gim),
  (match) => match[1],
));
const firstColumn = (pattern) => new Set(Array.from(guide.matchAll(pattern), (match) => match[1]));
compare(api, routes, firstColumn(/^\|\s*`((?:GET|POST|PUT|DELETE|PATCH) \/[^`]+)`\s*\|/gm));
compare(sql, objects, firstColumn(/^\|\s*`(ac_\w+)`\s*\|/gm));

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Documentação OK: %d arquivos, %d links locais, %d scripts, %d rotas, %d objetos SQL.',
    documents.length, links, commands.size, routes.size, objects.size);
}
