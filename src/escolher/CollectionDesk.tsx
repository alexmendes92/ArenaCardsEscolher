import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, ClipboardList, Menu, Minus, Plus, Search, ShieldCheck, ShoppingBag, Trophy, Undo2, X } from 'lucide-react';
import { ALBUM_EDITION_SPECS, getAlbumProductsForEdition } from './albums';
import { editions, matches, normalize, type Edition } from './catalog';
import { displayName } from './photos';
import { albumSlots, loadAlbum, progressOf, saveAlbum, type PhysicalAlbum } from './physical-album';
import { changeQuantity, maxQuantity, type Selection } from './selection-model';
import { ItemPriceTag } from './PricesContext';
import { StickerPhoto } from './StickerPhoto';
import { ArenaCardsMark } from './ArenaCardsMark';
import kitStickers from './kit-cromos.svg';
import { PanelBrand, StickerFan } from './CollectionArt';

const titles = { welcome: 'Boas-vindas', menu: 'Coleção', kits: 'Álbuns e kits', album: 'Meu Álbum', help: 'Ajuda e informações' };
export type DeskPage = keyof typeof titles;
type Props = {
  page?: DeskPage;
  setPage: (next?: DeskPage) => void;
  edition: Edition;
  selection: Selection;
  onlyCopy: boolean;
  update: (id: string, delta: number) => void;
  onReview: () => void;
  onPaste: () => void;
  onShop: () => void;
};

function Years({ value, change }: { value: Edition; change: (year: Edition) => void }) {
  return <div className="desk-options" role="group" aria-label="Edição">
    {editions.map(year => <button key={year} aria-pressed={year === value} onClick={() => change(year)}>Copa {year}</button>)}
  </div>;
}

const modes = ['Álbum + figurinhas', 'Só o álbum', 'Só figurinhas'];
const bindings = { dura: 'Capa dura', brochura: 'Brochura', ouro: 'Ouro', prata: 'Prata', kit: 'Sem álbum' };

