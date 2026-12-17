import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const app = new URL('../', import.meta.url);
const pkg = JSON.parse(readFileSync(new URL('package.json', app), 'utf8')) as {
  scripts: Record<string, string>;
  devDependencies: Record<string, string>;
};

test('os scripts apontam para arquivos existentes e incluem todas as suítes', () => {
  for (const [name, command] of Object.entries(pkg.scripts)) {
    for (const file of command.split(/\s+/).filter((arg) => /\.(?:ts|mjs)$/.test(arg))) {
      assert.ok(existsSync(new URL(file, app)), name + ': ' + file);
    }
  }
  const suites = readdirSync(new URL('tests/', app)).filter((file) => file.endsWith('.test.ts'));
  const registered = pkg.scripts.test.split(/\s+/).filter((arg) => arg.endsWith('.test.ts'));
  assert.deepEqual(registered.sort(), suites.map((file) => 'tests/' + file).sort());
});

test('as ferramentas dos comandos são dependências diretas do app', () => {
  for (const name of ['vite', 'typescript', 'tsx', 'esbuild', 'rolldown', 'sharp']) {
    assert.ok(pkg.devDependencies[name], name);
    assert.ok(import.meta.resolve(name));
  }
});

test('opções inválidas não são ignoradas nas verificações locais', () => {
  for (const [name, ...args] of [
    ['catalog:sync', '--check', '--invalid'],
    ['legends:import', '--dry-run', '--invalid'],
    ['legends:import', '--dry-run', '--src'],
    ['accounts:simulate', '--invalid'],
  ]) {
    const [, ...command] = pkg.scripts[name].split(' ');
    const result = spawnSync(process.execPath, [...command, ...args], {
      cwd: app, encoding: 'utf8', timeout: 15000,
    });
    assert.equal(result.status, 1, name);
    assert.match(result.stderr, /Uso: npm run/, name);
  }
});
