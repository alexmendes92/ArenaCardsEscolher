import { useCatalogBar, useCountryFeed } from './CatalogNavigation';
import { LegendRow } from './CatalogCards';
import { buildRows } from './rows';
import { useProduct, availabilityFor } from './ProductDialog';
import { memo, useMemo, useRef, useState, type RefObject } from 'react';
import {
  ArrowRight, ArrowUp, BookOpen, Trophy, Check, ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, List, Minus,
  Plus, Search, Hash,
} from 'lucide-react';
import {
  editions, normalize, getAlbumSectionsForPicker, getCocaForPicker, getLegendsForPicker, getSortedTeamsForPicker,
  getSpecialsForPicker, type Edition, type PickerSticker as StickerItem, type PickerTeam,
} from './catalog';
import { coverPhotos } from './coverPhotos';
import { useCountrySwipe } from './useCountrySwipe';
import { CountryFlag } from './CountryFlag';
import { ItemPriceTag } from './PricesContext';
import { displayName, stickerLabel } from './photos';
import { maxQuantity, rarityLabel, type Selection } from './selection';
import { type ShopCollection as Collection, initialFilters, seriesLabel, type CatalogFilters } from './shopping';
import { StickerThumb } from './StickerPhoto';
import { CategoryArt } from './CategoryArt';
import { CollectorIcon } from './CollectorIcons';
import { useJustSelected } from './shared';
import { ALBUM_EDITION_SPECS } from './albums';

export type View = 'grid' | 'list' | 'codes';

function scrollBehavior(): ScrollBehavior {
  return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
}

function scrollToResults(heading: HTMLHeadingElement | null, behavior: ScrollBehavior, keepVisible = false) {
  const anchor = heading?.closest('.country-shelf') ?? heading;
  if (!anchor) return;
  if (keepVisible) {
    const top = anchor.getBoundingClientRect().top;
    const bar = document.querySelector('.shop-filters');
    if (top >= (bar?.getBoundingClientRect().bottom ?? 0) && top < window.innerHeight * .6) return;
    if (matchMedia('(max-width: 760px)').matches) behavior = 'instant';
  }
  anchor.scrollIntoView({ block: 'start', behavior });
}

