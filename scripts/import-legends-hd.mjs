// Importa as artes originais (HD) das Legends (2026 e 2022) para public/fotos em três tamanhos WebP.
// Uso: node scripts/import-legends-hd.mjs [--src <pasta legends-hd-organizadas>] [--copa 2026|2022|all] [--dry-run]
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

let options;
try {
  options = parseArgs({
    options: { src: { type: 'string' }, copa: { type: 'string' }, 'dry-run': { type: 'boolean' } },
  }).values;
} catch {
  console.error('Uso: npm run legends:import -- [--src <pasta>] [--copa 2026|2022|all] [--dry-run]');
  process.exit(1);
}
const dryRun = options['dry-run'] || process.env.npm_config_dry_run;
const srcDir = options.src ?? process.env.AC_LEGENDS_DIR ?? '';
const copaMode = options.copa ?? 'all';
if (!['2026', '2022', 'all'].includes(copaMode)) {
  console.error('Valor inválido para --copa (use 2026, 2022 ou all): ' + copaMode);
  process.exit(1);
}
const targetCopas = copaMode === 'all' ? ['2026', '2022'] : [copaMode];

const appDir = fileURLToPath(new URL('..', import.meta.url));
const outDirs = {
  full: join(appDir, 'public', 'fotos'),
  md: join(appDir, 'public', 'fotos', 'md'),
  thumb: join(appDir, 'public', 'fotos', 'thumb'),
};
// Arte 3:4. full = resolução alta (sem upscale), md = cartão grande, thumb = miniaturas.
const SIZES = { full: [1080, 1440, 78], md: [480, 640, 74], thumb: [240, 320, 74] };

// Mesmo mapa de src/escolher/legend-codes.json (sigla do estoque 2026 -> código impresso).
const legendCodes = JSON.parse(
  readFileSync(join(appDir, 'src', 'escolher', 'legend-codes.json'), 'utf8'),
);
const colorSuffix2026 = { ROXA: '', BRONZE: '-bronze', PRATA: '-prata', OURO: '-ouro' };
const colorSuffix2022 = { BORDO: '-bordo', BRONZE: '-bronze', PRATA: '-prata', OURO: '-ouro' };

function parseCsv(text) {
  const rows = [];
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const fields = [];
    let current = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { current += '"'; i++; } else quoted = !quoted;
      } else if (ch === ',' && !quoted) { fields.push(current); current = ''; } else current += ch;
    }
    fields.push(current);
    rows.push(fields);
  }
  const [header, ...body] = rows;
  return body.map((fields) => Object.fromEntries(header.map((key, i) => [key, fields[i] ?? ''])));
}

const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z]/g, '');

function loadLegends2022Players() {
  const source = readFileSync(join(appDir, 'src', 'data', 'legends-catalog.ts'), 'utf8');
  const block = /export const LEGENDS_2022_PLAYERS:[\s\S]*?=\s*\[([\s\S]*?)\];/.exec(source)?.[1] ?? '';
  const map = new Map();
  for (const match of block.matchAll(/code:\s*'([^']+)'[^}]*name:\s*'([^']+)'/g)) {
    map.set(match[1], match[2]);
  }
  return map;
}

const csvPath = join(srcDir, 'catalogo-legends-hd.csv');
if (!srcDir.trim() || !existsSync(csvPath)) {
  console.error('Catálogo ausente. Use --src <pasta que contém catalogo-legends-hd.csv>.');
  process.exit(1);
}
const csvAll = parseCsv(readFileSync(csvPath, 'utf8'));
const jobs = [];
const errors = [];

