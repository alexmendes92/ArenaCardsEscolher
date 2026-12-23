import '../icons.css';
import { destination, positionOf, readPanel, validPanel, type Position } from './journey';
import { Stepper, JourneyContext } from './Stepper';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { CollectorIcon } from './CollectorIcons';
import { ArenaCardsMark } from './ArenaCardsMark';
import { getSortedTeamsForPicker, stickersById, type Edition, type PickerSticker as StickerItem } from './catalog';
import { mergePurchase } from './purchase-list';
import { readRoute } from './store-route';
import { useStoreHistory } from './useStoreHistory';
import { recordUX } from './metrics';
import { CatalogStep, focusResultHeading, type View } from './CatalogStep';
import { emptyDelivery, type DeliveryDraft } from './delivery';
import type { SubmittedOrder } from './OrderConfirmation';
import { stickerLabel } from './photos';
import { ProductProvider } from './ProductDialog';
import { MiniSummary, PricesProvider } from './PricesContext';
import {
  attachmentKey,
  emptyExtras,
  formatQuoteRequest,
  maxFiles,
  selectionSummary,
  type IntakeMethod,
} from './request-extras';
import {
  changeQuantity,
  isMercadoLivreChannel,
  listEntries,
  readSelectionState,
  saveSelection,
  type Selection,
  type SelectionEntry,
} from './selection';
import { plural, type Step } from './shared';
import { SearchDialog, type SearchDialogHandle } from './SearchDialog';
import { ToastView } from './ToastView';
import { useToast } from './useToast';
import { type ShopCollection as Collection, filtersForEdition, initialFilters, type CatalogTarget } from './shopping';
import './style.css';
import './shopping.css';
import './prices.css';
import './store.css';
import './layout.css';
import './singles.css';
import './purchase.css';

// These journeys must remain usable if connectivity drops after the catalog loads.
import { ReviewStep } from './ReviewStep';
import { SendStep } from './SendStep';
import './mobile.css';
import { IntakeDialog } from './IntakeDialog';
import { CollectionDesk, type DeskPage } from './CollectionDesk';
import './collection.css';
import './journey-studio.css';
import './showcase.css';
import './collector-pages.css';
import './catalog-edition.css';
import './journey-choices.css';
import { ChevronLeft, Search } from 'lucide-react';

const AccountDialog = lazy(() =>
  import('./AccountDialog').then((mod) => ({ default: mod.AccountDialog })),
);
const onlyCopy = isMercadoLivreChannel(window.location.search);
const accountsEnabled = !onlyCopy && !window.location.hostname.endsWith('.pages.dev') && (import.meta.env.DEV || import.meta.env.VITE_AC_COUNTS_ENABLED === 'true');

const mobileLayout = window.matchMedia('(max-width: 760px)');
function watchLayout(notify: () => void) {
  mobileLayout.addEventListener('change', notify);
  return () => mobileLayout.removeEventListener('change', notify);
}

