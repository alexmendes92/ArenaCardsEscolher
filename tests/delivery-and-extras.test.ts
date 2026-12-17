import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { getCatalogForPicker, stickersById } from '../src/escolher/catalog';
import {
  buildDeliveryPayload,
  buildIdempotencyKey,
  emptyAddress,
  emptyDelivery,
  formatCep,
  formatDirectRequest,
  formatPhone,
  isCompleteAddress,
  MAX_DIRECT_ORDER_ITEMS,
  quoteFor,
  readDeliveryOptions,
  validPhone,
  type DeliveryDraft,
} from '../src/escolher/delivery';
import {
  attachmentKind,
  emptyExtras,
  filterAttachments,
  formatQuoteRequest,
  maxFiles,
  requestContents,
  selectionSummary,
} from '../src/escolher/request-extras';

test('formatação e validação de CEP, telefone e opções de entrega', () => {
  assert.equal(formatCep('0131010099'), '01310-100');
  assert.equal(formatPhone('5511987654321'), '(11) 98765-4321');
  assert.equal(formatPhone('1132654321'), '(11) 3265-4321');
  assert.equal(validPhone('(11) 98765-4321'), true);
  assert.equal(validPhone('(11) 3265-4321'), true);
  assert.equal(validPhone('(00) 98765-4321'), false);
  assert.equal(validPhone('(11) 12345-4321'), false);

  assert.deepEqual(
    readDeliveryOptions({ success: true, cep: '01310100', fallback: true, options: [] }, '01310100'),
    [],
  );
  assert.deepEqual(
    readDeliveryOptions({ success: true, cep: '99999999', options: [{ id: 'sedex', name: 'SEDEX', service: '03220', deliveryDays: 2 }] }, '01310100'),
    [],
  );

  const options = readDeliveryOptions(
    {
      success: true,
      cep: '01310100',
      options: [
        { id: 'retirada', name: 'Retirada em Balcão', service: 'BALCAO', deliveryDays: 0 },
        { id: 'pac', name: 'PAC', service: '03298', deliveryDays: 7 },
        { id: 'sedex', name: 'SEDEX', service: '03220', deliveryDays: 2 },
        { id: 'invalid', name: 'Bad', service: '000', deliveryDays: 0 },
      ],
    },
    '01310100',
  );
  assert.deepEqual(
    options.map((item) => item.id),
    ['retirada', 'sedex', 'pac'],
  );

  const draft: DeliveryDraft = {
    ...emptyDelivery,
    name: 'Maria Silva',
    phone: '(11) 98765-4321',
    address: {
      ...emptyAddress,
      cep: '01310-100',
      street: 'Av. Paulista',
      number: '1000',
      complement: 'Apto 12',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      uf: 'SP',
    },
    useAddress: true,
    quote: { cep: '01310100', quantity: 3, options },
    serviceId: 'sedex',
  };

  const pickup = { ...draft, serviceId: 'retirada' };
  const pickupLabel = 'Retirada presencial em São Paulo/SP · A combinar';
  assert.deepEqual(buildDeliveryPayload(pickup, 3), {
    payload: { serviceId: 'retirada', serviceName: pickupLabel }, summary: pickupLabel,
  });
  const pickupMessage = formatDirectRequest('Lista teste', pickup, 3);
  assert.ok(pickupMessage.includes(pickupLabel));
  assert.doesNotMatch(pickupMessage, /CEP|01310|Paulista|postagem|dia[s]? úteis|endereço/i);
  assert.equal(buildDeliveryPayload({ ...pickup, addressIntent: 'omit', useAddress: false }, 4).payload?.serviceId, undefined);

  assert.ok(quoteFor(draft, 3));
  assert.equal(quoteFor(draft, 4), null);

  const built = buildDeliveryPayload(draft, 3);
  assert.deepEqual(built.payload, {
    cep: '01310100',
    addressText: 'Av. Paulista, 1000 · Apto 12 · Bela Vista · São Paulo/SP',
    serviceId: 'sedex',
    serviceName: 'SEDEX',
    deliveryDays: 2,
  });
  assert.equal(
    built.summary,
    'CEP 01310-100 · Av. Paulista, 1000 · Apto 12 · Bela Vista · São Paulo/SP · SEDEX (2 dias úteis)',
  );

  const message = formatDirectRequest('Lista teste', draft, 3);
  assert.match(message, /CEP: 01310-100/);
  assert.match(message, /Av\. Paulista, 1000 · Apto 12 · Bela Vista · São Paulo\/SP/);
  assert.match(message, /Opção de envio: SEDEX \(2 dias úteis após a postagem, a confirmar\)/);
  assert.match(message, /Maria Silva\nTelefone: \(11\) 98765-4321/);

  // Regressão P0: endereço completo digitado sem clicar em "Confirmar endereço" entra no payload e no texto.
  const typedUnconfirmed: DeliveryDraft = {
    ...draft,
    useAddress: false,
    address: {
      ...draft.address,
      street: '  Av. Paulista ',
      number: ' 1000 ',
      complement: '',
      neighborhood: ' Bela Vista ',
      city: ' São Paulo ',
      uf: 'SP',
    },
  };
  assert.equal(isCompleteAddress(typedUnconfirmed.address), true);
  const unconfirmedBuilt = buildDeliveryPayload(typedUnconfirmed, 3);
  assert.equal(unconfirmedBuilt.payload?.addressText, 'Av. Paulista, 1000 · Bela Vista · São Paulo/SP');
  assert.match(formatDirectRequest('Lista teste', typedUnconfirmed, 3), /Av\. Paulista, 1000 · Bela Vista · São Paulo\/SP/);

  // Endereço incompleto (ex.: ViaCEP preencheu rua/cidade/UF, mas falta o número) não entra quebrado no texto.
  const incompleteAddressDraft: DeliveryDraft = {
    ...typedUnconfirmed,
    address: { ...typedUnconfirmed.address, number: '   ' },
  };
  assert.equal(isCompleteAddress(incompleteAddressDraft.address), false);
  assert.equal(buildDeliveryPayload(incompleteAddressDraft, 3).payload?.addressText, undefined);
  assert.doesNotMatch(formatDirectRequest('Lista teste', incompleteAddressDraft, 3), /Av\. Paulista/);
});

