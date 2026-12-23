import { useDialogViewport } from './useDialogViewport';
import { recordUX } from './metrics';
import {
  forwardRef,
  useDeferredValue, useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  ArrowRight, SlidersHorizontal,
  ChevronRight,
  Clock,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  editions,
  getSortedTeamsForPicker,
  normalize,
  type Edition,
} from './catalog';
import { PanelBrand, StickerFan } from './CollectionArt';
import { StickerThumb } from './StickerPhoto';
import { displayName, stickerLabel } from './photos';
import { availabilityFor, useProduct } from './ProductDialog';
import { LegendRow } from './CatalogCards';
import { CategoryArt } from './CategoryArt';
import { CollectorIcon } from './CollectorIcons';
import { CountryFlag } from './CountryFlag';
import { getCountryStyle, getCountryTheme } from './country-themes';
import { usePrices } from './PricesContext';
import { readSearch, searchParams, shareableTerm, type SortOrder } from './search-params';
import { clearRecent, pushRecent, readRecent } from './recent-searches';
import {
  exactCodeHit,
  isResultsMode,
  isCodeList,
  suggestionsFor,
  suggestSpelling,
  groupDestination,
  searchPalette,
  type EditionScope,
} from './search-palette';
import { maxQuantity, type Selection } from './selection';

function teamSummary(codes: number, units: number) {
  return `${codes} ${codes === 1 ? 'código' : 'códigos'} · ${units} ${units === 1 ? 'unidade' : 'unidades'}`;
}
import { plural, StickerRow } from './shared';
import { ToastView } from './ToastView';
import type { ToastState } from './useToast';
import { type ShopCollection as Collection, departments, departmentOrder, type CatalogTarget } from './shopping';
import './search-dialog.css';

const PAGE_SIZE = 36;
const GROUP_PREVIEW_LIMIT = 5;

export interface SearchDialogHandle {
  open: (opts?: { scopeTeam?: string; restore?: string }) => void;
}

export interface SearchDialogProps {
  collection: Collection;
  edition: Edition;
  selection: Selection;
  count: number;
  contents: string;
  ready: boolean;
  announcement: string;
  toast: ToastState | null;
  dismissToast: () => void;
  pauseToast: () => void;
  resumeToast: () => void;
  onOpenChange: (open: boolean) => void;
  onSearchChange: (params: string) => void;
  onlyCopy: boolean;
  onUpdate: (id: string, delta: number) => void;
  onNavigate: (target: CatalogTarget) => void;
  onOpenIntake: (codes?: string, targetEdition?: Edition) => void;
  hasPendingCodes: boolean;
  onReview: () => void;
  onAnnounce: (message: string) => void;
}

function getPaletteItems(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  const nodes = container.querySelectorAll<HTMLElement>('[data-palette-item], [data-palette-row]');
  const items: HTMLElement[] = [];
  for (const node of nodes) {
    if (!node.getClientRects().length) continue;
    if (node.hasAttribute('data-palette-item')) {
      if (!node.hasAttribute('disabled')) items.push(node);
      continue;
    }
    const primaryBtn =
      node.querySelector<HTMLButtonElement>('.product-open, .legend-heading button') ??
      node.querySelector<HTMLButtonElement>('.quantity button:last-of-type') ??
      node.querySelector<HTMLButtonElement>('.rarities button');
    if (primaryBtn && !primaryBtn.disabled) {
      items.push(primaryBtn);
    }
  }
  return items;
}

