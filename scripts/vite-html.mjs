import { readFileSync } from 'node:fs';

// A troca de etapa pode pedir o ícone novamente, inclusive sem rede.
const favicon = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'base64');

export const htmlDefines = {
  'import.meta.env.ARENA_FAVICON': JSON.stringify(`data:image/svg+xml;base64,${favicon}`),
};