function KitBuilder({ edition, selection, update, onReview }: Pick<Props, 'edition' | 'selection' | 'update' | 'onReview'>) {
  const [year, setYear] = useState(edition);
  const [mode, setMode] = useState(0);
  const [cover, setCover] = useState('dura');
  const [amount, setAmount] = useState(1);
  const [compare, setCompare] = useState(false);
  const [zoom, setZoom] = useState(false);
  const spec = ALBUM_EDITION_SPECS[year];
  const catalog = getAlbumProductsForEdition(year);
  const products = catalog.filter(item =>
    mode === 2 ? !item.includesAlbum : item.includesAlbum && item.includesStickers === (mode === 0));
  const product = products.find(item => item.finish === cover) ?? products[0];
  const current = selection[product.id] ?? 0;
  const max = maxQuantity - current;
  const units = Math.min(amount, max);
  return <>
    <Years value={year} change={value => { setYear(value); setAmount(1); setZoom(false); }} />
    <section className="desk-hero kit-hero" data-year={year}>
      <small>Copa {year}</small>
      <button className="kit-art" aria-label="Ampliar produto" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
        {product.includesAlbum && <img key={product.id} src={product.artwork} alt={product.shortTitle} />}
        {product.includesStickers && (year === '2018' ? <img src={kitStickers} alt=""/> : <StickerFan year={year}/>)}
        <Search size={20}/>
      </button>
      <span>{product.includesAlbum ? 'Capa ilustrativa · ' + bindings[product.finish] : spec.stickerCount + ' figurinhas · Sem álbum'}</span>
    </section>
    <div className="kit-heading"><h3>O que você procura?</h3>
      <button aria-expanded={compare} onClick={() => setCompare(!compare)}>Comparar</button></div>
    <div className="desk-options kit-choices" role="group" aria-label="O que você procura?">
      {modes.map((label, i) => <button key={label} aria-label={label} aria-pressed={mode === i} onClick={() => { setMode(i); setAmount(1); setZoom(false); }}>
        <span className="kit-sample" aria-hidden="true">
          {i !== 2 && <img alt="" src={spec.artwork}/>}
          {i !== 1 && <img alt="" src={kitStickers}/>}
        </span>
        <span>{label}<small>{i === 1 ? 'Sem figurinhas' : spec.stickerCount + (i === 2 ? ' figurinhas · sem álbum' : ' figurinhas soltas, sem repetidas')}</small></span>
        {mode === i ? <Check size={18}/> : <i/>}
      </button>)}
    </div>
    {compare && <section className="kit-compare" aria-label="Comparar opções">
      <table>
        <caption>Copa {year} · Coleção principal</caption>
        <thead><tr><th>Opção</th><th>Álbum</th><th>Figurinhas</th></tr></thead>
        <tbody>{modes.map((label, i) => <tr key={label} data-picked={i === mode}>
          <th scope="row">{label}</th><td>{i === 2 ? 'Não' : '1'}</td><td>{i === 1 ? 'Nenhuma' : spec.stickerCount + ' soltas'}</td>
        </tr>)}</tbody>
      </table>
      <p>A capa dura é rígida e a brochura é flexível. O conteúdo da coleção é o mesmo.</p>
      {catalog.some(item => item.finish === 'ouro') && <p>As capas Ouro e Prata estão em “Só o álbum”.</p>}
      {catalog.map(item => <p className="kit-price" key={item.id}>{item.shortTitle} <ItemPriceTag itemId={item.id} variant="album"/></p>)}
    </section>}
    {products.length > 1 && <h3>Escolha a capa</h3>}
    {products.length > 1 && <div className="desk-options bindings" role="group" aria-label="Acabamento">
      {products.map(item => <button key={item.id} aria-pressed={item.id === product.id}
        onClick={() => { setCover(item.finish); setAmount(1); }}>{bindings[item.finish]}</button>)}
    </div>}
    <div className="desk-product" aria-live="polite">
      <b>{product.shortTitle}</b>
      <ItemPriceTag itemId={product.id} variant="album" />
      <p>{product.subtitle}</p>
      {product.includesStickers && <small>{spec.extrasNote}</small>}
    </div>
    <div className="desk-purchase">
      <div className="kit-summary" aria-live="polite"><strong>{product.shortTitle}</strong><small>Copa {year}</small></div>
      <div className="desk-counter">
        <button aria-label="Diminuir quantidade" disabled={units <= 1} onClick={() => setAmount(units - 1)}><Minus /></button>
        <b>{units}</b>
        <button aria-label="Aumentar quantidade" disabled={units >= max} onClick={() => setAmount(units + 1)}><Plus /></button>
      </div>
      <button className="primary" disabled={!units} onClick={() => { update(product.id, units); setAmount(1); }}>
        <ShoppingBag size={18}/>{units ? 'Adicionar à lista' : 'Limite atingido'}
      </button>
    </div>
    {current > 0 && <button className="secondary" onClick={onReview}>{current} na lista · Revisar <ArrowRight size={16} /></button>}
  </>;
}

