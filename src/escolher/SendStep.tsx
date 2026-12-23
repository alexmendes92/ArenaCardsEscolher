import { DeliveryArt, StickerFan } from './CollectionArt';
import { PICKUP_ID } from './pickup';
import { JourneyPage, useJourney } from './Stepper';
import { useEffect, useMemo, useRef, useState, type ReactNode, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { AlertCircle, ArrowRight, Check, Copy, Pencil, UserRound, MessageCircle, Paperclip, Plus, Send, Share2, ShieldCheck, Truck } from 'lucide-react';
import { StickerThumb } from './StickerPhoto';
import type { Edition } from './catalog';
import { DeliveryDetails } from './DeliveryDetails';
import {
  buildDeliveryPayload,
  emptyDelivery,
  buildDirectOrderPayload,
  buildIdempotencyKey,
  DIRECT_REQUEST_TIMEOUT_MS,
  fitsDirectBody,
  formatDirectRequest,
  formatPhone,
  MAX_DIRECT_MESSAGE_LENGTH,
  MAX_DIRECT_ORDER_ITEMS,
  validPhone,
  type DeliveryDraft,
} from './delivery';
import { displayName } from './photos';
import { recordUX } from './metrics';
import { OrderConfirmationCard, type SubmittedOrder } from './OrderConfirmation';
import { formatDirectPriceFooter, formatPriceBrl } from './pricing';
import { usePrices } from './PricesContext';
import { AttachmentList } from './RequestMaterials';
import { attachmentKey, type RequestExtras } from './request-extras';
import { rarityLabel, type SelectionEntry } from './selection';
import { ClearListControl, formatEditionList, StorageBadge } from './shared';
import './send.css';

export type { SubmittedOrder };

const packagingTrustImage = new URL('./packaging-trust.webp', import.meta.url).href;
const emptyAlbumArt = new URL('./empty-album.webp', import.meta.url).href;

function canShareFilesSafely(files: File[]): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
  try {
    return navigator.canShare?.({ files }) === true;
  } catch {
    return false;
  }
}


function ContactCard({
  delivery,
  setDelivery,
  triedSending,
  nameOk,
  phoneOk,
  nameInput,
  phoneInput,
}: {
  delivery: DeliveryDraft;
  setDelivery: Dispatch<SetStateAction<DeliveryDraft>>;
  triedSending: boolean;
  nameOk: boolean;
  phoneOk: boolean;
  nameInput: RefObject<HTMLInputElement | null>;
  phoneInput: RefObject<HTMLInputElement | null>;
}) {
  return (
    <section className="checkout-card" aria-labelledby="contact-title">
      <header className="checkout-heading">
        <h2 id="contact-title" tabIndex={-1}><UserRound size={20} aria-hidden="true" />Seu contato</h2>
      </header>
      <div className="contact-grid">
        <div className="checkout-field">
          <label htmlFor="checkout-name">Nome *</label>
          <input id="checkout-name" ref={nameInput} name="name" autoComplete="name" autoCapitalize="words" maxLength={100}
            value={delivery.name} required onChange={(event) => {
              const name = event.target.value;
              setDelivery((previous) => ({ ...previous, name }));
            }} aria-invalid={(triedSending && !nameOk) || undefined}
            aria-describedby={triedSending && !nameOk ? 'contact-name-error' : undefined} />
          {triedSending && !nameOk && <span className="checkout-error" id="contact-name-error" role="alert">Informe seu nome.</span>}
        </div>
        <div className="checkout-field">
          <label htmlFor="checkout-phone">WhatsApp com DDD *</label>
          <input id="checkout-phone" ref={phoneInput} name="tel" type="tel" autoComplete="tel-national" placeholder="(00) 00000-0000"
            value={delivery.phone} required onChange={(event) => {
              const phone = formatPhone(event.target.value);
              setDelivery((previous) => ({ ...previous, phone }));
            }} aria-invalid={(triedSending && !phoneOk) || undefined}
            aria-describedby={triedSending && !phoneOk ? 'contact-phone-error' : undefined} />
          {triedSending && !phoneOk && <span className="checkout-error" id="contact-phone-error" role="alert">Informe um número de WhatsApp válido com DDD.</span>}
        </div>
      </div>
      <p className="checkout-privacy">
        <ShieldCheck size={16} aria-hidden="true" /> Seus dados só são enviados ao solicitar a cotação.
      </p>
    </section>
  );
}

