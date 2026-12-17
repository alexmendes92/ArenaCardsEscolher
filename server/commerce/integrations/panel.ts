import { isIP } from 'node:net';
import { MAX_BODY_BYTES, MAX_MESSAGE_LENGTH } from '../requests/contact';

type Item = { code: string; nome: string; quantidade: number; edition: string };

// Enviar apenas os dados normalizados. O painel já preenche os valores padrão
// dos itens; omiti-los evita expandir listas grandes além do limite de 64 KiB.
function panelBody(payload: string, protocol: string) {
  const data = JSON.parse(payload);
  data.items = data.items.map(({code,nome,quantidade,edition}: Item) => ({
    code, nome: nome || undefined, quantity: quantidade === 1 ? undefined : quantidade,
    edition: edition === data.anoCopa ? undefined : edition,
  }));
  if (!data.items.length) delete data.items;
  if (!data.attachmentNames.length) delete data.attachmentNames;
  if (!data.hasLocalAttachments) delete data.hasLocalAttachments;
  const message = '[ArenaCards #' + protocol + ']\n' + data.message;
  if (message.length <= MAX_MESSAGE_LENGTH) {
    const labeled = JSON.stringify({...data, message});
    if (Buffer.byteLength(labeled) <= MAX_BODY_BYTES) return labeled;
  }
  const body = JSON.stringify(data);
  if (Buffer.byteLength(body) > MAX_BODY_BYTES) throw new Error('Excede limite do atendimento.');
  return body;
}

// Única integração com o painel: uma solicitação já gravada pelo ArenaCards.
// Não transmitir cookies, Authorization ou cadeias de IP recebidas do navegador.
export function sendToPanel(payload: string, protocol: string, ip?: string) {
  const headers = new Headers({ 'Content-Type': 'application/json', Accept: 'application/json' });
  if (ip && isIP(ip)) headers.set('X-Real-IP', ip);
  return fetch('http://127.0.0.1:3008/api/direct-sales/request', {
    method: 'POST', headers, body: panelBody(payload, protocol), redirect: 'error',
    signal: AbortSignal.timeout(12000),
  });
}
