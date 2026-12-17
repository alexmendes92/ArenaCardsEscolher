import { execFileSync } from 'node:child_process';

function git(...args: string[]) {
  return execFileSync('git', args, {
    encoding: 'utf8', timeout: 30_000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  }).trim();
}

// O destino não é inferido de um fork nem de uma referência remota em cache.
export function publishedRevision(read = git) {
  if (read('branch', '--show-current') !== 'main' ||
      read('status', '--porcelain', '--untracked-files=all', '--', '.')) {
    throw new Error('Publique a partir de main com a árvore limpa.');
  }
  const origin = read('remote', 'get-url', 'origin');
  if (!/^(?:https:\/\/github\.com\/|git@github\.com:)alexmendes92\/ArenaCardsEscolher(?:\.git)?$/i.test(origin)) {
    throw new Error('O origin não é o repositório ArenaCardsEscolher no GitHub.');
  }
  const head = read('rev-parse', 'HEAD');
  const ref = 'refs/heads/main';
  if (!/^[a-f0-9]{40}$/.test(head) || read('ls-remote', '--exit-code', 'origin', ref) !== head + '\t' + ref) {
    throw new Error('A revisão local não é a main publicada no GitHub. Confira a sincronização.');
  }
  return head;
}