const modes = [
  ['later', 'Combinar', 'No atendimento'],
  ['ship', 'Receber', 'Envio para seu CEP'],
  ['pickup', 'Retirada', 'São Paulo/SP · consulte pelo CEP'],
] as const;
type DeliveryMode = typeof modes[number][0];

function DeliverySteps({ delivery, setDelivery, count, contents, edition, children, onBack, onNext }: {
  delivery: DeliveryDraft;
  setDelivery: Dispatch<SetStateAction<DeliveryDraft>>;
  count: number;
  contents: string;
  edition: Edition;
  children: ReactNode;
  onBack: () => void;
  onNext: () => void;
}) {
  const [stage, setStage] = useState<1 | 2>(1);
  const [choice, setChoice] = useState<DeliveryMode>();
  const { payload, summary } = buildDeliveryPayload(delivery, count);
  const pickup = payload?.serviceId === PICKUP_ID;
  const editing = delivery.addressIntent === 'editing';
  const mode = choice ?? (pickup ? 'pickup' : delivery.useAddress || editing || delivery.address.cep ? 'ship' : 'later');
  // Um destino confirmado na carteira também pode chegar no meio da etapa.
  useEffect(() => {
    if (delivery.useAddress) setChoice('ship');
  }, [delivery.useAddress, delivery.address.cep]);

  function advance() {
    if (stage === 1) {
      if (mode === 'later') {
        setDelivery(prev => ({ ...emptyDelivery, name: prev.name, phone: prev.phone, addressIntent: 'omit' }));
      } else if (mode === 'pickup' && !pickup) {
        setDelivery(prev => ({ ...prev, serviceId: '', useAddress: false, addressIntent: 'omit' }));
      } else if (mode === 'ship' && pickup) {
        setDelivery(prev => ({ ...prev, serviceId: '' }));
      }
      setStage(2);
      return;
    }
    if (!delivery.useAddress) setDelivery(prev => ({ ...prev, addressIntent: 'omit' }));
    onNext();
  }

  return (
    <JourneyPage title="Contato e entrega" stage={stage}
      hint={stage === 1 ? 'Escolha como prefere receber suas figurinhas.' : 'Confira seu contato antes de solicitar. Nenhuma mensagem será enviada agora.'}
      back={stage === 1 ? 'Voltar à revisão' : 'Voltar'}
      onBack={stage === 1 ? onBack : () => {
        if (payload?.serviceId) setChoice(pickup ? 'pickup' : 'ship');
        setStage(1);
      }}
      next={stage === 1 ? 'Continuar' : editing ? 'Confirmar endereço e continuar' : pickup ? 'Conferir retirada'
        : delivery.useAddress ? 'Conferir cotação' : 'Continuar sem endereço'}
      nextForm={stage === 2 && editing ? 'delivery-address' : undefined}
      onNext={advance}
      companion={<aside className="delivery-summary">
        <div className="parcel-list print-field"><div><small>Minha lista</small><b>{count}</b>
          <span>{count === 1 ? 'unidade' : 'unidades'}</span></div><StickerFan year={edition} /></div>
        <p>{contents}</p>
        <strong>{stage === 1 ? modes.find(([key]) => key === mode)?.[1]
          : summary || 'Combinar no atendimento'}</strong>
      </aside>}
    >
      {stage === 1 ? <section className="parcel-options" aria-labelledby="delivery-title">
        <div className="parcel-hero print-field" aria-hidden="true">
          <div className="parcel-box"><span><ShieldCheck size={20}/> AC</span></div>
          <div className="parcel-icon" key={mode}><DeliveryArt kind={mode}/></div>
        </div>
        <h2 id="delivery-title">Como quer receber?</h2>
        <div className="delivery-choices" role="group" aria-label="Preferência de entrega">
          {modes.map(([key, title, hint]) => <button key={key} type="button" aria-pressed={mode === key}
            onClick={() => setChoice(key)}>
            <DeliveryArt kind={key}/><b>{title}</b><small>{hint}</small>
            <span className="choice-tick">{mode === key && <Check size={15}/>}</span>
          </button>)}
        </div>
        <p className="review-note" role="status">{mode === 'later' ? 'Você pode cotar sem informar CEP ou endereço.'
          : mode === 'pickup' ? 'A retirada depende da disponibilidade para o seu CEP.'
          : 'Consulte o prazo na próxima etapa. O endereço completo é opcional.'}</p>
      </section> : <>
        {children}
        {mode !== 'later' && <DeliveryDetails value={delivery} setValue={setDelivery}
          quantity={count} preferPickup={mode === 'pickup'} onConfirmed={onNext} />}
      </>}
    </JourneyPage>
  );
}

