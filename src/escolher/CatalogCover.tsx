import { useState, type RefObject } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, ClipboardList, Search } from 'lucide-react';
import { ALBUM_EDITION_SPECS } from './albums';
import { editions, getAlbumSectionsForPicker, normalize, type Edition, type PickerTeam } from './catalog';
import { CountryFlag } from './CountryFlag';
import { getCountryStyle, getCountryTheme } from './country-themes';
import { coverPhotos } from './coverPhotos';
import type { ShopCollection } from './shopping';

type EditionProps = { edition: Edition; onSelectEdition: (year: Edition) => void };

export function EditionPicker({ edition, onSelectEdition }: EditionProps) {
  return <label className="edition-picker">
    Copa {edition} <ChevronDown size={16}/>
    <select aria-label="Edição da Copa" value={edition} onChange={e => onSelectEdition(e.target.value as Edition)}>
      {editions.map(year => <option key={year} value={year}>Copa do Mundo {year}</option>)}
    </select>
  </label>;
}

function Nation({ team, picked, open, featured = false }: {
  team: PickerTeam; picked: number; open: (code: string) => void; featured?: boolean;
}) {
  return <button type="button" id={(featured ? 'featured-' : 'nation-') + team.code}
    style={getCountryStyle(getCountryTheme(team.code))} className="nation"
    onClick={() => open(team.code)} data-picked={picked > 0}>
    <CountryFlag teamCode={team.code} flag={team.flag} eager={featured}/>
    <span><strong>{team.name}</strong>
      <small>{picked ? picked + '/' + team.stickers.length + ' na lista' :
        team.stickers[0].code + '–' + team.stickers.at(-1)?.code}</small>
    </span>
    {featured && <ChevronRight size={16}/>}
  </button>;
}

type NationsProps = EditionProps & {
  picked: ReadonlyMap<string, number>;
  open: (code: string) => void;
  heading: RefObject<HTMLHeadingElement | null>;
};

export function CountryDirectory({ edition, onSelectEdition, picked, open, heading }: NationsProps) {
  const [query, setQuery] = useState('');
  const groups = getAlbumSectionsForPicker(edition);
  const term = normalize(query.trim());
  const matches = groups.map(group => ({ ...group,
    teams: group.teams.filter(team => normalize(team.name + ' ' + team.code).includes(term)),
  })).filter(group => group.teams.length);
  const spec = ALBUM_EDITION_SPECS[edition];
  return <>
    <div className="directory-mast">
      <div className="shop-width">
        <small>{spec.hosts}</small>
        <h1 id="result-heading" tabIndex={-1} ref={heading}><EditionPicker {...{ edition, onSelectEdition }}/></h1>
        <span>{spec.teamsCount} seleções · {groups.length} grupos</span>
        <img alt="" src={spec.artwork}/>
      </div>
    </div>
    <div className="shop-width">
      <label className="edition-query"><Search size={20}/>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Buscar país ou sigla" aria-label="Buscar país ou sigla"/>
      </label>
      <div className="album-groups">
        {!matches.length && <p role="status">Nenhuma seleção encontrada. Tente outra sigla ou nome.</p>}
        {matches.map(({ group, teams }) => <section key={group} aria-label={'Grupo ' + group}>
          <h2>Grupo {group}</h2>
          <div>{teams.map(team => <Nation key={team.code} team={team} picked={picked.get(team.code) ?? 0} open={open}/>)}</div>
        </section>)}
      </div>
    </div>
  </>;
}

interface CoverProps extends NationsProps {
  featured: PickerTeam[];
  onOpenSearch: () => void;
  onOpenIntake: () => void;
  onOpenDirectory: () => void;
  onOpenDesk: (page: 'kits') => void;
  onSelectCollection: (section: ShopCollection) => void;
}

export function CatalogCover({ edition, onSelectEdition, featured, picked, open, heading,
  onOpenDirectory, onOpenSearch, onOpenIntake, onSelectCollection, onOpenDesk }: CoverProps) {
  const spec = ALBUM_EDITION_SPECS[edition];
  const photos = edition !== '2018' ? coverPhotos(edition, 'teams', 'BRA', 'all') : [spec.artwork];
  const more = [
    ...(edition === '2018' ? [] : [{ label: 'Legends', id: 'legends', src: coverPhotos(edition, 'legends', 'BRA', 'ouro')[0] } as const]),
    { label: 'Especiais', id: 'specials', src: edition === '2018' ? spec.artwork : coverPhotos(edition, 'specials', 'BRA', 'all')[1] },
    { label: 'Coca-Cola', id: 'coca', src: edition === '2018' ? spec.artwork : coverPhotos(edition, 'coca', 'BRA', 'all')[1] },
    { label: 'Álbuns e kits', id: 'kits', src: spec.artwork },
  ] as const;
  return <>
    <div className="cup-mast">
      <div className="shop-width">
        <div className="cup-fan" aria-hidden="true">{photos.map(src => <img key={src} src={src} alt=""/>)}</div>
        <h1 id="catalog-heading" ref={heading} tabIndex={-1}>
          <label>Copa <span>{edition}<ChevronDown size={22}/></span>
            <select aria-label="Edição da Copa" value={edition} onChange={e => onSelectEdition(e.target.value as Edition)}>
              {editions.map(year => <option key={year} value={year}>Copa do Mundo {year}</option>)}
            </select>
          </label>
        </h1>
        <p>{spec.hosts}</p>
        <div className="cup-actions">
          <button type="button" id="catalog-search" className="shop-search" aria-label="Buscar por jogador, código ou seleção"
            onClick={onOpenSearch} aria-haspopup="dialog" aria-keyshortcuts="/ Control+k Meta+k">
            <Search size={21}/><span>Jogador ou código</span><kbd>/</kbd>
          </button>
          <button type="button" className="shop-paste" onClick={onOpenIntake} aria-haspopup="dialog">
            <ClipboardList size={19}/>Colar lista
          </button>
        </div>
      </div>
    </div>
    <div className="shop-width cover-sections">
      <section>
        <div><h2>Por seleção</h2><button id="all-nations" onClick={onOpenDirectory}>Ver todas <ArrowRight size={16}/></button></div>
        <div className="featured-nations">{featured.map(team =>
          <Nation featured key={team.code} team={team} picked={picked.get(team.code) ?? 0} open={open}/>)}</div>
      </section>
      <section>
        <h2>Além das seleções</h2>
        <div className="beyond-teams">{more.map(({ id, label, src }) =>
          <button type="button" key={id} id={'open-' + id} data-kind={id}
            onClick={() => id === 'kits' ? onOpenDesk('kits') : onSelectCollection(id)}>
            {label}<ArrowRight size={20}/><img src={src} alt="" loading="lazy"/>
          </button>)}</div>
      </section>
    </div>
  </>;
}
