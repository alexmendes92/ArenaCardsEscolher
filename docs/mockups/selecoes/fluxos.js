// As cinco propostas navegam entre páginas internas, sem sobrepor a tela de países.
// As marcações de teste só existem em memória e são compartilhadas por edição.
(function startGallery(){
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const params = new URLSearchParams(location.search);
  const editions = ['2026','2022','2018'];
  const names = ['Em destaque','Mosaico de bandeiras','Por grupo','Índice A–Z','Camisas'];
  const stageNames = ['Grade por nome','Códigos rápidos','Por grupo','Lista de jogadores','Galeria de cromos'];
  const host = {2026:'Canadá, México e EUA',2022:'Catar',2018:'Rússia'};
  const yearData = {2026:'980',2022:'670',2018:'682'};
  const colors = {
    BRA:['#ffdc49','#175848','#fff5c9'],ARG:['#fff','#71bfee','#e5f3ff'],FRA:['#263e87','#fff','#e9edff'],
    POR:['#cc233e','#fff2a4','#fbe8e5'],ESP:['#da3033','#ffda57','#fff0d9'],GER:['#fff','#232b29','#edece6'],
    MEX:['#176149','#fff','#e3f4e5'],NED:['#fa8122','#24262e','#ffedd8'],ENG:['#fff','#202d55','#e7ebf4'],
    CRO:['#fff','#d72e3a','#fce8e4'],JPN:['#2057af','#fff','#deeefd'],URU:['#80cbf2','#222b3b','#d8f2ff'],
    BEL:['#ae2633','#f8db83','#ffe5e5'],COL:['#ffdb39','#1d488a','#fff5c5'],RSA:['#ffd244','#115139','#faf2cf'],
  };
  const red = 'CAN KOR MAR TUR AUT SUI NOR PAN POL DEN TUN SRB EGY PER WAL IRN'.split(' ');
  const green = 'NGA CMR KSA SEN ALG IRL'.split(' ');
  const palettes = c => colors[c] || (red.includes(c) ? ['#c5283c','#fff','#fae4e6'] :
    green.includes(c) ? ['#15754e','#fff','#ddf2e4'] : ['#255798','#fff','#e6eef8']);
  const style = c => {
    const [kit,trim,wash] = palettes(c);
    return `--kit:${kit};--trim:${trim};--wash:${wash}`;
  };
  const imagePath = file => window.embeddedImages?.[file] || file;
  const pic = (file, cls='') => `<img alt="" class="${cls}" src="${imagePath(file)}">`;
  const icon = key => `<svg aria-hidden="true"><use href="#${key}"/></svg>`;
  const brand = $('.brand').outerHTML;
  const flag = code => {
    const file = nations[code][1];
    return file.includes('.') ? pic('../../../src/escolher/flags/' + file,'flag') : `<i class="flag ${file}"></i>`;
  };
  const fold = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const firstYear = editions.includes(params.get('copa')) ? params.get('copa') : '2026';
  const initial = Object.hasOwn(albums[firstYear],params.get('pais')) ? params.get('pais') : '';
  const picks = new Set();
  let year = firstYear;
  let zoom = [1,2,3,4,5].includes(+params.get('modelo')) ? +params.get('modelo') : matchMedia('(max-width:600px)').matches ? 1 : 0;
  let teams, alphabetical, stickers;
  const start = () => ({page:'index', country:'BRA', scroll:0, filter:'', previous:null});
  let states = names.map(()=>({...start(), ...(initial ? { page:'team', country:initial } : {})}));
  const teamName = c => nations[c][0];
  function edition() {
    teams = Object.keys(albums[year]);
    alphabetical = teams.slice().sort((a,b)=>teamName(a).localeCompare(teamName(b),'pt-BR'));
    stickers = Object.fromEntries(teams.map((c,i)=>[c,albums[year][c].map((name,j)=>{
      const code = year === '2018' ? String(32+i*20+j) : c+(j+1);
      return {name,code,id:year+'-'+code, team:c};
    })]));
    document.body.dataset.year = year;
    document.title = 'ArenaCards · Copa '+year+' · Países e figurinhas';
    $('.choose-year').innerHTML = editions.map(y=>`<button data-year="${y}" aria-pressed="${year===y}">${y}</button>`).join('');
  }
  const group = c => String.fromCharCode(65+Math.floor(teams.indexOf(c)/4));
  const range = c => stickers[c][0].code+'–'+stickers[c][19].code;
  const count = c => stickers[c].filter(s=>picks.has(s.id)).length;
  const total = () => teams.reduce((sum,c)=>sum+count(c),0);
  const selected = () => teams.flatMap(c=>stickers[c].filter(s=>picks.has(s.id)));
  const cover = () => pic('../../../src/escolher/album-'+year+'.webp');
  function jersey(c,player='') {
    const print=player ? player.split(' ').at(-1).toLocaleUpperCase('pt-BR') : c;
    const stripe = ['ARG','CRO'].includes(c) ?
      '<path d="M27 12h10l-1 78H26Zm17 6h11v72H44Zm18-6h10l2 78H63Z" fill="var(--trim)" stroke="none"/>' : '';
    return `<svg class="jersey" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M35 6 18 12 2 38 18 49 25 38 24 90Q50 95 76 90L75 38 82 49 98 38 82 12 65 6Q50 18 35 6Z" stroke="#10261d" stroke-width="1.5" fill="var(--kit)"/>
      ${stripe}
      <path d="M35 8q15 22 30 0M6 35l14 10m60 0 14-10" stroke="var(--trim)" stroke-width="5"/>
      <path d="M27 24 18 80l11-5 1-38M25 78l50-12v24l-51 1Z" stroke="none" fill="#07252912"/>
      <path d="M24 38 18 14m58 24 6-24M25 85q25 4 50 0" stroke="#122e243b" stroke-width="1.2"/>
      <path d="m39 5 11 5 11-5-4 9-7 4-7-4Z" stroke="none" fill="#15231d"/>
      <path d="m60 28 8 1-1 8-4 3-4-3-1-8Z" fill="var(--trim)" stroke="#132c22" stroke-width="1"/>
      <text x="50" y="65" text-anchor="middle" fill="${stripe?'#172839':'var(--trim)'}" stroke="none" font-size="${player?14:18}" ${print.length>4?'textLength="46" lengthAdjust="spacingAndGlyphs"':''} font-family="Space Grotesk">${print}</text>
    </svg>`;
  }
  const images = {
    2026: {BRA:[1,14,19], ARG:[1,17], FRA:[20], POR:[15], ESP:[15], GER:[14]},
    2022: {BRA:[2,17,20]},
  };
  // O acervo de 2022 tem a série inteira. Em 2026 há destaques por seleção.
  const portrait = (c,n) => (year==='2022'||year==='2026'&&(images[year][c]||[14]).includes(n)) ?
    pic('../../../public/fotos/'+(year==='2026'?'destaques-2026/':'2022-')+c+n+'.webp') : '';
  const field = (placeholder='Buscar país ou sigla') => `<label class="search">${icon('lupa')}<input type="search" spellcheck="false" autocomplete="off" placeholder="${placeholder}" aria-label="${placeholder}"></label>`;
  const paste = `<button class="paste" data-act="paste">${icon('lista')}Colar lista</button>`;
  const back = title => `<button class="back" data-act="back">${icon('voltar')}${title}</button>`;
  const roll = (html,cls='') => `<div class="roll ${cls}" tabindex="0">${html}</div>`;
  function header(state) {
    const returning = state.page !== 'index';
    const previous = state.previous?.page;
    const text = previous==='team'?'Voltar':state.page==='all'?'Início':'Países';
    return `<header class="appbar">${returning?back(text):''}${brand}
      <button data-act="review" class="basket">${icon('lista')}Lista <span data-total>${total()}</span></button></header>`;
  }
  function top(i) {
    const hosts = i===1 || i===2 ? '' : `<b>${host[year]}</b>`;
    return `<div class="hero"><div class="book">${cover()}</div>
      <div class="intro">${hosts}<h2>Copa ${year}</h2><p>${teams.length} seleções · ${yearData[year]} figurinhas</p></div></div>`;
  }
  const chosenBar = c => `<span data-team-count="${c}" class="little-count">${count(c)||''}</span>`;
  function tile(c,kind) {
    const flagPic=flag(c), name=teamName(c);
    const middle={
      grid:`${flagPic}<span>${name}<small>${range(c)}</small></span>${icon('proxima')}`,
      compact:`${flagPic}<b>${c}</b>`,
      pool:`${flagPic}<b>${name}</b>`,
      line:`${flagPic}<b>${name}</b><small>${range(c)}</small>${icon('proxima')}`,
      art:`${jersey(c)}<span>${flagPic}<b>${name}</b></span>`,
    }[kind];
    return `<button data-team="${c}" class="nation ${kind}" data-long="${name.length>10}" style="${style(c)}" aria-label="${name}, ${c}" title="${name}">${middle}${chosenBar(c)}</button>`;
  }
  const gridOf = (countries,kind) => `<div class="countries ${kind}-layout">${countries.map(c=>tile(c,kind)).join('')}</div>`;
  const matches = (c,q) => fold(teamName(c)+' '+c).includes(q);
  const alpha = c => fold(teamName(c))[0].toUpperCase();
  function directory(i,state) {
    const q=fold(state.filter);
    const best=['BRA','ARG','FRA','POR','ESP','GER'];
    const ordered = i===1 && !state.sorted ? teams : i===4 ? [...best,...alphabetical.filter(c=>!best.includes(c))] : alphabetical;
    const results=ordered.filter(c=>matches(c,q));
    if (!results.length) return '<p class="empty">Nenhum país encontrado. Tente outra sigla ou nome.</p>';
    if (i===0 && state.page==='index' && !q) return `<h3>Seleções em destaque</h3>${gridOf(best,'grid')}
      <button data-act="all" class="primary world">${icon('mundo')}Ver todos os ${teams.length} países${icon('seta')}</button>`;
    if (i===1) return gridOf(results,'compact');
    if (i===2) return teams.filter((c,n)=>n%4===0).map((c,g)=>{
      const line=teams.slice(g*4,g*4+4).filter(t=>matches(t,q));
      return line.length ? `<section class="pool-row" data-anchor="${group(c)}"><h4>Grupo ${group(c)}</h4>${gridOf(line,'pool')}</section>`:'';
    }).join('');
    if (i===3) return [...new Set(results.map(alpha))].map(l=>`<section data-anchor="${l}"><h4>${l}</h4>${gridOf(results.filter(c=>alpha(c)===l),'line')}</section>`).join('');
    return gridOf(results,i===4?'art':'grid');
  }
  function home(i,state) {
    const title = `<div class="heading"><h3>Todos os países</h3><span class="number">${teams.length}</span></div>`;
    const results=`<div class="results">${directory(i,state)}</div>`;
    const indices=(letters,desc)=>`<div class="indices" aria-label="${desc}">${letters.map((l,n)=>`<button data-jump="${l}" aria-pressed="${n===0}">${l}</button>`).join('')}</div>`;
    if (i===0) return `${top(i)}<div class="tools">${field('País ou sigla')}${paste}</div>
      ${state.page==='all'? title : ''}${roll(results)}`;
    if (i===1) return `${top(i)}<div class="tools">${field()}<button data-act="sort" aria-pressed="${!!state.sorted}">${state.sorted?'Álbum':'A–Z'}</button></div>${title}${roll(results)}`;
    if (i===2) return `${top(i)}<div class="tools">${field()}</div>
      <div class="heading"><h3>Todos os países</h3><span>${teams.length/4} grupos</span></div>
      ${indices(teams.filter((c,n)=>n%4===0).map(group),'Ir para grupo')}${roll(results)}`;
    if (i===3) return `${top(i)}<div class="tools">${field()}${paste}</div>${title}
      ${indices([...new Set(alphabetical.map(alpha))],'Ir para letra')}${roll(results)}`;
    return `${top(i)}<div class="tools">${field()}</div>${title}${roll(results)}`;
  }
  function teamHero(i,c) {
    const art = i===0 && images[year]?.[c]?.length===3 ?
      `<div class="fan">${[0,2,1].map(n=>portrait(c,images[year][c][n])).join('')}</div>` :
      i===3?`<div class="book">${cover()}</div>`:jersey(c);
    return `<div class="team-hero" style="${style(c)}">
      <div><b>${flag(c)}Copa ${year} · Grupo ${group(c)}</b>
      <h2 class="${teamName(c).length>=10?'long':''}">${teamName(c)}</h2>
      <span class="progress"><em data-picked="${c}">${count(c)}</em> de 20 na lista</span></div>${art}</div>`;
  }
  function teamBar(c,i) {
    const ns = i===2 ? teams.filter(k=>group(k)===group(c)) : teams;
    return `<div class="strip">${ns.map(t=>`<button data-switch="${t}" title="${teamName(t)}" aria-label="${teamName(t)}" aria-pressed="${t===c}">${flag(t)}${t}</button>`).join('')}</div>`;
  }
  function stickerButton(item,i,index) {
    const {team:c,code,name,id}=item;
    const image = i===4?`<span class="illustration" style="${style(c)}">${portrait(c,index+1)||((name==='Escudo'||name==='Seleção')?flag(c):jersey(c,name))}</span>`:'';
    return `<button class="pick" data-id="${id}" aria-label="${code}, ${name}" title="${code} · ${name}" aria-pressed="${picks.has(id)}">
      ${image}<strong>${code}</strong>${i===1?'':`<span class="player">${name}</span>`}<i class="tick">${icon('check')}${icon('mais')}</i></button>`;
  }
  function cardGrid(i,state) {
    const q=fold(state.filter);
    const items=stickers[state.country].map((item,n)=>fold(item.name+' '+item.code).includes(q)?stickerButton(item,i,n):'').join('');
    return items||'<p class="empty">Nenhuma figurinha encontrada.</p>';
  }
  function country(i,state) {
    const c=state.country;
    return `${teamHero(i,c)}${i===1||i===2?teamBar(c,i):''}
      ${i===3?`<div class="tools">${field('Buscar nome ou código')}</div>`:''}
      <div class="heading"><h3>Figurinhas</h3><button data-act="mark" class="mark">${count(c)===20?'Desmarcar todas':'Marcar todas'}</button></div>
      ${roll(`<div class="results picks">${cardGrid(i,state)}</div>`)}
      <div class="foot"><button data-act="prev" aria-label="Seleção anterior">${icon('esquerda')}</button>
      <button class="primary" data-act="review">Minha lista <span data-total>${total()}</span></button>
      <button data-act="next" aria-label="Próxima seleção">${icon('seta')}</button></div>`;
  }
  function checkout() {
    return `<div class="heading"><h3>Minha lista · ${year}</h3></div>${roll(`<div class="results review">${
      selected().map(s=>`<button data-remove="${s.id}" aria-label="Remover ${s.code}">${flag(s.team)}<span><strong>${s.code}</strong>${s.name}</span>${icon('fechar')}</button>`).join('')||
      '<p class="empty">Sua lista está vazia. Toque em uma figurinha para adicioná-la.</p>'}</div>`)}
      <button class="primary finish" data-act="back">Continuar escolhendo</button>`;
  }
  function inputList() {
    const example = stickers.BRA.slice(0,3).map(s=>s.code).join(', ');
    return `<div class="heading"><h3>Colar lista · ${year}</h3></div>${roll(`<div class="results">
      <label>Separe os códigos por espaço, linha ou vírgula.<textarea rows="5" spellcheck="false" placeholder="${example}"></textarea></label>
      <p>Exemplo: ${example}. Cada código entra uma vez.</p><p role="status"></p>
      <button class="primary" data-act="add">Adicionar à lista</button></div>`)}`;
  }

  const main=$('main');
  const nav=$('nav');
  nav.innerHTML=['Comparar','1','2','3','4','5'].map((label,i)=>`<button data-view="${i}">${label}</button>`).join('');
  main.innerHTML=names.map((name,i)=>`<article data-panel="${i}">
    <button class="label" data-view="${i+1}"></button>
    <div class="frame"><section class="phone v${i+1}" aria-label="${name}" tabindex="-1"></section></div>
    </article>`).join('');
  const panels=$$('article');
  const resize=new ResizeObserver(entries=>{
    for(const {target,contentRect} of entries)if(contentRect.width)target.style.setProperty('--scale',contentRect.width/390);
  });
  for(const frame of $$('.frame'))resize.observe(frame);
  function showNav() {
    main.classList.toggle('single',!!zoom);
    panels.forEach((panel,i)=>{
      panel.hidden=!!zoom && zoom!==i+1;
      const label=$('.label',panel);
      const caption=states[i].page==='team'?stageNames[i]:names[i];
      label.innerHTML=`<span>0${i+1}</span>${caption}${icon(zoom?'fechar':'abrir')}`;
      label.title=zoom?'Voltar à comparação':'Ampliar';
    });
    $$('nav button').forEach((b,n)=>b.setAttribute('aria-pressed',n===zoom));
    $$('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',states.every((s,n)=>zoom&&zoom!==n+1||s.page===b.dataset.stage)));
  }
  function draw(i,focus=false) {
    const screen=$('.phone',panels[i]);
    const s=states[i];
    screen.dataset.page=s.page;
    screen.innerHTML=header(s)+(s.page==='team'?country(i,s):s.page==='review'?checkout():s.page==='paste'?inputList():home(i,s));
    if ($('input',screen)) $('input',screen).value=s.filter;
    const scroll=$('.roll',screen);
    scroll.scrollTop=s.scroll;
    const index=$('.indices',screen);
    if(index) {
      const track=()=>{
        const entries=$$('[data-anchor]',scroll);
        const activeButton=$('[aria-pressed="true"]',index);
        const pinned=entries.find(el=>el.dataset.anchor===activeButton?.dataset.jump);
        const atEnd=scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop<=1;
        const current=atEnd&&pinned&&pinned.offsetTop>=scroll.scrollTop-2?pinned:entries.filter(el=>el.offsetTop<=scroll.scrollTop+4).pop()||entries[0];
        const active=current?.dataset.anchor;
        $$('button',index).forEach(b=>b.setAttribute('aria-pressed',b.dataset.jump===active));
        const item=$('[aria-pressed="true"]',index);
        if(item&&(item.offsetLeft<index.scrollLeft||item.offsetLeft+item.offsetWidth>index.scrollLeft+index.clientWidth))index.scrollLeft=item.offsetLeft-144;
      };
      scroll.addEventListener('scroll',track,{passive:true});
      track();
    }
    const rail=index||$('.strip',screen);
    if(rail)rail.addEventListener('wheel',e=>{
      if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&rail.clientWidth<rail.scrollWidth) {
        rail.scrollLeft+=e.deltaY; e.preventDefault();
      }
    },{passive:false});
    const target=$('.strip [aria-pressed="true"]',screen);
    if(target) target.parentElement.scrollLeft=target.offsetLeft-(target.parentElement.clientWidth-target.offsetWidth)/2;
    if(focus) screen.focus({preventScroll:true});
  }
  function drawAll() {
    edition();showNav();
    states.forEach((_,i)=>draw(i));
  }
  function updateList() {
    const n=total();
    $$('[data-total]').forEach(el=>el.textContent=n);
    $$('[data-id]').forEach(el=>el.setAttribute('aria-pressed',picks.has(el.dataset.id)));
    $$('[data-team-count]').forEach(el=>el.textContent=count(el.dataset.teamCount)||'');
    $$('[data-picked]').forEach(el=>el.textContent=count(el.dataset.picked));
    states.forEach((s,i)=>{
      const panel=panels[i];
      if(s.page==='review') {
        const scroll=$('.roll',panel);
        s.scroll=scroll.scrollTop;draw(i);
      }
      if(s.page==='team')$('[data-act="mark"]',panel).textContent=count(s.country)===20?'Desmarcar todas':'Marcar todas';
    });
  }
  function remember() {
    panels.forEach((p,i)=>{if(!p.hidden)states[i].scroll=$('.roll',p).scrollTop});
    history.replaceState({year,states,zoom},'');
  }
  function goTo(i,next) {
    remember();
    states[i]=next;
    history.pushState({year,states,zoom},'');
    showNav();draw(i,true);
  }
  function advance(i,page,country) {
    const state=states[i];
    state.scroll=$('.roll',panels[i]).scrollTop;
    goTo(i,{...start(),page,country:country||state.country,previous:state});
  }
  function replaceCountry(i,c) {
    const s=states[i];
    goTo(i,{...s,country:c,scroll:0,filter:''});
  }
  function changePage(i,action,screen) {
    const s=states[i], c=s.country;
    if(action==='back') {
      const archived=s.previous||start();
      goTo(i,archived);
      const old=$('[data-team="'+c+'"]',screen);
      if(old)old.focus({preventScroll:true});
    } else if(['all','review','paste'].includes(action)) {
      if(s.page!==action)advance(i,action);
    } else if(action==='next'||action==='prev') {
      replaceCountry(i,teams[(teams.indexOf(c)+(action==='next'?1:-1)+teams.length)%teams.length]);
    } else if(action==='sort') {
      s.sorted=!s.sorted;s.scroll=0;draw(i);$('[data-act="sort"]',screen).focus({preventScroll:true});
    } else if(action==='mark') {
      const clear=count(c)===20;
      stickers[c].forEach(item=>clear?picks.delete(item.id):picks.add(item.id));
      updateList();
    } else if(action==='add') {
      const tokens=$('textarea',screen).value.trim().toUpperCase().split(/[\s,;]+/).filter(Boolean);
      const byCode=new Map(Object.values(stickers).flat().map(item=>[item.code,item.id]));
      if(!tokens.length||tokens.some(token=>!byCode.has(token))) {
        $('[role="status"]',screen).textContent='Confira os códigos. Use apenas figurinhas das seleções desta Copa.';
        return;
      }
      tokens.forEach(token=>picks.add(byCode.get(token)));
      updateList();
      goTo(i,{...s,page:'review'});
    }
  }
  main.addEventListener('input',e=>{
    if(!e.target.matches('input'))return;
    const screen=e.target.closest('.phone');
    const i=+screen.closest('article').dataset.panel;
    const s=states[i];s.filter=e.target.value;
    $('.results',screen).innerHTML=s.page==='team'?cardGrid(i,s):directory(i,s);
    $('.roll',screen).scrollTop=0;
  });
  function enlarge(n) {
    zoom=n;showNav();
    states.forEach((s,i)=>{if(!panels[i].hidden)draw(i)});
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if(d.year) {
      if(year===d.year)return;
      remember();year=d.year;states=names.map(start);history.pushState({year,states,zoom},'');drawAll();return;
    }
    if(d.stage) {
      remember();
      const c=states.find((s,i)=>s.page==='team'&&(!zoom||i===zoom-1))?.country||'BRA';
      states=names.map(()=>({...start(),page:d.stage,country:c}));
      history.pushState({year,states,zoom},'');drawAll();return;
    }
    if(d.view) {
      remember();
      enlarge(button.matches('.label')&&zoom?0:+d.view);
      if(button.matches('.label'))button.scrollIntoView({block:'nearest'});
      return;
    }
    const screen=button.closest('.phone');
    if(!screen)return;
    const i=+screen.closest('article').dataset.panel;
    if(d.team)advance(i,'team',d.team);
    else if(d.switch)replaceCountry(i,d.switch);
    else if(d.jump) {
      const input=$('input',screen);
      if(input.value){input.value='';input.dispatchEvent(new Event('input',{bubbles:true}))}
      const anchor=$('[data-anchor="'+d.jump+'"]',screen);
      if(anchor) {
        $('.roll',screen).scrollTop=anchor.offsetTop;
        $$('[data-jump]',screen).forEach(b=>b.setAttribute('aria-pressed',b===button));
        $('.nation',anchor)?.focus({preventScroll:true});
      }
    } else if(d.id) {
      if(picks.has(d.id))picks.delete(d.id);else picks.add(d.id);
      updateList();
    } else if(d.remove) {
      picks.delete(d.remove); updateList();
      ($('[data-remove]',screen)||$('.finish',screen)).focus({preventScroll:true});
    } else if(d.act)changePage(i,d.act,screen);
  });
  window.addEventListener('popstate',event=>{
    if(!event.state)return;
    ({year,states,zoom}=event.state);
    drawAll();
  });
  document.addEventListener('keydown',e=>{
    if(e.target.matches('textarea,input')||!zoom)return;
    if(!['Escape','ArrowRight','ArrowLeft'].includes(e.key))return;
    remember();
    if(e.key==='Escape')enlarge(0);
    else if(e.key==='ArrowRight')enlarge(zoom%5+1);
    else if(e.key==='ArrowLeft')enlarge((zoom+3)%5+1);
  });
  drawAll();remember();
})();
