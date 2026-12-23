'use strict';
const $=s=>document.querySelector(s);
const studio=$('#workspace'),rail=$('#rail'),dialog=$('dialog');
const narrow=matchMedia('(max-width:760px)');
const onlyML=new URLSearchParams(location.search).getAll('canal').some(x=>x.trim().toLowerCase()==='ml');
const areas=onlyML?library.filter(a=>a.id==='ml'):library;
// Números públicos da galeria (começam em 1). Links com versão explícita continuam prioritários.
const referencias={
  'boas-vindas':1, principal:8, paises:7, regulares:8, especiais:1, legends:2, coca:1, detalhes:4,
  busca:1, kits:1, importar:9, anexos:4, revisao:8, entrega:8, cotacao:1, protocolo:1,
  conta:3, acesso:1, album:1, ml:10, ajuda:8, estados:4, admin:3
};
for(const area of areas){
  const preferred=referencias[area.id]-1;
  if(area.versions[preferred])area.featured=preferred;
}
const num=n=>String(n).padStart(2,'0');
const label=n=>n===1?'1 versão':`${n} versões`;
const modes={compare:['Columns2','Comparar'],phone:['Smartphone','Mobile'],desktop:['Monitor','Desktop'],ab:['ArrowLeftRight','A/B']};
const groups=['Entrada e catálogo','Lista e cotação','Conta e coleção','Canais e suporte'];
const group=i=>onlyML||i>=19?3:i>=16?2:i>=10?1:0;
const section=i=>groups[group(i)];
const press=active=>`aria-pressed="${active}"`;
const tool=(id,pic,name,extra='')=>`<button data-action="${id}" aria-label="${name}" title="${name}" ${extra}>${icons[pic]}</button>`;
const size={phone:[390,844],desktop:[1440,900]};
const note=$('#announcement');
let item,index,version,other,mode,expanded='',previousFocus;
let abDevice='phone';
const frames={};
function removePane(pane){
  observer.unobserve(pane.querySelector('.viewport'));
  pane.remove();
}
const idOf=k=>k==='b'?other:version;
const deviceOf=k=>k==='a'||k==='b'?abDevice:k;
const optionList=n=>item.versions.map((v,i)=>`<option value="${i}" ${i===n?'selected':''}>${i===item.featured?'★ ':''}${num(i+1)} · ${v.name}</option>`).join('');
function versionPicker(n,id,caption){
  return `<label class="picker" title="${item.versions[n].name}">
    <select id="${id}" aria-label="${caption}">${optionList(n)}</select>${icons.ChevronDown}</label>`;
}
function setButton(selector,pic,text=''){
  $(selector).innerHTML=icons[pic]+(text?`<span>${text}</span>`:'');
}
setButton('#menu','PanelLeft');setButton('#close-nav','X');setButton('#find','Search','Buscar');
$('#find').insertAdjacentHTML('beforeend','<kbd>/</kbd>');
setButton('#help','CircleHelp');setButton('#reset','RotateCcw','Reiniciar telas');
setButton('#prev','ChevronLeft');setButton('#next','ChevronRight');
$('#amount').textContent=areas.length;
$('#areas').innerHTML=areas.map((a,i)=>`${i===0||group(i)!==group(i-1)?`<h2>${section(i)}</h2>`:''}
  <button data-area="${i}" title="${a.title} · ${label(a.versions.length)}">
  ${icons[a.icon]}<span>${a.title}</span><b>${a.versions.length}</b></button>`).join('');
$('.modes').innerHTML=Object.entries(modes).map(([key,[pic,title]])=>
  `<button data-mode="${key}" ${key==='ab'?'title="Comparar duas versões da mesma área"':''}>${icons[pic]}${title}</button>`).join('');