function App() {
  const mobile = useSyncExternalStore(watchLayout, () => mobileLayout.matches);
  const [initialStorage] = useState(() => {
    const { selection, storageOk } = readSelectionState();
    return { selection, storageOk };
  });
  const [initial] = useState(() => readRoute(location.search, onlyCopy, Object.keys(initialStorage.selection).length > 0));
  const [panel, setPanel] = useState(() => readPanel(location.search));
  const [step, setStep] = useState<Step>(initial.step);
  const [edition, setEdition] = useState<Edition>(initial.edition);
  const [collection, setCollection] = useState<Collection>(initial.collection);
  const [filters, setFilters] = useState(initial.filters);
  const [selection, setSelection] = useState<Selection>(initialStorage.selection);
  const [storageOk, setStorageOk] = useState(initialStorage.storageOk);
  const [teamCode, setTeamCode] = useState<string | null>(initial.page);
  const [directory, setDirectory] = useState(initial.directory);
  const [views, setViews] = useState<Partial<Record<Collection, View>>>({});
  const [rawList, setRawList] = useState('');
  const [intakeMethod, setIntakeMethod] = useState<IntakeMethod | null>(initial.paste ? 'codes' : null);
  const [intakeEdition, setIntakeEdition] = useState<Edition | null>(null);
  const [extras, setExtras] = useState(emptyExtras);
  const hasLocalFiles = extras.files.length > 0;
  useEffect(() => {
    if (!hasLocalFiles) return;
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [hasLocalFiles]);
  const [delivery, setDelivery] = useState(emptyDelivery);
  const [submitted, setSubmitted] = useState<SubmittedOrder | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [restoreSearch, setRestoreSearch] = useState(() => {
    const p = new URLSearchParams(location.search);
    return initial.step === 1 && !initial.paste && (p.has('q') || p.has('busca')) ? location.search : null;
  });
  const [paletteOpen, setPaletteOpen] = useState(restoreSearch !== null);
  const [search, setSearch] = useState('');

  const { toast, showToast, dismissToast, pauseToast, resumeToast } = useToast();

  const selectionRef = useRef(selection);
  selectionRef.current = selection;

  const resultHeading = useRef<HTMLHeadingElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const paletteRef = useRef<SearchDialogHandle>(null);
  const chooseScrollYRef = useRef(0);

  function returnHome() {
    dismissToast();
    setDirectory(false);
    setCollection('teams');
    setTeamCode(null);
    setFilters(initialFilters);
    setPanel(null);
    setStep(1);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => document.getElementById('catalog-heading')?.focus({ preventScroll: true }));
  }

  useEffect(() => {
    if (step !== 1) return;
    function onKey(event: KeyboardEvent) {
      const shortcut = event.ctrlKey || event.metaKey;
      if (event.altKey || (shortcut ? event.key.toLowerCase() !== 'k' : event.key !== '/')) return;
      if (document.querySelector('dialog[open]')) return;
      const target = event.target as HTMLElement | null;
      if (!shortcut && target?.closest('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      paletteRef.current?.open();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  useEffect(() => {
    if (selection === initialStorage.selection) return;
    setStorageOk(saveSelection(selection));
  }, [selection, initialStorage.selection]);

  const commitSelection = useCallback((updater: (current: Selection) => Selection) => {
    const next = updater(selectionRef.current);
    selectionRef.current = next;
    setSelection(next);
  }, []);

  const invalidateDraft = useCallback(() => {
    setCopyStatus('idle');
    setSubmitted(null);
  }, []);

  function goToStep(next: Step) {
    if (onlyCopy && next === 3) next = 2;
    if (next === 3 && !ready) next = 1;
    if (next === step) return;
    if (mobile && toast?.onAction) dismissToast();
    if (step === 1 && next > 1) {
      chooseScrollYRef.current = window.scrollY;
    }
    setPanel(null);
    setStep(next);
    if (next === 3) setCopyStatus('idle');
    const stepLabels: Record<Step, string> = {
      1: 'Escolher figurinhas.',
      2: 'Revisar lista.',
      3: onlyCopy ? 'Copiar lista.' : 'Enviar lista para cotação.',
    };
    setAnnouncement(stepLabels[next]);
    requestAnimationFrame(() => {
      if (next === 1) {
        window.scrollTo({ top: chooseScrollYRef.current, behavior: 'auto' });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
        stepHeading.current?.focus({ preventScroll: true });
      }
    });
  }

  const completeSet = useCallback((ids: string[]) => {
    const additions = ids.filter(id => !selectionRef.current[id]);
    if (!additions.length) return;
    commitSelection(current => additions.reduce((list, id) => changeQuantity(list, id, 1), current));
    invalidateDraft();
    const label = additions.length === 1 ? '1 figurinha adicionada' : additions.length + ' figurinhas adicionadas';
    setAnnouncement(label);
    showToast(label, 5500, 'Desfazer', () => {
      commitSelection(current => additions.reduce((list, id) => changeQuantity(list, id, -1), current));
      invalidateDraft();
      setAnnouncement('Inclusão desfeita.');
    });
  }, [commitSelection, invalidateDraft, showToast]);

  const update = useCallback((id: string, delta: number) => {
    const prevQty = selectionRef.current[id] ?? 0;
    const nextQty = Math.max(0, prevQty + delta);
    commitSelection((current) => changeQuantity(current, id, delta));
    invalidateDraft();
    const actual = selectionRef.current[id] ?? 0;
    if (actual === prevQty) return;
    const product = stickersById.get(id);
    const code = product ? stickerLabel(product) : id;
    if (actual > prevQty) {
      setAnnouncement(code + ' adicionada à lista. Quantidade: ' + actual + '.');
      showToast('Adicionada à lista', 5500, 'Desfazer', () => {
        commitSelection(current => changeQuantity(current, id, prevQty - actual));
        invalidateDraft();
        setAnnouncement('Adição de ' + code + ' desfeita.');
      }, id);
    } else if (prevQty > 0 && nextQty === 0) {
      const sticker = stickersById.get(id);
      const label = sticker ? stickerLabel(sticker) : id;
      setAnnouncement(label + ' removida da lista.');
      showToast(label + ' removida', 5000, 'Desfazer', () => {
        commitSelection((current) => {
          const currentQty = current[id] ?? 0;
          return currentQty < prevQty ? changeQuantity(current, id, prevQty - currentQty) : current;
        });
        invalidateDraft();
        setAnnouncement(label + ' restaurada na lista.');
      }, id);
    } else {
      dismissToast();
      setAnnouncement(code + ': quantidade reduzida para ' + actual + '.');
    }
  }, [commitSelection, invalidateDraft, showToast, dismissToast]);

  const toggle = useCallback((sticker: StickerItem) => {
    update(sticker.id, 1);
  }, [update]);

  function clearList() {
    const previousSelection = selectionRef.current;
    const previousExtras = extras;
    const previousDelivery = delivery;
    const previousRaw = rawList;
    setRawList('');
    commitSelection(() => ({}));
    setExtras(emptyExtras);
    setDelivery(emptyDelivery);
    invalidateDraft();
    setAnnouncement('Lista limpa.');
    showToast('Lista limpa', 6000, 'Desfazer', () => {
      commitSelection(() => previousSelection);
      setExtras(previousExtras);
      setDelivery(previousDelivery);
      setRawList(previousRaw);
      invalidateDraft();
      setAnnouncement('Lista restaurada.');
    });
    if (step !== 1) requestAnimationFrame(() => stepHeading.current?.focus());
  }

  function updateDelivery(next: SetStateAction<DeliveryDraft>) {
    setDelivery(next);
    invalidateDraft();
  }

  function chooseEdition(year: Edition) {
    setEdition(year);
    setTeamCode(current => getSortedTeamsForPicker(year).some(t => t.code === current) ? current : null);
    if (collection === 'legends' && year === '2018') {
      setCollection('specials');
      setFilters({ ...initialFilters, specials: 'Lendas' });
    } else {
      setFilters(current => filtersForEdition(current, year));
    }
  }

  function navigateCatalog(target: CatalogTarget) {
    setDirectory(false);
    if (target.edition !== edition) chooseEdition(target.edition);
    setCollection(target.collection);
    setFilters({ ...initialFilters, ...target.filters });
    setTeamCode(target.teamCode ?? null);
    requestAnimationFrame(() => focusResultHeading(resultHeading));
  }

  function reviewIntake() {
    // A revisão precisa substituir o diálogo no histórico na mesma renderização.
    setIntakeMethod(null);
    setIntakeEdition(null);
    goToStep(2);
  }

  function applyImport(items: SelectionEntry[], unrecognized: string[] = [], review = false) {
    const before = selectionRef.current;
    const pasted = rawList;
    commitSelection(current => mergePurchase(current, items));
    if (review) reviewIntake();
    showToast('Adicionada à lista', 6500, 'Desfazer', () => {
      commitSelection(() => before);
      setRawList(pasted);
      invalidateDraft();
      setAnnouncement('Importação desfeita.');
    });
    invalidateDraft();
    if (unrecognized.length > 0) {
      setRawList(unrecognized.join('\n'));
      recordUX('pending');
      const addedPart = items.length + (items.length === 1 ? ' adicionado' : ' adicionados');
      const unrecPart = plural(unrecognized.length, 'pendente', 'pendentes');
      const msg = addedPart + ' · ' + unrecPart;
      setAnnouncement(msg + '. Revise as pendências no campo de códigos antes de fechar esta aba.');

      return;
    }
    setRawList('');
    const msg = plural(items.length, 'código adicionado', 'códigos adicionados');
    setAnnouncement(msg + '.');

  }

  function saveNote(note: string) {
    setExtras((current) => ({ ...current, note }));
    invalidateDraft();
    const message = note ? 'Texto salvo na lista' : 'Texto removido';
    reviewIntake();
    setAnnouncement(message + '.');
    showToast(message, 4000);
  }

  function addFiles(files: File[]) {
    setExtras((current) => ({ ...current, files: [...current.files, ...files] }));
    invalidateDraft();
    const message = plural(files.length, 'arquivo adicionado', 'arquivos adicionados');
    reviewIntake();
    setAnnouncement(message + ' à lista.');
    showToast(message, 4000);
  }

  function removeFile(file: File) {
    const fileKey = attachmentKey(file);
    setExtras((current) => ({ ...current, files: current.files.filter((item) => item !== file) }));
    invalidateDraft();
    setAnnouncement('Arquivo removido.');
    showToast('Arquivo removido', 5000, 'Desfazer', () => {
      setExtras((current) => {
        if (current.files.length >= maxFiles || current.files.some((item) => attachmentKey(item) === fileKey)) {
          return current;
        }
        return { ...current, files: [...current.files, file] };
      });
      invalidateDraft();
      setAnnouncement('Arquivo restaurado na lista.');
    });
  }

  async function copyRequest(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('copied');
      recordUX('copy');
      setAnnouncement('Lista copiada para a área de transferência.');
    } catch {
      setCopyStatus('manual');
      setAnnouncement('Copie a lista manualmente no campo exibido.');
    }
  }

  const entries = useMemo(() => listEntries(selection), [selection]);
  const { count, contents } = useMemo(() => selectionSummary(entries, extras), [entries, extras]);
  const request = useMemo(() => formatQuoteRequest(entries, extras), [entries, extras]);
  const ready = Boolean(contents);

  const mixedEditions = useMemo(
    () => new Set(entries.map(({ sticker }) => sticker.edition)).size > 1,
    [entries],
  );

  const [deskPage, setDeskPage] = useState<DeskPage | undefined>(() => {
    // Não interceptar listas em andamento nem links para uma edição, busca ou etapa.
    const params = new URLSearchParams(location.search);
    return !ready && !['copa', 'time', 'secao', 'acao', 'q', 'busca', 'etapa', 'fase'].some(key => params.has(key))
      ? 'welcome' : undefined;
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const usedAccount = useRef(false);
  const activePanel = validPanel(step, panel, ready, onlyCopy);
  const hasMobileFooterBar = ready && (step === 1 || step === 2 || activePanel === 'entrega');
  const dockToast = mobile && ready && step === 1 && !paletteOpen && !intakeMethod && toast?.onAction ? toast : null;
  const position = positionOf(step, activePanel);

  function selectPosition(target: Position) {
    if (target > 2 && !ready) return;
    const next = destination(target, onlyCopy);
    if (mobile && next.panel !== activePanel && toast?.onAction) dismissToast();
    if (next.step !== step) goToStep(next.step);
    setPanel(next.panel);
  }

  useStoreHistory({ page: teamCode, directory, edition, collection, filters, step, paste: intakeMethod === 'codes' },
    onlyCopy, paletteOpen, searching => {
    const route = readRoute(location.search, onlyCopy, ready);
    if (mobile && toast?.onAction && (route.step !== step || readPanel(location.search) !== activePanel)) dismissToast();
    setEdition(route.edition);
    setCollection(route.collection);
    setTeamCode(route.page);
    setDirectory(route.directory);
    setFilters(route.filters);
    setPanel(readPanel(location.search));
    setStep(route.step);
    setAccountOpen(false);
    if (searching && route.step === 1) {
      setRestoreSearch(location.search);
      setPaletteOpen(true);
    }
    else {
      setPaletteOpen(false);
      document.querySelector<HTMLDialogElement>('.search-dialog[open]')?.close();
    }
    setIntakeMethod(route.paste ? 'codes' : null);
    setIntakeEdition(null);
    setCopyStatus('idle');
  }, activePanel, search);
  useEffect(() => {
    if (restoreSearch === null) return;
    paletteRef.current?.open({ restore: restoreSearch });
    setRestoreSearch(null);
  }, [restoreSearch]);
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.squad-dock, .shop-checkout, .step-footer, .review-total, .journey-page[data-stage] .journey-actions');
    if (!bar) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      if (['fixed', 'sticky'].includes(getComputedStyle(bar).position)) {
        root.style.setProperty('--buy-inset', Math.ceil(bar.getBoundingClientRect().height + 12) + 'px');
      } else root.style.removeProperty('--buy-inset');
    });
    observer.observe(bar);
    return () => { observer.disconnect(); root.style.removeProperty('--buy-inset'); };
  }, [ready, step, activePanel, teamCode, !!dockToast]);
  useEffect(() => {
    const notice = document.querySelector<HTMLElement>('.toast-wrap.above-bar');
    if (!notice) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty('--feedback-inset', Math.ceil(notice.getBoundingClientRect().height + 16) + 'px');
    });
    observer.observe(notice);
    return () => { observer.disconnect(); root.style.removeProperty('--feedback-inset'); };
  }, [toast, hasMobileFooterBar, paletteOpen, intakeMethod]);
  useEffect(() => {
    recordUX('landing');
    if (count) recordUX('items');
    if (step === 2 && ready) recordUX('review');
    if (step === 3 && ready) recordUX('quote');
  }, [step, count, ready]);
  const accountButton = accountsEnabled && (
    <button className="shop-account" type="button" aria-label="Minha conta" aria-haspopup="dialog"
      onClick={() => setAccountOpen(true)}>
      <CollectorIcon name="account" size={22} /><span>Conta</span>
    </button>
  );
  const steps = <Stepper position={position} onlyCopy={onlyCopy} onSelect={selectPosition} />;
  const surface = step !== 1 ? undefined : collection !== 'teams' ? collection
    : teamCode ? 'team' : directory ? 'directory' : 'home';
  const darkHeader = surface === 'home' || surface === 'directory' || surface === 'specials';
  function openDirectory() {
    setTeamCode(null);
    setDirectory(true);
    requestAnimationFrame(() => focusResultHeading(resultHeading));
  }

  const shopping = (
    <>
      <a className="skip" href={step === 1 ? '#catalogo' : '#step-heading'}>Pular para o conteúdo</a>
      <header className="shop-header" data-surface={surface} data-dark={darkHeader}>
        <div className="shop-width shop-inner">
          {surface === 'team' && <button className="edition-back" onClick={openDirectory}>
            <ChevronLeft size={17}/>Países
          </button>}
          <button className="shop-logo" onClick={returnHome} aria-label="ArenaCards · Voltar ao início">
            <ArenaCardsMark variant={darkHeader ? 'inverted' : 'color'} size={38} />ArenaCards
          </button>
          {surface && surface !== 'home' && <button className="edition-search" aria-label="Busca inteligente"
            id="catalog-search" aria-haspopup="dialog" onClick={() => paletteRef.current?.open({ scopeTeam: teamCode ?? undefined })}><Search size={20}/></button>}
          <CollectionDesk page={deskPage} setPage={setDeskPage} {...{ edition, selection, onlyCopy, update }} onReview={() => selectPosition(2)}
            onShop={returnHome} onPaste={() => setIntakeMethod('codes')} />
          {accountButton}
          <button className="shop-list" onClick={() => selectPosition(2)} aria-label={'Minha lista, ' + (contents || 'vazia')}>
            <CollectorIcon name="album" size={24} /><span>Lista</span><b>{mobile || !contents ? count : contents}</b>
          </button>
        </div>
      </header>
      {step > 1 && steps}
      <JourneyContext.Provider value={{ panel: activePanel, select: selectPosition, message: request, summary: <MiniSummary contents={contents} entries={entries} /> }}>
      <main data-edition={step === 1 ? edition : undefined}>
        {step === 1 && (
          <CatalogStep
            mobile={mobile}
            feedback={dockToast ? {
              sticker: dockToast.itemId ? stickersById.get(dockToast.itemId) : undefined,
              message: dockToast.message, pause: pauseToast, resume: resumeToast,
              undo: () => { dismissToast(); dockToast.onAction?.(); },
            } : undefined}
            edition={edition}
            onSelectEdition={chooseEdition}
            collection={collection}
            onSelectCollection={next => { setDirectory(false); setTeamCode(null); setCollection(next); }}
            filters={filters}
            onFilterChange={(patch) => setFilters((current) => ({ ...current, ...patch }))}
            teamCode={teamCode}
            directory={directory}
            onOpenDirectory={openDirectory}
            onSelectTeamCode={code => { setDirectory(!code); setTeamCode(code); }}
            view={views[collection] ?? (collection === 'legends' ? 'grid' : 'list')}
            onViewChange={next => setViews(current => ({ ...current, [collection]: next }))}
            selection={selection}
            count={count}
            contents={contents}
            ready={ready}
            storageOk={storageOk}
            onToggle={toggle}
            onComplete={completeSet}
            onUpdate={update}
            onOpenIntake={() => setIntakeMethod('codes')}
            onOpenSearch={() => paletteRef.current?.open()}
            onOpenDesk={setDeskPage}
            onReview={() => goToStep(2)}
            resultHeadingRef={resultHeading}
          />
        )}

        {step === 2 && (
          <Suspense fallback={<section className="shell step-shell"><p className="review-note" role="status">Carregando revisão…</p></section>}>
            <ReviewStep
              mobile={mobile}
              onSearch={() => {
                goToStep(1);
                requestAnimationFrame(() => paletteRef.current?.open());
              }}
              entries={entries}
              count={count}
              extras={extras}
              contents={contents}
              onlyCopy={onlyCopy}
              storageOk={storageOk}
              headingRef={stepHeading}
              update={update}
              onClear={clearList}
              onIntake={setIntakeMethod}
              onRemoveFile={removeFile}
              onBack={() => goToStep(1)}
              request={request}
              pending={Boolean(rawList.trim())}
              copyStatus={copyStatus}
              onCopy={() => void copyRequest(request)}
              onNext={() => onlyCopy ? void copyRequest(request) : goToStep(3)}
            />
          </Suspense>
        )}

        {step === 3 && (
          <Suspense fallback={<section className="shell step-shell"><p className="review-note" role="status">Carregando envio…</p></section>}>
            <SendStep
              entries={entries}
              count={count}
              edition={edition}
              extras={extras}
              contents={contents}
              mixedEditions={mixedEditions}
              request={request}
              delivery={delivery}
              setDelivery={updateDelivery}
              onlyCopy={onlyCopy}
              copyStatus={copyStatus}
              storageOk={storageOk}
              submitted={submitted}
              setSubmitted={setSubmitted}
              headingRef={stepHeading}
              onAnnounce={setAnnouncement}
              onCopy={(message) => void copyRequest(message)}
              onClear={clearList}
              onIntake={() => setIntakeMethod('codes')}
              onChoose={() => goToStep(1)}
              onBack={() => goToStep(2)}
            />
          </Suspense>
        )}
      </main>
      </JourneyContext.Provider>
    </>
  );

  return (
    <>
      <ProductProvider selection={selection} update={update}>
      {shopping}
      {accountsEnabled && accountOpen && (
        <Suspense fallback={null}>
          <AccountDialog onClose={() => setAccountOpen(false)}
            onLogout={() => {
              if (usedAccount.current) updateDelivery(emptyDelivery);
              usedAccount.current = false;
              setAccountOpen(false);
              showToast('Você saiu da conta.', 3500);
            }}
            onUse={(name, phone, address) => {
              updateDelivery({ ...emptyDelivery, name, phone, address, useAddress: true });
              usedAccount.current = true;
              setAccountOpen(false);
              showToast('Dados de entrega preenchidos para esta lista.', 4500);
            }}
          />
        </Suspense>
      )}
      {toast && !dockToast && !intakeMethod && !(step === 1 && paletteOpen) && (
        <ToastView
          toast={toast}
          dismissToast={dismissToast}
          pauseToast={pauseToast}
          resumeToast={resumeToast}
          className={hasMobileFooterBar ? 'above-bar' : ''}
        />
      )}

      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>

      {step === 1 && (
        <SearchDialog
          ref={paletteRef}
          collection={collection}
          edition={edition}
          selection={selection}
          count={count}
          contents={contents}
          ready={ready}
          announcement={announcement}
          toast={toast}
          dismissToast={dismissToast}
          pauseToast={pauseToast}
          resumeToast={resumeToast}
          onOpenChange={setPaletteOpen}
          onSearchChange={setSearch}
          onlyCopy={onlyCopy}
          onUpdate={update}
          onNavigate={target => {
            if (target.byCode) setViews(current => ({ ...current, [target.collection]: 'codes' }));
            navigateCatalog(target);
          }}
          hasPendingCodes={Boolean(rawList.trim())}
          onOpenIntake={(codes, targetEdition) => {
            if (codes) setRawList(codes);
            setIntakeEdition(targetEdition ?? null);
            setIntakeMethod('codes');
          }}
          onReview={() => goToStep(2)}
          onAnnounce={setAnnouncement}
        />
      )}

      </ProductProvider>
      {intakeMethod && (
        <Suspense fallback={null}>
          <IntakeDialog
            mobile={mobile}
            initialMethod={intakeMethod}
            feedback={toast && <ToastView toast={toast} className="paste-feedback"
              dismissToast={dismissToast} pauseToast={pauseToast} resumeToast={resumeToast} />}
            selection={selection}
            onlyCopy={onlyCopy}
            edition={intakeEdition ?? edition}
            extras={extras}
            rawList={rawList}
            onRawList={setRawList}
            onClose={() => {
              setIntakeMethod(null);
              setIntakeEdition(null);
            }}
            onCodes={applyImport}
            onNote={saveNote}
            onFiles={addFiles}
          />
        </Suspense>
      )}
    </>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <PricesProvider onlyCopy={onlyCopy}>
      <App />
    </PricesProvider>,
  );
}