test('buildIdempotencyKey gera chave ASCII determinística entre 12 e 40 caracteres', () => {
  const k1 = buildIdempotencyKey('pedido-a');
  const k2 = buildIdempotencyKey('pedido-a');
  const k3 = buildIdempotencyKey('pedido-b');
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
  assert.match(k1, /^req_[a-z0-9_]+$/);
  assert.ok(k1.length >= 12 && k1.length <= 40, `tamanho inesperado: ${k1.length}`);
});

test('o kit sem álbum conta como um produto separado de álbuns e avulsas', () => {
  const kit = stickersById.get('2022-KIT-COMP');
  const album = stickersById.get('2026-COMP-DURA');
  const single = stickersById.get('2026-BRA1');
  assert.ok(kit && album && single);
  assert.equal(selectionSummary([{ sticker: kit, quantity: 1 }]).contents, '1 kit');
  assert.deepEqual(selectionSummary([
    { sticker: kit, quantity: 2 },
    { sticker: album, quantity: 1 },
    { sticker: single, quantity: 3 },
  ]), { count: 6, contents: '1 álbum · 2 kits · 1 código · 3 unidades' });
});

test('anexos, resumos e compliance textual em request-extras', () => {
  const image = new File([new Uint8Array(1024)], 'lista.png', { type: 'image/png', lastModified: 1 });
  const pdf = new File([new Uint8Array(2048)], 'lista.pdf', { type: 'application/pdf', lastModified: 2 });
  const audio = new File([new Uint8Array(512)], 'voz.weba', { type: 'audio/webm', lastModified: 3 });
  const empty = new File([], 'vazio.png', { type: 'image/png', lastModified: 4 });
  const exe = new File([new Uint8Array(100)], 'script.exe', { type: 'application/octet-stream', lastModified: 5 });
  const huge = new File([new Uint8Array(1024)], 'grande.png', { type: 'image/png', lastModified: 6 });
  Object.defineProperty(huge, 'size', { value: 16 * 1024 * 1024 });

  assert.equal(attachmentKind(image), 'Imagem');
  assert.equal(attachmentKind(pdf), 'PDF');
  assert.equal(attachmentKind(audio), 'Áudio');

  const first = filterAttachments([image, pdf, image, empty, exe, huge], [], 'documents');
  assert.deepEqual(first.files.map((f) => f.name), ['lista.png', 'lista.pdf']);
  assert.equal(first.rejected.length, 4);

  const existingMax = Array.from({ length: maxFiles }, (_, idx) =>
    new File([new Uint8Array(128)], `img-${idx}.png`, { type: 'image/png', lastModified: 100 + idx }),
  );
  const capped = filterAttachments([image], existingMax, 'documents');
  assert.equal(capped.files.length, 0);
  assert.match(capped.rejected[0], /limite de anexos atingido/);

  assert.equal(requestContents(1, { note: 'Obs', files: [image] }), '1 figurinha · 1 arquivo · 1 texto');
  assert.equal(requestContents(2, { note: '', files: [image, pdf] }), '2 figurinhas · 2 arquivos');
  assert.equal(requestContents(1, emptyExtras, 1), '1 álbum');
  assert.equal(requestContents(2, emptyExtras, 2), '2 álbuns');
  assert.equal(requestContents(4, emptyExtras, 1), '1 álbum · 3 figurinhas');

  const bra1 = getCatalogForPicker('2026').find((item) => item.id === '2026-BRA1');
  assert.ok(bra1);
  const mlText = formatQuoteRequest([{ sticker: bra1, quantity: 1 }], emptyExtras);
  assert.doesNotMatch(mlText, /https?:\/\/|wa\.me|R\$/i);

  const album2026 = stickersById.get('2026-COMP-DURA');
  assert.ok(album2026);
  const mlAlbumText = formatQuoteRequest([{ sticker: album2026, quantity: 1 }], emptyExtras);
  assert.match(mlAlbumText, /^Olá, ArenaCards! Gostaria de cotar estes álbuns:/);
  assert.doesNotMatch(mlAlbumText, /https?:\/\/|wa\.me|R\$/i);

  // Guardas de estabilidade no fluxo de envio (sem behavior: 'instant', sem truncamento silencioso)
  assert.equal(MAX_DIRECT_ORDER_ITEMS, 600);
  const sendSource = readFileSync(new URL('../src/escolher/SendStep.tsx', import.meta.url), 'utf8');
  assert.equal(sendSource.includes("behavior: 'instant'"), false);
  assert.match(sendSource, /MAX_DIRECT_ORDER_ITEMS/);
  assert.match(sendSource, /canShareFilesSafely/);
});

test('retirada exige cotação real e identificação exata; frete nunca aceita prazo zero', () => {
  const cep = '01310100';
  const pickup = { id: 'retirada', service: 'BALCAO', name: 'Balcão', deliveryDays: 0 };
  const pac = { id: 'pac', service: '03298', name: 'PAC', deliveryDays: 7 };
  const quote = { success: true, cep, options: [pickup, pac] };
  for (const invalid of [{ fallback: true }, { success: false }, { cep: '01111111' }]) {
    assert.deepEqual(readDeliveryOptions({ ...quote, ...invalid }, cep), []);
  }
  assert.deepEqual(readDeliveryOptions({ ...quote, options: [
    { ...pickup, id: 'pac' }, { ...pickup, service: '03298' }, { ...pickup, deliveryDays: 1 },
    ...[0, -1, 0.5, 181, '2', null, undefined].map(deliveryDays => ({ ...pac, deliveryDays })),
  ] }, cep), []);
  assert.equal(readDeliveryOptions({ ...quote, options: [pac, pickup, pickup, pac] }, cep).length, 2);
});