function jumpToCountry(code: string) {
  const target = document.getElementById('team-' + code);
  target?.focus({ preventScroll: true });
  // Não percorra centenas de fotos entre a origem e o destino.
  target?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function focusResultHeading(ref: RefObject<HTMLHeadingElement | null>) {
  ref.current?.focus({ preventScroll: true });
  scrollToResults(ref.current, 'auto');
}

export { focusResultHeading };

function teamRange(team: PickerTeam): string {
  const first = team.stickers[0]?.code;
  const last = team.stickers[team.stickers.length - 1]?.code;
  return first && last ? first + '–' + last : team.code;
}

interface Props {
  mobile: boolean;
  feedback?: { sticker?: StickerItem; message: string; pause: () => void; resume: () => void; undo: () => void };
  edition: Edition;
  onSelectEdition: (year: Edition) => void;
  collection: Collection;
  onSelectCollection: (next: Collection) => void;
  filters: CatalogFilters;
  onFilterChange: (patch: Partial<CatalogFilters>) => void;
  teamCode: string | null;
  onSelectTeamCode: (code: string | null) => void;
  view: View;
  onViewChange: (next: View) => void;
  selection: Selection;
  count: number;
  contents: string;
  ready: boolean;
  storageOk: boolean;
  onToggle: (sticker: StickerItem) => void;
  onUpdate: (id: string, delta: number) => void;
  onComplete: (ids: string[]) => void;
  onOpenIntake: () => void;
  onOpenDesk: (page: 'album' | 'kits') => void;
  onOpenSearch: () => void;
  onReview: () => void;
  resultHeadingRef: RefObject<HTMLHeadingElement | null>;
}

const tabs = [
  ['teams', 'Seleções'], ['specials', 'Especiais'],
  ['legends', 'Legends'], ['coca', 'Coca-Cola'],
] as const;
const layouts = [['grid', 'Grade', LayoutGrid], ['list', 'Lista', List], ['codes', 'Códigos', Hash]] as const;
const shortcuts = ['BRA', 'ARG', 'POR', 'FRA', 'ESP', 'GER'];

const Product = memo(function Product({ sticker, quantity, eager, view, mobile, onToggle, onUpdate }: {
  sticker: StickerItem;
  quantity: number;
  eager: boolean;
} & Pick<Props, 'mobile' | 'view' | 'onToggle' | 'onUpdate'>) {
  const openProduct = useProduct();
  const { soldOut } = availabilityFor(sticker);
  const title = stickerLabel(sticker);
  const fullName = displayName(sticker);
  const suffix = ' (' + sticker.code + ')';
  const name = fullName.endsWith(suffix) ? fullName.slice(0, -suffix.length) : fullName;
  const justSelected = useJustSelected(quantity > 0, sticker.id);
  const label = title + ' · ' + name;
  const tile = mobile && view === 'grid';
  const price = <ItemPriceTag itemId={sticker.id} variant="tile" quantity={view === 'grid' ? 1 : quantity || 1} />;
  return (
    <li className={'single-item' + (quantity ? ' in-list' : '')} data-rarity={sticker.rarity}
      data-just-selected={justSelected} data-foil={sticker.isFoil}>
      {view !== 'codes' && (
        <button type="button" className="single-photo" disabled={soldOut}
          tabIndex={quantity > 0 ? -1 : undefined}
          aria-label={(quantity ? 'Na lista: ' : 'Adicionar pela foto: ') + label}
          aria-disabled={quantity > 0 || soldOut}
          onClick={() => { if (!quantity && !soldOut) onToggle(sticker); }}>
          <span className="single-placeholder">
            <CountryFlag eager teamCode={sticker.teamCode} flag={sticker.flag} />{sticker.code}
          </span>
          <StickerThumb sticker={sticker} eager={eager} grid={view === 'grid'} sizes={view === 'grid' ? '168px' : '56px'} />
          {quantity > 0 && <span className="single-check"><Check size={16} strokeWidth={3} /></span>}
        </button>
      )}
      <button type="button" className="single-title product-open" aria-haspopup="dialog" aria-label={'Ver detalhes de ' + label}
        onClick={() => openProduct(sticker)}>
        <strong>{title}</strong>
        {tile && price}
        <span>{name}</span>
        {soldOut && <span className="stock-label">Esgotado</span>}
      </button>
      <div className="single-actions">
        {!tile && price}
        {quantity ? (
          <div className="single-quantity" role="group" aria-label={'Quantidade de ' + label}>
            <button type="button" onClick={() => onUpdate(sticker.id, -1)} aria-label={'Diminuir ' + label}><Minus size={16} /></button>
            <b>{quantity}</b>
            <button type="button" onClick={() => onUpdate(sticker.id, 1)} disabled={soldOut || quantity >= maxQuantity}
              aria-label={'Aumentar ' + label}><Plus size={16} /></button>
          </div>
        ) : (
          <button type="button" className="single-add" disabled={soldOut} aria-label={'Adicionar ' + label} onClick={() => onToggle(sticker)}>
            <Plus size={21} strokeWidth={2.4} />
            {tile && <span className="sr-only">Adicionar</span>}
          </button>
        )}
      </div>
    </li>
  );
});

export function CatalogStep({
  edition, onSelectEdition, collection, onSelectCollection, filters, onFilterChange,
  teamCode, onSelectTeamCode, view: preferredView, onViewChange,
  selection, contents, ready, storageOk, onToggle, onUpdate, onComplete, onOpenIntake,
  onOpenSearch, onOpenDesk, onReview, resultHeadingRef, mobile, feedback,
}: Props) {
  const teams = getSortedTeamsForPicker(edition);
  const sections = getAlbumSectionsForPicker(edition);
  const [countryQuery, setCountryQuery] = useState('');
  const [specialQuery, setSpecialQuery] = useState('');
  const [firstCard, setFirstCard] = useState(0);
  const [seriesPage, setSeriesPage] = useState(0);
  const directoryRef = useRef<HTMLDetailsElement>(null);
  const countries = collection === 'teams';
  const [cocaView, setCocaView] = useState<View>('list');
  const view = collection === 'coca' ? cocaView : preferredView;
  const teamIndex = teams.findIndex(t => t.code === teamCode);
  const team = teams[teamIndex];
  const { feed, reveal, mounted } = useCountryFeed(countries && !team, edition, view);
  const { bar, pinned, country } = useCatalogBar(edition, view, countries && !team);
  const visibleTeam = team ?? teams.find(t => t.code === country) ?? (mobile ? teams[0] : undefined);
  const allCountries = useMemo(() => teams.flatMap(t => t.stickers), [teams]);
  const teamPickedByCode = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of teams) {
      let pickedCount = 0;
      for (const s of t.stickers) {
        if ((selection[s.id] ?? 0) > 0) pickedCount += 1;
      }
      map.set(t.code, pickedCount);
    }
    return map;
  }, [teams, selection]);
  const featured = shortcuts.map(code => teams.find(t => t.code === code)).filter(t => t !== undefined);
  const theme = collection === 'specials' || collection === 'coca' ? filters[collection] : '';
  const legends = getLegendsForPicker(edition);
  const colors = [...new Set(legends.map(item => item.rarity).filter(c => c !== undefined))];
  const items = countries ? team?.stickers ?? allCountries : collection === 'legends' ? legends
    : collection === 'coca' ? getCocaForPicker(edition) : getSpecialsForPicker(edition);
  const cocaSeries = collection === 'coca' ? [...new Set(items.map(seriesLabel))] : [];
  const shields = useMemo(
    () => (collection === 'specials'
      ? teams.flatMap(t => t.stickers.filter(s => s.isFoil && /escudo/i.test(s.name)))
      : []),
    [collection, teams],
  );
  const specialSeries = useMemo(() => {
    if (collection !== 'specials') return [];
    const counts = new Map<string, number>();
    for (const item of items) {
      const label = seriesLabel(item);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    if (shields.length > 0) counts.set('Escudos', shields.length);
    return [...counts.entries()];
  }, [collection, items, shields]);
  const matchesTheme = collection === 'legends' ? legends.filter(s =>
    (!filters.player || filters.player === s.edition + '-' + s.code) &&
    (filters.color === 'all' || s.rarity === filters.color))
    : theme === 'Escudos' ? shields
    : theme ? items.filter(s => seriesLabel(s) === theme)
    : shields.length ? [...items, ...shields] : items;
  const results = collection === 'specials' && specialQuery.trim()
    ? matchesTheme.filter(item => normalize(item.code + ' ' + displayName(item)).includes(normalize(specialQuery.trim())))
    : matchesTheme;
  const quartets = collection === 'legends' && filters.color === 'all' && view === 'grid' ? buildRows(results) : [];
  const slide = Math.min(seriesPage, Math.max(0, quartets.length - 1));
  const directoryTeams = sections.map(sec => ({ ...sec, teams: sec.teams.filter(t =>
    normalize(t.name + ' ' + t.code).includes(normalize(countryQuery.trim()))) })).filter(sec => sec.teams.length);
  const highlights = ['FRA20', 'BRA19', 'ESP15', 'ARG17', 'POR15', 'GER14'].map(code => {
    const squad = featured.find(t => t.code === code.slice(0, 3));
    return squad?.stickers.find(sticker => sticker.code === code) ?? squad?.stickers.at(-1);
  }).filter(sticker => sticker !== undefined);
  const title = countries ? team?.name ?? teams.length + ' seleções' : theme || tabs.find(([key]) => key === collection)?.[1];

  const art = edition === '2018' ? [ALBUM_EDITION_SPECS[edition].artwork] : coverPhotos(edition, collection, team?.code ?? 'BRA', filters.color);
  const chosen = countries ? 0 : results.filter(sticker => selection[sticker.id] > 0).length;

  const previous = teams[teamIndex < 0 ? teams.length - 1 : teamIndex - 1];
  const next = teams[teamIndex + 1];

  function resetShelf() {
    if (!pinned) return;
    requestAnimationFrame(() => {
      resultHeadingRef.current?.closest('.shop-shelf')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  function changeView(nextView: View) {
    if (nextView === view) return;
    if (collection === 'coca') setCocaView(nextView);
    else onViewChange(nextView);
    if (!pinned || !countries) return;
    if (team) resetShelf();
    else requestAnimationFrame(() => {
      document.getElementById('team-' + country)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  function openCountryPage(code: string | null, focus = false) {
    onSelectTeamCode(code);
    requestAnimationFrame(() => {
      const heading = resultHeadingRef.current;
      if (focus) heading?.focus({ preventScroll: true });
      scrollToResults(heading, scrollBehavior(), true);
    });
  }

  function chooseCountry(code: string | null, focus = false) {
    if (!team && code) {
      // A altura real da seleção anterior define a posição do título de destino.
      const before = teams[teams.findIndex(t => t.code === code) - 1];
      if (before) reveal(before.code);
      reveal(code);
      requestAnimationFrame(() => jumpToCountry(code));
      return;
    }
    openCountryPage(code, focus);
  }

  const swipe = useCountrySwipe(direction => chooseCountry((direction === 1 ? next : previous)?.code ?? null));
  const [, viewLabel, ViewIcon] = layouts.find(([key]) => key === view) ?? layouts[0];
  const viewControls = (
    <div className="shop-views" role="group" aria-label="Exibição">
      {layouts.map(([key, label, Icon]) =>
        <button type="button" key={key} title={label} aria-label={label} aria-pressed={view === key} onClick={() => changeView(key)}>
          <Icon size={18} aria-hidden="true" />{label}
        </button>
      )}
    </div>
  );

  function renderProduct(sticker: StickerItem, eager: boolean) {
    return (
      <Product key={sticker.id} sticker={sticker} view={view} eager={eager} mobile={mobile}
        quantity={selection[sticker.id] ?? 0} onToggle={onToggle} onUpdate={onUpdate} />
    );
  }

  return (
    <section id="catalogo" data-section={collection} data-country={countries ? team?.code : undefined} className="singles" aria-labelledby="catalog-heading">
      <div className={'shop-hero' + (countries ? '' : ' compact-hero')}>
        <div className="shop-width shop-cover">
          <div className="shop-art" aria-hidden="true">
            {art.map(src =>
              <img key={src} src={src} width="352" height="468" alt="" />
            )}
          </div>
          <div className="shop-kicker"><CollectorIcon name="trophy" size={24} /> Copa do Mundo · {edition}</div>
          <label className="shop-edition-picker">
            <CollectorIcon name="trophy" size={22} /> Copa {edition}
            <ChevronDown size={16} aria-hidden="true" />
            <select aria-label="Edição da Copa" value={edition} onChange={e => { setSpecialQuery(''); setSeriesPage(0); onSelectEdition(e.target.value as Edition); }}>
              {editions.map(year => <option key={year} value={year}>Copa do Mundo {year}</option>)}
            </select>
          </label>
          <h1 id="catalog-heading" tabIndex={-1}>Complete <span>seu <em>álbum</em></span></h1>
          <p>Encontre as figurinhas avulsas que faltam na sua coleção.</p>
          <div className="shop-tools">
            <button type="button" id="catalog-search" className="shop-search" aria-label="Buscar por jogador, código ou seleção" onClick={onOpenSearch} aria-haspopup="dialog" aria-keyshortcuts="/ Control+k Meta+k">
              <Search size={22} aria-hidden="true" /><span>Buscar <span>por </span>jogador, código<span> ou seleção</span></span><kbd>/</kbd>
            </button>
            <button type="button" className="shop-paste" onClick={onOpenIntake} aria-haspopup="dialog">
              <CollectorIcon name="paste" size={24} />Colar lista
            </button>
          </div>
        </div>
      </div>
      {countries && <div className="collection-shortcuts">
        <button type="button" aria-haspopup="dialog" onClick={() => onOpenDesk('kits')}>
          <BookOpen size={19}/> Álbuns e kits <ChevronRight size={15}/>
        </button>
        <button type="button" aria-haspopup="dialog" onClick={() => onOpenDesk('album')}>
          <Trophy size={18}/> Meu Álbum <ChevronRight size={15}/>
        </button>
      </div>}
      {!storageOk && <p className="shop-width shop-storage-alert" role="alert">Não foi possível salvar neste navegador. Copie sua lista antes de sair.</p>}
      <div className="shop-filters" ref={bar} data-pinned={pinned}>
        <div className="shop-width shop-filter-inner">
          <div className="shop-tabs" role="group" aria-label="Categorias">
            {tabs.map(([key, label]) => key === 'legends' && !legends.length ? null : (
              <button type="button" key={key} aria-pressed={collection === key} onClick={() => {
                setSpecialQuery(''); setSeriesPage(0); onSelectCollection(key);
                onFilterChange(initialFilters);
                resetShelf();
              }}><CategoryArt kind={key} />{label}</button>
            ))}
          </div>
          <div className="shop-years" role="group" aria-label="Edição da Copa">
            {editions.map(year => (
              <button type="button" key={year} aria-pressed={edition === year} onClick={() => {
                setSpecialQuery(''); setSeriesPage(0); onSelectEdition(year);
                resetShelf();
              }}>
                <img width="23" height="27" src={ALBUM_EDITION_SPECS[year].artwork} alt="" />{year}
              </button>
            ))}
          </div>
          {countries && (
            <div className="country-options">
              <label className="shop-country-picker">
                {visibleTeam ? <CountryFlag eager teamCode={visibleTeam.code} flag={visibleTeam.flag} /> : <CollectorIcon name="countries" size={22} />}
                <span className="country-name">{visibleTeam?.name ?? 'Todos os países'}</span>
                <span className="country-short">{visibleTeam?.code ?? 'Países'}</span>
                <ChevronDown size={18} aria-hidden="true" />
                <select id="country-picker" aria-label={team ? 'Escolher seleção' : 'Ir para uma seleção'}
                  value={team?.code ?? ''} onChange={e => chooseCountry(e.target.value || null)}>
                  <option value="">Todos os países</option>
                  {sections.map(sec => (
                    <optgroup key={sec.group} label={'Grupo ' + sec.group}>
                      {sec.teams.map(t => {
                        const picked = teamPickedByCode.get(t.code) ?? 0;
                        return (
                          <option key={t.code} value={t.code}>
                            {t.name} ({t.code}){picked > 0 ? ` · ${picked}/${t.stickers.length}` : ''}
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                </select>
              </label>
              <div className="shop-countries" role="group" aria-label="Atalhos de seleções">
                {featured.map(t => (
                  <button type="button" key={t.code} aria-label={t.name} title={t.name}
                    aria-pressed={team ? team.code === t.code : undefined}
                    aria-controls={team ? undefined : 'team-' + t.code} onClick={() => chooseCountry(t.code)}>
                    <CountryFlag eager teamCode={t.code} flag={t.flag} /><small>{t.code}</small>
                  </button>
                ))}
              </div>
              {viewControls}
              <label className="shop-view-picker">
                <ViewIcon size={20} aria-hidden="true" />
                <span>{viewLabel}</span>
                <ChevronDown size={16} aria-hidden="true" />
                <select aria-label="Exibição" value={view} onChange={e => changeView(e.target.value as View)}>
                  {layouts.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
          )}
          {pinned && (
            <button id="catalog-quick-search" type="button" className="shop-filter-search" aria-label="Buscar"
              title="Buscar" aria-haspopup="dialog" onClick={onOpenSearch}>
              <Search size={21} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div className={'shop-width shop-shelf' + (countries ? ' country-shelf' : '')}>
        {countries && !team && (
          <>
            <h2 className="sr-only" id="result-heading" ref={resultHeadingRef} tabIndex={-1} aria-live="polite">
              {title}, {results.length} figurinhas
            </h2>
            <div className="shelf-lead"><b>Por seleção</b>
            <button onClick={() => {
              if (!directoryRef.current) return;
              directoryRef.current.open = true;
              directoryRef.current.scrollIntoView({ block: 'start' });
              directoryRef.current.querySelector('input')?.focus({ preventScroll: true });
            }}>Ver todas <ArrowRight size={16}/></button></div>
            <div className="flag-strip">
              {featured.map(t => (
                <button key={t.code} type="button" aria-label={'Abrir ' + t.name} onClick={() => openCountryPage(t.code, true)}>
                  <CountryFlag eager teamCode={t.code} flag={t.flag}/><small>{t.code}</small>
                </button>
              ))}
            </div>
            {highlights.length > 0 && <section className="featured-cards" aria-label="Em destaque">
              <div className="shelf-lead"><b>Em destaque</b>
                <button aria-label="Destaques anteriores" onClick={() => setFirstCard((firstCard + highlights.length - 1) % highlights.length)}><ChevronLeft/></button>
                <button aria-label="Próximos destaques" onClick={() => setFirstCard((firstCard + 1) % highlights.length)}><ChevronRight/></button>
              </div>
              <ul className="shop-products as-grid">{highlights.slice(0,3).map((_,i) => {
                const sticker = highlights[(firstCard + i) % highlights.length];
                return <Product key={sticker.id} sticker={sticker} view="grid" eager mobile={mobile}
                  quantity={selection[sticker.id] ?? 0} onToggle={onToggle} onUpdate={onUpdate}/>;
              })}</ul>
            </section>}
            <details ref={directoryRef} className="group-directory">
              <summary>
                <CollectorIcon name="countries" size={20} />
                <span>Seleções por grupo do álbum ({sections.length} grupos)</span>
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <div className="directory-cover print-field"><img src={ALBUM_EDITION_SPECS[edition].artwork} alt=""/>
                <div><h2>Copa {edition}</h2>{teams.length} seleções · {sections.length} grupos</div></div>
              <label className="catalog-refine"><Search size={19}/><input type="search" value={countryQuery}
                onChange={e => setCountryQuery(e.target.value)} placeholder="Buscar país ou sigla" aria-label="Buscar país ou sigla"/></label>
              <div className="group-directory-body">
                {!directoryTeams.length && <p role="status">Nenhuma seleção encontrada. Tente outra sigla ou nome.</p>}
                {directoryTeams.map(sec => (
                  <section key={sec.group} className="group-pool" aria-label={'Grupo ' + sec.group}>
                    <h3 className="group-pool-title"><span>Grupo {sec.group}</span>
                      <small>{sec.teams.reduce((n, t) => n + (teamPickedByCode.get(t.code) ?? 0), 0)}/
                        {sec.teams.reduce((n, t) => n + t.stickers.length, 0)} na lista</small>
                    </h3>
                    <div className="group-countries">
                      {sec.teams.map(t => {
                        const picked = teamPickedByCode.get(t.code) ?? 0;
                        return (
                          <button
                            type="button"
                            key={t.code}
                            className={'group-nation' + (picked > 0 ? ' has-picked' : '')}
                            onClick={() => {
                              if (directoryRef.current) directoryRef.current.open = false;
                              setCountryQuery(''); openCountryPage(t.code, true);
                            }}
                          >
                            <CountryFlag teamCode={t.code} flag={t.flag} />
                            <span className="group-nation-info">
                              <strong>{t.name}</strong>
                              <small>{teamRange(t)}</small>
                            </span>
                            {picked > 0 && (
                              <b className="group-nation-count" aria-label={`${picked} de ${t.stickers.length} na lista`}>
                                {picked}/{t.stickers.length}
                              </b>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </details>
          </>
        )}
        {countries && team && (() => {
          const teamPicked = teamPickedByCode.get(team.code) ?? 0;
          const missingStickers = team.stickers.filter(s => !(selection[s.id] > 0) && !availabilityFor(s).soldOut);
          const groupSection = sections.find(sec => sec.group === team.group);
          return (
            <div className="country-stage">
              <div className="country-stage-top">
                <button type="button" className="country-all-btn" onClick={() => openCountryPage(null, true)}>
                  <ChevronLeft size={18} aria-hidden="true" /> Todas as seleções
                </button>
                {missingStickers.length > 0 ? (
                  <button
                    type="button"
                    className="country-complete-btn"
                    onClick={() => {
                      onComplete(missingStickers.map(sticker => sticker.id));
                    }}
                  >
                    <Plus size={17} aria-hidden="true" /> Completar seleção (+{missingStickers.length})
                  </button>
                ) : (
                  <span className="country-complete-done">
                    <Check size={16} strokeWidth={2.6} aria-hidden="true" /> Seleção completa
                  </span>
                )}
              </div>
              <div className="country-stage-main">
                <h2 id="result-heading" ref={resultHeadingRef} tabIndex={-1} aria-live="polite">
                  <CountryFlag eager teamCode={team.code} flag={team.flag} />
                  <span>{team.name}</span>
                  <small>
                    {team.group ? `Grupo ${team.group} · ` : ''}{teamRange(team)} · {teamPicked} de {team.stickers.length} na lista
                  </small>
                </h2>
                <span className="selection-meter" aria-hidden="true">
                  <span style={{ transform: 'scaleX(' + (team.stickers.length ? teamPicked / team.stickers.length : 0) + ')' }} />
                </span>
              </div>
              {groupSection && groupSection.teams.length > 1 && (
                <div className="group-strip" role="group" aria-label={'Grupo ' + groupSection.group}>
                  {groupSection.teams.map(sibling => {
                    const sibPicked = teamPickedByCode.get(sibling.code) ?? 0;
                    const active = sibling.code === team.code;
                    return (
                      <button
                        type="button"
                        key={sibling.code}
                        className="group-strip-btn"
                        aria-pressed={active}
                        aria-label={`${sibling.name}${sibPicked > 0 ? `, ${sibPicked} de ${sibling.stickers.length} na lista` : ''}`}
                        onClick={() => { if (!active) openCountryPage(sibling.code, true); }}
                      >
                        <CountryFlag eager teamCode={sibling.code} flag={sibling.flag} />
                        <span className="group-strip-name">{sibling.name}</span>
                        <span className="group-strip-code">{sibling.code}</span>
                        {sibPicked > 0 && <b aria-hidden="true">{sibPicked}</b>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
        {!countries && <div className="category-stage">
          <CategoryArt kind={collection}/>
          <div><small>Copa {edition} · {chosen}/{results.length} na lista</small>
            <strong>{collection === 'coca' ? 'Coca-Cola' : collection === 'legends' ? 'Legends' : 'Especiais'}</strong>
          </div>
          <span className="category-samples" aria-hidden="true">
            {edition === '2018' ? <img src={art[0]} alt="" /> :
              results.slice(0, 4).map(item => <StickerThumb key={item.id} sticker={item} sizes="64px" />)}
          </span>
        </div>}
        {collection === 'specials' && <label className="catalog-refine"><Search size={19}/>
          <input type="search" value={specialQuery} onChange={e => setSpecialQuery(e.target.value)}
            aria-label="Buscar especial" placeholder="Buscar por nome ou código"/></label>}
        {specialSeries.length > 1 && (
          <div className="shop-tags" role="group" aria-label="Filtrar tema">
            <button type="button" aria-pressed={!theme} onClick={() => onFilterChange({ specials: '' })}>
              Todas ({items.length + shields.length})
            </button>
            {specialSeries.map(([name, count]) => (
              <button type="button" key={name} aria-pressed={theme === name} onClick={() => onFilterChange({ specials: name })}>
                {name} ({count})
              </button>
            ))}
          </div>
        )}
        {cocaSeries.length > 1 && (
          <div className="shop-tags" role="group" aria-label="Filtrar série">
            {['', ...cocaSeries].map(name => (
              <button type="button" key={name} aria-pressed={theme === name} onClick={() => onFilterChange({ coca: name })}>{name || 'Todas'}</button>
            ))}
          </div>
        )}
        {collection === 'legends' && (
          <div className="shop-tags shop-colors" role="group" aria-label="Cores das Legends">
            <button type="button" aria-label="Todas as cores" aria-pressed={filters.color === 'all'} onClick={() => onFilterChange({ color: 'all' })}>Todas</button>
            {colors.map(color => (
              <button type="button" key={color} data-rarity={color} aria-pressed={filters.color === color}
                onClick={() => onFilterChange({ color })}>{rarityLabel(color)}</button>
            ))}
          </div>
        )}
        {collection === 'legends' && filters.player && (
          <button type="button" className="shop-more" onClick={() => onFilterChange({ player: '' })}>Ver todos os jogadores</button>
        )}
        {!countries && (
          <div className="shop-results">
            <h2 id="result-heading" ref={resultHeadingRef} tabIndex={-1} aria-live="polite">
              <span>{title}</span>
              <small>
                <span className="result-divider" aria-hidden="true">· </span>
                {chosen > 0
                  ? `${chosen} de ${results.length} na lista`
                  : results.length + (results.length === 1 ? ' figurinha' : ' figurinhas')}
                {contents && <strong className="shelf-summary">{contents}</strong>}
                {chosen > 0 && <span className="selection-meter" aria-hidden="true">
                  <span style={{ transform: 'scaleX(' + chosen / results.length + ')' }} />
                </span>}
              </small>
            </h2>
            {viewControls}
          </div>
        )}
        {!results.length && (
          <div className="shop-empty-results" role="status">
            <Search size={24} aria-hidden="true"/>
            <p>Nenhuma figurinha encontrada com os filtros atuais.</p>
            <button type="button" className="secondary" onClick={() => { setSpecialQuery(''); onFilterChange(initialFilters); }}>
              Limpar filtros
            </button>
          </div>
        )}
        {collection === 'legends' && filters.color === 'all' ? (
          <ul id="shop-products" className={'sticker-list catalog-legends as-' + view} aria-label="Legends por jogador">
            {(quartets.length ? quartets.slice(slide, slide + 1) : buildRows(results)).map(row => row.kind === 'legend' ? (
              <LegendRow key={row.key} variants={row.variants} selection={selection} update={onUpdate} onComplete={onComplete} gallery={view === 'grid'} />
            ) : renderProduct(row.sticker, false))}
          </ul>
        ) : countries && !team ? (
          <div ref={feed} id="shop-products" className="country-feed" data-team="all">
            {teams.map((countryItem, index) => {
              const picked = teamPickedByCode.get(countryItem.code) ?? 0;
              return (
                <section className="country-group" key={countryItem.code} data-country={countryItem.code}
                  onFocus={() => { if (!mounted(countryItem.code, index)) reveal(countryItem.code); }}>
                  <div className="country-heading">
                    <h3 id={'team-' + countryItem.code} tabIndex={-1}>
                      <CountryFlag teamCode={countryItem.code} flag={countryItem.flag} />
                      <span className="country-heading-text">
                        <span>{countryItem.name}</span>
                        <small className="country-heading-meta">
                          {countryItem.group ? `Grupo ${countryItem.group} · ` : ''}{teamRange(countryItem)}
                        </small>
                      </span>
                      {picked > 0 && (
                        <b className="country-heading-count" aria-label={`${picked} de ${countryItem.stickers.length} na lista`}>
                          {picked}/{countryItem.stickers.length}
                        </b>
                      )}
                    </h3>
                    <button type="button" className="country-open"
                      aria-label={'Abrir seleção ' + countryItem.name}
                      onClick={() => openCountryPage(countryItem.code, true)}>
                      Abrir
                    </button>
                    <button type="button" className="country-back" aria-label="Voltar ao seletor de países"
                      onClick={() => document.getElementById('country-picker')?.focus({ preventScroll: true })}>
                      <ArrowUp size={16} aria-hidden="true" /> Países
                    </button>
                  </div>
                  <ul className={'shop-products as-' + view} data-team={countryItem.code} data-pending={!mounted(countryItem.code, index)} aria-labelledby={'team-' + countryItem.code}>
                    {mounted(countryItem.code, index) && countryItem.stickers.map((sticker, i) => renderProduct(sticker, index === 0 && i < 6))}
                  </ul>
                </section>
              );
            })}
          </div>
        ) : (
          <ul id="shop-products" className={'shop-products as-' + view} data-team={countries ? team.code : undefined}
            {...(countries ? swipe : {})}>
            {results.map((sticker, i) => renderProduct(sticker, i < 6))}
          </ul>
        )}
        {quartets.length > 1 && <div className="series-nav">
          <button aria-label="Jogador anterior" onClick={() => setSeriesPage((slide + quartets.length - 1) % quartets.length)}><ChevronLeft/></button>
          <span aria-live="polite">{slide + 1} / {quartets.length}</span>
          <button aria-label="Próximo jogador" onClick={() => setSeriesPage((slide + 1) % quartets.length)}><ChevronRight/></button>
        </div>}
        {countries && team && (
          <nav className="country-pagination" aria-label="Navegar entre seleções">
            <button type="button" className="country-step country-prev" aria-label={'País anterior: ' + (previous?.name ?? 'Todos os países')}
              onClick={() => chooseCountry(previous?.code ?? null, true)}>
              <ChevronLeft aria-hidden="true" />
              {previous ? <CountryFlag eager teamCode={previous.code} flag={previous.flag} /> : <CollectorIcon name="countries" size={24} />}
              <span>{previous?.name ?? 'Todos os países'}</span>
            </button>
            <button type="button" className="country-step country-next" aria-label={'Próximo país: ' + (next?.name ?? 'Todos os países')}
              onClick={() => chooseCountry(next?.code ?? null, true)}>
              <span>{next?.name ?? 'Todos os países'}</span>
              {next ? <CountryFlag eager teamCode={next.code} flag={next.flag} /> : <CollectorIcon name="countries" size={24} />}
              <ChevronRight aria-hidden="true" />
            </button>
          </nav>
        )}
        {ready && (
          <div className="shop-checkout">
            {mobile && (feedback ? (
              <button type="button" className="shop-undo" onClick={feedback.undo}
                onFocus={feedback.pause} onBlur={feedback.resume}
                onPointerEnter={feedback.pause} onPointerLeave={feedback.resume}>
                {feedback.sticker && <span className="undo-art" aria-hidden="true"><StickerThumb sticker={feedback.sticker} sizes="40px" eager /></span>}
                <span>{feedback.sticker
                  ? stickerLabel(feedback.sticker) + (selection[feedback.sticker.id] ? ' na lista' : ' removida')
                  : feedback.message}
                  <u>Desfazer</u>
                </span>
              </button>
            ) : <strong className="dock-summary">{contents}</strong>)}
            <button type="button" onClick={onReview} aria-label={'Revisar lista, ' + contents}>
              {!mobile && <><CollectorIcon name="album" size={26} /><span>{contents}</span></>}
              Revisar lista <ArrowRight size={20} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