type AlbumState = ReturnType<typeof loadAlbum>;
function AlbumTracker({ state, onChange }: { state: AlbumState; onChange: (next: PhysicalAlbum) => void }) {
  const { edition, counts } = state.album;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Todas');
  const [limit, setLimit] = useState(36);
  const [undo, setUndo] = useState<{ id: string; delta: number; code: string }>();
  const slots = useMemo(() => albumSlots(edition), [edition]);
  const { pasted, missing, duplicates } = progressOf(slots, counts);
  const [nation, setNation] = useState('BRA');
  const groups = useMemo(() => {
    const byTeam = new Map<string, typeof slots>();
    for (const slot of slots) {
      const id = slot.collection === 'teams' ? slot.teamCode : 'FWC';
      const list = byTeam.get(id) ?? [];
      list.push(slot);
      byTeam.set(id, list);
    }
    return [...byTeam.entries()].sort(([a], [b]) => a === 'BRA' ? -1 : b === 'BRA' ? 1 : a.localeCompare(b));
  }, [slots]);
  const group = groups.find(([code]) => code === nation)?.[1];
  const marked = group ? group.filter(item => counts[item.id] > 0).length : pasted;
  const percent = Math.floor(100 * pasted / slots.length);
  const [openId, setOpenId] = useState('');
  const detail = useRef<HTMLDialogElement>(null);
  const current = slots.find(slot => slot.id === openId);
  const copies = current ? counts[current.id] ?? 0 : 0;
  const term = normalize(query.trim());
  const visible = (term ? slots : group ?? slots).filter(item => {
    const n = counts[item.id] ?? 0;
    if (filter === 'Faltam' && n || filter === 'Coladas' && !n || filter === 'Repetidas' && n < 2) return false;
    return !term || matches(item, term);
  });
  if (term) {
    const priority = (code: string) => code === term ? 2 : code.startsWith(term) ? 1 : 0;
    visible.sort((a, b) => priority(b.code.toLowerCase()) - priority(a.code.toLowerCase()));
  }

  useEffect(() => {
    if (openId && !detail.current?.open) detail.current?.showModal();
  }, [openId]);

  function mark(delta: number) {
    if (!current) return;
    onChange({ edition, counts: changeQuantity(counts, current.id, delta) });
    setUndo({ id: current.id, code: current.code, delta });
    if (!copies || copies + delta === 0) detail.current?.close();
  }

  function nextMissing() {
    const start = Math.max(0, groups.findIndex(([code]) => code === nation));
    for (const [code, team] of [...groups.slice(start), ...groups.slice(0, start)]) {
      const index = team.findIndex(item => !counts[item.id]);
      if (index === -1) continue;
      setQuery(''); setNation(code); setFilter('Todas'); setLimit(Math.max(36, index + 1));
      requestAnimationFrame(() => {
        const tile = document.getElementById('slot-' + team[index].id);
        tile?.focus({ preventScroll: true });
        tile?.scrollIntoView({ block: 'center' });
      });
      return;
    }
  }

  return <div className="album-book">
    <section className="book-cover print-field" aria-live="polite">
      <div>
        <small>Meu exemplar · Copa {edition}</small>
        <h3>{missing ? 'Meu Álbum' : 'Álbum completo!'}</h3>
        <div><b>{pasted} / {slots.length} coladas</b><strong>{percent}%</strong></div>
        <progress aria-label="Progresso do álbum" value={pasted} max={slots.length} />
        <p>{missing === 1 ? 'Falta 1 figurinha' : 'Faltam ' + missing + ' figurinhas'} · {duplicates} {duplicates === 1 ? 'repetida' : 'repetidas'}</p>
      </div>
      <img src={ALBUM_EDITION_SPECS[edition].artwork} alt="" />
    </section>
    {!state.available && <p role="alert">Não foi possível salvar. As marcações ficam só nesta aba.</p>}
    <div className="album-tools">
      <div className="book-selects">
        <select aria-label="Copa do meu álbum" value={edition} onChange={event => {
          setNation('BRA'); setQuery(''); setLimit(36); setUndo(undefined); setFilter('Todas');
          onChange({ edition: event.target.value as Edition, counts });
        }}>
          {editions.map(year => <option key={year} value={year}>Copa {year}</option>)}
        </select>
        <select aria-label="Página do meu álbum" value={term ? '' : nation} onChange={event => {
          setNation(event.target.value); setQuery(''); setLimit(36);
        }}>
          <option value="">Álbum inteiro</option>
          {groups.map(([code, team]) => <option key={code} value={code}>
            {code === 'FWC' ? 'Especiais' : team[0].teamName}
          </option>)}
        </select>
      </div>
      <div className="desk-options" role="group" aria-label="Filtrar marcações">
        {['Todas', 'Faltam', 'Coladas', 'Repetidas'].map(label => <button key={label} aria-pressed={filter === label}
          onClick={() => { setFilter(label); setLimit(36); }}>{label}</button>)}
      </div>
      <label><Search size={18} /><input type="search" value={query} aria-label="Buscar no meu álbum"
        placeholder="Código, jogador ou seleção" onChange={e => { setQuery(e.target.value); setLimit(36); }} /></label>
      {undo && <button className="album-undo" onClick={() => {
        onChange({ edition, counts: changeQuantity(counts, undo.id, -undo.delta) }); setUndo(undefined);
      }}><Undo2 size={17} /> Desfazer · {undo.code}</button>}
    </div>
    <section className="book-page">
      <div className="book-title">
        <h3>{term ? 'Resultados · ' + visible.length : group
          ? (nation === 'FWC' ? 'Especiais' : group[0].teamName) + ' · ' + marked + '/' + group.length
          : 'Álbum inteiro'}</h3>
        {missing > 0 && <button className="text-button" onClick={nextMissing}>Ir à próxima falta <ArrowRight size={16}/></button>}
      </div>
      <p className="desk-hint">Abra um cromo para marcar como colado ou contar repetidas. Sua lista de compras não muda.</p>
      <ul className="album-grid">
        {visible.slice(0, limit).map(item => {
          const n = counts[item.id] ?? 0;
          return <li key={item.id} data-pasted={n > 0}>
            <button className="album-slot" id={'slot-' + item.id} aria-haspopup="dialog"
              aria-label={item.code + ' · ' + displayName(item) + (n ? ' · colada · repetidas: ' + (n - 1) : ' · falta')}
              onClick={() => setOpenId(item.id)}>
              {edition !== '2018' && <StickerPhoto sticker={item} />}
              <i aria-hidden="true">{n ? <Check size={14}/> : <Plus size={14}/>}{n > 1 && '+' + (n - 1)}</i>
              <b>{item.code}</b>
              <span>{displayName(item)}</span>
            </button>
          </li>;
        })}
      </ul>
      {!visible.length && <p role="status">{!missing && filter === 'Faltam' ? 'Você completou esta Copa!' : 'Nenhuma figurinha neste filtro.'}</p>}
      {limit < visible.length && <button className="secondary" onClick={() => setLimit(limit + 36)}>Ver mais ({visible.length - limit})</button>}
    </section>
    {current && createPortal(<dialog ref={detail} className="book-detail" aria-labelledby="book-name"
      onClose={event => { event.stopPropagation(); setOpenId(''); }}>
      <b>{current.code} · Copa {edition}</b>
      {edition !== '2018' && <StickerPhoto sticker={current}/>}
      <h3 id="book-name">{displayName(current)}</h3>
      <p>{current.teamName} · {copies ? 'Colada' : 'Falta no álbum'}</p>
      {copies > 0 && <div className="book-copies">
        <b>Repetidas</b>
        <button aria-label="Diminuir repetidas" disabled={copies === 1} onClick={() => mark(-1)}><Minus/></button>
        <strong aria-live="polite">{copies - 1}</strong>
        <button aria-label="Adicionar repetida" disabled={copies === maxQuantity} onClick={() => mark(1)}><Plus/></button>
      </div>}
      {copies > 1 ? <p>Remova as repetidas antes de desmarcar a colada.</p>
        : <button className={copies ? 'secondary' : 'primary'} onClick={() => mark(copies ? -1 : 1)}>
          {copies ? 'Desmarcar colada' : 'Marcar como colada'}
        </button>}
      <button className="text-button" onClick={() => detail.current?.close()}>Voltar ao álbum</button>
    </dialog>, document.body)}
  </div>;
}

