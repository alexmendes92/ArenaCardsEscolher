import { readFileSync, writeFileSync } from 'node:fs';

import { z } from 'zod';
const sourceRow = z.strictObject({
  copa: z.number().int(), codigo_original: z.string(), codigo_limpo: z.string(),
  nome: z.string(), time_secao: z.string(), is_foil: z.boolean(), tipo: z.string(),
});

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== '--check')) {
  console.error('Uso: npm run catalog:sync [-- --check]');
  process.exit(1);
}

// Somente campos públicos. Nunca importar os arquivos de estoque no navegador.
const catalog = {};
for (const year of [2018, 2022, 2026]) {
  const source = new URL('../catalog/sources/estoque_' + year + '_padronizado.json', import.meta.url);
  const rows = z.array(sourceRow).min(1).parse(JSON.parse(readFileSync(source, 'utf8')));
  const codes = new Set();
  catalog[year] = rows.map(({ copa, codigo_original, codigo_limpo, nome, time_secao, is_foil, tipo }) => {
    const code = codigo_original.trim();
    const name = nome.trim();
    if (copa !== year || !code || !name || codes.has(code.toUpperCase())) {
      throw new Error('Dados inválidos ou código repetido: ' + year + '-' + code);
    }
    codes.add(code.toUpperCase());
    return {
      code, name,
      ...(year === 2018 && { section: time_secao }),
      ...(is_foil && { foil: true }),
      ...(tipo === 'legend' && { alias: codigo_limpo }),
    };
  });
  console.log(year + ': ' + codes.size + ' registros');
}

const target = new URL('../src/escolher/catalog.generated.json', import.meta.url);
const lines = Object.entries(catalog).map(([year, rows]) =>
  '  "' + year + '": [\n    ' + rows.map(row => JSON.stringify(row)).join(',\n    ') + '\n  ]');
const output = '{\n' + lines.join(',\n') + '\n}\n';
if (args[0] === '--check' || process.env.npm_config_dry_run) {
  if (readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== output) throw new Error('Atualize o catálogo com npm run catalog:sync');
} else {
  writeFileSync(target, output);
}