export const SearchDialog = forwardRef<SearchDialogHandle, SearchDialogProps>(function SearchDialog(
  {
    edition,
    collection,
    selection,
    count,
    contents,
    ready,
    announcement,
    toast,
    dismissToast,
    pauseToast,
    resumeToast,
    onOpenChange,
    onSearchChange,
    onlyCopy,
    onUpdate,
    onNavigate,
    onOpenIntake,
    hasPendingCodes,
    onReview,
    onAnnounce,
  },
  ref,
) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const navigatedRef = useRef(false);

  const titleId = useId();
  const inputId = useId();

  const { priceFor } = usePrices();
  const [order, setOrder] = useState<SortOrder>('relevancia');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  useDialogViewport(isOpen);
  const [text, setText] = useState('');
  const [editionScope, setEditionScope] = useState<EditionScope>(edition);
  const [category, setCategory] = useState<Collection | 'all'>('all');
  const [foilOnly, setFoilOnly] = useState(false);
  const [pickedOnly, setPickedOnly] = useState(false);
  const [availableScopeTeam, setAvailableScopeTeam] = useState<string | null>(null);
  const [scopeEnabled, setScopeEnabled] = useState(false);
  const [resultLimit, setResultLimit] = useState(PAGE_SIZE);
  const [recent, setRecent] = useState<string[]>(() => readRecent());

  const deferredText = useDeferredValue(text);

  useImperativeHandle(ref, () => ({
    open(opts) {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (dialog.open) {
        inputRef.current?.focus();
        return;
      }
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      navigatedRef.current = false;
      setInspection(null);
      dismissToast();
      setFiltersOpen(false);
      setIsOpen(true);
      const filters = readSearch(opts?.restore ?? '', edition, onlyCopy);
      setText(filters.text);
      setEditionScope(filters.editionScope);
      setCategory(filters.category);
      setFoilOnly(filters.foilOnly);
      setPickedOnly(filters.pickedOnly);
      setAvailableScopeTeam(filters.activeTeamScope ?? opts?.scopeTeam ?? null);
      setScopeEnabled(Boolean(filters.activeTeamScope));
      setOrder(filters.order);
      setResultLimit(PAGE_SIZE);
      setRecent(readRecent());
      onOpenChange(true);
      dialog.showModal();
      inputRef.current?.focus();
    },
  }));

  const scopeTeamInfo = useMemo(() => {
    if (!availableScopeTeam) return null;
    const candidateEditions: readonly Edition[] =
      editionScope === 'all' ? [edition, ...editions.filter((ed) => ed !== edition)] : [editionScope];
    for (const ed of candidateEditions) {
      const found = getSortedTeamsForPicker(ed).find((team) => team.code === availableScopeTeam);
      if (found) return found;
    }
    return null;
  }, [availableScopeTeam, editionScope, edition]);

  const activeTeamScope = scopeEnabled && scopeTeamInfo ? availableScopeTeam : null;

  const query = useMemo(
    () => ({
      text: deferredText,
      preferred: collection,
      edition: editionScope,
      category,
      foilOnly,
      pickedOnly,
      teamScope: activeTeamScope,
    }),
    [deferredText, collection, editionScope, category, foilOnly, pickedOnly, activeTeamScope],
  );

  const resultsMode = isResultsMode(query);

  const result = useMemo(
    () => (isOpen && resultsMode ? searchPalette(query, selection) : null),
    [isOpen, resultsMode, query, selection],
  );

  useEffect(() => {
    onSearchChange(isOpen ? searchParams({
      text, editionScope, category, activeTeamScope, foilOnly, pickedOnly, order,
    }, edition) : '');
  }, [isOpen, text, editionScope, category, activeTeamScope, foilOnly, pickedOnly, order, edition, onSearchChange]);

  const sorted = useMemo(() => {
    if (!result || order === 'relevancia') return null;
    const rows = result.groups.flatMap(group => group.rows.flatMap(row =>
      row.kind === 'legend' ? [...row.variants] : [row.sticker]));
    const byCode = new Intl.Collator('pt-BR', { numeric: true });
    return rows.map(sticker => {
      const price = order !== 'codigo' ? priceFor(sticker.id) : null;
      return { sticker, cents: price && price.status !== 'quote_only' ? price.priceCents : null };
    }).sort((a, b) => {
      if (a.cents === null && b.cents !== null) return 1;
      if (b.cents === null && a.cents !== null) return -1;
      return ((a.cents ?? 0) - (b.cents ?? 0)) * (order === 'maior' ? -1 : 1)
        || byCode.compare(a.sticker.code, b.sticker.code);
    });
  }, [order, result, priceFor]);

  const scopeTeamName = scopeTeamInfo?.name ?? '';

  const popular = useMemo(() => (isOpen ? suggestionsFor(collection, editionScope) : []), [isOpen, collection, editionScope]);

  const quickCategories = departmentOrder.filter((key) => key !== 'legends' || editionScope !== '2018');

  function closeWithNavigation(action: () => void) {
    navigatedRef.current = true;
    onOpenChange(false);
    dialogRef.current?.close();
    action();
  }

  function handleDialogClose() {
    setIsOpen(false);
    onOpenChange(false);
    const opener = openerRef.current;
    openerRef.current = null;
    if (!navigatedRef.current && opener && opener.isConnected) {
      requestAnimationFrame(() => opener.focus());
    }
  }

  function commitTerm() {
    if (normalize(text).length >= 2 && shareableTerm(text, edition)) {
      setRecent(pushRecent(text));
    }
  }

  function handleUpdateInPalette(id: string, delta: number) {
    commitTerm();
    onUpdate(id, delta);
    if (delta > 0 && exact?.id === id && !selection[id]) {
      const input = inputRef.current;
      input?.focus({ preventScroll: true });
      input?.select();
    }
  }

  function focusItem(index: number) {
    const items = getPaletteItems(bodyRef.current);
    const target = items[index];
    if (target) {
      target.focus();
      target.scrollIntoView({ block: 'nearest' });
    }
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && text) {
      event.preventDefault();
      setText('');
      setResultLimit(PAGE_SIZE);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusItem(0);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      commitTerm();
      event.currentTarget.blur();
    }
  }

  function onBodyKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (!target || target.tagName === 'SELECT') return;

    const items = getPaletteItems(bodyRef.current);
    if (items.length === 0) return;

    const currentRow = target.closest('[data-palette-row]');
    const currentIndex = items.findIndex(
      (item) => item === target || (currentRow && currentRow.contains(item)),
    );
    if (currentIndex === -1) return;

    event.preventDefault();
    if (event.key === 'Home') {
      focusItem(0);
    } else if (event.key === 'End') {
      focusItem(items.length - 1);
    } else if (event.key === 'ArrowDown') {
      focusItem(Math.min(items.length - 1, currentIndex + 1));
    } else if (event.key === 'ArrowUp') {
      if (currentIndex === 0) {
        inputRef.current?.focus();
      } else {
        focusItem(currentIndex - 1);
      }
    }
  }

  const hasActiveFilters = category !== 'all' || foilOnly || pickedOnly || Boolean(activeTeamScope);

  function resetFiltersOnly() {
    setCategory('all');
    setFoilOnly(false);
    setPickedOnly(false);
    setScopeEnabled(false);
    setResultLimit(PAGE_SIZE);
    inputRef.current?.focus();
  }

  function resetAllFilters() {
    setText('');
    resetFiltersOnly();
  }

  function chooseScope(next: EditionScope) {
    setEditionScope(next);
    if (next === '2018' && category === 'legends') setCategory('all');
    if (availableScopeTeam && next !== 'all' && !getSortedTeamsForPicker(next).some(team => team.code === availableScopeTeam)) {
      setScopeEnabled(false);
    }
    setResultLimit(PAGE_SIZE);
  }

  const targetEditionForJump: Edition = editionScope === 'all' ? edition : editionScope;
  const importEdition: Edition | null = editionScope === 'all' ? null : editionScope;
  const canImport = !hasPendingCodes && text === deferredText && deferredText.length <= 15000 &&
    (/^\s*Copa\s+\d{4}\s*:/im.test(deferredText) || isCodeList(deferredText, importEdition ?? edition));
  const exact = useMemo(() => isOpen && !canImport && text && text === deferredText
    ? exactCodeHit(text, editionScope) : null, [isOpen, canImport, text, deferredText, editionScope]);
  const openProduct = useProduct();
  const preview = exact && result?.groups.some(group => group.rows.some(row => row.kind === 'legend'
    ? row.variants.some(item => item.id === exact.id) : row.sticker.id === exact.id)) ? exact : null;
  const firstRow = result?.groups[0]?.rows[0];
  const first = firstRow?.kind === 'legend' ? firstRow.variants[0] : firstRow?.sticker;
  const series = first && result?.groups.find(group => group.rows[0]?.kind === 'legend')?.rows[0];
  const featured = series?.kind === 'legend' && first && series.variants[0]?.edition === first.edition
    && displayName(series.variants[0]) === displayName(first)
    ? series.variants.find(item => selection[item.id]) ?? series.variants.at(-1)
    : first;
  const [inspection, setInspection] = useState<{ id: string; query: typeof query } | null>(null);
  const inspected = useMemo(() => {
    if (!inspection || inspection.query !== query || !result) return;
    for (const group of result.groups) {
      for (const row of group.rows) {
        const match = row.kind === 'legend' ? row.variants.find(item => item.id === inspection.id)
          : row.sticker.id === inspection.id ? row.sticker : undefined;
        if (match) return match;
      }
    }
  }, [inspection, result, query]);
  function inspect(target: EventTarget) {
    const id = target instanceof Element && target.closest<HTMLElement>('[data-preview-id]')?.dataset.previewId;
    if (id && id !== inspected?.id) setInspection({ id, query });
  }
  const showcase = inspected ?? preview ?? sorted?.[0]?.sticker ?? featured;
  const shownCount = showcase ? selection[showcase.id] ?? 0 : 0;
  const unavailable = showcase && availabilityFor(showcase).soldOut;
  // Uma linha de Legend reúne até quatro figurinhas, uma por acabamento.
  const resultCount = result?.groups.reduce((sum, group) => group.rows.reduce(
    (total, row) => total + (row.kind === 'legend' ? row.variants.length : 1), sum,
  ), 0) ?? 0;
  const hasAnyResults = Boolean(result && (result.teams.length > 0 || result.groups.length > 0));
  const spellingSuggestion = useMemo(
    () => (!isOpen || hasAnyResults || canImport || !text.trim() ? null : suggestSpelling(text, editionScope)),
    [isOpen, hasAnyResults, canImport, text, editionScope],
  );

  useEffect(() => {
    if (!isOpen || !text.trim() || hasAnyResults || canImport || result?.otherEditions.length) return;
    const timer = setTimeout(() => recordUX('empty_search'), 900);
    return () => clearTimeout(timer);
  }, [isOpen, text, hasAnyResults, canImport, result]);
  return (
    <dialog
      ref={dialogRef}
      className="search-dialog"
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="palette-mast"><PanelBrand/>
        <button type="button" className="palette-close" aria-label="Fechar busca" onClick={() => dialogRef.current?.close()}>
          Fechar <X size={18} aria-hidden="true"/>
        </button>
      </div>
      <header className="palette-head">
        <div className="palette-banner">
          <div><small>Busca inteligente</small><h2 id={titleId}>Qual figurinha <em>falta?</em></h2></div>
          <StickerFan year={targetEditionForJump}/>
        </div>
        <div className="palette-search-box">
          <span className="palette-search-icon" aria-hidden="true">
            <Search size={19} />
          </span>
          <label className="sr-only" htmlFor={inputId}>
            Buscar código, jogador ou seleção
          </label>
          <input
            id={inputId}
            ref={inputRef}
            type="search"
            className="palette-input"
            value={text}
            placeholder={departments[collection].shortSearch}
            autoComplete="off"
            enterKeyHint="search"
            onKeyDown={onInputKeyDown}
            onPaste={(event) => {
              // Um input de uma só linha eliminaria a quebra entre BRA1 e ARG2.
              const pasted = event.clipboardData.getData('text');
              if (!/[\r\n]/.test(pasted)) return;
              event.preventDefault();
              const { selectionStart, selectionEnd } = event.currentTarget;
              const normalizedPaste = pasted.replace(/^[\r\n]+|[\r\n]+$/g, '').replace(/[\r\n]+/g, ', ');
              setText(text.slice(0, selectionStart ?? 0) + normalizedPaste
                + text.slice(selectionEnd ?? text.length));
              setResultLimit(PAGE_SIZE);
            }}
            onChange={(event) => {
              setText(event.target.value);
              setResultLimit(PAGE_SIZE);
            }}
          />
          {text && (
            <button
              type="button"
              className="palette-clear"
              aria-label="Limpar busca"
              onClick={() => {
                setText('');
                setResultLimit(PAGE_SIZE);
                inputRef.current?.focus();
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {isOpen && (
        <>
          <div className="search-editions">
            <div role="group" aria-label="Edição da Copa">
              {(['all', ...editions] as const).map(scope =>
                <button key={scope} type="button" aria-pressed={editionScope === scope}
                  onClick={() => chooseScope(scope)}>{scope === 'all' ? 'Todas' : scope}</button>
              )}
            </div>
            <button type="button" className="search-settings" aria-label="Filtros e ordenação"
              aria-expanded={filtersOpen} aria-controls="search-refine" data-active={hasActiveFilters || order !== 'relevancia'}
              onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={20}/></button>
          </div>
          <div id="search-refine" className="palette-filters" role="group" aria-label="Filtros da busca" data-expanded={filtersOpen}>
            <label className="palette-select-wrap">
              <select aria-label="Ordenar por" className="palette-select" value={order}
                onChange={event => { setOrder(event.target.value as SortOrder); setResultLimit(PAGE_SIZE); }}>
                <option value="relevancia">Relevância</option>
                {!onlyCopy && <option value="menor">Menor preço</option>}
                {!onlyCopy && <option value="maior">Maior preço</option>}
                <option value="codigo">Código</option>
              </select>
            </label>
            {availableScopeTeam && scopeTeamInfo && (
              <button
                type="button"
                className="palette-chip"
                aria-pressed={scopeEnabled}
                onClick={() => {
                  setScopeEnabled((current) => !current);
                  setResultLimit(PAGE_SIZE);
                }}
              >
                Só {scopeTeamName} ({availableScopeTeam})
              </button>
            )}

            <button
              type="button"
              className="palette-chip"
              aria-pressed={foilOnly}
              onClick={() => {
                setFoilOnly((current) => !current);
                setResultLimit(PAGE_SIZE);
              }}
            >
              <Sparkles size={14} aria-hidden="true" /> Brilhantes
            </button>

            <button
              type="button"
              className="palette-chip"
              aria-pressed={pickedOnly}
              onClick={() => {
                setPickedOnly((current) => !current);
                setResultLimit(PAGE_SIZE);
              }}
            >
              Na minha lista
            </button>

            {resultsMode && result && (
              <>
                <span className="palette-filter-sep" aria-hidden="true" />
                <button
                  type="button"
                  className="palette-chip"
                  aria-pressed={category === 'all'}
                  onClick={() => {
                    setCategory('all');
                    setResultLimit(PAGE_SIZE);
                  }}
                >
                  Todas ({result.facets.all})
                </button>
                {departmentOrder.map((col) => {
                  const facetCount = result.facets[col];
                  if (facetCount === 0 && category !== col) return null;
                  return (
                    <button
                      key={col}
                      type="button"
                      className="palette-chip"
                      aria-pressed={category === col}
                      onClick={() => {
                        setCategory(col);
                        setResultLimit(PAGE_SIZE);
                      }}
                    >
                      {departments[col].label} ({facetCount})
                    </button>
                  );
                })}
              </>
            )}
          </div>

          <div className="palette-body" ref={bodyRef} onKeyDown={onBodyKeyDown}>
            {!resultsMode ? (
              <div className="palette-discovery">
                <div className="search-showcase">
                  <div><small>Busca inteligente</small><strong>Qual figurinha falta?</strong></div>
                  <StickerFan year={targetEditionForJump}/>
                </div>
                {recent.length > 0 && (
                  <section className="palette-section" aria-label="Buscas recentes">
                    <div className="palette-section-head">
                      <h3>Buscas recentes</h3>
                      <button
                        type="button"
                        className="palette-text-action"
                        onClick={() => {
                          clearRecent();
                          setRecent([]);
                          onAnnounce('Histórico de buscas limpo.');
                        }}
                      >
                        <Trash2 size={14} aria-hidden="true" /> Limpar histórico
                      </button>
                    </div>
                    <div className="palette-chips-wrap">
                      {recent.map((item) => (
                        <button
                          key={item}
                          type="button"
                          data-palette-item=""
                          className="palette-suggestion"
                          onClick={() => {
                            setText(item);
                            setResultLimit(PAGE_SIZE);
                            inputRef.current?.focus();
                          }}
                        >
                          <Clock size={14} aria-hidden="true" />
                          <span>{item}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section className="palette-section" aria-label="Ir para categoria">
                  <div className="palette-section-head">
                    <h3>Ir para categoria</h3>
                    <span className="palette-section-meta">Copa {targetEditionForJump}</span>
                  </div>
                  <div className="palette-jumps">
                    {quickCategories.map((key) => (
                      <button key={key} type="button" data-palette-item="" className="palette-jump"
                        onClick={() => closeWithNavigation(() =>
                          onNavigate({ edition: targetEditionForJump, collection: key }))}>
                        <CategoryArt kind={key} size={30} />
                        <span>{departments[key].label}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="palette-section" aria-label="Sugestões de busca">
                  <div className="palette-section-head">
                    <h3>{collection === 'teams' ? 'Buscas populares' : 'Sugestões · ' + departments[collection].label}</h3>
                  </div>
                  <div className="palette-chips-wrap">
                    {popular.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        data-palette-item=""
                        className="palette-suggestion"
                        onClick={() => {
                          setText(item.text);
                          setResultLimit(PAGE_SIZE);
                          inputRef.current?.focus();
                        }}
                      >
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="palette-section">
                  <button
                    type="button"
                    data-palette-item=""
                    className="palette-intake-btn"
                    onClick={() => closeWithNavigation(onOpenIntake)}
                  >
                    <CollectorIcon name="paste" size={24} />
                    <span>Colar lista de códigos ou texto</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </section>
              </div>
            ) : canImport ? (
              <div className="palette-empty">
                <CollectorIcon name="paste" size={32} />
                <strong>Encontramos uma lista de códigos</strong>
                <p>Confira os códigos e as quantidades antes de adicionar.</p>
                <button type="button" data-palette-item="" className="primary"
                  onClick={() => closeWithNavigation(() => onOpenIntake(text, importEdition ?? edition))}>
                  Conferir lista · Copa {importEdition ?? edition} <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            ) : hasAnyResults && result ? (
              <div className="palette-results" onFocus={e => inspect(e.target)}
                onPointerOver={e => { if (e.pointerType === 'mouse') inspect(e.target); }}>
                {resultCount > 0 && <strong className="search-total">{resultCount} {resultCount === 1 ? 'figurinha' : 'figurinhas'}</strong>}
                {showcase && <aside className="exact-preview" data-exact={showcase.id === preview?.id}
                  aria-label="Prévia da figurinha">
                  <button type="button" data-palette-item="" className="preview-details" aria-haspopup="dialog"
                    onClick={() => openProduct(showcase)}>
                    {showcase.edition !== '2018' && <StickerThumb sticker={showcase} grid sizes="230px" eager />}
                    <span><small>{showcase.id === preview?.id ? 'Código exato' : 'Prévia'} · Copa {showcase.edition}</small>
                      <strong>{displayName(showcase)}</strong>
                      <b>{stickerLabel(showcase)} · Ver detalhes →</b>
                    </span>
                  </button>
                  <button type="button" className="primary preview-add" disabled={unavailable || shownCount >= maxQuantity}
                    onClick={() => handleUpdateInPalette(showcase.id, 1)}>
                    {unavailable ? 'Esgotado' : shownCount >= maxQuantity ? 'Limite atingido'
                      : shownCount ? shownCount + ' na lista · Adicionar mais uma' : '+ Adicionar à lista'}
                  </button>
                </aside>}
                {exact?.collection === 'teams' && <div className="palette-destinations">
                  {exact?.collection === 'teams' && (!activeTeamScope || exact.teamCode === activeTeamScope) &&
                    (!foilOnly || exact.isFoil) && (!pickedOnly || selection[exact.id]) && (category === 'all' || category === 'teams') &&
                    <button type="button" data-palette-item="" onClick={() => closeWithNavigation(() =>
                      onNavigate({ edition: exact.edition, collection: 'teams', teamCode: exact.teamCode, byCode: true }))}>
                      Abrir {exact.teamName} por códigos
                    </button>}

                </div>}
                {result.teams.length > 0 && (
                  <section className="palette-section" aria-label="Ir para seleção">
                    <h3 className="palette-group-title">Ir para seleção</h3>
                    <div className="palette-teams">
                      {result.teams.map((hit) => {
                        const theme = getCountryTheme(hit.team.code);
                        return (
                          <button
                            key={hit.edition + '-' + hit.team.code}
                            type="button"
                            data-palette-item=""
                            className={'palette-team' + (hit.picked > 0 ? ' has-picked' : '')}
                            style={getCountryStyle(theme)}
                            onClick={() => {
                              commitTerm();
                              closeWithNavigation(() =>
                                onNavigate({
                                  edition: hit.edition,
                                  collection: 'teams',
                                  teamCode: hit.team.code,
                                }),
                              );
                            }}
                          >
                            <CountryFlag flag={hit.team.flag} teamCode={hit.team.code} />
                            <span className="palette-team-info">
                              <strong>{hit.team.name}</strong>
                              <small>
                                Copa {hit.edition} ·{' '}
                                {hit.picked > 0
                                  ? teamSummary(hit.picked, hit.team.stickers.reduce(
                                      (sum, sticker) => sum + (selection[sticker.id] ?? 0), 0,
                                    ))
                                  : hit.team.code}
                              </small>
                            </span>
                            <ChevronRight size={16} aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {sorted ? sorted.length > 0 && (
                  <section className="palette-section" aria-label="Resultados ordenados">
                    <ul className="sticker-list palette-list">
                      {sorted.slice(0, resultLimit).map(({ sticker }) => (
                        <StickerRow key={sticker.id} sticker={sticker} quantity={selection[sticker.id] ?? 0}
                          showEdition={editionScope === 'all'} paletteRow update={handleUpdateInPalette} />
                      ))}
                    </ul>
                    {sorted.length > resultLimit && <button type="button" className="secondary"
                      onClick={() => setResultLimit(resultLimit + PAGE_SIZE)}>Ver mais resultados</button>}
                  </section>
                ) : result.groups.map((group) => {
                  const limited =
                    category === 'all'
                      ? group.rows.slice(0, GROUP_PREVIEW_LIMIT)
                      : group.rows.slice(0, resultLimit);
                  const remaining = group.rows.length - limited.length;
                  const destination = editionScope !== 'all' ? groupDestination(group, query.text) : null;

                  return (
                    <section key={group.collection} className="palette-section" aria-label={group.label}>
                      <div className="palette-section-head">
                        <h3 className="palette-group-title">{group.label} <span>({group.total})</span></h3>
                        {destination && (
                          <button type="button" data-palette-item="" className="palette-text-action"
                            onClick={() => closeWithNavigation(() => onNavigate(destination))}>
                            {destination.label} <ChevronRight size={15} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <ul className="sticker-list palette-list">
                        {limited.map((row) =>
                          row.kind === 'legend' ? (
                            <LegendRow key={row.key} variants={row.variants}
                              selection={selection}
                              update={handleUpdateInPalette}
                              gallery
                              paletteRow
                            />
                          ) : (
                            <StickerRow key={row.key} sticker={row.sticker}
                              quantity={selection[row.sticker.id] ?? 0}
                              update={handleUpdateInPalette}
                              showTeam={true}
                              showEdition={editionScope === 'all'}
                              paletteRow
                            />
                          ),
                        )}
                      </ul>
                      {category === 'all' && group.total > GROUP_PREVIEW_LIMIT && (
                        <button
                          type="button"
                          data-palette-item=""
                          className="palette-group-more"
                          onClick={() => {
                            setCategory(group.collection);
                            setResultLimit(PAGE_SIZE);
                          }}
                        >
                          <span>Ver todas ({group.total})</span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      )}
                      {category !== 'all' && remaining > 0 && (
                        <button
                          type="button"
                          data-palette-item=""
                          className="palette-group-more"
                          onClick={() => setResultLimit(resultLimit + PAGE_SIZE)}
                        >
                          <span>
                            Mostrar mais {Math.min(PAGE_SIZE, remaining)} de {remaining}
                          </span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      )}
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="palette-empty">
                <span className="empty-icon">
                  <Search size={22} aria-hidden="true" />
                </span>
                <strong>{text.trim() ? 'Nada encontrado para “' + text.trim() + '”' : 'Nenhum resultado encontrado'}</strong>
                <p>
                  {editionScope === 'all'
                    ? 'Tente outro código ou limpe os filtros.'
                    : 'Confira o nome ou o código, ou tente outra Copa.'}
                </p>
                {spellingSuggestion && (
                  <button
                    type="button"
                    data-palette-item=""
                    className="palette-spelling-btn"
                    onClick={() => {
                      setText(spellingSuggestion);
                      setResultLimit(PAGE_SIZE);
                      onAnnounce('Buscando por ' + spellingSuggestion + '.');
                      inputRef.current?.focus();
                    }}
                  >
                    Você quis dizer “{spellingSuggestion}”?
                  </button>
                )}
                <div className="palette-empty-actions">
                  {result?.otherEditions.map((match) => (
                    <button
                      key={match.edition}
                      type="button"
                      data-palette-item=""
                      className="primary"
                      onClick={() => {
                        setEditionScope(match.edition);
                        setResultLimit(PAGE_SIZE);
                        onAnnounce(
                          'Mostrando ' +
                            plural(match.count, 'resultado', 'resultados') +
                            ' na Copa ' +
                            match.edition +
                            '.',
                        );
                      }}
                    >
                      Ver {plural(match.count, 'resultado', 'resultados')} na Copa {match.edition}
                      <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  ))}
                  {editionScope !== 'all' && (
                    <button
                      type="button"
                      data-palette-item=""
                      className="secondary"
                      onClick={() => {
                        setEditionScope('all');
                        setResultLimit(PAGE_SIZE);
                      }}
                    >
                      Buscar em Todas as Copas
                    </button>
                  )}
                  <button
                    type="button"
                    data-palette-item=""
                    className="secondary"
                    onClick={hasActiveFilters && text.trim() ? resetFiltersOnly : resetAllFilters}
                  >
                    {hasActiveFilters && text.trim() ? 'Limpar filtros' : 'Limpar busca'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <footer className="palette-foot">
            <div className="palette-foot-info">
              <strong aria-live="polite">{count > 0 ? contents : 'Nenhum item na lista'}</strong>
              <span className="palette-kbd-hint" aria-hidden="true">
                ↑↓ navegar · Enter confirmar · Esc fechar
              </span>
            </div>
            <button
              type="button"
              className="primary"
              disabled={!ready}
              onClick={() => closeWithNavigation(onReview)}
            >
              Revisar lista <ArrowRight size={17} aria-hidden="true" />
            </button>
          </footer>

          {toast && (
            <ToastView
              toast={toast}
              dismissToast={dismissToast}
              pauseToast={pauseToast}
              resumeToast={resumeToast}
              className="in-palette"
            />
          )}
          <div className="sr-only" role="status" aria-live="polite">
            {announcement}
          </div>
        </>
      )}
    </dialog>
  );
});