function PocketGuide({ onlyCopy }: { onlyCopy: boolean }) {
  const [tip, setTip] = useState(0);
  const tips = [
    ['Código', 'Como ler: código', 'As letras indicam a seleção. O número identifica a figurinha dentro dela.'],
    ['Cor', 'Como ler: cor', 'As Legends têm quatro versões: Lilás, Bronze, Prata e Ouro. Confira a cor antes de adicionar.'],
    ['Edição', 'Como ler: edição', 'O mesmo código pode aparecer em Copas diferentes. Confira o ano indicado na capa.'],
  ];
  const topics = [
    ['Como funciona', 'Escolha a Copa, procure o código ou o jogador e adicione à lista. Para importar várias Copas, escreva “Copa 2026:” ou “Copa 2022:” antes dos códigos de cada edição.'],
    ['Originalidade e conservação', 'Confira edição, código, acabamento e condição. As fotos do catálogo são referências. Confirme o estado do exemplar na negociação.'],
    ['Entrega', onlyCopy ? 'Consulte prazos e modalidades no próprio anúncio do Mercado Livre.' : 'Informe o CEP para ver as modalidades disponíveis. Se preferir, combine a entrega depois. Escolher retirada não envia seu endereço.'],
    ['Privacidade', 'A lista e as marcações do álbum são salvas separadamente neste navegador, quando permitido. Em aparelho compartilhado, revise o que ficou salvo antes de sair.'],
    ['Dados pessoais e LGPD', onlyCopy ? 'Use a área de privacidade do Mercado Livre para consultar ou gerenciar os dados da sua conta na plataforma.' :
      'Nome e contato identificam a solicitação. O endereço só acompanha a cotação após confirmação. Para solicitar acesso, correção ou exclusão dos dados, fale com o atendimento da ArenaCards.'],
    ['Termos da cotação', onlyCopy ? 'Copiar não reserva itens nem confirma uma compra. Continue a negociação no Mercado Livre.' :
      'Solicitar uma cotação não é concluir uma compra. Disponibilidade, valor final, frete e prazo dependem de confirmação. Anexos devem ser compartilhados à parte.'],
  ];
  return <div className="desk-guide">
    <section className="guide-cover print-field">
      <small>Ajuda · 0{tip + 1} / 03</small><h3>Manual de bolso</h3>
      <img src={tip === 2 ? ALBUM_EDITION_SPECS['2026'].artwork : '/fotos/destaques-2026/BRA14.webp'} alt=""/>
      <b>{['BRA14 · Brasil, nº 14', 'Cor da versão', 'Copa de 2026'][tip]}</b>
    </section>
    <div className="guide-lesson">
      <div className="desk-options">{tips.map(([label], i) => <button key={label} aria-pressed={i === tip} onClick={() => setTip(i)}>{label}</button>)}</div>
      <h3>{tips[tip][1]}</h3><p>{tips[tip][2]}</p>
      <button className="primary" onClick={() => setTip((tip + 1) % tips.length)}>Próxima dica <ArrowRight size={16}/></button>
    </div>
    <div className="guide-topics">{topics.map(([title, body], index) =>
    <details key={title} open={index === 0}><summary><span>0{index + 1}</span>{title}<Plus size={18}/></summary><p>{body}</p></details>
  )}</div></div>;
}

