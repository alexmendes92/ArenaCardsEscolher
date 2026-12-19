'use strict';
const $=(s,base=document)=>base.querySelector(s);
const all=(s,base=document)=>[...base.querySelectorAll(s)];
const main=$('main'),modal=$('dialog'),toast=$('.toast'),picker=$('#picker');
const params=new URLSearchParams(location.search);
const ml=params.getAll('canal').some(c=>c.trim().toLowerCase()==='ml');
const variation=[1,2,3].includes(+params.get('v'))?+params.get('v'):1;
const focusMode=variation===2,dense=variation===3;
const steps={importar:'Importar',anexos:'Anexos',revisao:'Revisar',entrega:'Entrega'};
const titles={importar:'Importar lista',anexos:'Anexos e áudio',revisao:'Revise sua lista',entrega:'Contato e entrega'};
const requested=params.get('tela');
let page=ml?'revisao':Object.hasOwn(steps,requested)?requested:'importar';
const icon=k=>AC.icons[k];
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const btn=(action,content,cls='',label='',attrs='')=>`<button type="button" class="${cls}" data-do="${esc(action)}" ${label?`aria-label="${esc(label)}"`:''} ${attrs}>${content}</button>`;
const press=on=>`aria-pressed="${!!on}"`;
const disabled=on=>on?'disabled':'';
const say=s=>$('#status').textContent=s;
const star='<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0"/></svg>';
const spark=star+star;
const get=id=>AC.stickersById.get(id);
const label=s=>s.name.replace(/ \(Extra Sticker Legend\)$/i,'');
const rarity=s=>s.rarity?AC.rarityLabel(s.rarity):'';
const badge=s=>s.rarity?`<span class="rarity ${s.rarity}">${icon('Sparkles')}${rarity(s)}</span>`:'';
const desc=s=>`${label(s)}, ${s.code}, ${s.edition} ${rarity(s)}`;
function photo(s){
  const id=s.id;
  const src=ampliaveis.has(id)?'../../../public/fotos/md/'+id+'.webp':
    id.startsWith('2026-')&&especiais26.has(id.slice(5))?'../especiais/fotos/2026/'+id.slice(5)+'.webp':
    AC.photos[id]?'../../../public/fotos/'+AC.photos[id]:AC.byId.get(id)?.artwork;
  return `<span class="card" aria-hidden="true"><span>${icon('ImageOff')}${esc(s.code)}</span>${src?`<img src="${src}" alt="" draggable="false">`:''}</span>`;
}
const sample='BRA14, ARG17, POR15 x2\nLM ouro, BRA19, FRA20';
let draft=sample,year='2026',omitted=new Set(),pickIndex=0,reviewIndex=0,reviewFilter='all';
let selection=page==='importar'?{}:{'2026-LM-ouro':1,'2026-BRA14':2,'2026-ARG17':1,'2026-POR15':1,'2026-FRA20':1,'2022-BRA17':2};
const entries=()=>AC.listEntries(selection);
const sum=items=>items.reduce((n,i)=>n+i.quantity,0);
const count=()=>sum(entries());
const units=n=>n+(n===1?' unidade':' unidades');
const codes=n=>n+(n===1?' código':' códigos');
const subtotal=()=>`${codes(entries().length)} · ${units(count())}`;
let files=[],note='',beforeModal='',undo,timer;
const hasList=()=>count()||(!ml&&(files.length||note.trim()));
const fan=(ids=['2026-ARG17','2026-BRA14','2026-POR15'])=>`<div class="fan" aria-hidden="true">${ids.map(id=>photo(get(id))).join('')}${spark}</div>`;
const selectedFan=()=>fan(entries().slice(0,3).map(i=>i.sticker.id));
const heading=(title=titles[page],extras='')=>`<div class="heading"><h1>${title}</h1>${extras}</div>`;
const toolKey=()=>document.activeElement?.dataset.do;
function refocus(key,root=document){
  if(!key)return;
  const node=all('[data-do]',root).find(el=>el.dataset.do===key&&el.offsetWidth&&!el.disabled);
  node?.focus({preventScroll:true});return !!node;
}
function clearToast(){clearTimeout(timer);toast.hidden=true;undo=null}
function notify(text,callback){
  clearToast();undo=callback;
  toast.innerHTML=icon('CircleCheck')+`<span>${esc(text)}</span>`+(callback?btn('undo','Desfazer'):'');
  toast.hidden=false;say(text);timer=setTimeout(clearToast,5300);
}
function pop(title,body){
  clearToast();
  if(!modal.open)beforeModal=toolKey();
  modal.innerHTML=`<div class="pair"><h2 id="dialog-title">${esc(title)}</h2>${btn('close',icon('X'),'round','Fechar')}</div><div class="inside">${body}<div id="dialog-state" role="status"></div></div>`;
  if(!modal.open)modal.showModal();
  modal.querySelector('button').focus({preventScroll:true});
}
function dimiss(){if(modal.open)modal.close()}
function detail(id){
  const s=get(id);
  pop(label(s),`<div class="closeup field-art">${spark}${photo(s)}</div>
    <div class="piece-info"><strong>${esc(s.code)} · Copa ${s.edition}</strong> ${badge(s)}</div>
    <p>${esc(s.teamName)}</p>`);
}
function updateBag(){
  const b=$('.bag');
  b.innerHTML=icon('ShoppingBag')+`<b>${count()}</b>`;
  b.setAttribute('aria-label','Revisar lista: '+units(count()));
}
function header(){
  document.body.dataset.page=page;
  document.body.dataset.style=variation;
  document.title=titles[page]+' · ArenaCards';
  $('[data-do=replay]').innerHTML=icon('RotateCcw')+'<span>Rever animação</span>';
  $('nav').hidden=ml;
  if(!ml)$('nav').innerHTML=Object.entries(steps).map(([key,title],idx)=>
    btn('go:'+key,`<i>${idx+1}</i><span>${title}</span>`,'','',key===page?'aria-current="step"':'')).join('');
  updateBag();
}
function render(key='',motion=false){
  const screen={importar:importView,anexos:mediaView,revisao:reviewView,entrega:deliveryView};
  main.classList.toggle('enter',motion);
  main.innerHTML=screen[page]();
  if(page==='importar')paintImport(false);
  refocus(key,main);
}
function go(next,first=false){
  if(ml)next='revisao';
  if(!Object.hasOwn(steps,next))return;
  if(!first&&page==='anexos'&&started)finishSample();
  beforeModal='';dimiss();clearToast();
  page=next;header();render('',true);
  if(!first){main.focus({preventScroll:true});window.scrollTo(0,0);say(titles[page])}
}
function copyList(){
  const text=ml?AC.formatRequest(entries()):AC.formatQuoteRequest(entries(),{note,files});
  if(!text)return;
  const fallback=()=>{
    pop('Copie sua lista',`<p>Selecione o texto e use a opção de copiar do navegador.</p><textarea class="manual" readonly>${esc(text)}</textarea>`);
    $('.manual').select();
  };
  if(!navigator.clipboard?.writeText)return fallback();
  navigator.clipboard.writeText(text).then(()=>{
    if(modal.open)$('#dialog-state').textContent='Lista copiada.';
    else notify('Lista copiada.');
  }).catch(fallback);
}
const mediaInfo=()=>!ml&&files.length?`<p class="fine">${icon('Paperclip')}${files.length} ${files.length===1?'anexo':'anexos'} · Envie à parte no atendimento.</p>`:'';
const emptyState=()=>`<section class="empty"><img src="cromos.svg" alt=""><h2>Sua lista está vazia</h2><p>${ml?'Nenhuma figurinha para copiar.':'Importe códigos ou inclua uma foto, um áudio ou uma observação.'}</p>${ml?'':btn('go:importar','Importar lista','primary')+btn('go:anexos','Adicionar anexo','link')}</section>`;
