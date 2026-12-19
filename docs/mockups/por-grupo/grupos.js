// As três propostas navegam entre páginas internas, sem sobrepor a tela de países.
// As marcações de teste só existem em memória e são compartilhadas por edição.
(function startGallery(){
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const params = new URLSearchParams(location.search);
  const editions = ['2026','2022','2018'];
  const names = ['Bandeiras','Duas colunas','Camisas'];
  const stageNames = ['Grade por nome','20 à vista','Lista ilustrada'];
  const host = {2026:'Canadá, México e EUA',2022:'Catar',2018:'Rússia'};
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
  let year = firstYear, last=initial||'BRA';
  let zoom = [1,2,3].includes(+params.get('modelo')) ? +params.get('modelo') : matchMedia('(max-width:600px)').matches ? 1 : 0;
  let teams, stickers;
  const start = () => ({page:'index', country:'BRA', scroll:0, filter:'', previous:null});
  let states = names.map(()=>({...start(), ...(initial ? { page:'team', country:initial } : {})}));
  const teamName = c => nations[c][0];
  function edition() {
    teams = Object.keys(albums[year]);
    stickers = Object.fromEntries(teams.map((c,i)=>[c,albums[year][c].map((name,j)=>{
      const code = year === '2018' ? String(32+i*20+j) : c+(j+1);
      return {name,code,id:year+'-'+code, team:c};
    })]));
    document.body.dataset.year = year;
    document.title = 'ArenaCards · Copa '+year+' · Seleções por grupo';
    $('.choose-year').innerHTML = editions.map(y=>`<button data-year="${y}" aria-pressed="${year===y}">${y}</button>`).join('');
  }
  const group = c => String.fromCharCode(65+Math.floor(teams.indexOf(c)/4));
  const range = c => stickers[c][0].code+'–'+stickers[c][19].code;
  const count = c => stickers[c].filter(s=>picks.has(s.id)).length;
  const total = () => teams.reduce((sum,c)=>sum+count(c),0);
  const selected = () => teams.flatMap(c=>stickers[c].filter(s=>picks.has(s.id)));
  const cover = () => pic('../../../src/escolher/album-'+year+'.webp');
  function jersey(c) {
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
      <text x="50" y="65" text-anchor="middle" fill="${stripe?'#172839':'var(--trim)'}" stroke="none" font-size="18" font-family="Space Grotesk">${c}</text>
    </svg>`;
  }
  const images = {
    2026: {BRA:[1,14,19], ARG:[1,17], FRA:[20], POR:[15], ESP:[15], GER:[14]},
    2022: {BRA:[2,17,20]},
  };
  // O acervo de 2022 tem a série inteira. Em 2026 há destaques por seleção.
  const portrait = (c,n) => (year==='2022'||year==='2026'&&(images[year][c]||[14]).includes(n)) ?
    pic('../../../public/fotos/'+(year==='2026'?'destaques-2026/':'2022-')+c+n+'.webp') : '';

  const field = (label='Buscar país ou sigla') => `<label class="search">${icon('lupa')}<input type="search" autocomplete="off" spellcheck="false" placeholder="${label}" aria-label="${label}"></label>`;
  const roll = html => `<div class="roll" tabindex="0">${html}</div>`;
  const back = label => `<button class="back" data-act="back">${icon('voltar')}${label}</button>`;
  const groupOf = c => teams.filter(code=>group(code)===group(c));
  const groups = () => teams.filter((c,n)=>n%4===0).map(groupOf);

  function header(s) {
    const returning=s.page!=='index';
    const title=s.previous?.page==='team'?'Voltar':'Países';
    const left=returning?back(title):'';
    const right=s.page==='review' ? '<span class="space"></span>' :
      `<button data-act="review" class="basket" aria-label="Abrir minha lista">${icon('lista')}Lista <span data-total>${total()}</span></button>`;
    return `<header class="appbar">${left}${brand}${right}</header>`;
  }
  function tile(c,i) {
    const name=teamName(c);
    const inside=[
      `${flag(c)}<b>${name}</b>`,
      `${flag(c)}<span><b>${name}</b><small>${range(c)}</small></span>`,
      `<span class="shirt">${jersey(c)}${flag(c)}</span><b>${name}</b>`
    ][i];
    return `<button class="nation" data-team="${c}" aria-label="${name}, ${c}" title="${name}" data-long="${name.length>10}" style="${style(c)}">
      ${inside}<span class="little-count" data-team-count="${c}">${count(c)||''}</span></button>`;
  }
  function directory(i,s) {
    const q=fold(s.filter);
    return groups().map(codes=>{
      const which=group(codes[0]);
      const matches=codes.filter(c=>fold(teamName(c)+' '+c).includes(q));
      if(!matches.length)return '';
      return `<section class="pool"><h3><span>Grupo ${which}</span></h3>
        <div class="countries">${matches.map(c=>tile(c,i)).join('')}</div></section>`;
    }).join('')||'<p class="empty">Nenhum país encontrado. Tente outro nome ou sigla.</p>';
  }
  function home(i,s) {
    return `<div class="hero">
        <div class="book">${cover()}</div>
        <div class="intro">${i===1?`<b>${host[year]}</b>`:''}<h2>Copa ${year}</h2>
        <p>${teams.length} seleções · ${teams.length/4} grupos</p></div>
      </div><div class="tools">${field()}</div>
      ${roll(`<div class="results directory">${directory(i,s)}</div>`)}`;
  }
  function fan(c) {
    if(c==='BRA'&&year!=='2018')return `<div class="fan">${[0,2,1].map(n=>portrait(c,images[year][c][n])).join('')}</div>`;
    return jersey(c);
  }
  function teamHero(i,c) {
    const visual=i===0?jersey(c):i===2?fan(c):flag(c);
    const n=teamName(c).length;
    const status=`<span class="progress"><em data-picked="${c}">${count(c)}</em> de 20 na lista</span>`;
    return `<div class="team-hero" style="${style(c)}">
      <div class="identity">
        <b>${i===1?'':flag(c)}Copa ${year} · Grupo ${group(c)}</b>
        <h2 class="${n>15?'long':n>9?'mid':''}">${teamName(c)}</h2>
        ${i!==1?status:''}
      </div>${visual}${i===1?status:''}</div>
      <div class="strip" role="group" aria-label="Grupo ${group(c)}">${groupOf(c).map(t=>`<button data-switch="${t}" title="${teamName(t)}" aria-label="${teamName(t)}" aria-pressed="${t===c}">
        ${flag(t)}<span>${i===2?teamName(t):t}</span></button>`).join('')}</div>`;
  }
  function stickerButton(item,i,index) {
    const {team:c,code,name,id}=item;
    const art=i===2?`<span class="mini" style="${style(c)}">${portrait(c,index+1)||((name==='Escudo'||name==='Seleção')?flag(c):jersey(c))}</span>`:'';
    const description=`<strong>${code}</strong><span class="player">${name}</span>`;
    return `<button class="pick" data-id="${id}" aria-label="${code}, ${name}" title="${code} · ${name}" aria-pressed="${picks.has(id)}">
      ${art}${i===2?`<span class="byline">${description}</span>`:description}
      <i class="tick">${icon('check')}${i===2?icon('mais'):''}</i></button>`;
  }
  function cardGrid(i,s) {
    const q=fold(s.filter);
    return stickers[s.country].map((item,n)=>fold(item.name+' '+item.code).includes(q)?stickerButton(item,i,n):'').join('')||'<p class="empty">Nenhuma figurinha encontrada.</p>';
  }
  function country(i,s) {
    const c=s.country;
    const mark=`<button class="mark" data-act="mark">${count(c)===20?'Desmarcar todas':'Marcar todas'}</button>`;
    return `${teamHero(i,c)}
      <div class="heading">${i===2?field('Nome ou código'):'<h3>Figurinhas</h3>'}${mark}</div>
      ${roll(`<div class="results picks">${cardGrid(i,s)}</div>`)}
      <div class="foot">
        <button data-act="prev" aria-label="Seleção anterior">${icon('esquerda')}</button>
        <button class="primary" data-act="review">Minha lista <span data-total>${total()}</span></button>
        <button data-act="next" aria-label="Próxima seleção">${icon('seta')}</button>
      </div>`;
  }
  function checkout() {
    return `<div class="heading"><h3>Minha lista · ${year}</h3></div>${roll(`<div class="results review">${
      selected().map(s=>`<button data-remove="${s.id}" aria-label="Remover ${s.code}">${flag(s.team)}<span><strong>${s.code}</strong>${s.name}</span>${icon('fechar')}</button>`).join('')||
      '<p class="empty">Sua lista está vazia. Toque em uma figurinha para adicioná-la.</p>'}</div>`)}
      <button class="primary finish" data-act="back">Continuar escolhendo</button>`;
  }

  const main=$('main'), nav=$('nav');
  const labels=['03A','03B','03C'];
  nav.innerHTML=['Comparar',...labels].map((label,i)=>`<button data-view="${i}">${label}</button>`).join('');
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
      panel.hidden=!!zoom&&zoom!==i+1;
      const label=$('.label',panel);
      const name=states[i].page==='team'?stageNames[i]:states[i].page==='review'?'Minha lista':names[i];
      label.innerHTML=`<span>${labels[i]}</span>${name}${icon(zoom?'fechar':'abrir')}`;
      label.title=zoom?'Voltar à comparação':'Ampliar';
    });
    $$('nav button').forEach((b,n)=>b.setAttribute('aria-pressed',n===zoom));
    $$('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',states.every((s,i)=>zoom&&i!==zoom-1||s.page===b.dataset.stage)));
  }
  function draw(i,focus=false) {
    const screen=$('.phone',panels[i]),s=states[i];
    screen.dataset.page=s.page;
    screen.innerHTML=header(s)+(s.page==='team'?country(i,s):s.page==='review'?checkout():home(i,s));
    const input=$('input',screen);
    if(input)input.value=s.filter;
    $('.roll',screen).scrollTop=s.scroll;
    if(focus){
      screen.focus({preventScroll:true});
      const bounds=screen.getBoundingClientRect();
      if(zoom&&bounds.height<=innerHeight&&(bounds.bottom>innerHeight||bounds.top<0))
        screen.scrollIntoView({block:'nearest'});
    }
  }
  function drawAll() {
    edition();showNav();states.forEach((_,i)=>draw(i));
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
        if(!panel.hidden)s.scroll=$('.roll',panel).scrollTop;
        draw(i);
      }
      if(s.page==='team')$('[data-act="mark"]',panel).textContent=count(s.country)===20?'Desmarcar todas':'Marcar todas';
    });
  }
  function remember() {
    panels.forEach((p,i)=>{if(!p.hidden)states[i].scroll=$('.roll',p).scrollTop});
    history.replaceState({year,states,zoom,last},'');
  }
  function renderChange(i) {
    history.pushState({year,states,zoom,last},'');
    if(i===undefined)drawAll();else {showNav();draw(i,true)}
  }
  function showCountry(i,c) {
    remember();
    const current=states[i];
    last=c;
    states[i]={...start(),page:'team',country:c,previous:current.page==='index'?current:current.previous};
    renderChange(i);
  }
  function toggleMark(c) {
    const clear=count(c)===20;
    stickers[c].forEach(item=>clear?picks.delete(item.id):picks.add(item.id));
    updateList();
  }
  function navigate(i,action) {
    const s=states[i],c=s.country;
    if(action==='back') {
      remember();
      states[i]=s.previous||start();renderChange(i);
      const focus=$('[data-team="'+c+'"]',panels[i]);
      if(focus)focus.focus({preventScroll:true});
    } else if(action==='review'&&s.page!=='review') {
      remember();states[i]={...start(),page:'review',country:c,previous:s};renderChange(i);
    } else if(action==='next'||action==='prev') {
      const step=action==='next'?1:-1;
      showCountry(i,teams[(teams.indexOf(c)+step+teams.length)%teams.length]);
    } else if(action==='mark')toggleMark(c);
  }
  main.addEventListener('input',e=>{
    if(!e.target.matches('input'))return;
    const screen=e.target.closest('.phone'),i=+screen.closest('article').dataset.panel;
    const s=states[i];s.filter=e.target.value;s.scroll=0;
    $('.results',screen).innerHTML=s.page==='team'?cardGrid(i,s):directory(i,s);
    $('.roll',screen).scrollTop=0;
  });
  function enlarge(n) {
    remember();
    if(zoom&&n&&n!==zoom) {
      const current=states[zoom-1],target=states[n-1];
      if(current.page==='team'&&(target.page!=='team'||target.country!==current.country)) {
        states[n-1]={...start(),page:'team',country:current.country,previous:target.page==='index'?target:null};
      } else if(current.page==='index'&&target.page!=='index')states[n-1]=start();
    }
    zoom=n;showNav();
    states.forEach((s,i)=>{if(!panels[i].hidden)draw(i)});
    remember();
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if(d.year) {
      if(year===d.year)return;
      remember();year=d.year;last='BRA';states=names.map(start);renderChange();return;
    }
    if(d.stage) {
      remember();
      if(zoom&&states[zoom-1].page==='team')last=states[zoom-1].country;
      states=names.map(()=>({...start(),page:d.stage,country:last}));
      renderChange();return;
    }
    if(d.view) {
      enlarge(button.matches('.label')&&zoom?0:+d.view);
      if(button.matches('.label'))button.scrollIntoView({block:'nearest'});
      return;
    }
    const screen=button.closest('.phone');
    if(!screen)return;
    const i=+screen.closest('article').dataset.panel;
    if(d.team||d.switch)showCountry(i,d.team||d.switch);
    else if(d.id) {
      if(picks.has(d.id))picks.delete(d.id);else picks.add(d.id);
      updateList();
    } else if(d.remove) {
      picks.delete(d.remove);updateList();
      ($('[data-remove]',screen)||$('.finish',screen)).focus({preventScroll:true});
    } else if(d.act)navigate(i,d.act);
  });
  window.addEventListener('popstate',event=>{
    if(!event.state)return;
    ({year,states,zoom,last}=event.state);drawAll();
  });
  document.addEventListener('keydown',e=>{
    if(e.target.matches('textarea,input')||!zoom)return;
    if(e.key==='Escape')enlarge(0);
    else if(e.key==='ArrowRight')enlarge(zoom%3+1);
    else if(e.key==='ArrowLeft')enlarge((zoom+1)%3+1);
  });
  drawAll();remember();
})();
