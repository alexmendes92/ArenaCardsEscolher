/* Experimento local: só lê a amostra estática. Não usa a sessão, o carrinho ou as APIs da loja. */
const qs = new URLSearchParams(location.search);
const v = ['1','2','3'].includes(qs.get('v')) ? qs.get('v') : '1';
const ml = qs.get('canal')?.trim().toLowerCase() === 'ml';
const root = document.querySelector('main');
const modal = document.querySelector('dialog');
const statusLine = document.querySelector('[role=status]');
const base = '../../../src/escolher/';
const photos = '../../../public/fotos/';
const years = ['2026','2022','2018'];
const groups = {teams:'Seleções', specials:'Especiais', legends:'Legends', coca:'Coca-Cola'};
const ids = ['BRA','ARG','POR','FRA'];
const selected = new Map();
let year = years[0], category = 'teams', country = '', view = v === '1' ? 'grid' : 'rows';
document.body.dataset.version = v;
document.title = 'ArenaCards · ' + ['Por seleção', 'Busca direta', 'Por álbum'][Number(v)-1];

const ic = key => arte[key];
const esc = str => str.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const norm = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const countries = () => amostra[year].countries;
const source = () => amostra[year].items;
const price = cents => ml || !cents ? '' : (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const cover = y => '<img class="book" alt="" src="'+base+'album-'+y+'.webp">';
const flag = code => countries()[code]?.[1] ? '<img class="flag" alt="" src="'+base+'flags/'+countries()[code][1]+'">' : '';
const edition = () => '<button class="edition" data-action="year" aria-haspopup="dialog">'+(v==='1'?ic('trophy'):cover(year))+'Copa '+year+ic('ChevronDown')+'</button>';
const categories = () => Object.keys(groups).filter(key => source().some(x=>x[3]===key));

function header() {
  return '<header><div class="brand">'+ic(v==='1'?'negativa':'marca')+'ArenaCards</div>'+
    (ml?'':'<button class="user" aria-label="Minha conta" data-action="account">'+ic('CircleUserRound')+'</button>')+
    '<button class="bag" data-action="bag">'+ic('ShoppingBag')+'Lista<b'+(selected.size?'':' hidden')+'>'+selected.size+'</b></button></header>';
}

function fan() {
  const pics = year==='2026' ? ['destaques-2026/ARG17','destaques-2026/BRA14'] : ['2022-ARG20','2022-BRA17'];
  return '<div class="fan" aria-hidden="true">'+ (year==='2018' ? cover(year) :
    pics.map(src=>'<img alt="" src="'+photos+src+'.webp">').join('')) + '</div>';
}

function glint(x,y,size) {
  return '<path transform="translate('+x+' '+y+') scale('+size/20+')" d="M0-10Q1-1 9 0 1 1 0 10Q-1 1-9 0-1-1 0-10Z"/>';
}

function field() {
  return '<svg class="field" viewBox="0 0 390 210" preserveAspectRatio="none" aria-hidden="true">'+
    '<g fill="none" stroke="currentColor" opacity=".19"><circle cx="325" cy="107" r="105"/><circle cx="325" cy="107" r="84"/>'+
    '<path d="m110 221 302-202M170 218 410 56M210 220l198-136"/></g>'+
    '<path fill="var(--ac-icon-green)" opacity=".65" d="M110 221Q300 137 421 6v65Q270 192 110 221Z"/>'+
    '<path fill="var(--lime)" d="M141 210Q310 146 420 42v25Q285 177 141 210"/>'+
    '<g fill="var(--ac-icon-gold)">'+glint(208,45,18)+glint(374,145,20)+glint(344,23,9)+'</g>'+
    '<g fill="var(--paper)">'+glint(218,33,9)+glint(367,157,8)+glint(256,176,13)+'</g></svg>';
}

function tools() {
  const wide = v==='2';
  const paste = wide ? '<span><strong>Colar minha lista '+ic('ArrowRight')+'</strong>Vários códigos de uma vez</span>'+fan() :
    ic('ClipboardPaste')+'Colar lista';
  return '<div class="tools"><button class="search" aria-label="Buscar por jogador, código ou seleção" data-action="search" aria-haspopup="dialog">'+ic('Search')+
    (wide?'Buscar jogador, código ou seleção':'Jogador ou código')+'</button>'+
    '<button class="paste" data-action="paste" aria-haspopup="dialog">'+paste+'</button></div>';
}

function opening() {
  if(v==='1') return '<div class="stadium">'+header()+'<div class="hero">'+field()+fan()+
    '<div class="copy">'+edition()+'<h1>Complete<br>seu <em>álbum</em></h1></div></div>'+tools()+'</div>';
  if(v==='2') return header()+'<div class="intro"><h1>Figurinhas</h1>'+edition()+'</div>'+tools();
  return header()+'<div class="shelf"><h1>Qual é o seu álbum?</h1><div class="books" role="group" aria-label="Edição da Copa">'+
    years.map(y=>'<button data-action="edition:'+y+'" aria-pressed="'+(year===y)+'" aria-label="Copa '+y+'"><span class="spine">'+
      cover(y)+(year===y?'<i>'+ic('Check')+'</i>':'')+'</span><span class="year">'+y+'</span></button>').join('')+'</div></div>'+tools();
}

function tabs() {
  return '<div class="tabs" role="group" aria-label="Categorias">'+categories().map(k=>
    '<button data-action="category:'+k+'" aria-pressed="'+(category===k)+'">'+(v==='1'?ic(k):'')+groups[k]+'</button>'
  ).join('')+'</div>';
}

function shortcuts() {
  if(category!=='teams') return '';
  return '<div class="flags" role="group" aria-label="Seleções">'+ids.filter(c=>countries()[c]).map(c=>
    '<button data-action="country:'+c+'" aria-pressed="'+(country===c)+'">'+flag(c)+countries()[c][0]+'</button>').join('')+
    '<button data-action="countries" aria-label="Todas as seleções" aria-haspopup="dialog"><i>'+ic('LayoutGrid')+'</i>Todas</button></div>';
}

function tiles() {
  const art = {teams:'destaques-2026/BRA14', specials:'destaques-2026/FWC8', legends:'thumb/2026-LM-ouro'};
  return '<section class="discover"><h2>Categorias</h2><div class="tiles">'+categories().map(k=>
    '<button class="'+k+'" data-action="explore:'+k+'">'+groups[k]+ic('ArrowUpRight')+
    '<i>'+(art[k] && year==='2026'?'<img alt="" src="'+photos+art[k]+'.webp">':ic(k))+'</i></button>').join('')+'</div></section>';
}

function product(item, y = year, line = false) {
  const [code, name, team, group, cents, photo] = item;
  const chosen = selected.has(y+':'+code);
  const detail = group==='legends' ? ' · Ouro' : '';
  const amount = price(cents);
  const label = 'Escolher '+code+detail+', '+esc(name)+(amount?', '+amount:'');
  const badge = line && y===year && group==='teams'?flag(team):'';
  const img = photo ? '<img src="'+photos+photo+'.webp" alt="">' : ic(group);
  return '<article><div class="photo">'+img+'</div><div class="identity"><b>'+badge+code+detail+'</b><span>'+esc(name)+'</span>'+
    (modal.open && modal.dataset.type==='bag'?'<small>Copa '+y+'</small>':'')+'</div>'+
    '<button class="add" data-action="pick:'+y+':'+code+'" aria-label="'+label+'" aria-pressed="'+chosen+'">'+
    (amount?'<span class="price">'+amount+'</span>':'')+'<i>'+(chosen?ic('Check'):ic('Plus'))+'</i></button></article>';
}

function showcase() {
  const team = category==='teams';
  const title = team ? (country ? countries()[country][0] : 'Em destaque') : groups[category];
  const filter = team && v==='2' ? '<button class="filter" data-action="countries">'+ic('Globe')+'Países'+ic('ChevronDown')+'</button>' : '';
  const reset = country || (v==='3' && !team) ? '<button class="reset" aria-label="Voltar aos destaques" data-action="clear">'+ic('ArrowLeft')+'</button>' : '';
  const toggle = v!=='2'?'<div class="view" role="group" aria-label="Exibição">'+['grid','rows'].map((m,i)=>
    '<button aria-label="'+(i?'Lista':'Grade')+'" data-action="view:'+m+'" aria-pressed="'+(view===m)+'">'+ic(i?'List':'LayoutGrid')+'</button>').join('')+'</div>':'';
  const all = source().filter(x=>x[3]===category && (!country || x[2]===country));
  return '<section id="vitrine" tabindex="-1"><div class="result-title">'+reset+'<h2>'+title+'</h2>'+filter+toggle+'</div>'+
    '<div class="products '+view+'">'+all.map(item=>product(item,year,view==='rows')).join('')+'</div></section>';
}

function render() {
  root.innerHTML = opening() + (v==='3'?tiles():tabs()) + (v==='1'?shortcuts():'') + showcase();
}

function openSheet(type,title,content) {
  modal.dataset.type=type;
  modal.innerHTML='<div class="sheet-title"><h2 id="titulo">'+title+'</h2><button aria-label="Fechar" data-action="close">'+ic('X')+'</button></div>'+
    '<div class="sheet-main">'+content+'</div><div class="sr" role="status"></div>';
  if(!modal.open) modal.showModal();
  modal.querySelector('input,textarea')?.focus();
}

function showCountries() {
  openSheet('countries','Seleções · '+year, '<div class="options"><button data-action="country:">'+ic('LayoutGrid')+'Em destaque</button>'+
    Object.entries(countries()).sort((a,b)=>a[1][0].localeCompare(b[1][0],'pt-BR')).map(([k,[name]])=>
      '<button data-action="country:'+k+'">'+flag(k)+name+'</button>').join('')+'</div>');
}

function showSearch() {
  openSheet('search','Buscar · Copa '+year,'<input type="search" aria-label="Jogador, código ou seleção" placeholder="Jogador, código ou seleção">'+
    '<div class="products rows"></div>');
  const input = modal.querySelector('input');
  input.oninput=()=>{
    const matches=source().filter(([code,name,team])=>norm(code+' '+name+' '+(countries()[team]?.[0]||'')).includes(norm(input.value)));
    modal.querySelector('.products').innerHTML=matches.map(it=>product(it,year,true)).join('')||'<p>Nenhum resultado nesta amostra.</p>';
  };
  input.oninput();
}

function showPaste() {
  const example = source().slice(0,3).map(it=>it[0]).join(', ');
  openSheet('paste','Colar lista · '+year,'<label for="codes">Separe os códigos com espaços ou vírgulas.</label>'+
    '<textarea id="codes" rows="4" placeholder="'+example+'"></textarea><p role="alert"></p>'+
    '<button class="primary" data-action="apply">Adicionar à lista</button>');
}

function applyPaste() {
  const codes=[...new Set(modal.querySelector('textarea').value.trim().toUpperCase().split(/[\s,;]+/).filter(Boolean))];
  const missing=codes.filter(c=>!source().some(it=>it[0]===c));
  if(!codes.length||missing.length) {
    modal.querySelector('[role=alert]').textContent=missing.length?'Fora da amostra: '+missing.join(', ')+'. Confira os códigos.':'Cole pelo menos um código.';
    return;
  }
  for(const c of codes) selected.set(year+':'+c,source().find(it=>it[0]===c));
  modal.close();
  render();
  root.querySelector('.paste').focus({preventScroll:true});
  showBag();
}

function showBag() {
  openSheet('bag','Minha lista','');
  modal.querySelector('.sheet-main').innerHTML=selected.size ?
    '<div class="products rows">'+[...selected].map(([id,it])=>product(it,id.split(':')[0],true)).join('')+'</div>':
    '<p>Sua lista está vazia. Use o botão + para adicionar uma figurinha.</p>';
}

function pick(y,code) {
  const id=y+':'+code, on=!selected.has(id);
  if(on) selected.set(id,amostra[y].items.find(x=>x[0]===code));
  else selected.delete(id);
  document.querySelectorAll('[data-action="pick:'+id+'"]').forEach(btn=>{
    btn.setAttribute('aria-pressed',on);
    btn.querySelector('i').innerHTML=ic(on?'Check':'Plus');
  });
  const counter=root.querySelector('.bag b');
  counter.hidden=!selected.size;
  counter.textContent=selected.size;
  if(modal.open && modal.dataset.type==='bag') {
    showBag();
    modal.querySelector('[data-action=close]').focus();
  }
  (modal.open?modal.querySelector('[role=status]'):statusLine).textContent=code+(on?' na lista.':' removida.');
}

document.addEventListener('click', event=>{
  const control=event.target.closest('[data-action]');
  if(!control) {
    if(event.target===modal && !modal.querySelector('.sheet-main').contains(event.target)) modal.close();
    return;
  }
  const [action,key,code]=control.dataset.action.split(':');
  switch(action) {
    case 'search': return showSearch();
    case 'paste': return showPaste();
    case 'apply': return applyPaste();
    case 'bag': return showBag();
    case 'pick': return pick(key,code);
    case 'account': return openSheet('account','Minha conta','<p>Este é um protótipo sem acesso à sua conta. Você pode explorar o catálogo sem entrar.</p>');
    case 'year': return openSheet('year','Edição da Copa','<div class="options">'+years.map(y=>
      '<button data-action="edition:'+y+'" aria-pressed="'+(year===y)+'">'+cover(y)+'Copa '+y+(year===y?ic('Check'):'')+'</button>').join('')+'</div>');
    case 'countries': return showCountries();
    case 'close': return modal.close();
    case 'edition': year=key; country=''; category='teams'; break;
    case 'country': category='teams'; country=country===key?'':key; break;
    case 'clear': category='teams'; country=''; break;
    case 'category': category=key; country=''; break;
    case 'explore': if(key==='teams') return showCountries(); category=key; country=''; break;
    case 'view': view=key; break;
    default: return;
  }
  modal.close();
  render();
  if(action==='edition') {
    root.querySelector(v==='3'?'[data-action="edition:'+year+'"]':'.edition').focus({preventScroll:true});
  } else if(['category','view'].includes(action)) {
    root.querySelector('[data-action="'+action+':'+key+'"]').focus({preventScroll:true});
  } else {
    const result=document.getElementById('vitrine');
    result.focus({preventScroll:true});
    result.scrollIntoView({block:'nearest'});
  }
});

document.addEventListener('keydown', e=>{
  if(!modal.open && (e.key==='/' || ((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'))) {
    e.preventDefault();
    showSearch();
  }
  const input=modal.querySelector('input');
  if(modal.open && input?.value && e.key==='Escape') {
    e.preventDefault();
    input.value='';
    input.oninput();
  }
});
render();
