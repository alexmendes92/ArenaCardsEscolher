export function sshArgs(interactive = false) {
  const host = process.env.AC_SSH_HOST;
  if (!host || !/^[a-z0-9_][a-z0-9_.@-]*$/i.test(host)) throw new Error('Configure AC_SSH_HOST (alias OpenSSH).');
  return ['-o', 'StrictHostKeyChecking=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10',
    '-o', 'ForwardAgent=no', interactive ? '-t' : '-T', host];
}
