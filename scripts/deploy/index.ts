import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { sshArgs } from '../lib/ssh';
import { plan, verify } from './plan';
import { publishedRevision } from './revision';

const target = plan(process.argv.slice(2));
if (target.apply && process.env.npm_config_dry_run) throw new Error('Modos incompatíveis');
let archive: Buffer | undefined;
let digest = '-';
let revision = '-';
if (target.operation === 'publish') {
  if (target.apply) revision = publishedRevision();
  const npm = process.env.npm_execpath;
  if (!npm) throw new Error('Use npm run deploy:<componente>.');
  const task = {site:'build', accounts:'build:accounts', prices:'build:server', commerce:'build:commerce'}[target.name]!;
  for (const step of ['check:fast', task]) {
    const result = spawnSync(process.execPath, [npm, 'run', step], {
      stdio: 'inherit', env: {...process.env, VITE_AC_COUNTS_ENABLED: process.env.VITE_AC_COUNTS_ENABLED ?? 'true'},
    });
    if (result.status !== 0) throw new Error('Falha em ' + step);
  }
  verify(target);
  const packed = spawnSync('tar', ['-cf', '-', '-C', target.dir, '.'], {maxBuffer: 512 * 1024 ** 2});
  if (packed.status !== 0 || !packed.stdout.length) throw new Error('Falha ao criar tar.');
  archive = packed.stdout;
  digest = createHash('sha256').update(archive).digest('hex');
  if (target.apply && publishedRevision() !== revision) throw new Error('Revisão alterada durante o build.');
}

console.log(target.apply ? 'Executar' : 'Simulação sem SSH', target.operation, target.name, digest);
if (target.apply) {
  const script = readFileSync(new URL('./release.sh', import.meta.url),'utf8').replace(/\r\n/g,'\n');
  const quoted = "'" + script.replaceAll("'", "'\\''") + "'";
  const command = ['bash -c', quoted, '--', target.name, target.operation, digest, revision].join(' ');
  const run = spawnSync('ssh', [...sshArgs(), command], {
    input: archive, stdio: [archive ? 'pipe' : 'ignore', 'inherit', 'inherit'],
  });
  if (run.status !== 0) throw new Error('Operação remota não confirmada. Verifique a versão ativa.');
}
