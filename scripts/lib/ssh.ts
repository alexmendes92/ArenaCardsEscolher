import { spawnSync } from 'node:child_process';

export function sshArgs(interactive = false) {
  const configured = process.env.AC_SSH_HOST;
  const host = configured ?? spawnSync('git', ['config', '--local', '--get', 'arenacards.sshHost'],
    { encoding: 'utf8' }).stdout?.trim();
  if (!host || !/^[a-z0-9_][a-z0-9_.@-]*$/i.test(host)) throw new Error('Configure AC_SSH_HOST (alias OpenSSH).');
  return ['-o', 'StrictHostKeyChecking=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10',
    ...(!configured ? ['-o', 'IdentitiesOnly=yes', '-o', 'IdentityAgent=none'] : []),
    '-o', 'ForwardAgent=no', interactive ? '-t' : '-T', host];
}