export function SendStep({
  entries,
  count,
  edition,
  extras,
  contents,
  mixedEditions,
  request,
  delivery,
  setDelivery,
  onlyCopy,
  copyStatus,
  storageOk,
  submitted,
  setSubmitted,
  headingRef,
  onAnnounce,
  onCopy,
  onClear,
  onIntake,
  onChoose,
  onBack,
}: {
  entries: SelectionEntry[];
  count: number;
  edition: Edition;
  extras: RequestExtras;
  contents: string;
  mixedEditions: boolean;
  request: string;
  delivery: DeliveryDraft;
  setDelivery: Dispatch<SetStateAction<DeliveryDraft>>;
  onlyCopy: boolean;
  copyStatus: 'idle' | 'copied' | 'manual';
  storageOk: boolean;
  submitted: SubmittedOrder | null;
  setSubmitted: Dispatch<SetStateAction<SubmittedOrder | null>>;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAnnounce: (message: string) => void;
  onCopy: (message: string) => void;
  onClear: () => void;
  onIntake: () => void;
  onChoose: () => void;
  onBack: () => void;
}) {
  const [editingContact, setEditingContact] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [triedSending, setTriedSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const nameInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorBannerRef = useRef<HTMLDivElement>(null);
  const requestAbortRef = useRef<AbortController | null>(null);

  const { files } = extras;
  const hasFiles = files.length > 0;
  const canShareFiles = !onlyCopy && hasFiles && canShareFilesSafely(files);
  const copied = copyStatus === 'copied';
  const editionsSummary = mixedEditions ? ' · ' + formatEditionList(entries) : '';
  const nameOk = delivery.name.trim().length > 1;
  const phoneOk = validPhone(delivery.phone);
  useEffect(() => {
    if (!onlyCopy && nameOk && phoneOk) recordUX('contact_valid');
  }, [onlyCopy, nameOk, phoneOk]);
  const prices = usePrices();
  const priceSummary = useMemo(
    () => (onlyCopy ? { pricedSubtotalCents: 0, pricedUnits: 0, quoteOnlyUnits: 0, quoteOnlyItems: 0, hasAnyPriced: false } : prices.summarize(entries)),
    [onlyCopy, prices, entries],
  );
  const { payload: deliveryPayload, summary: deliverySummary } = useMemo(
    () => buildDeliveryPayload(delivery, count),
    [delivery, count],
  );
  const priceFooter = useMemo(
    () => (!onlyCopy && prices.enabled ? formatDirectPriceFooter(priceSummary, deliveryPayload?.serviceId === PICKUP_ID) : ''),
    [onlyCopy, prices.enabled, priceSummary, deliveryPayload?.serviceId],
  );
  const oversized = request.length > MAX_DIRECT_MESSAGE_LENGTH || entries.length > MAX_DIRECT_ORDER_ITEMS;
  const message = useMemo(
    () => (onlyCopy || oversized ? request : formatDirectRequest(request, delivery, count, priceFooter)),
    [onlyCopy, oversized, request, delivery, count, priceFooter],
  );
  const attachmentNames = files.map((_, index) => `Anexo local ${index + 1}`);
  const primaryEdition: Edition = entries[0]?.sticker.edition ?? edition;

  const draftSignature = useMemo(
    () =>
      JSON.stringify({
        n: delivery.name.trim(),
        p: delivery.phone.trim(),
        m: message,
        e: primaryEdition,
        c: count,
        d: deliveryPayload ?? null,
        f: files.map(attachmentKey),
      }),
    [delivery.name, delivery.phone, message, primaryEdition, count, deliveryPayload, files],
  );
  const idempotencyKey = useMemo(() => buildIdempotencyKey(draftSignature), [draftSignature]);
  const activeSubmitted = !onlyCopy && submitted && submitted.signature === draftSignature ? submitted : null;

  const journey = useJourney();
  const showingReceipt = Boolean(activeSubmitted);
  useEffect(() => {
    if (journey?.panel === 'entrega') return;
    const title = showingReceipt ? confirmHeadingRef.current : headingRef.current;
    title?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [headingRef, journey?.panel, showingReceipt]);

  useEffect(() => () => {
    requestAbortRef.current?.abort();
  }, []);

  useEffect(() => {
    setSubmitError('');
  }, [draftSignature]);

  useEffect(() => {
    if (contents) return;
    setTriedSending(false);
    setShareMessage('');
    setSubmitError('');
  }, [contents]);

  useEffect(() => {
    if (!submitError) return;
    window.requestAnimationFrame(() => {
      errorBannerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      errorBannerRef.current?.focus({ preventScroll: true });
    });
  }, [submitError]);

  function validateContact() {
    if (onlyCopy || (nameOk && phoneOk)) return true;
    setTriedSending(true);
    (nameOk ? phoneInput : nameInput).current?.focus();
    return false;
  }

  function uncertainSubmission() {
    recordUX('submit_failed');
    setSubmitError('Não recebemos o protocolo. A cotação pode ter sido registrada. Tente novamente sem alterar os dados. Se usar o WhatsApp, peça para verificar a solicitação anterior.');
  }

  async function submitDirectRequest() {
    if (onlyCopy || submitting) return;
    if (!validateContact()) return;
    if (delivery.addressIntent === 'editing') {
      setSubmitError('Confirme o endereço ou escolha continuar sem endereço.');
      return;
    }
    if (message.length > MAX_DIRECT_MESSAGE_LENGTH || entries.length > MAX_DIRECT_ORDER_ITEMS) {
      setSubmitError(
        'Sua lista excedeu o limite para envio automático. Copie a mensagem ou envie pelo WhatsApp.',
      );
      return;
    }

    const payload = buildDirectOrderPayload({
      delivery,
      entries,
      primaryEdition,
      message,
      count,
      hasLocalAttachments: hasFiles,
      attachmentNames,
      idempotencyKey,
      rarityLabel: (rarity) => rarityLabel(rarity as Parameters<typeof rarityLabel>[0]),
    });
    const body = JSON.stringify(payload);
    if (!fitsDirectBody(body)) {
      setSubmitError('A lista ultrapassa 64 KB. Copie a mensagem completa e envie na conversa. Nenhum item foi removido.');
      return;
    }

    requestAbortRef.current?.abort();
    const controller = new AbortController();
    requestAbortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, DIRECT_REQUEST_TIMEOUT_MS);
    recordUX('submit_attempt');
    setSubmitting(true);
    setSubmitError('');

    try {
      const response = await fetch('/api/solicitar-contato', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: controller.signal,
      });

      let data: {
        success?: boolean;
        id?: unknown;
        protocol?: unknown;
        deduplicated?: unknown;
        error?: unknown;
      } | null = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (controller.signal.aborted && !timedOut) return;

      if (response.ok && data?.success === true &&
          typeof data.id === 'string' && data.id.trim() &&
          typeof data.protocol === 'string' && data.protocol.trim()) {
        recordUX('protocol');
        const confirmed: SubmittedOrder = {
          id: data.id,
          protocol: data.protocol,
          deduplicated: data.deduplicated === true,
          customerName: delivery.name.trim(),
          phone: delivery.phone.trim(),
          summaryContents: contents + editionsSummary,
          deliverySummary,
          message,
          signature: draftSignature,
        };
        setSubmitted(confirmed);
        onAnnounce(
          'Cotação registrada com sucesso. Protocolo #' +
            confirmed.protocol +
            '. O atendimento verifica estoque e valores pelo WhatsApp.',
        );
        return;
      }

      if (response.ok || response.status >= 500 || response.status === 408) {
        uncertainSubmission();
        return;
      }
      recordUX('submit_failed');
      const apiError = typeof data?.error === 'string' && data.error.trim()
        ? data.error.trim()
        : 'Não foi possível registrar sua cotação agora. Tente novamente ou use uma das opções abaixo.';
      setSubmitError(apiError);
    } catch {
      if (timedOut || !controller.signal.aborted) uncertainSubmission();
    } finally {
      window.clearTimeout(timeoutId);
      if (requestAbortRef.current === controller) {
        requestAbortRef.current = null;
        setSubmitting(false);
      }
    }
  }

  async function shareFiles() {
    if (!validateContact()) return;
    setSharing(true);
    setShareMessage('');
    try {
      await navigator.share({ title: 'Minha lista ArenaCards', text: message, files });
      setShareMessage('Conclua o envio no aplicativo escolhido.');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setShareMessage('Não foi possível compartilhar os arquivos. Baixe-os e envie pela conversa.');
      }
    } finally {
      setSharing(false);
    }
  }

  const whatsappAlternative = !onlyCopy && (nameOk && phoneOk ? (
    <a className="secondary" onClick={() => recordUX('whatsapp_open')} href={'https://wa.me/?text=' + encodeURIComponent(message)}
      target="_blank" rel="noopener noreferrer">
      <MessageCircle size={18} aria-hidden="true" /> Compartilhar no WhatsApp
    </a>
  ) : (
    <button type="button" className="secondary" onClick={validateContact}>
      <MessageCircle size={18} aria-hidden="true" /> Compartilhar no WhatsApp
    </button>
  ));

  const manualCopyBlock = (targetMessage: string) => copyStatus === 'manual' && (
    <div className="manual-copy">
      <label htmlFor="manual-list-copy">Selecione e copie a mensagem</label>
      <p className="review-note manual-copy-help" id="manual-copy-help">
        Toque e segure o texto para copiar. No computador, use Ctrl+C ou ⌘+C.
      </p>
      <textarea id="manual-list-copy" rows={4} value={targetMessage} readOnly autoFocus
        aria-describedby="manual-copy-help" onFocus={(event) => event.currentTarget.select()} />
    </div>
  );

  const trustCard = (
    <section className="trust-card" aria-labelledby="trust-title">
      <img className="trust-art" src={packagingTrustImage} alt="" width={88} height={88}
        loading="lazy" decoding="async" fetchPriority="low" />
      <div className="trust-copy">
        <h2 id="trust-title">Proteção de colecionador</h2>
        <p>Conferimos cada figurinha e usamos uma embalagem rígida para evitar dobras.</p>
      </div>
    </section>
  );

  const showQuote = !activeSubmitted && !onlyCopy && !oversized;
  const storageBadge = count > 0 && !storageOk ? <StorageBadge storageOk={false} /> : null;

  if (journey?.panel === 'entrega') {
    return <DeliverySteps delivery={delivery} setDelivery={setDelivery} count={count}
      contents={contents + editionsSummary} edition={primaryEdition}
      onBack={() => journey.select(2)} onNext={() => { setEditingContact(false); journey.select(4); }}>
      <ContactCard {...{ delivery, setDelivery, triedSending, nameOk, phoneOk, nameInput, phoneInput }}/>
    </DeliverySteps>;
  }

  return (
    <section className="shell step-shell send-shell" data-quote={showQuote || undefined} aria-labelledby={activeSubmitted ? "confirmation-title" : "step-heading"}>
      {contents ? (
        <header className="quote-title">
          {!activeSubmitted && <>
            <h1 ref={headingRef} id="step-heading" tabIndex={-1}>{showQuote ? 'Confira sua cotação' : 'Copie a lista'}</h1>
            <p>{showQuote ? 'A solicitação não reserva produtos nem confirma uma compra.' : contents + editionsSummary}</p>
          </>}
          {storageBadge}
        </header>
      ) : (
        <header className="step-head">
          <div className="step-head-text">
            <h1 ref={headingRef} id="step-heading" tabIndex={-1}>
              {onlyCopy ? 'Copie sua mensagem' : 'Envie sua lista para cotação'}
            </h1>
            <p className="step-subtitle">Adicione figurinhas ou envie sua lista em outro formato.</p>
            {storageBadge}
          </div>
        </header>
      )}

      {!contents ? (
        <div className="empty-step">
          <img className="empty-art" src={emptyAlbumArt} alt="" width={156} height={156} loading="lazy" decoding="async" />
          <h2>Sua lista ainda está vazia</h2>
          <div className="empty-step-actions">
            <button type="button" className="primary" onClick={onChoose}>
              Escolher figurinhas <ArrowRight size={19} aria-hidden="true" />
            </button>
            <button type="button" className="secondary" onClick={onIntake}>
              <Plus size={18} aria-hidden="true" /> Adicionar à lista
            </button>
          </div>
        </div>
      ) : activeSubmitted ? (
        <OrderConfirmationCard
          submitted={activeSubmitted}
          files={files}
          copied={copied}
          contents={contents}
          confirmHeadingRef={confirmHeadingRef}
          manualCopyBlock={manualCopyBlock}
          trustCard={trustCard}
          onCopy={onCopy}
          onChoose={onChoose}
          onBack={onBack}
          onClear={onClear}
        />
      ) : (
        <div className="send-stack">
          <aside className="send-support" aria-label="Informações da cotação">
            <section className="quote-inventory">
              <header><h2>{count ? count + (count === 1 ? ' unidade' : ' unidades') : 'Minha lista'}</h2>
                <button type="button" className="text-button" onClick={onBack}><Pencil size={16}/> Editar lista</button>
              </header>
              {entries.length > 0 && <ul>
                {entries.map(({ sticker, quantity }) => (
                  <li key={sticker.id}>
                    <StickerThumb sticker={sticker} sizes="44px"/>
                    <div><b>{sticker.code}{sticker.rarity && ' · ' + rarityLabel(sticker.rarity)}</b> · {sticker.edition}
                      <span>{displayName(sticker)}</span>
                    </div>
                    <strong>×{quantity}</strong>
                  </li>
                ))}
              </ul>}
              {(hasFiles || extras.note) && <details>
                <summary><Paperclip size={17}/>Anexos e observação</summary>
                {extras.note && <p>{extras.note}</p>}
                {hasFiles && <p>{files.length} arquivo(s) nesta aba. Envie os anexos separadamente.</p>}
              </details>}
            </section>
            {!onlyCopy && prices.enabled && (priceSummary.hasAnyPriced || priceSummary.quoteOnlyItems > 0) && (
              <section className="send-price-summary" aria-label="Subtotal estimado">
                <div className="send-price-summary-row">
                  <span>Subtotal estimado</span>
                  <strong>
                    {priceSummary.hasAnyPriced ? formatPriceBrl(priceSummary.pricedSubtotalCents) : 'Sob consulta'}
                  </strong>
                </div>
                <p className="price-subtotal-note">
                  {priceSummary.quoteOnlyItems > 0 && priceSummary.hasAnyPriced
                    ? `+ ${priceSummary.quoteOnlyItems} ${priceSummary.quoteOnlyItems === 1 ? 'item' : 'itens'} sob consulta · ${deliveryPayload?.serviceId === PICKUP_ID ? 'retirada a combinar' : 'frete calculado no atendimento'}`
                    : deliveryPayload?.serviceId === PICKUP_ID ? 'Retirada a combinar · valores confirmados no WhatsApp'
                    : 'Frete a calcular · valores confirmados no WhatsApp'}
                </p>
              </section>
            )}
          </aside>
          <div className="delivery-actions" inert={submitting}>
            <div className="checkout-flow quote-sheet">
              {!onlyCopy && (oversized ? (
                <p className="store-note">A lista excede o limite do envio automático. Nenhum item foi removido.</p>
              ) : (
                <>
              <section className="checkout-panel quote-contact" id="contact-panel">
                {editingContact || !nameOk || !phoneOk ? (
                  <div onFocus={() => setEditingContact(true)}>
                    <ContactCard {...{ delivery, setDelivery, triedSending, nameOk, phoneOk, nameInput, phoneInput }}/>
                  </div>
                ) : <>
                  <header><h2>Seus dados</h2>
                    <button type="button" className="text-button" onClick={() => {
                      setEditingContact(true);
                      requestAnimationFrame(() => nameInput.current?.focus());
                    }}>Editar <Pencil size={16}/></button>
                  </header>
                  <strong>{delivery.name}</strong>
                  <p>{delivery.phone}</p>
                </>}
                <div className="delivery-summary-row">
                  <div className="delivery-summary-copy">
                    <strong><Truck size={18} aria-hidden="true" /> Entrega</strong>
                    <span>{deliverySummary || 'Combinar no atendimento · sem endereço na solicitação'}</span>
                  </div>
                  <button type="button" className="text-button" onClick={() => journey?.select(3)}>Rever entrega</button>
                </div>
              </section>
                </>
              ))}

              <div className="checkout-panel" id="send-panel">
                <section className="checkout-card send-card" aria-labelledby="send-actions-title">
                  <header className="checkout-heading">
                    <h2 id="send-actions-title" tabIndex={-1}><MessageCircle size={20} aria-hidden="true" />{onlyCopy ? 'Cole no Mercado Livre' : oversized ? 'Envie a lista completa' : 'Próximos passos'}</h2>
                    <p className="review-note">
                      {onlyCopy
                        ? 'Use o campo de perguntas ou mensagens. Para ver o prazo, consulte o CEP no anúncio.'
                        : oversized ? 'Copie o texto e cole na conversa com a ArenaCards para pedir sua cotação.'
                        : 'O protocolo confirma o registro, sem cobrança nem reserva. O atendimento verifica estoque, valores e entrega pelo WhatsApp.'}
                    </p>
                  </header>

                  {onlyCopy || oversized ? (
                    <button type="button"
                      className={'primary send-cta' + (copied ? ' is-copied' : '')}
                      onClick={() => { if (!onlyCopy) recordUX('manual_copy'); onCopy(message); }}>
                      {copied ? <><Check size={19} aria-hidden="true" /> Mensagem copiada</> : <><Copy size={19} aria-hidden="true" /> Copiar mensagem</>}
                    </button>
                  ) : (
                    <>

                      {submitError && (
                        <div ref={errorBannerRef} tabIndex={-1} className="send-error-banner" role="alert">
                          <AlertCircle size={18} aria-hidden="true" />
                          <div><strong>Sua lista continua disponível.</strong><br />{submitError}</div>
                        </div>
                      )}

                      <button
                        type="button"
                        className="primary send-cta"
                        disabled={submitting}
                        aria-busy={submitting || undefined}
                        onClick={() => void submitDirectRequest()}
                      >
                        <Send size={20} aria-hidden="true" />
                        {submitting ? 'Enviando…' : 'Solicitar cotação'}
                      </button>

                      {hasFiles && (
                        <p className="send-attachments-note">
                          <Paperclip size={16} aria-hidden="true" />
                          <span>
                            Os arquivos ({files.length}) ficam só nesta aba e não acompanham a cotação. Baixe-os antes de sair e envie-os na conversa pelo WhatsApp.
                          </span>
                        </p>
                      )}

                      <details className="quote-message-disclosure">
                        <summary>Ver texto que acompanha a cotação</summary>
                        <pre className="quote-message-preview">{message}</pre>
                      </details>

                      <p className="send-divider">Outras formas de enviar</p>

                      <div className="send-alternatives">
                        {canShareFiles && (
                          <button type="button" className="secondary" disabled={sharing} onClick={() => void shareFiles()}>
                            <Share2 size={18} aria-hidden="true" /> {sharing ? 'Abrindo compartilhamento…' : 'Compartilhar mensagem e arquivos'}
                          </button>
                        )}
                        {whatsappAlternative}
                        <button
                          type="button"
                          className={'secondary' + (copied ? ' is-copied' : '')}
                          onClick={() => { if (!onlyCopy) recordUX('manual_copy'); onCopy(message); }}
                        >
                          {copied ? <><Check size={18} aria-hidden="true" /> Mensagem copiada</> : <><Copy size={18} aria-hidden="true" /> Copiar mensagem</>}
                        </button>
                      </div>
                      <p className="review-note send-whatsapp-hint">
                        Ao compartilhar no WhatsApp, escolha a conversa com a ArenaCards.
                      </p>
                      {shareMessage && <p className="review-note" role="status">{shareMessage}</p>}
                    </>
                  )}

                  {manualCopyBlock(message)}
                </section>
              </div>
            </div>

            {hasFiles && (
              <section className="delivery-files" aria-labelledby="delivery-files-title">
                <div className="materials-heading">
                  <Paperclip size={19} aria-hidden="true" />
                  <h2 id="delivery-files-title">Anexos para enviar</h2>
                </div>
                <p className="review-note">
                  {onlyCopy
                    ? 'Baixe os arquivos abaixo e anexe na conversa do Mercado Livre, se o campo permitir.'
                    : 'Para o envio manual, baixe os arquivos e adicione-os à conversa. Eles não vão junto ao copiar a mensagem.'}
                </p>
                <AttachmentList files={files} download />
              </section>
            )}
          </div>

          <div className="send-footer">
            {trustCard}
            <button type="button" className="secondary" onClick={() => journey ? journey.select(3) : onBack()}>
              Voltar à entrega
            </button>
            <ClearListControl contents={contents} triggerLabel="Começar nova lista" onClear={onClear} />
          </div>
        </div>
      )}
    </section>
  );
}