if (targetCopas.includes('2026')) {
  const catalog = JSON.parse(readFileSync(join(appDir, 'src', 'escolher', 'catalog.generated.json'), 'utf8'));
  const catalogByCode = new Map(catalog['2026'].filter((row) => row.alias).map((row) => [row.code, row]));
  const csv2026 = csvAll.filter((row) => row.copa === '2026');
  const seen2026 = new Set();
  for (const row of csv2026) {
    const code = row.sku.replace(/^2026-/, '');            // LEG01-ROXA
    const entry = catalogByCode.get(code);
    const [, color] = code.split('-');
    const player = entry && legendCodes[entry.alias.split('-')[1]];
    if (!entry || !player || !(color in colorSuffix2026)) { errors.push('Sem correspondência no catálogo 2026: ' + row.sku); continue; }
    const catalogName = entry.name.replace(/\s*\([^)]+\)$/, '');
    if (normalize(catalogName) !== normalize(row.jogador)) {
      errors.push(row.sku + ': nome divergente (catálogo "' + catalogName + '" x HD "' + row.jogador + '")');
      continue;
    }
    const source = join(srcDir, row.caminho_por_jogador);
    if (!existsSync(source)) { errors.push(row.sku + ': arquivo ausente ' + source); continue; }
    const id = '2026-' + player + colorSuffix2026[color];
    seen2026.add(id);
    jobs.push({ copa: '2026', sku: row.sku, id, source });
  }
  if (seen2026.size !== 80) {
    errors.push('Copa 2026: esperado 80 artes únicas, encontrado ' + seen2026.size);
  }
}

if (targetCopas.includes('2022')) {
  const players2022 = loadLegends2022Players();
  const csv2022 = csvAll.filter((row) => row.copa === '2022');
  const seen2022 = new Set();
  for (const row of csv2022) {
    const match = /^2022-(EXTRA(?:0[1-9]|1\d|20))-(BORDO|BRONZE|PRATA|OURO)$/.exec(row.sku);
    if (!match) { errors.push('SKU 2022 fora do padrão esperado: ' + row.sku); continue; }
    const [, code, color] = match;
    const expectedName = players2022.get(code);
    if (!expectedName || !(color in colorSuffix2022)) {
      errors.push('Sem correspondência em LEGENDS_2022_PLAYERS: ' + row.sku);
      continue;
    }
    if (normalize(expectedName) !== normalize(row.jogador)) {
      errors.push(row.sku + ': nome divergente (catálogo "' + expectedName + '" x HD "' + row.jogador + '")');
      continue;
    }
    const source = join(srcDir, row.caminho_por_jogador);
    if (!existsSync(source)) { errors.push(row.sku + ': arquivo ausente ' + source); continue; }
    const id = '2022-' + code + colorSuffix2022[color];
    seen2022.add(id);
    jobs.push({ copa: '2022', sku: row.sku, id, source });
  }
  if (seen2022.size !== 80) {
    errors.push('Copa 2022: esperado 80 artes únicas, encontrado ' + seen2022.size);
  }
}

const expectedTotal = targetCopas.length * 80;
const ids = new Set(jobs.map((job) => job.id));
if (errors.length || jobs.length !== expectedTotal || ids.size !== expectedTotal) {
  console.error(errors.join('\n') || 'Esperado ' + expectedTotal + ' artes únicas, encontrado ' + ids.size);
  process.exit(1);
}

console.log(
  (dryRun ? '[dry-run] ' : '') +
  jobs.length +
  ' artes mapeadas (Copas ' + targetCopas.join(' + ') + ').',
);
if (dryRun) {
  for (const copa of targetCopas) {
    const sample = jobs.filter((job) => job.copa === copa).slice(0, 4);
    for (const job of sample) console.log('  ' + job.sku + ' -> ' + job.id);
  }
  process.exit(0);
}

const { default: sharp } = await import('sharp');
for (const dir of Object.values(outDirs)) mkdirSync(dir, { recursive: true });
let total = 0;
for (const job of jobs) {
  for (const [size, [width, height, quality]] of Object.entries(SIZES)) {
    const target = join(outDirs[size], job.id + '.webp');
    await sharp(job.source)
      .resize(width, height, { fit: 'cover', position: 'centre', kernel: 'lanczos3', withoutEnlargement: true })
      .webp({ quality, effort: 6, smartSubsample: true })
      .toFile(target);
    total += statSync(target).size;
  }
}
console.log('Gerados ' + jobs.length * 3 + ' arquivos WebP (' + (total / 1024 / 1024).toFixed(2) + ' MB).');