$('#prev').parentElement.hidden=onlyML;
$('#menu').setAttribute('aria-expanded',String(!narrow.matches));
function path(a,v=0,m=mode,b=0){
  const suffix=m==='ab'?`/${b+1}/${abDevice}`:'';
  return '#'+a.id+'/'+(v+1)+'/'+m+suffix;
}
function select(a,v=a.featured??0,m=mode,b=(v+1)%a.versions.length){
  if(m==='ab'&&a.versions.length<2)m='compare';
  const hash=path(a,v,m,b);
  if(hash!==location.hash)location.hash=hash;
  else route();
}
function route(){
  const [slug,v,m,b,device]=location.hash.slice(1).split('/');
  const last=item;
  item=areas.find(a=>a.id===slug)||areas[0];
  index=areas.indexOf(item);
  const valid=n=>Number.isInteger(n)&&n>=0&&n<item.versions.length;
  version=valid(Number(v)-1)?Number(v)-1:(item.featured??0);
  other=valid(Number(b)-1)&&Number(b)-1!==version?Number(b)-1:(version+1)%item.versions.length;
  mode=Object.hasOwn(modes,m)?m:narrow.matches?'phone':'compare';
  if(mode==='ab'&&item.versions.length===1)mode='compare';
  if(mode==='ab')abDevice=device==='desktop'?'desktop':'phone';
  if(last!==item){
    expanded='';
    for(const pane of Object.values(frames))removePane(pane);
    for(const k of Object.keys(frames))delete frames[k];
    window.scrollTo(0,0);
  }
  closeDialog();
  update();
  const current=$('#areas [aria-current]');
  const box=current.getBoundingClientRect(),viewport=$('#areas').getBoundingClientRect();
  if(box.bottom>viewport.bottom||box.top<viewport.top)current.scrollIntoView({block:'nearest'});
}
function update(){
  const focus=document.activeElement;
  const oldID=focus.tagName==='SELECT'?focus.id:null;
  const key=focus.closest('.pane')?.dataset.key, action=focus.dataset.action;
  document.title=item.title+' · Galeria ArenaCards';
  $('h1').textContent=item.title;
  $('#eyebrow').textContent=`${section(index)}  /  ${num(index+1)} de ${num(areas.length)}`;
  document.querySelectorAll('[data-area]').forEach(btn=>{
    if(+btn.dataset.area===index)btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  });
  document.querySelectorAll('.modes [data-mode]').forEach(btn=>{
    btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
    btn.disabled=btn.dataset.mode==='ab'&&item.versions.length<2;
    if(btn.dataset.mode==='ab')btn.title=btn.disabled?'Esta área tem apenas uma versão':'Comparar duas versões';
  });
  let bar=$('#versions');
  if(!bar){
    bar=document.createElement('div');bar.id='versions';$('.controls').after(bar);
  }
  const active=item.versions[version],many=item.versions.length>1,ab=mode==='ab';
  bar.innerHTML=ab?`<span>${icons.Layers} Duas versões independentes</span>
    <button data-action="change-device">${icons[abDevice==='phone'?'Monitor':'Smartphone']} ${abDevice==='phone'?'Ver no desktop':'Ver no celular'}</button>`:
    `<div class="variant">${many?`<span>${version!==item.featured?'<button data-action="chosen">Ver escolha</button>':'Referência do site'}</span>${versionPicker(version,'version','Escolher versão')}
    ${tool('back-version','ChevronLeft','Versão anterior')}${tool('next-version','ChevronRight','Próxima versão')}`:`${icons.Layers}<b>${active.name}</b>`}</div>
    <a target="_blank" rel="noopener" href="${active.source}">Abrir estudo original ${icons.ArrowUpRight}</a>`;
  const wanted=ab?['a','b']:mode==='compare'?['desktop','phone']:[mode];
  if(!wanted.includes(expanded))expanded='';
  document.body.classList.toggle('expanded',!!expanded);
  studio.dataset.mode=mode;
  studio.dataset.device=abDevice;
  for(const [k,p] of Object.entries(frames)){
    if(!wanted.includes(k)){
      // Conservar a tela principal ao alternar apenas o tamanho de visualização.
      if((k==='a'||k==='b')!==ab){removePane(p);delete frames[k];}
      else p.hidden=true;
    }
  }
  for(const k of wanted){
    const v=item.versions[idOf(k)];
    const device=deviceOf(k);
    let pane=frames[k];
    if(!pane){
      pane=document.createElement('section');pane.className='pane';pane.dataset.key=k;
      pane.innerHTML='<div class="pane-top"></div><div class="viewport"><div class="bounds"></div></div>';
      frames[k]=pane;
      if(k==='desktop')studio.prepend(pane);else studio.append(pane);
      observer.observe(pane.querySelector('.viewport'));
    }
    pane.hidden=!!expanded&&expanded!==k;
    const [w,h]=size[device],phone=device==='phone';
    const title=phone?'Mobile':v.adapted?'Desktop adaptado':'Desktop';
    const url=v[device];
    const top=pane.querySelector('.pane-top');
    const controls=ab?`<b class="letter" title="${title}">${k.toUpperCase()}</b>${versionPicker(idOf(k),'version-'+k,'Versão '+k.toUpperCase())}`:
      `<b>${icons[phone?'Smartphone':'Monitor']}${title}</b><small>${w} × ${h}</small>`;
    top.innerHTML=`${controls}<div class="actions">
      ${tool('zoom',pane.classList.contains('zoom')?'Shrink':'ZoomIn',pane.classList.contains('zoom')?'Ajustar tela':'Ver em tamanho real',press(pane.classList.contains('zoom')))}
      ${tool('expand',expanded?'Minimize2':'Maximize2',expanded?'Voltar à galeria':'Ampliar '+title)}
      <a href="${url}" target="_blank" rel="noopener" aria-label="Abrir ${title} em outra aba" title="Abrir em outra aba">${icons.ArrowUpRight}</a></div>`;
    const bounds=pane.querySelector('.bounds');
    if(bounds.dataset.url!==url){
      const frame=document.createElement('iframe');
      frame.title=`${title} · ${item.title} · ${v.name}`;
      frame.width=w;frame.height=h;
      frame.referrerPolicy='no-referrer';
      frame.src=url;bounds.dataset.url=url;
      bounds.replaceChildren(frame);
      pane.querySelector('.viewport').scrollTo(0,0);
    }
    pane.dataset.device=device;
    fit(pane);
  }
  const adapted=mode!=='phone'&&(ab?abDevice==='desktop'&&(active.adapted||item.versions[other].adapted):active.adapted);
  $('#tip').innerHTML=icons.Info+(adapted?'Desktop adaptado para a galeria a partir do estudo mobile.':
    'Protótipos locais · Cada tela tem seu próprio estado. Nada é enviado.');
  note.textContent=item.title+' · '+active.name;
  if(oldID)document.getElementById(oldID)?.focus({preventScroll:true});
  else if(action)(key?frames[key]:bar)?.querySelector(`[data-action="${action}"]`)?.focus({preventScroll:true});
}
function fit(pane){
  if(pane.hidden||!pane.isConnected)return;
  const box=pane.querySelector('.viewport'),frame=box.querySelector('iframe');
  if(!frame||!box.clientWidth)return;
  const w=+frame.width,h=+frame.height;
  const zoom=pane.classList.contains('zoom');
  const scale=zoom?1:Math.min(1,box.clientWidth/w,box.clientHeight/h);
  const bounds=frame.parentElement;
  bounds.style.width=w*scale+'px';
  bounds.style.height=h*scale+'px';
  frame.style.transform=`scale(${scale})`;
}
const observer=new ResizeObserver(entries=>{
  for(const entry of entries)fit(entry.target.closest('.pane'));
});
function openDialog(title,html,cls){
  previousFocus=document.activeElement;
  dialog.className=cls;
  dialog.innerHTML=`<div class="dialog-top"><h2 id="modal-heading">${title}</h2>${cls==='drawer'?'':tool('close','X','Fechar')}</div>`+html;
  dialog.showModal();
}
function closeDialog(){
  if(!dialog.open)return;
  if(dialog.contains(rail))$('.layout').prepend(rail);
  dialog.close();dialog.replaceChildren();
  $('#menu').setAttribute('aria-expanded',String(!narrow.matches&&!document.body.classList.contains('collapsed')));
  previousFocus?.focus({preventScroll:true});
}
const normalize=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
function results(q){
  const term=normalize(q.trim());
  const found=[];
  areas.forEach((a,i)=>{
    if(normalize(a.title).includes(term))found.push({i,a,n:-1});
    else a.versions.forEach((v,n)=>{
      if(normalize(a.title+' '+v.name).includes(term))found.push({i,a,n});
    });
  });
  $('#matches').innerHTML=found.map(({i,a,n})=>`<button data-area="${i}" data-version="${n<0?(a.featured??0):n}">${icons[a.icon]}
    <span>${a.title}<small>${n<0?label(a.versions.length):a.versions[n].name}</small></span>${icons.ArrowRight}</button>`).join('')||
    '<p>Nenhuma área ou versão encontrada. Tente outro nome.</p>';
}
function search(){
  openDialog('Buscar mockups',`<input type="search" id="query" placeholder="Área ou versão" aria-label="Área ou versão" autocomplete="off"><div id="matches"></div>`,'search');
  results('');$('#query').focus();
  $('#query').oninput=e=>results(e.target.value);
  $('#query').onkeydown=e=>{
    if(e.key==='Enter')$('#matches button')?.click();
    if(e.key==='ArrowDown'){$('#matches button')?.focus();e.preventDefault();}
  };
}
function help(){
  openDialog('Como comparar',`<section class="guide">
    <h3>Comparar</h3><p>Veja a mesma proposta em 390 × 844 e 1440 × 900. “Desktop adaptado” identifica uma leitura criada para a galeria a partir de um estudo mobile. Use “Abrir estudo original” para consultar a prancha sem alterações.</p>
    <h3>A/B</h3><p>Escolha duas versões da mesma área para comparar no celular ou no desktop.</p>
    <h3>Interagir</h3><p>Cada tela é navegável e independente. Alterar a versão reinicia essa prévia. Use a lupa para ver em tamanho real e as setas diagonais para ampliar.</p>
    <p>Pressione <kbd>/</kbd> para buscar ou <kbd>Esc</kbd> para voltar à galeria quando o foco estiver fora do protótipo.</p></section>`,'help');
}
function menu(){
  if(narrow.matches){
    openDialog('Áreas da galeria','','drawer');dialog.append(rail);
    $('#menu').setAttribute('aria-expanded','true');
    const current=$('#areas [aria-current]');current.focus();current.scrollIntoView({block:'nearest'});
  }else $('#menu').setAttribute('aria-expanded',String(!document.body.classList.toggle('collapsed')));
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button');
  if(e.target.closest('.skip')){e.preventDefault();$('#comparacao').focus();return;}
  if(e.target===dialog){
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();
  }
  if(!el)return;
  const d=el.dataset;
  if(d.area!==undefined)return select(areas[+d.area],d.version===undefined?undefined:Number(d.version));
  if(d.mode)return select(item,version,d.mode,other);
  const pane=el.closest('.pane');
  switch(d.action||el.id){
    case 'chosen':return select(item,item.featured);
    case 'menu':return menu();
    case 'find':return search();
    case 'help':return help();
    case 'close-nav':case 'close':return closeDialog();
    case 'prev':case 'next':return select(areas[(index+(el.id==='next'?1:-1)+areas.length)%areas.length]);
    case 'back-version':case 'next-version':{
      const n=item.versions.length;
      return select(item,(version+(d.action==='next-version'?1:n-1))%n);
    }
    case 'change-device':abDevice=abDevice==='phone'?'desktop':'phone';return select(item,version,mode,other);
    case 'reset':
      for(const p of Object.values(frames))p.querySelector('.bounds').dataset.url='';
      update();note.textContent='Telas reiniciadas.';return;
    case 'expand':expanded=expanded?'':pane.dataset.key;break;
    case 'zoom':pane.classList.toggle('zoom');pane.querySelector('.viewport').scrollTo(0,0);break;
    default:return;
  }
  update();
});
document.addEventListener('change',e=>{
  if(!e.target.matches('.picker select'))return;
  const n=+e.target.value;
  if(e.target.id==='version-b')select(item,n===version?other:version,mode,n);
  else select(item,n,mode,n===other?version:other);
});
dialog.addEventListener('cancel',e=>{
  e.preventDefault();
  if($('#query')?.value){$('#query').value='';results('');$('#query').focus();}
  else closeDialog();
});
document.addEventListener('keydown',e=>{
  if(dialog.open)return;
  if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();search();}
  if(e.key==='Escape'&&expanded){expanded='';update();}
});
narrow.addEventListener('change',()=>{
  closeDialog();$('#menu').setAttribute('aria-expanded',String(!narrow.matches&&!document.body.classList.contains('collapsed')));
});
window.addEventListener('hashchange',route);
route();
