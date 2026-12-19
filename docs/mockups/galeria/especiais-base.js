// Gerado por preparar.mjs
(function montarPrancha(){
  'use strict';
  const $ = (sel, base=document) => base.querySelector(sel);
  const $$ = (sel, base=document) => Array.from(base.querySelectorAll(sel));
  const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const brand = $('.studio .brand').outerHTML;
  const main = $('main'), dialog = $('dialog');
  const titles = ['Lista ilustrada','Álbum compacto','Galeria com filtros','Índice por tema','Em destaque'];
  const slugs = ['lista-ilustrada','album-compacto','galeria-com-filtros','indice-por-tema','em-destaque'];
  const symbols = ['spark','estadio','taca','escudo'];
  const query = new URLSearchParams(location.search);
  let year = query.get('copa')==='2022'?'2022':'2026';
  const summaries = ['Códigos e partes lado a lado','Atalhos para cada série','Fotos grandes por série','Uma coleção por tema','Uma imagem por vez'];
  const mobile = matchMedia('(max-width:600px)');
  let chosenView = /^[0-5]$/.test(query.get('modelo')) ? Number(query.get('modelo')) : null;
  const activeView = () => chosenView ?? (mobile.matches ? 1 : 0);
  let view = activeView();
  let groups, items, exhibits, states;
  const picked = new Set();
  const has = p => picked.has(p.id);
  const count = () => items.filter(has).length;
  const find = code => items.find(p=>p.code===code);
  const byGroup = g => items.filter(p=>p.group===g);
  const name = p => p.name.replace(/^(Campeões|País-Sede): /,'').replace(/ \(Parte [12]\)$/,'');
  const full = p => [p.code,name(p),p.part].filter(Boolean).join(' · ');
  const normalize = s => s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const matches = (p,q) => normalize([full(p),p.name,p.series,p.group===3?'Escudo da seleção':''].join(' ')).includes(normalize(q));
  const src = p => year==='2022' ? `../../../public/fotos/${p.id}.webp`
    : `../especiais/fotos/2026/${p.code}.webp`;
  function prepare(){
    groups = [...new Set(especiais[year].map(row=>row[2]))];
    symbols[1] = year==='2022'?'estadio':'bandeira';
    items = especiais[year].map(([code,name,series])=>{
      const group = groups.indexOf(series);
      const part = year==='2026'
        ? ({FWC1:'Parte de cima',FWC2:'Parte de baixo'}[code] || '')
        : /^FWC[2-7]$/.test(code) ? (Number(code.slice(3))%2===0 ? 'Parte de cima':'Parte de baixo') : '';
      return {code,name,series,group,part,id:year+'-'+code};
    });
    exhibits = [];
    for (const p of items){
      if(p.part==='Parte de baixo') exhibits.at(-1).push(p);
      else exhibits.push([p]);
    }
    const feature = year==='2022'?'FWC2':'FWC1';
    states = titles.map((_,i)=>({
      i,page:'index',term:'',group:i===2?(year==='2026'?2:1):0,history:[],
      position:exhibits.findIndex(pair=>pair[0].code===feature)
    }));
  }
  const artwork = code => exhibits.find(pair=>pair.some(p=>p.code===code));
  const composite = pair => '<span class="composite">'+pair.map(photo).join('')+'</span>';

  function photo(p){
    const landscape = year==='2022' ? p.group!==3 && p.code!=='FWC18'
      : p.group===2 || ['FWC1','FWC2','FWC3','FWC5'].includes(p.code);
    return `<img class="photo${landscape?' land':''}" src="${src(p)}" data-code="${p.code}" alt="" draggable="false">`;
  }
  const roll = html => `<div class="roll" tabindex="0">${html}</div>`;
  const list = () => `<button class="basket${count()?' has-items':''}" data-action="list">${icon('lista')}Lista <span data-total>${count()}</span></button>`;
  const part = p => p.part?`<span class="part">${icon('par')}${p.part}</span>`:'';
  const sectionName = s => ({category:groups[s.group],directory:'Especiais',list:'Minha lista'})[s.page];
  function bar(s){
    if(s.page==='index')return `<header class="appbar">${brand}${list()}</header>`;
    return `<header class="appbar"><button class="back" data-action="back">${icon('voltar')}Voltar</button>
      <h2 class="subhead">${sectionName(s)}</h2>${s.page==='list'?'<span class="spacer"></span>':list()}</header>`;
  }
  function banner(i){
    const trio = year==='2022'?['ARG2','FRA2','BRA2']:['FWC6','FWC8','FWC7'];
    const art = code => photo(find(code));
    const collage = (cls,codes) => `<div class="${cls}" aria-hidden="true">${codes.map(art).join('')}</div>`;
    const covers = [
      ()=>collage('fan',year==='2022'?['ARG2','BRA2','FWC18']:['ARG1','BRA1','FWC4']),
      ()=>`<div class="album"><img src="../../../src/escolher/album-${year}.webp" alt=""></div>`,
      ()=>collage('duo',year==='2022'?['FWC18','FWC16']:['BRA1','FWC16']),
      ()=>collage('stack',trio)
    ];
    const shields=byGroup(3).length;
    return `<div class="banner"><div class="headline"><b>${icon('spark')}Copa ${year}</b><h2>Especiais</h2><p>${items.length-shields} especiais · ${shields} escudos</p></div>${covers[i]()}</div>`;
  }
  function search(s){
    const hint = s.page==='category'?'Buscar nesta série':'Buscar por nome ou código';
    return `<div class="tools"><label class="search">${icon('lupa')}<input aria-label="${hint}" type="search" autocomplete="off" spellcheck="false" placeholder="${hint}"></label></div>`;
  }
  function toggle(p,remove=false){
    return `<button class="toggle" data-pick="${p.code}" aria-label="${remove?'Remover ':'Escolher '}${full(p)}" aria-pressed="${has(p)}">${icon(remove?'fechar':has(p)?'check':'mais')}</button>`;
  }
  const preview = p => `<button class="preview" data-photo="${p.code}" aria-label="Ampliar ${full(p)}">${photo(p)}</button>`;
  function line(p,remove=false){
    return `<div class="line">${preview(p)}<div class="bio"><div class="caption"><span class="tag">${p.code}</span>${p.series}</div><b>${name(p)}</b>${part(p)}</div>${toggle(p,remove)}</div>`;
  }
  function joinedLine(pair){
    const p=pair[0];
    const choices=pair.map((item,i)=>`<button data-pick="${item.code}" aria-pressed="${has(item)}" aria-label="${full(item)}">
      <span><b>${item.code}</b><small>${i?'Baixo':'Cima'}</small></span>${icon(has(item)?'check':'mais')}</button>`).join('');
    return `<div class="line joined">
      <button class="preview" data-photo="${p.code}" aria-label="Ver ${name(p)} completo">${composite(pair)}</button>
      <div class="bio"><div class="caption">${icon('par')}2 partes</div><b>${name(p)}</b><div class="choices">${choices}</div></div>
    </div>`;
  }
  const partsCount = pair => pair.some(has) ? pair.filter(has).length+'/2' : '';
  function miniCard(p){
    if(!p.part)return `<button class="thumbnail" data-pick="${p.code}" aria-label="Escolher ${full(p)}" aria-pressed="${has(p)}">${photo(p)}<small>${icon(has(p)?'check':'mais')}${p.code}</small></button>`;
    const pair=artwork(p.code);
    return `<button class="thumbnail" data-photo="${p.code}" aria-label="Ver ${name(p)}: ${pair.map(it=>it.code).join(' e ')}">
      ${composite(pair)}<small>${icon('ampliar')}${p.code}/${pair[1].code.replace('FWC','')}</small>
      <span class="mini-count" data-parts="${p.code}">${partsCount(pair)}</span></button>`;
  }
  function tile(p){
    return `<div class="tile">${preview(p)}<div class="tile-body">${toggle(p)}<span class="tile-code">${p.code}</span><strong>${name(p)}</strong>${part(p)}</div></div>`;
  }
  function highlights(g){
    const preferred = (year==='2022'?
      [['FWC18','FWC2','FWC4','FWC6'],['FWC8','FWC10','FWC13','FWC16'],['FWC21','FWC23','FWC25','FWC29'],['BRA2','ARG2','FRA2','POR2']]:
      [['FWC1','FWC3','FWC4','FWC5'],['FWC6','FWC7','FWC8'],['FWC12','FWC14','FWC16','FWC19'],['BRA1','ARG1','MEX1','CAN1']])[g];
    return preferred.map(find);
  }
  function chapter(g){
    return `<section class="chapter"><div class="section-row"><h3 class="group-name">${icon(symbols[g])}${groups[g]}</h3>
      <button class="see" data-group="${g}" aria-label="Ver ${groups[g]}">Ver ${byGroup(g).length}${icon('proxima')}</button></div>
      <div class="shelf">${highlights(g).map(miniCard).join('')}</div></section>`;
  }
  function selectionCount(g){
    const n=byGroup(g).filter(has).length;
    return n?`${icon('check')}${n} na lista`:'';
  }
  function theme(g){
    const picks=year==='2026' && g===0 ? ['FWC4','00','FWC1'].map(find) : highlights(g).slice(0,3).reverse();
    const art=picks.map(p=>p.part?composite(artwork(p.code)):photo(p)).join('');
    return `<button class="theme" data-group="${g}">
      <span class="bio"><b>${groups[g]}</b><small>${byGroup(g).length} figurinhas</small>
        <span class="selected-count" data-selected="${g}">${selectionCount(g)}</span></span>
      <span class="strip" aria-hidden="true">${art}</span><span class="open-theme">${icon('proxima')}</span></button>`;
  }
  function filters(s){
    return `<div class="filters" role="group" aria-label="Filtrar por tema">${groups.map((label,g)=>
      `<button data-filter="${g}" aria-pressed="${g===s.group}"><span>${icon(symbols[g])}${byGroup(g).length}</span>${label}</button>`).join('')}</div>`;
  }
  function empty(list){
    return `<div class="empty">${icon(list?'lista':'lupa')}<h3>${list?'Sua lista está vazia':'Nenhuma figurinha encontrada'}</h3>
      <p>${list?'Escolha uma figurinha para começar.':'Tente outro nome ou código.'}</p>${list?'':'<button data-action="clear">Limpar busca</button>'}</div>`;
  }
  function searchPool(pool,term){
    // "FWC 2" é um código exato, não um prefixo de FWC20…FWC29.
    const codes=term.toUpperCase().replace(/([A-Z])\s+(?=\d)/g,'$1').split(/[,;\s]+/).filter(Boolean);
    if(codes.length && codes.every(c=>/^(?:[A-Z]{3}\d{1,2}|00)$/.test(c))){
      return pool.filter(p=>codes.includes(p.code));
    }
    return pool.filter(p=>matches(p,term));
  }
  function results(s){
    const q=s.term.trim();
    if(s.page==='list')return items.filter(has).map(p=>line(p,true)).join('')||empty(true);
    if(s.page==='index'&&!q){
      if(s.i===0)return exhibits.map(pair=>pair.length>1?joinedLine(pair):line(pair[0])).join('');
      if(s.i===1)return [3,0,1,2].map(chapter).join('');
      if(s.i===3)return `<div class="section-title"><h3>Escolha um tema</h3><span>${items.length} figurinhas</span></div>${groups.map((_,g)=>theme(g)).join('')}`;
    }
    let pool = s.page==='category'||(s.i===2&&!q) ? byGroup(s.group) : items;
    if(q)pool=searchPool(pool,q);
    if(!pool.length)return empty(false);
    if(s.page==='directory')return pool.map(p=>`<button class="jump" data-jump="${p.code}">${photo(p)}<span class="bio"><b>${name(p)}</b><small>${p.code}${p.part?' · '+p.part:''}</small></span>${icon(has(p)?'check':'proxima')}</button>`).join('');
    if(s.i===2||s.i===1&&s.page==='category')return `<div class="tiles">${pool.map(tile).join('')}</div>`;
    return pool.map(p=>line(p)).join('');
  }
  function parts(pair){
    return `<div class="pair">${pair.map(p=>`<button data-pick="${p.code}" aria-label="Escolher ${full(p)}" aria-pressed="${has(p)}"><span class="mini">${photo(p)}</span>
      <span><b>${p.code}</b><small>${p.part}</small></span>${icon(has(p)?'check':'mais')}</button>`).join('')}</div>`;
  }
  function actionLabel(pair){
    const remaining=pair.filter(p=>!has(p));
    if(!remaining.length)return icon('check')+(pair.length>1?'Remover as duas da lista':'Remover da lista');
    if(pair.length===1)return icon('mais')+'Adicionar à lista';
    return icon('mais')+(remaining.length===2?'Adicionar as duas à lista':`Adicionar ${remaining[0].code} à lista`);
  }
  function gallery(s){
    const pair=exhibits[s.position],p=pair[0],dual=pair.length===2;
    return `<div class="museum"><div class="mast"><h2>Especiais</h2><span>${icon('spark')}Copa ${year}</span></div>
      <div class="stage"><div class="adjacent"><button class="arrow" data-action="prev" aria-label="Destaque anterior">${icon('anterior')}</button>
      <button class="plinth" data-zoom="${p.code}" aria-label="Ampliar ${name(p)}">${pair.map(photo).join('')}<span class="glass">${icon('ampliar')}</span></button>
      <button class="arrow" data-action="next" aria-label="Próximo destaque">${icon('proxima')}</button></div></div>
      <div class="pagination">${String(s.position+1).padStart(2,'0')} / ${exhibits.length}</div></div>
      <div class="tray"><div class="bio"><b>${name(p)}</b><small>${p.series} · ${dual?'2 figurinhas':p.code}</small></div>
      ${dual?parts(pair):''}<button class="wide" data-action="combine" data-bundle="${p.code}" aria-pressed="${pair.every(has)}">${actionLabel(pair)}</button>
      <button class="browse" data-action="directory">${icon('grade')}Ver todas as figurinhas</button></div>`;
  }

  $('.choose-year').innerHTML=['2026','2022'].map(y=>`<button data-year="${y}" aria-label="Copa ${y}">${y}</button>`).join('');
  $('nav').innerHTML=['Comparar',1,2,3,4,5].map((title,i)=>`<button data-view="${i}" aria-label="${i?'Ampliar '+titles[i-1]:'Comparar as cinco propostas'}">${i?title:icon('grade')+'<span>Comparar</span>'}</button>`).join('');
  main.innerHTML=titles.map((title,i)=>`<article><button class="label" data-view="${i+1}"></button><div class="frame">
    <section class="phone v${i+1}" tabindex="-1" aria-label="${title}" data-index="${i}" data-mockup="0${i+1}-${slugs[i]}"></section></div></article>`).join('');
  const phones=$$('.phone');
  const resize=new ResizeObserver(entries=>{
    for(const {target,contentRect} of entries)if(contentRect.width)target.style.setProperty('--scale',contentRect.width/390);
  });
  for(const frame of $$('.frame'))resize.observe(frame);
  function toolbar(){
    document.title='ArenaCards · Figurinhas especiais · Copa '+year;
    $('main').dataset.edition=year;
    for(const b of $$('[data-year]'))b.setAttribute('aria-pressed',b.dataset.year===year);
    for(const b of $$('nav button'))b.setAttribute('aria-pressed',Number(b.dataset.view)===view);
    main.classList.toggle('single',!!view);
    $$('article').forEach((panel,i)=>{
      panel.hidden=!!view&&view!==i+1;
      const label=$('.label',panel);
      label.innerHTML=`<span class="number">0${i+1}</span><span class="copy">${titles[i]}<small>${summaries[i]}</small></span>${icon(view?'grade':'abrir')}`;
      label.setAttribute('aria-label',view?titles[i]+': voltar à comparação':'Ampliar '+titles[i]);
      label.dataset.view=view?'0':String(i+1);
    });
  }
  mobile.addEventListener('change',()=>{view=activeView();toolbar()});
  function draw(s){
    const phone=phones[s.i], start=s.page==='index', review=s.page==='list';
    phone.dataset.page=s.page;
    const filtersHere=s.i===2&&start?filters(s):'';
    const title=review?`<p class="subcount">Copa ${year} · <span data-total-text>${count()}</span> na lista</p>`:start&&s.i!==4?banner(s.i):'';
    phone.innerHTML=bar(s)+(start&&s.i===4?gallery(s):
      roll(title+(review?'':search(s))+filtersHere+`<div class="results">${results(s)}</div>`)+
      (review?'<button class="wide" data-action="back">Continuar escolhendo</button>':''));
    const input=$('input',phone);
    if(input)input.value=s.term;
    const scroller=$('.roll',phone);
    if(input&&scroller){
      const header=$('.banner',scroller);
      scroller.addEventListener('scroll',()=>{
        scroller.classList.toggle('pinned',scroller.scrollTop>(header?header.offsetHeight-28:6));
      },{passive:true});
    }
    if(filtersHere)$('.filters',phone).hidden=!!s.term.trim();
  }
  function changePage(s,page,trigger,group){
    const phone=phones[s.i], scroll=$('.roll',phone);
    s.history.push({page:s.page,term:s.term,group:s.group,top:(scroll||phone).scrollTop,trigger});
    s.page=page;s.term='';
    if(group!==undefined)s.group=group;
    draw(s);phone.scrollTop=0;phone.focus({preventScroll:true});
  }
  function back(s){
    const last=s.history.pop();
    if(!last)return;
    const {top,trigger,...prior}=last;
    Object.assign(s,prior);
    draw(s);
    const phone=phones[s.i];
    ($('.roll',phone)||phone).scrollTop=top;
    ($(trigger,phone)||phone).focus({preventScroll:true});
  }
  function refresh(){
    for(const basket of $$('.basket'))basket.classList.toggle('has-items',!!count());
    for(const counter of $$('[data-total],[data-total-text]'))counter.textContent=count();
    for(const b of $$('[data-pick]')){
      const on=has(find(b.dataset.pick));
      b.setAttribute('aria-pressed',on);
      const mark=$(':scope > svg, :scope > small > svg',b);
      if(!b.closest('[data-page=list]')&&mark)$('use',mark).setAttribute('href',on?'#check':'#mais');
    }
    for(const el of $$('[data-selected]'))el.innerHTML=selectionCount(+el.dataset.selected);
    for(const el of $$('[data-parts]'))el.textContent=partsCount(artwork(el.dataset.parts));
    for(const b of $$('[data-bundle]')){
      const pair=artwork(b.dataset.bundle);
      b.setAttribute('aria-pressed',pair.every(has));
      b.innerHTML=actionLabel(pair);
    }
    for(const s of states){
      if(s.page!=='list'&&s.page!=='directory')continue;
      const panel=phones[s.i],base=$('.results',panel);
      const index=$$('button',base).indexOf(document.activeElement);
      base.innerHTML=results(s);
      if(index>=0){
        const fresh=$$('button',base);
        (fresh[Math.min(index,fresh.length-1)]||$('.wide',panel)||$('input',panel)).focus({preventScroll:true});
      }
    }
    $('#notice').textContent=`Copa ${year}: ${count()} na lista.`;
  }
  function pick(pair){
    const remove=pair.every(has);
    for(const p of pair)remove?picked.delete(p.id):picked.add(p.id);
    refresh();
  }
  function enlarge(pair){
    const p=pair[0],dual=pair.length>1;
    dialog.innerHTML=`<header>Copa ${year} · ${p.series}<button data-action="close" autofocus aria-label="Fechar">${icon('fechar')}</button></header>
      <div class="enlarged${dual?' dual':''}">${pair.map(photo).join('')}</div>
      <div class="bio"><h2 id="detail-title">${name(p)}</h2><small>${dual?'Escolha uma parte ou as duas':p.code}</small></div>
      ${dual?parts(pair):''}<button class="wide" data-bundle="${p.code}" aria-pressed="${pair.every(has)}">${actionLabel(pair)}</button>`;
    dialog.showModal();
  }
  dialog.addEventListener('close',()=>{dialog.replaceChildren()});
  function turn(s,step){
    s.position=(s.position+step+exhibits.length)%exhibits.length;
    draw(s);
    $(`[data-action=${step<0?'prev':'next'}]`,phones[s.i]).focus({preventScroll:true});
    $('#notice').textContent=name(exhibits[s.position][0]);
  }
  function updateSearch(input){
    const phone=input.closest('.phone'),s=states[+phone.dataset.index];
    s.term=input.value;
    const tabs=$('.filters',phone);
    if(tabs)tabs.hidden=!!s.term.trim();
    $('.results',phone).innerHTML=results(s);
    const scroller=$('.roll',phone);
    const header=$('.banner',phone);
    if(scroller.scrollTop)scroller.scrollTop=Math.min(scroller.scrollTop,header?header.offsetHeight:0);
    const num=$$('.results :is(.line,.tile,.jump)',phone).length;
    $('#notice').textContent=s.term.trim()?num+' resultado'+(num===1?'':'s'):'Busca limpa';
  }
  main.addEventListener('input',e=>{if(e.target.type==='search')updateSearch(e.target)});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    if(d.year){
      if(year!==d.year){year=d.year;prepare();toolbar();states.forEach(draw)}
      return;
    }
    if(d.view!==undefined){
      const fromLabel=b.classList.contains('label');
      const old=view;
      chosenView=+d.view;
      view=activeView();
      toolbar();
      if(view)window.scrollTo(0,0);
      if(fromLabel){
        const target=view?phones[view-1]:$$('.label')[old-1];
        target.focus({preventScroll:true});
        if(!view)target.scrollIntoView({block:'start'});
      }
      return;
    }
    if(d.action==='close'){dialog.close();return}
    if(d.pick){pick([find(d.pick)]);return}
    if(d.bundle){pick(artwork(d.bundle));return}
    const phone=b.closest('.phone');
    if(!phone)return;
    const s=states[+phone.dataset.index];
    if(d.photo){enlarge(artwork(d.photo));return}
    if(d.zoom){enlarge(exhibits[s.position]);return}
    if(d.group!==undefined){changePage(s,'category',`[data-group="${d.group}"]`,+d.group);return}
    if(d.filter!==undefined){
      s.group=+d.filter;
      for(const tab of $$('[data-filter]',phone))tab.setAttribute('aria-pressed',tab===b);
      $('.results',phone).innerHTML=results(s);
      const scroll=$('.roll',phone);
      if(scroll.classList.contains('pinned'))scroll.scrollTop=$('.banner',phone).offsetHeight+16;
      return;
    }
    if(d.jump){
      s.position=exhibits.findIndex(pair=>pair.includes(find(d.jump)));
      back(s);return;
    }
    switch(d.action){
      case 'back':back(s);break;
      case 'directory':case 'list':changePage(s,d.action,`[data-action="${d.action}"]`);break;
      case 'prev':turn(s,-1);break;
      case 'next':turn(s,1);break;
      case 'clear':{
        const input=$('input',phone);
        input.value='';updateSearch(input);input.focus();break;
      }
    }
  });
  // Um gesto no cromo troca a imagem sem disparar também o zoom.
  let touchStart;
  main.addEventListener('touchstart',e=>{
    touchStart=e.touches.length===1&&e.target.closest('.stage')?e.touches[0]:null;
  },{passive:true});
  main.addEventListener('touchend',e=>{
    if(!touchStart)return;
    const end=e.changedTouches[0],dx=end.clientX-touchStart.clientX,dy=end.clientY-touchStart.clientY;
    touchStart=null;
    if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.5){
      if(e.cancelable)e.preventDefault();
      turn(states[4],dx<0?1:-1);
    }
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.target.matches('input')||e.altKey||e.ctrlKey||e.metaKey)return;
    const phone=e.target.closest('.phone') || (view?phones[view-1]:null);
    const s=phone&&states[+phone.dataset.index];
    if(e.target.closest('nav') && ['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      const buttons=$$('nav button'),at=buttons.indexOf(e.target.closest('button'));
      const next=buttons[(at+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length];
      next.focus();next.click();return;
    }
    if(s?.i===4&&s.page==='index'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();turn(s,e.key==='ArrowLeft'?-1:1);
    }else if(e.key==='Escape'){
      if(s?.history.length)back(s);
      else if(view)$('nav button').click();
    }
  });
  prepare();toolbar();states.forEach(draw);
})();
