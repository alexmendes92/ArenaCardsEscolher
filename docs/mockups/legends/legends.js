// Galeria independente. Só há marcações de teste, separadas por edição.
(() => {
  const $=(s,root=document)=>root.querySelector(s);
  const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
  const params=new URLSearchParams(location.search);
  const titles=['Lista ilustrada','Quatro versões','Por cor','Por jogador','Cromo em destaque'];
  const colors={base:'Lilás',bordo:'Bordô',bronze:'Bronze',prata:'Prata',ouro:'Ouro'};
  const editions=['2026','2022'];
  let year=editions.includes(params.get('copa'))?params.get('copa'):'2026';
  let zoom=[1,2,3,4,5].includes(+params.get('modelo'))?+params.get('modelo'):matchMedia('(max-width:600px)').matches?1:0;
  const first=()=>year==='2026'?'base':'bordo';
  const variants=()=>[first(),'bronze','prata','ouro'];
  const players=()=>athletes[year];
  const id=(p,r)=>year+'-'+p.code+(r==='base'?'':'-'+r);
  const all=()=>players().flatMap(p=>variants().map(r=>({p,r,key:id(p,r)})));
  const picks=new Set();
  const selected=()=>all().filter(v=>picks.has(v.key));
  const amount=p=>variants().filter(r=>picks.has(id(p,r))).length;
  const init=()=>({page:'index',q:'',r:'ouro',person:0,y:0,previous:null});
  let states=titles.map(init);
  const fold=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const filtered=q=>players().filter(p=>fold([p.name,p.code,p.country,p.team,p.alias].join(' ')).includes(fold(q)));
  const icon=key=>`<svg aria-hidden="true"><use href="#${key}"/></svg>`;
  const brand=$('.brand').outerHTML;
  const main=$('main'),nav=$('nav');
  const src=key=>window.embeddedImages?.[key]||key;
  const flag=p=>`<img class="flag" alt="" src="${src('../../../src/escolher/flags/'+p.flag)}">`;
  const photo=(p,r,lazy=false)=>{
    const key='../../../public/fotos/'+id(p,r)+'.webp';
    return `<img class="photo" alt="" ${lazy?'data-photo':'src'}="${src(key)}">`;
  };
  const shimmer=r=>`<span aria-hidden="true" class="dot ${r}"></span>`;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      const el=entry.target;observer.unobserve(el);
      if(el.isConnected&&el.dataset.photo){el.src=el.dataset.photo;el.removeAttribute('data-photo')}
    }
  },{rootMargin:'120px'});
  function watch(el){
    $$('img[data-photo]',el).forEach(img=>observer.observe(img));
  }
  function release(el){
    $$('img[data-photo]',el).forEach(img=>observer.unobserve(img));
  }
  const search=(s,label='Buscar jogador ou seleção')=>`<label class="search">${icon('lupa')}<input type="search" placeholder="${label}" aria-label="${label}" spellcheck="false" autocomplete="off"></label>`;
  const total=()=>`<span data-total>${selected().length}</span>`;
  const list=()=>`<button data-act="list" class="basket">${icon('lista')}Lista ${total()}</button>`;
  const back=label=>`<button class="back" data-act="back">${icon('voltar')}${label}</button>`;
  const heading=(p,code=false)=>`<div class="bio"><b>${p.name}</b><small>${flag(p)}${p.country}${code?`<span>${p.code}</span>`:''}</small></div>`;
  const roll=html=>`<div class="roll" tabindex="0">${html}</div>`;
  const fan=()=>`<div class="fan">${photo(players()[1],'prata')}${photo(players()[2],first())}${photo(players()[0],'ouro')}</div>`;
  const headingTitle=()=>`<div class="headline"><b>${icon('spark')}Copa ${year}</b><h2>Legends</h2><p>20 jogadores · 4 cores</p></div>`;
  function top(i,s) {
    const art=[
      fan(),
      `<div class="album"><img alt="" src="${src('../../../src/escolher/album-'+year+'.webp')}"></div>`,
      `<div class="duo">${photo(players()[3],s.r)}${photo(players()[2],s.r)}</div>`,
      `<div class="stack">${photo(players()[0],'bronze')}${photo(players()[0],'prata')}${photo(players()[0],'ouro')}</div>`
    ][i];
    return `<div class="banner">${headingTitle()}${art}</div>`;
  }
  const option=(p,r,css,body)=>`<button class="choice ${css} ${r}" aria-label="${p.name} · ${colors[r]}" data-pick="${id(p,r)}" aria-pressed="${picks.has(id(p,r))}">${body}</button>`;
  const tick=()=>`<span class="tick">${icon('check')}</span>`;
  const colored=(p,r,lazy=false)=>option(p,r,'chromecard',`<span class="print">${photo(p,r,lazy)}${tick()}</span><small>${shimmer(r)}${colors[r]}</small>`);
  const palette=s=>`<div class="palette" role="group" aria-label="Cor da figurinha">${variants().map(r=>`<button data-tone="${r}" class="${r}" aria-pressed="${s.r===r}">${shimmer(r)}${colors[r]}</button>`).join('')}</div>`;
  const empty='<p class="empty">Nenhum jogador encontrado. Tente outro nome, código ou seleção.</p>';
  function results(i,s) {
    const rows=filtered(s.q);
    if(!rows.length)return empty;
    return rows.map((p,n)=>{
      const r=variants().findLast(v=>picks.has(id(p,v)))||first();
      if(i===0)return `<section class="line" data-row="${p.code}">
        <div class="art">${photo(p,r,n>3)}</div>
        <div>${heading(p,true)}<div class="dots">${variants().map(v=>option(p,v,'quick',`${shimmer(v)}${tick()}<small>${colors[v]}</small>`)).join('')}</div></div></section>`;
      if(i===1)return `<section class="quartet"><div>${flag(p)}<h3>${p.name}</h3><span>${p.code}</span></div><div class="four">${variants().map(v=>colored(p,v,n>2)).join('')}</div></section>`;
      if(i===2)return option(p,s.r,'tile',`<span class="print">${photo(p,s.r,n>5)}<span class="plus">${icon('mais')}${icon('check')}</span></span>
        <strong>${p.name}</strong><small>${flag(p)}${p.country}</small>`);
      return `<button class="player" data-person="${players().indexOf(p)}">
        <span class="portrait">${photo(p,variants()[players().indexOf(p)%4],n>6)}</span>
        ${heading(p,true)}<span class="number" data-amount="${p.code}">${amount(p)||''}</span>${icon('proxima')}</button>`;
    }).join('');
  }
  function roster(i,s) {
    const picking=s.page==='directory';
    return `${picking?'<h2 class="screen-title">Escolha o jogador</h2>':top(i,s)}
      <div class="tools">${search(s)}</div>
      ${i===2?palette(s):''}
      ${i===3?`<div class="section-title"><h3>Jogadores</h3><span>${filtered(s.q).length}</span></div>`:''}
      ${roll(`<div class="results">${results(i,s)}</div>`)}`;
  }
  const arrow=(a,label)=>`<button class="arrow" data-act="${a}" aria-label="${label}">${icon(a==='prev'?'anterior':'proxima')}</button>`;
  const adjacent=content=>`<div class="adjacent">${arrow('prev','Jogador anterior')}${content}${arrow('next','Próximo jogador')}</div>`;
  function detail(s) {
    const p=players()[s.person];
    return `<div class="player-head"><p>Legends · Copa ${year}</p>${adjacent(heading(p,true))}</div>
      ${roll(`<div class="sheet">${variants().map(r=>colored(p,r)).join('')}</div>`)}
      <button class="wide" data-act="list">${icon('lista')}Minha lista ${total()}</button>`;
  }
  function actionLabel(s) {
    const p=players()[s.person];
    return `${icon(picks.has(id(p,s.r))?'check':'mais')}${picks.has(id(p,s.r))?'Remover':'Adicionar'} · ${colors[s.r]}`;
  }
  function exhibit(s) {
    const p=players()[s.person];
    return `<div class="museum"><div class="mast"><h2>Legends</h2><span>Copa ${year}</span></div>
      <div class="stage">${adjacent(`<div class="plinth">${photo(p,s.r)}</div>`)}</div>
      <div class="pagination">${String(s.person+1).padStart(2,'0')} / 20</div>
      </div>
      <div class="tray">${heading(p,true)}${palette(s)}
        <button class="add wide" data-act="add">${actionLabel(s)}</button>
        <button class="browse" data-act="directory">${icon('pessoas')}Escolher outro jogador</button>
      </div>`;
  }
  function checkout(){
    return `<h2 class="screen-title">Minha lista · ${year}</h2>${roll(`<div class="summary">${selected().map(({p,r,key})=>`<button data-remove="${key}" aria-label="Remover ${p.name} · ${colors[r]}">${photo(p,r,true)}<span><b>${p.name}</b><small>${p.code} · ${shimmer(r)}${colors[r]}</small></span>${icon('fechar')}</button>`).join('')||'<p class="empty">Sua lista de Legends está vazia.</p>'}</div>`)}
      <button class="wide finish" data-act="back">Continuar escolhendo</button>`;
  }
  function bar(i,s){
    const start=s.page==='index',review=s.page==='list';
    return `<header class="appbar">${start?'':back(review?'Voltar':'Legends')}${brand}${review?'<span class="spacer"></span>':list()}</header>`;
  }

  nav.innerHTML=['Comparar','1','2','3','4','5'].map((label,i)=>`<button data-view="${i}">${label}</button>`).join('');
  main.innerHTML=titles.map((name,i)=>`<article data-panel="${i}"><button class="label" data-view="${i+1}"></button>
    <div class="frame"><section class="phone v${i+1}" aria-label="${name}" tabindex="-1"></section></div></article>`).join('');
  const panels=$$('article');
  const resize=new ResizeObserver(entries=>{
    for(const {target,contentRect} of entries)if(contentRect.width)target.style.setProperty('--scale',contentRect.width/390);
  });
  for(const frame of $$('.frame'))resize.observe(frame);
  function toolbar() {
    document.body.dataset.year=year;
    document.title='ArenaCards · Legends · Copa '+year;
    $('.choose-year').innerHTML=editions.map(y=>`<button data-year="${y}" aria-pressed="${year===y}">${y}</button>`).join('');
    main.classList.toggle('single',!!zoom);
    panels.forEach((panel,i)=>{
      panel.hidden=!!zoom&&zoom!==i+1;
      const label=$('.label',panel);
      label.innerHTML=`<span>0${i+1}</span>${titles[i]}${icon(zoom?'fechar':'abrir')}`;
      label.title=zoom?'Voltar à comparação':'Ampliar';
    });
    $$('nav button').forEach((b,n)=>b.setAttribute('aria-pressed',n===zoom));
  }
  function render(i,focus=false) {
    const screen=$('.phone',panels[i]),s=states[i];
    release(screen);
    screen.dataset.page=s.page;screen.dataset.r=s.r;
    const content=s.page==='list'?checkout():s.page==='detail'?detail(s):i===4&&s.page==='index'?exhibit(s):roster(i,s);
    screen.innerHTML=bar(i,s)+content;
    const input=$('input',screen);if(input)input.value=s.q;
    const area=$('.roll',screen);if(area)area.scrollTop=s.y;
    if(!panels[i].hidden)watch(screen);
    if(focus){
      screen.focus({preventScroll:true});
      const bounds=screen.getBoundingClientRect();
      if(zoom&&bounds.height<=innerHeight&&(bounds.bottom>innerHeight||bounds.top<0))screen.scrollIntoView({block:'nearest'});
    }
  }
  function draw(){toolbar();states.forEach((s,i)=>render(i))}
  function sync(key){
    $$('[data-total]').forEach(el=>el.textContent=selected().length);
    $$('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',picks.has(el.dataset.pick)));
    const current=all().find(v=>v.key===key);
    if(current) {
      const {p,r}=current;
      $$('[data-amount="'+p.code+'"]').forEach(el=>el.textContent=amount(p)||'');
      const art=$('[data-row="'+p.code+'"] .art');
      if(art){
        release(art);art.innerHTML=photo(p,picks.has(key)?r:variants().findLast(v=>picks.has(id(p,v)))||first());
      }
    }
    const add=$('.add');if(add)add.innerHTML=actionLabel(states[4]);
    states.forEach((s,i)=>{
      if(s.page==='list'){
        if(!panels[i].hidden)s.y=$('.roll',panels[i]).scrollTop;
        render(i);
      }
    });
  }
  function remember() {
    panels.forEach((panel,i)=>{if(!panel.hidden)states[i].y=$('.roll',panel)?.scrollTop||0});
    history.replaceState({year,states,zoom},'');
  }
  function move(i,next,focus=true){
    remember();states[i]=next;
    history.pushState({year,states,zoom},'');
    render(i,focus);
  }
  function enter(i,page,person=0){
    move(i,{...init(),page,person,previous:states[i]});
  }
  function enlarge(n) {
    remember();zoom=n;draw();remember();
  }
  function switchPlayer(i,n) {
    const s=states[i];
    s.person=(n+players().length)%players().length;s.y=0;render(i);
  }
  function toggle(key){
    if(picks.has(key))picks.delete(key);else picks.add(key);
    sync(key);
  }
  main.addEventListener('input',e=>{
    if(!e.target.matches('input'))return;
    const screen=e.target.closest('.phone'),i=+screen.closest('article').dataset.panel;
    const s=states[i];s.q=e.target.value;s.y=0;
    const box=$('.results',screen);release(box);box.innerHTML=results(i,s);
    if(i===3)$('.section-title span',screen).textContent=filtered(s.q).length;
    $('.roll',screen).scrollTop=0;watch(box);
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    const d=button.dataset;
    if(d.year){
      if(d.year===year)return;
      remember();year=d.year;states=titles.map(init);history.pushState({year,states,zoom},'');draw();return;
    }
    if(d.view){
      enlarge(button.matches('.label')&&zoom?0:+d.view);return;
    }
    const panel=button.closest('article');if(!panel)return;
    const i=+panel.dataset.panel,s=states[i];
    if(d.pick)toggle(d.pick);
    else if(d.tone){
      s.r=d.tone;s.y=0;render(i);
      focusLike(panel,'[data-tone="'+s.r+'"]');
    } else if(d.remove){
      toggle(d.remove);focusLike(panel,'[data-remove],.finish');
    } else if(d.person!==undefined){
      if(i===3)enter(i,'detail',+d.person);
      else move(i,{...s.previous,person:+d.person});
    } else if(d.act==='back'){
      move(i,s.previous||init());
      if(s.page==='detail')focusLike(panel,'[data-person="'+s.person+'"]');
    } else if(d.act==='prev'||d.act==='next'){
      switchPlayer(i,s.person+(d.act==='next'?1:-1));focusLike(panel,'[data-act="'+d.act+'"]');
    } else if(d.act==='add')toggle(id(players()[s.person],s.r));
    else if(d.act==='list'||d.act==='directory')enter(i,d.act);
  });
  function focusLike(panel,selector){
    if(panel.matches(':focus-within')||matchMedia('(pointer:fine)').matches)$(selector,panel)?.focus({preventScroll:true});
  }
  window.addEventListener('popstate',e=>{
    if(e.state){({year,states,zoom}=e.state);draw()}
  });
  document.addEventListener('keydown',e=>{
    if(!zoom||e.target.matches('input'))return;
    if(e.key==='Escape')enlarge(0);
    else if(e.key==='ArrowRight')enlarge(zoom%5+1);
    else if(e.key==='ArrowLeft')enlarge((zoom+3)%5+1);
  });
  draw();remember();
})();