export function CollectionDesk({ page, setPage, edition, selection, update, onReview, onPaste, onShop, onlyCopy }: Props) {
  const [tracker, setTracker] = useState<AlbumState>();
  const [fromWelcome, setFromWelcome] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  function exit(action: () => void) {
    modal.current?.close();
    action();
  }
  useEffect(() => {
    if (!page) return;
    if (page === 'album') setTracker(current => current ?? loadAlbum());
    const dialog = modal.current!;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    title.current?.focus({ preventScroll: true });
  }, [page]);
  return <>
    <nav className="desk-nav" aria-label="Coleção">
      <button aria-haspopup="dialog" onClick={() => setPage('kits')}><BookOpen />Álbuns e kits</button>
      <button aria-haspopup="dialog" onClick={() => setPage('album')}><Trophy />Meu Álbum</button>
      <button aria-haspopup="dialog" aria-label="Menu da coleção" onClick={() => setPage('menu')}><Menu/><span>Menu</span></button>
    </nav>
    {createPortal(<dialog className="collection-desk" data-page={page} ref={modal} aria-labelledby="desk-title" onClose={() => { setFromWelcome(false); setPage(undefined); }}
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      {page === 'welcome' && <div className="grandstand">
        <div className="stadium">
          <div className="stadium-top">
            <span><ArenaCardsMark variant="inverted" size={37}/>ArenaCards</span>
            <button aria-label="Como funciona?" onClick={() => { setFromWelcome(true); setPage('help'); }}><CircleHelp/></button>
          </div>
          <div className="stadium-flash" aria-hidden="true"/>
          <StickerFan year={edition}/>
        </div>
        <div className="welcome-copy">
          <h2 ref={title} id="desk-title" tabIndex={-1}>Boas-vindas à<br/><span>ArenaCards!</span></h2>
          <p>Encontre as figurinhas que faltam para completar seu álbum da Copa.</p>
          <div>
            <button className="primary" onClick={() => exit(onShop)}>Explorar figurinhas <ArrowRight size={22}/></button>
            <button className="secondary" onClick={() => exit(onPaste)}><ClipboardList size={21}/> Colar minha lista</button>
          </div>
          <small><ShieldCheck size={16}/> Não precisa de cadastro</small>
        </div>
      </div>}
      {page && page !== 'welcome' && <div>
        <header>
          <PanelBrand/>
          {page !== 'menu' && <button aria-label={fromWelcome ? 'Voltar às boas-vindas' : 'Voltar ao menu'} onClick={() => setPage(fromWelcome ? 'welcome' : 'menu')}><ArrowLeft /></button>}
          <h2 tabIndex={-1} ref={title} id="desk-title">{titles[page]}</h2>
          <button className="close" aria-label="Fechar" onClick={() => modal.current?.close()}><X/></button>
        </header>
        <div className="desk-body" key={page}>
          {page === 'menu' && <>
            <div className="desk-start">
              <h3>Olá, colecionador!</h3><p>Como quer montar sua lista?</p>
              <button className="primary" onClick={() => exit(onShop)}><img src="/fotos/destaques-2026/BRA14.webp" alt=""/>
                <span>Escolher figurinhas<small>Procure no catálogo por seleção ou jogador.</small></span><ChevronRight/></button>
              <button className="secondary" onClick={() => exit(onPaste)}><ClipboardList size={34}/>
                <span>Colar minha lista<small>Use os códigos que já tem anotados.</small></span><ChevronRight/></button>
            </div>
            <div className="desk-links">
              <button onClick={() => setPage('welcome')}><ArenaCardsMark size={22}/> Boas-vindas <ChevronRight/></button>
              <button onClick={() => setPage('kits')}><BookOpen/> Álbuns e kits <ChevronRight/></button>
              <button onClick={() => setPage('album')}><Trophy/> Meu Álbum <ChevronRight/></button>
              <button onClick={() => setPage('help')}><CircleHelp/> Ajuda e informações <ChevronRight/></button>
            </div>
          </>}
          {page === 'kits' && <KitBuilder {...{ edition, selection, update }} onReview={() => exit(onReview)} />}
          {page === 'album' && tracker && <AlbumTracker state={tracker} onChange={album => {
            setTracker({ album, available: tracker.available && saveAlbum(album) });
          }} />}
          {page === 'help' && <PocketGuide onlyCopy={onlyCopy}/>}
        </div>
      </div>}
    </dialog>, document.body)}
  </>;
}
