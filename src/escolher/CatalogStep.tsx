import { useCatalogBar, useCountryFeed } from './CatalogNavigation';
import { getCountryStyle, getCountryTheme } from './country-themes';
import { CatalogCover, CountryDirectory, EditionPicker } from './CatalogCover';
import { LegendRow } from './CatalogCards';
import { buildRows } from './rows';
import { useProduct, availabilityFor } from './ProductDialog';
import { memo, useMemo, useState, type RefObject } from 'react';
import {
  ArrowRight, ArrowUp, Check, ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, List, Minus,
  Plus, Search, Hash, Shield, Flag, Sparkles, Trophy, SlidersHorizontal,
} from 'lucide-react';
import {
  normalize, getAlbumSectionsForPicker, getCocaForPicker, getLegendsForPicker, getSortedTeamsForPicker,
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
import { CollectorIcon } from './CollectorIcons';
import { useJustSelected } from './shared';
import { ALBUM_EDITION_SPECS } from './albums';

export type View = 'grid' | 'list' | 'codes';

function jumpToCountry(code: string) {
  const target = document.getElementById('team-' + code);
  target?.focus({ preventScroll: true });
  // Não percorra centenas de fotos entre a origem e o destino.
  target?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function focusResultHeading(ref: RefObject<HTMLHeadingElement | null>) {
  ref.current?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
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
  directory: boolean;
  onOpenDirectory: () => void;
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

const layouts = [['grid', 'Grade', LayoutGrid], ['list', 'Lista', List], ['codes', 'Códigos', Hash]] as const;
const shortcuts = ['BRA', 'ARG', 'FRA', 'POR', 'ESP', 'GER'];

// Nas séries antigas o campo de equipe é o nome da coleção, não o país do jogador.
const cocaNations: Record<string, string> = {
  C1: 'GER', C2: 'ARG', C3: 'BEL', C4: 'CRO', C5: 'ENG', C6: 'ESP', C7: 'MEX', C8: 'KOR',
  CA1: 'BRA', CA2: 'GER', CA3: 'ARG', CA4: 'GER', CA5: 'ARG', CA6: 'ITA', CA8: 'ENG',
  CA9: 'BRA', CA10: 'ITA', CA11: 'ESP',
};

function playerNation(sticker: StickerItem) {
  const code = sticker.edition === '2026' ? sticker.teamCode
    : sticker.code.startsWith('CM') ? 'MEX' : cocaNations[sticker.code];
  return getSortedTeamsForPicker(sticker.edition).find(t => t.code === code)
    ?? (code === 'ITA' ? { code, name: 'Itália', flag: '🇮🇹' } : undefined);
}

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
  const name = fullName.endsWith(suffix) ? fullName.slice(0, -suffix.length) :
    fullName.split(' · ' + sticker.code)[0];
  const nation = view === 'list' && sticker.collection === 'coca' ? playerNation(sticker) : undefined;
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
        <strong>{title}{view === 'list' && sticker.collection === 'specials' && <small>{seriesLabel(sticker)}</small>}</strong>
        {tile && price}
        <span>{name}</span>
        {nation && <small className="player-nation"><CountryFlag flag={nation.flag} teamCode={nation.code}/>{nation.name}</small>}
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


function Emblem({ parts, selection, onUpdate }: {
  parts: StickerItem[]; selection: Selection; onUpdate: Props['onUpdate'];
}) {
  const open = useProduct();
  return <li className="split-emblem">
    <div className="emblem-art">{parts.map(part => <button key={part.id} aria-label={'Ver detalhes de ' + part.code}
      onClick={() => open(part)}><StickerThumb sticker={part} sizes="78px"/></button>)}</div>
    <div><small>2 partes</small><strong>Emblema Oficial FIFA 2026</strong>
      <div className="emblem-choices">{parts.map((part, index) => {
        const n = selection[part.id] ?? 0;
        const { soldOut } = availabilityFor(part);
        return <div key={part.id}>
          <button disabled={soldOut || n >= maxQuantity} aria-label={'Adicionar ' + part.code} onClick={() => onUpdate(part.id, 1)}>
            <span>{part.code}<small>{index ? 'Baixo' : 'Cima'}</small></span>
            {n ? <b>×{n}</b> : <Plus size={16}/>}
          </button>
          {n > 0 && <button aria-label={'Diminuir ' + part.code} onClick={() => onUpdate(part.id, -1)}><Minus size={16}/></button>}
          {soldOut ? <small>Esgotado</small> : <ItemPriceTag itemId={part.id} variant="pill"/>}
        </div>;
      })}</div>
    </div>
  </li>;
}

export function CatalogStep({
  edition, onSelectEdition, collection, onSelectCollection, filters, onFilterChange,
  teamCode, onSelectTeamCode, directory, onOpenDirectory, view, onViewChange,
  selection, count, contents, ready, storageOk, onToggle, onUpdate, onComplete, onOpenIntake,
  onOpenSearch, onOpenDesk, onReview, resultHeadingRef, mobile, feedback,
}: Props) {
  const countries = collection === 'teams';
  const home = countries && !teamCode && !directory;
  const [refine, setRefine] = useState(false);
  const [search, setSearch] = useState({ section: '', value: '' });
  const section = edition + ':' + collection + ':' + (teamCode ?? '');
  const query = search.section === section ? search.value : '';
  const teams = getSortedTeamsForPicker(edition);
  const sections = getAlbumSectionsForPicker(edition);
  const teamIndex = teams.findIndex(t => t.code === teamCode);
  const team = teams[teamIndex];
  const { feed, reveal, mounted } = useCountryFeed(home, edition, view);
  const { bar, pinned, country } = useCatalogBar(edition, view, home);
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
  const term = normalize(query.trim());
  const results = term ? matchesTheme.filter(item =>
    normalize([item.code, displayName(item), item.teamName, item.teamCode].join(' ')).includes(term)) : matchesTheme;
  const rows = collection === 'legends' && filters.color === 'all' ? buildRows(results) : [];
  const emblem = collection === 'specials' && view === 'list'
    ? results.filter(s => s.id === '2026-FWC1' || s.id === '2026-FWC2') : [];
  const chosen = results.filter(sticker => selection[sticker.id] > 0).length;
  const spec = ALBUM_EDITION_SPECS[edition];
  const previous = teams[teamIndex - 1];
  const next = teams[teamIndex + 1];
  const go = () => requestAnimationFrame(() => focusResultHeading(resultHeadingRef));

  function changeView(nextView: View) {
    if (nextView === view) return;
    onViewChange(nextView);
    if (home && pinned) requestAnimationFrame(() => jumpToCountry(country));
  }

  function openCountryPage(code: string | null) {
    setSearch({ section: '', value: '' });
    setRefine(false);
    onSelectTeamCode(code);
    go();
  }

  function chooseCountry(code: string | null) {
    if (home && code) {
      // A altura real da seleção anterior define a posição do título de destino.
      const before = teams[teams.findIndex(t => t.code === code) - 1];
      if (before) reveal(before.code);
      reveal(code);
      requestAnimationFrame(() => jumpToCountry(code));
      return;
    }
    openCountryPage(code);
  }

  function changeEdition(year: Edition) {
    onSelectEdition(year);
    setRefine(false);
    go();
  }

  function changeCategory(category: Collection) {
    setRefine(false);
    setSearch({ section: '', value: '' });
    onFilterChange(initialFilters);
    onSelectCollection(category);
    go();
  }

  const coverProps = { edition, onSelectEdition: changeEdition, picked: teamPickedByCode, open: openCountryPage, heading: resultHeadingRef };
  const placeholder = team ? 'Nome ou código' : collection === 'legends' ? 'Buscar jogador ou seleção' : 'Buscar por nome ou código';
  const localSearch = <label className="edition-query"><Search size={19}/>
    <input type="search" value={query} onChange={event => setSearch({ section, value: event.target.value })}
      aria-label={collection === 'specials' ? 'Buscar especial' : placeholder}
      placeholder={collection === 'legends' && !team ? 'Jogador ou seleção' : placeholder}/>
  </label>;
  const activeFilter = theme || filters.color !== 'all' || filters.player;
  const options = <button className="refine-toggle" type="button" aria-expanded={refine}
    aria-label="Filtros e exibição" data-active={!!activeFilter} onClick={() => setRefine(!refine)}><SlidersHorizontal size={19}/></button>;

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
    <section id="catalogo" className="singles edition-catalog" data-section={collection}
      data-country={team?.code} data-home={home} aria-label="Catálogo de figurinhas">
      {!storageOk && <p className="shop-width shop-storage-alert" role="alert">Não foi possível salvar neste navegador. Copie sua lista antes de sair.</p>}
      {home && <>
        <CatalogCover {...coverProps} featured={featured} onOpenDirectory={onOpenDirectory} onSelectCollection={changeCategory}
          {...{ onOpenSearch, onOpenIntake, onOpenDesk }}/>
        <div className="shop-width continuous-heading"><h2>Todos os países</h2>
          <button onClick={onOpenDirectory}>Por grupo <ArrowRight size={17}/></button></div>
      <div className="shop-filters" ref={bar} data-pinned={pinned}>
        <div className="shop-width shop-filter-inner">
            <div className="country-options">
              <label className="shop-country-picker">
                {visibleTeam ? <CountryFlag eager teamCode={visibleTeam.code} flag={visibleTeam.flag} /> : <CollectorIcon name="countries" size={22} />}
                <span className="country-name">{visibleTeam?.name ?? 'Todos os países'}</span>
                <span className="country-short">{visibleTeam?.code ?? 'Países'}</span>
                <ChevronDown size={18} aria-hidden="true" />
                <select id="country-picker" aria-label="Ir para uma seleção"
                  value="" onChange={e => chooseCountry(e.target.value || null)}>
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
                    aria-pressed={country === t.code}
                    aria-controls={'team-' + t.code} onClick={() => chooseCountry(t.code)}>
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
          {pinned && (
            <button id="catalog-quick-search" type="button" className="shop-filter-search" aria-label="Buscar"
              title="Buscar" aria-haspopup="dialog" onClick={onOpenSearch}>
              <Search size={21} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      </>}
      {directory && <CountryDirectory key={edition} {...coverProps}/>}
      <div className="shop-width catalog-content">
        {countries && team && (() => {
          const teamPicked = teamPickedByCode.get(team.code) ?? 0;
          const missingStickers = team.stickers.filter(s => !(selection[s.id] > 0) && !availabilityFor(s).soldOut);
          const groupSection = sections.find(sec => sec.group === team.group);
          return (
            <div className="squad" style={getCountryStyle(getCountryTheme(team.code))}>
              <div className="squad-title">
                <div><CountryFlag eager teamCode={team.code} flag={team.flag}/>
                  <EditionPicker edition={edition} onSelectEdition={changeEdition}/> {team.group && ' · Grupo ' + team.group}
                </div>
                <h1 id="result-heading" ref={resultHeadingRef} tabIndex={-1}>{team.name}</h1>
                <small>{teamPicked} de {team.stickers.length} na lista</small>
              </div>
              {groupSection && groupSection.teams.length > 1 && (
                <div className="squad-peers" role="group" aria-label={'Grupo ' + groupSection.group}>
                  {groupSection.teams.map(sibling => {
                    const sibPicked = teamPickedByCode.get(sibling.code) ?? 0;
                    const active = sibling.code === team.code;
                    return (
                      <button
                        type="button"
                        key={sibling.code}
                        className="squad-peer"
                        aria-pressed={active}
                        aria-label={`${sibling.name}${sibPicked > 0 ? `, ${sibPicked} de ${sibling.stickers.length} na lista` : ''}`}
                        onClick={() => { if (!active) openCountryPage(sibling.code); }}
                      >
                        <CountryFlag eager teamCode={sibling.code} flag={sibling.flag} />
                        <span>{sibling.name}</span>

                        {sibPicked > 0 && <b aria-hidden="true">{sibPicked}</b>}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="catalog-controls">
                {localSearch}
                {missingStickers.length > 0 ? <button type="button" className="mark-team" aria-label={'Marcar todas de ' + team.name}
                  onClick={() => onComplete(missingStickers.map(sticker => sticker.id))}>Marcar todas</button>
                  : <span><Check size={16}/> Completa</span>}
                {options}
              </div>
            </div>
          );
        })()}
        {!countries && <>
          <div className="series-mast">
            <div><EditionPicker edition={edition} onSelectEdition={changeEdition}/>
              <h1 id="result-heading" ref={resultHeadingRef} tabIndex={-1}>
                {collection === 'legends' ? 'Legends' : collection === 'coca' ? 'Coca-Cola' : 'Especiais'}
              </h1>
              <p>{collection === 'legends' ? new Set(legends.map(item => item.code)).size + ' jogadores · ' + colors.length + ' cores'
                : collection === 'coca' ? 'Série especial · ' + items.length + ' figurinhas'
                : items.length + ' especiais · ' + shields.length + ' escudos'}</p>
            </div>
            <div className="series-art" aria-hidden="true">
              {edition === '2018' || collection === 'legends' ? <img src={spec.artwork} alt=""/> :
                collection === 'coca' ? items.slice(0, 3).map(sticker =>
                  <span key={sticker.id}><StickerThumb sticker={sticker} sizes="110px" eager/></span>) :
                  coverPhotos(edition, collection, 'BRA', 'all').map(src => <img key={src} src={src} alt=""/>)}
            </div>
          </div>
          <div className="catalog-controls">
            {collection === 'coca' ? <><h2>Figurinhas</h2><small>{chosen} de {results.length} na lista</small></> : localSearch}
            {options}
          </div>
        </>}
        {refine && !home && !directory && <div className="catalog-refinements">
          {viewControls}
        {specialSeries.length > 1 && (
          <div className="shop-tags theme-options" role="group" aria-label="Filtrar tema">
            <button type="button" aria-pressed={!theme} onClick={() => onFilterChange({ specials: '' })}>
              Todas ({items.length + shields.length})
            </button>
            {specialSeries.map(([name, count]) => {
              const Icon = name === 'Escudos' ? Shield : name.startsWith('Campe') ? Trophy : name.startsWith('Países') ? Flag : Sparkles;
              return <button type="button" key={name} aria-pressed={theme === name}
                onClick={() => onFilterChange({ specials: theme === name ? '' : name })}>
                <span><Icon size={17} aria-hidden="true"/>{count}</span>{name}
              </button>;
            })}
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
        </div>}
        {!directory && !home && activeFilter && <button className="reset-collection"
          onClick={() => onFilterChange(initialFilters)}>
          {theme || (filters.color === 'all' ? 'Jogador' : rarityLabel(filters.color))} · Limpar filtros</button>}
        {!directory && !results.length && (
          <div className="shop-empty-results" role="status">
            <Search size={24} aria-hidden="true"/>
            <p>Nenhuma figurinha encontrada com os filtros atuais.</p>
            <button type="button" className="secondary" onClick={() => { setSearch({ section, value: '' }); onFilterChange(initialFilters); }}>
              Limpar filtros
            </button>
          </div>
        )}
        {directory ? null : collection === 'legends' && filters.color === 'all' ? (
          <ul id="shop-products" className={'sticker-list catalog-legends as-' + view} aria-label="Legends por jogador">
            {rows.map(row => row.kind === 'legend' ? (
              <LegendRow key={row.key} variants={row.variants} selection={selection} update={onUpdate}
                onComplete={onComplete} gallery={view === 'grid'} />
            ) : renderProduct(row.sticker, false))}
          </ul>
        ) : home ? (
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
                      onClick={() => openCountryPage(countryItem.code)}>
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
          <ul id="shop-products" className={'shop-products as-' + view} data-team={team?.code}
            {...(countries ? swipe : {})}>
            {results.map((sticker, i) => emblem.length === 2 && emblem.includes(sticker)
              ? sticker === emblem[0] && <Emblem key="emblem" parts={emblem} selection={selection} onUpdate={onUpdate}/>
              : renderProduct(sticker, i < 6))}
          </ul>
        )}
        {team && !(mobile && feedback && ready) && <nav className="squad-dock" aria-label="Navegar entre seleções">
          <button aria-label={'País anterior: ' + (previous?.name ?? 'Todos os países')}
            onClick={() => openCountryPage(previous?.code ?? null)}><ChevronLeft/></button>
          <button className="squad-review" aria-label={'Revisar lista, ' + (contents || 'vazia')} onClick={onReview}>
            Minha lista <b>{count}</b></button>
          <button aria-label={'Próximo país: ' + (next?.name ?? 'Todos os países')}
            onClick={() => openCountryPage(next?.code ?? null)}><ChevronRight/></button>
        </nav>}
        {ready && (!team || (mobile && feedback)) && (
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
