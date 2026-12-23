import { WifiOff, FileImage, ChevronRight, Mic, ClipboardList, Search, Layers } from 'lucide-react';
import { getAlbumProductById } from './albums';
import { isAlbumSlot } from './physical-album';
import { JourneyPage, JourneyPreview, useJourney } from './Stepper';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Paperclip } from 'lucide-react';
import { StickerFan } from './CollectionArt';
import { StickerThumb } from './StickerPhoto';
import { CountryFlag } from './CountryFlag';
import { getCountryStyle, getCountryTheme } from './country-themes';
import { AttachmentList, IntakeOptions } from './RequestMaterials';
import { formatPriceBrl } from './pricing';
import { usePrices } from './PricesContext';
import { selectionSummary, type IntakeMethod, type RequestExtras } from './request-extras';
import type { SelectionEntry } from './selection';
import { ClearListControl, groupEntries, plural, StickerRow, StorageBadge } from './shared';
import { MAX_DIRECT_MESSAGE_LENGTH, MAX_DIRECT_ORDER_ITEMS } from './delivery';
import './review.css';

const emptyAlbumArt = new URL('./empty-album.webp', import.meta.url).href;

export function ReviewStep({
  mobile,
  entries,
  count,
  extras,
  contents,
  onlyCopy, request, copyStatus, pending,
  storageOk,
  headingRef,
  update,
  onClear,
  onIntake,
  onSearch,
  onRemoveFile,
  onBack,
  onCopy,
  onNext,
}: {
  mobile: boolean;
  entries: SelectionEntry[];
  count: number;
  extras: RequestExtras;
  contents: string;
  onlyCopy: boolean;
  request: string;
  copyStatus: 'idle' | 'copied' | 'manual';
  pending: boolean;
  storageOk: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  update: (id: string, delta: number) => void;
  onClear: () => void;
  onSearch: () => void;
  onIntake: (method: IntakeMethod) => void;
  onRemoveFile: (file: File) => void;
  onBack: () => void;
  onCopy: () => void;
  onNext: () => void;
}) {
  const cardsRef = useRef<HTMLDivElement>(null);
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  const [view, setView] = useState('all');
  const years = useMemo(() => [...new Set(entries.map(item => item.sticker.edition))].map(year => ({
    year, items: entries.filter(item => item.sticker.edition === year),
  })), [entries]);
  const overlap = years.filter(({ items }) =>
    items.some(item => getAlbumProductById(item.sticker.id)?.includesStickers) &&
    items.some(item => isAlbumSlot(item.sticker)));
  const groups = useMemo(() => groupEntries(entries), [entries]);
  const groupIndexByKey = useMemo(
    () => new Map(groups.map((group, index) => [group.edition + '|' + group.title, index])),
    [groups],
  );
  const repeatedEntries = useMemo(() => entries.filter(({ quantity }) => quantity > 1), [entries]);
  const filtered = view === 'repeat' ? repeatedEntries : years.find(item => item.year === view)?.items;
  const visibleGroups = useMemo(() => filtered?.length ? groupEntries(filtered) : groups, [filtered, groups]);
  const prices = usePrices();
  const priceSummary = useMemo(() => prices.summarize(entries), [prices, entries]);
  const ready = Boolean(contents);
  const cover = entries.filter(({ sticker }) => sticker.edition !== '2018' && sticker.collection !== 'albums').slice(0, 3);
  const oversized = request.length > MAX_DIRECT_MESSAGE_LENGTH || entries.length > MAX_DIRECT_ORDER_ITEMS;
  useEffect(() => {
    if (view !== 'all' && !filtered?.length) setView('all');
  }, [filtered, view]);
  useEffect(() => {
    if (onlyCopy && copyStatus === 'manual') document.querySelector<HTMLTextAreaElement>('#manual-list-copy')?.select();
  }, [onlyCopy, copyStatus]);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [headingRef]);

  function updateQuantity(id: string, delta: number, quantity: number) {
    if (quantity === 1 && delta < 0 && cardsRef.current?.contains(document.activeElement)) {
      const removeButtons = Array.from(cardsRef.current.querySelectorAll<HTMLButtonElement>('.quantity > button:first-child'));
      const focusedIndex = removeButtons.findIndex((button) => button === document.activeElement);
      if (focusedIndex !== -1) {
        const neighbor = removeButtons[focusedIndex + 1] ?? removeButtons[focusedIndex - 1];
        requestAnimationFrame(() => {
          const target = neighbor?.isConnected ? neighbor : headingRef.current;
          target?.focus();
        });
      }
    }
    update(id, delta);
  }

  function removeAttachment(file: File) {
    const focused = document.activeElement?.closest('.review-materials .attachment-action');
    const row = focused?.closest('li');
    const neighbor = (row?.nextElementSibling ?? row?.previousElementSibling)
      ?.querySelector<HTMLButtonElement>('.attachment-action');
    onRemoveFile(file);
    if (focused) requestAnimationFrame(() => (neighbor?.isConnected ? neighbor : headingRef.current)?.focus());
  }

  const journey = useJourney();
  const complements = useRef<HTMLDetailsElement>(null);
  const hasExtras = Boolean(extras.note || extras.files.length);
  useEffect(() => {
    const panel = complements.current;
    if (!panel) return;
    if (hasExtras || journey?.panel === 'detalhes') panel.open = true;
    if (journey?.panel === 'detalhes') {
      panel.querySelector('summary')?.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'center' });
    }
  }, [journey?.panel, hasExtras]);

  const materialsPanel = (
    <section className="review-materials" aria-labelledby="review-materials-title">
          <div className="materials-heading">
            <Paperclip size={19} aria-hidden="true" />
            <h2 id="review-materials-title">Texto e arquivos</h2>
          </div>
          {extras.note && <div className="review-message">
            <div className="review-message-head">
              <span><FileText size={17} aria-hidden="true" /> Sua mensagem</span>
              <button type="button" className="text-button" onClick={() => onIntake('text')}>Editar texto</button>
            </div>
            <p>{extras.note}</p>
          </div>}
          {extras.files.length > 0 && <AttachmentList files={extras.files} onRemove={removeAttachment} />}
          <p className="review-note">Texto e arquivos ficam só nesta aba. Recarregar ou fechar a página apaga esses dados. Os arquivos devem ser enviados na conversa.</p>
        </section>
  );

  if (journey?.panel === 'copiar') {
    return (
      <JourneyPage
        title="Copie sua lista"
        hint="Copie a mensagem abaixo e cole na conversa do pedido no Mercado Livre."
        back="Voltar à lista"
        next="Copiar lista"
        copy
        onBack={() => journey.select(2)}
        onNext={onNext}
      >
        <div className="copy-ticket print-field"><StickerFan year={years[0]?.year}/>
          <strong>Resumo por Copa</strong>
          {years.map(({ year, items }) => <span key={year}>{year} · {selectionSummary(items).contents}</span>)}
        </div>
        {copyStatus === 'copied' && <p className="copy-success" role="status">
          <CheckCircle2 size={22} aria-hidden="true" /> Lista copiada! Cole na conversa do pedido.
        </p>}
        {copyStatus === 'manual' && <p className="store-note" role="status">
          Cópia automática indisponível. Toque e segure o texto para copiar. No computador, use Ctrl+C ou ⌘+C.
        </p>}
        {journey.message && (
          <textarea id="manual-list-copy" className="journey-copy" aria-label="Mensagem para copiar" readOnly
            value={journey.message} rows={8} onFocus={event => event.currentTarget.select()} />
        )}
      </JourneyPage>
    );
  }

  return (
    <section className={'shell step-shell review-shell' + (ready ? ' has-step-footer' : '')} aria-labelledby="step-heading">
      {ready && (offline || !storageOk) && <aside className="list-rescue print-field">
        <div><small>Modo local</small><h2>{offline ? 'Sem conexão' : 'Modo temporário'}</h2><StickerFan year={years[0]?.year}/>{offline && <WifiOff aria-hidden="true"/>}</div>
        <div><h3>Suas escolhas continuam aqui</h3>
          <p>{storageOk ? 'Sua lista está salva neste navegador.' : 'Sua lista fica apenas nesta aba. Copie antes de fechar.'}</p>
          {count > 0 && <button type="button" className="primary" onClick={onCopy}>Copiar lista</button>}
          {copyStatus === 'copied' && <p role="status">Lista copiada!</p>}
          {copyStatus === 'manual' && !onlyCopy && <label>Selecione o texto para copiar:
            <textarea className="journey-copy" readOnly rows={4} value={request} onFocus={event => event.currentTarget.select()} />
          </label>}
          <button type="button" className="secondary" onClick={() => document.getElementById('step-heading')?.focus()}>Revisar peças</button>
        </div>
      </aside>}
      <header className="step-head">
        <div className="step-head-text">
          <h1 ref={headingRef} id="step-heading" tabIndex={-1}>Revise sua lista</h1>
          <p className="step-subtitle">
            {count
              ? contents + (mobile ? '' : ' · ' + plural(groups.length, 'grupo', 'grupos'))
              : contents || 'Escolha no catálogo ou adicione sua lista abaixo.'}
          </p>
        </div>
        {count > 0 && <StorageBadge storageOk={storageOk} savedLabel={mobile ? 'Lista salva neste aparelho' : 'Lista salva automaticamente'} />}
        {ready && <button className="review-import text-button" type="button" onClick={() => onIntake('codes')}>+ Importar</button>}
      </header>

      <div className={ready ? 'review-layout' : undefined}>
        <div className="review-main">
          {onlyCopy && copyStatus === 'manual' && <label className="store-note">
            Selecione e copie a lista para colar no Mercado Livre.
            <textarea id="manual-list-copy" readOnly value={request} rows={6} />
          </label>}
          {pending && <div className="store-note" role="status">Há códigos pendentes que não entram na mensagem.
            <button className="text-button" type="button" onClick={() => onIntake('codes')}>Revisar pendências</button>
          </div>}
          {!onlyCopy && ready && <p className={oversized ? 'store-note' : 'quote-info'}>{oversized
            ? 'Lista grande demais para gerar protocolo. No envio, use a cópia manual para compartilhar a lista inteira.'
            : mobile ? <><strong>Cotação sem cobrança.</strong> Confirmamos estoque, frete e pagamento pelo WhatsApp.</>
            : 'A cotação não gera cobrança. Confirmamos estoque, frete e pagamento pelo WhatsApp.'}</p>}
          {!ready && (
            <>
              <div className="empty-step">
                <img className="empty-art" src={emptyAlbumArt} alt="" width={156} height={156} loading="lazy" decoding="async" />
                <h2>Sua lista ainda está vazia</h2>
                <p>Procure pelo nome, pela seleção ou pelo código da figurinha.</p>
                <div className="empty-step-actions">
                  <button type="button" className="primary" onClick={onBack}>
                    Escolher figurinhas <ArrowRight size={19} aria-hidden="true" />
                  </button>
                  <button type="button" className="secondary" onClick={() => onIntake('codes')}>
                    <ClipboardList size={18} aria-hidden="true" /> Colar códigos
                  </button>
                  <button type="button" className="secondary" onClick={onSearch}>
                    <Search size={18} aria-hidden="true" /> Buscar
                  </button>
                </div>
              </div>
              <JourneyPreview onlyCopy={onlyCopy} />
            </>
          )}

          {overlap.map(({ year }) => <p key={year} className="store-note" role="status">
            Copa {year}: você escolheu a coleção completa e figurinhas avulsas. Confira se quer as duas.
          </p>)}
          {entries.length > 0 && (
            <div className="review-filter-bar" role="group" aria-label="Filtrar visualização da lista">
              <button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>
                Todas <b>{entries.length}</b>
              </button>
              {years.map(({ year, items }) =>
                <button key={year} type="button" aria-pressed={view === year} onClick={() => setView(year)}>
                  {year} <b>{items.length}</b>
                </button>)}
              <button disabled={!repeatedEntries.length} type="button" aria-pressed={view === 'repeat'} onClick={() => setView('repeat')}>
                <Layers size={16} aria-hidden="true" /> Repetidas <b>{repeatedEntries.length}</b>
              </button>
            </div>
          )}

          {visibleGroups.length >= 8 && (
            <nav className="review-jumps" aria-label="Ir para um grupo da lista">
              {visibleGroups.map((group, idx) => {
                const anchorIndex = groupIndexByKey.get(group.edition + '|' + group.title) ?? idx;
                return (
                  <button key={group.edition + group.title} type="button" aria-controls={'review-group-' + anchorIndex}
                    onClick={() => {
                      const target = document.getElementById('review-group-' + anchorIndex);
                      target?.focus({ preventScroll: true });
                      target?.scrollIntoView({ block: 'start' });
                    }}>
                    {group.title} · {group.edition} ({selectionSummary(group.items).count})
                  </button>
                );
              })}
            </nav>
          )}
          {visibleGroups.length > 0 && (
            <div className="review-cards" ref={cardsRef} key={view}>
              {visibleGroups.map((group, idx) => {
                const anchorIndex = groupIndexByKey.get(group.edition + '|' + group.title) ?? idx;
                const groupTheme = getCountryTheme(group.teamCode);
                const groupSummary = selectionSummary(group.items);
                return (
                  <section
                    key={group.edition + '|' + group.title}
                    className={'review-card' + (groupTheme ? ' is-country' : '')}
                    data-single={group.items.length === 1}
                    style={getCountryStyle(groupTheme)}
                  >
                    <h2 className="review-card-head" id={'review-group-' + anchorIndex} tabIndex={-1}>
                      {groupTheme && <span className="review-ribbon" aria-hidden="true" />}
                      <CountryFlag flag={group.flag} teamCode={group.teamCode} />
                      <span className="review-card-title">
                        <span>{group.title}</span>
                        <span className="review-card-edition">Copa {group.edition}</span>
                      </span>
                      <small>{mobile ? plural(groupSummary.count, 'unidade', 'unidades') : groupSummary.contents}</small>
                    </h2>
                    <ul className="sticker-list review-list">
                      {group.items.map(({ sticker, quantity }) => (
                        <StickerRow
                          key={sticker.id}
                          sticker={sticker}
                          quantity={quantity}
                          showTeam={group.items.length === 1}
                          showEdition={group.items.length === 1}
                          update={(id, delta) => updateQuantity(id, delta, quantity)}
                        />
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}

          {onlyCopy && hasExtras && materialsPanel}

          <section className="review-intake" aria-labelledby="review-add-title">
            <h2 id="review-add-title">{ready ? 'Adicionar mais à lista' : 'Adicionar à lista'}</h2>
            {onlyCopy ? <IntakeOptions onlyCopy onSelect={onIntake} /> : (
              <div className="intake-options review-add-options">
                <button type="button" onClick={() => onIntake('codes')}><ClipboardList aria-hidden="true" size={20} />Colar códigos</button>
                <button type="button" onClick={onSearch}><Search aria-hidden="true" size={20} />Buscar figurinhas</button>
              </div>
            )}
          </section>

          {!onlyCopy && (
            <details ref={complements} className="review-extras">
              <summary>Complementos <span>{hasExtras ? 'Incluídos' : 'Opcional'}</span></summary>
              {hasExtras && materialsPanel}
              <div className="journey-options">
                <button type="button" onClick={() => onIntake('text')}>
                  <FileText size={22} aria-hidden="true" />
                  <span><strong>Observação</strong><small>Escreva uma preferência ou um pedido especial.</small></span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => onIntake('documents')}>
                  <FileImage size={22} aria-hidden="true" />
                  <span><strong>Imagem ou PDF</strong><small>Inclua uma foto ou um arquivo da sua lista.</small></span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => onIntake('audio')}>
                  <Mic size={22} aria-hidden="true" />
                  <span><strong>Gravar áudio</strong><small>Explique o que precisa com uma mensagem de voz.</small></span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </details>
          )}
          {ready && (
            <div className="step-danger-zone">
              <ClearListControl contents={contents} onClear={onClear} />
            </div>
          )}
        </div>
        {ready && (
          <nav className="step-footer" aria-label="Ações da revisão">
            <div className="review-total">
              {cover.length > 0 && <div className="review-fan" aria-hidden="true">
                {cover.map(({ sticker }) => <StickerThumb sticker={sticker} key={sticker.id} sizes="64px" eager />)}
              </div>}
              <strong>Minha lista</strong><b className="review-figure">{count}</b>
              <span>{contents}</span>
              {groups.length > 1 && (
                <ul className="review-total-groups" aria-label="Itens por grupo">
                  {groups.map((group, index) => (
                    <li key={group.edition + '|' + group.title}>
                      <button
                        type="button"
                        onClick={() => {
                          const jump = () => {
                            const target = document.getElementById('review-group-' + index);
                            target?.focus({ preventScroll: true });
                            target?.scrollIntoView({ block: 'start' });
                          };
                          if (view !== 'all') {
                            setView('all');
                            requestAnimationFrame(jump);
                          } else {
                            jump();
                          }
                        }}
                      >
                        <span className="review-total-flag" aria-hidden="true"><CountryFlag flag={group.flag} teamCode={group.teamCode} /></span>
                        <span className="review-total-label">{group.title} <small>· {group.edition}</small></span>
                        <b>{selectionSummary(group.items).contents}</b>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!onlyCopy && prices.enabled && (priceSummary.hasAnyPriced || priceSummary.quoteOnlyItems > 0) && (
                <>
                  <div className="price-subtotal-line">
                    <span>Subtotal estimado</span>
                    <strong>
                      {priceSummary.hasAnyPriced ? formatPriceBrl(priceSummary.pricedSubtotalCents) : 'Sob consulta'}
                    </strong>
                  </div>
                  <p className="price-subtotal-note">
                    {priceSummary.quoteOnlyItems > 0 && priceSummary.hasAnyPriced
                      ? `+ ${priceSummary.quoteOnlyItems} ${priceSummary.quoteOnlyItems === 1 ? 'item' : 'itens'} sob consulta · frete a calcular`
                      : 'Frete a calcular · sujeito a confirmação no atendimento'}
                  </p>
                </>
              )}
            </div>
            {!onlyCopy && prices.enabled && (priceSummary.hasAnyPriced || priceSummary.quoteOnlyItems > 0) && (
              <div className="shell review-mobile-subtotal">
                <span>
                  Subtotal estimado
                  {priceSummary.quoteOnlyItems > 0 && priceSummary.hasAnyPriced
                    ? ` (+ ${priceSummary.quoteOnlyItems} sob consulta)`
                    : ' · frete a calcular'}
                </span>
                <strong>
                  {priceSummary.hasAnyPriced ? formatPriceBrl(priceSummary.pricedSubtotalCents) : 'Sob consulta'}
                </strong>
              </div>
            )}
            <div className="shell step-footer-inner">
              <button type="button" className="secondary" onClick={onBack}>
                <ArrowLeft size={18} aria-hidden="true" /> Catálogo
              </button>
              <button type="button" className="primary" onClick={() => journey ? journey.select(3) : onNext()}>
            {onlyCopy ? 'Conferir mensagem' : 'Ir para entrega'} <ArrowRight size={19} aria-hidden="true" />
          </button>
            </div>
            <p className="review-next-note">
              {onlyCopy
                ? 'Você vai copiar a mensagem para colar no Mercado Livre.'
                : oversized ? 'No envio, copie a lista completa.'
                : 'Você poderá consultar o prazo antes de enviar.'}
            </p>
          </nav>
        )}
      </div>
    </section>
  );
}
