import { DeliveryArt, StickerFan } from './CollectionArt';
import { PICKUP_ID } from './pickup';
import { JourneyPage, useJourney } from './Stepper';
import { useEffect, useMemo, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { AlertCircle, ArrowRight, Check, ChevronDown, Copy, ListChecks, UserRound, MessageCircle, Paperclip, Plus, Send, Share2, ShieldCheck, Truck } from 'lucide-react';
import type { Edition } from './catalog';
import { DeliveryDetails } from './DeliveryDetails';
import {
  buildDeliveryPayload,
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
  const [showMessage, setShowMessage] = useState(false);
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

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [headingRef]);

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
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'auto' });
          confirmHeadingRef.current?.focus({ preventScroll: true });
        });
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

  const storageBadge = count > 0 && !storageOk ? <StorageBadge storageOk={false} /> : null;

  const journey = useJourney();
  if (journey?.panel === 'entrega') {
    return (
      <JourneyPage
        title="Contato e entrega"
        companion={<aside className="delivery-summary">
          <div className="print-field">
            <DeliveryArt kind={deliveryPayload?.serviceId === PICKUP_ID ? 'pickup' : 'ship'} />
          </div>
          <h2>Sua cotação</h2>
          <p>{contents + editionsSummary}</p>
          <strong>{deliveryPayload?.serviceName || (delivery.useAddress ? 'Envio a combinar' : 'Entrega a combinar')}</strong>
        </aside>}
        hint="Você pode preencher os dados agora ou seguir para o envio."
        back="Voltar à revisão"
        next={delivery.addressIntent === 'editing' ? 'Confirmar endereço e continuar' : deliveryPayload?.serviceId === PICKUP_ID ? 'Conferir retirada' : delivery.useAddress ? 'Conferir envio' : 'Continuar sem endereço'}
        nextForm={delivery.addressIntent === 'editing' ? 'delivery-address' : undefined}
        onBack={() => journey.select(2)}
        onNext={() => {
          if (!delivery.useAddress) setDelivery(previous => ({ ...previous, addressIntent: 'omit' }));
          journey.select(4);
        }}
      >
        <ContactCard {...{ delivery, setDelivery, triedSending, nameOk, phoneOk, nameInput, phoneInput }}/>
        <DeliveryDetails value={delivery} setValue={setDelivery} quantity={count} onConfirmed={() => journey.select(4)} />
      </JourneyPage>
    );
  }

  return (
    <section className="shell step-shell send-shell" aria-labelledby="step-heading">
      {contents ? (
        <header className="quote-title">
          <h1 ref={headingRef} id="step-heading" tabIndex={-1}>
            {activeSubmitted ? 'Cotação registrada' : onlyCopy || oversized ? 'Copie a lista' : 'Receba sua cotação'}
          </h1>
          <p>{contents + editionsSummary}</p>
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
            {!onlyCopy && <div className="quote-envelope print-field">
              <h2>Antes de solicitar</h2>
              <div className="letter-art"><StickerFan year={primaryEdition}/><b>{count} {count === 1 ? 'unidade' : 'unidades'}</b></div>
              <div><small>Cotação · {mixedEditions ? 'Várias Copas' : 'Copa ' + primaryEdition}</small>
                <strong>{deliveryPayload?.serviceId === PICKUP_ID ? 'Retirada em São Paulo' :
                  deliveryPayload?.serviceName || (delivery.useAddress ? 'Envio a combinar' : 'Entrega a combinar')}</strong>
              </div>

            </div>}
            {!onlyCopy && <div className="desk-options letter-tabs" role="group" aria-label="Conferir cotação">
              <button aria-pressed={!showMessage} onClick={() => setShowMessage(false)}>Itens</button>
              <button aria-pressed={showMessage} onClick={() => setShowMessage(true)}>Mensagem</button>
            </div>}
            {showMessage && !onlyCopy && <textarea className="journey-copy" readOnly aria-label="Mensagem da cotação" value={message}/>}
            {!showMessage && entries.length > 0 && <details className="quote-items" open>
              <summary>
                <ListChecks size={21} aria-hidden="true" />
                <span>Sua lista</span>
                <ChevronDown size={20} aria-hidden="true" />
              </summary>
              <ul>
                {entries.slice(0, 4).map(({ sticker, quantity }) => (
                  <li key={sticker.id}>
                    <strong>{sticker.code}</strong>
                    <span>{displayName(sticker)}{sticker.rarity && ' · ' + rarityLabel(sticker.rarity)}{mixedEditions && ' · ' + sticker.edition}</span>
                    <b>×{quantity}</b>
                  </li>
                ))}
              </ul>
              {entries.length > 4 && <button type="button" className="text-button" onClick={onBack}>
                Ver lista completa ({entries.length})
              </button>}
            </details>}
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
                  <div className="checkout-panel" id="contact-panel">
                    <ContactCard
                      delivery={delivery}
                      setDelivery={setDelivery}
                      triedSending={triedSending}
                      nameOk={nameOk}
                      phoneOk={phoneOk}
                      nameInput={nameInput}
                      phoneInput={phoneInput}
                    />
                  </div>
                  <div className="checkout-panel" id="delivery-panel">
                    <div className="delivery-summary-row">
                      <div className="delivery-summary-copy">
                        <strong><Truck size={18} aria-hidden="true" /> Entrega</strong>
                        <span>{deliverySummary || 'A combinar com o atendimento (sem endereço na solicitação)'}</span>
                      </div>
                      <button type="button" className="text-button" onClick={() => journey?.select(3)}>Rever entrega</button>
                    </div>
                  </div>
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
                      {deliverySummary && <p className="review-note">{deliverySummary}</p>}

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
