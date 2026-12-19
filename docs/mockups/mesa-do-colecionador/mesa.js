'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),modal=$('dialog'),notice=$('.notice');
const params=new URLSearchParams(location.search);
const ml=params.getAll('canal').some(c=>c.trim().toLowerCase()==='ml');
const compact=matchMedia('(max-width:820px)');
const years=AC.editions;
let scene=(['#busca','#kits'].includes(location.hash)?location.hash.slice(1):params.get('tela'))==='kits'?'kits':'busca';
const titles={busca:'Busca inteligente',kits:'Álbuns e kits'};
const icon=k=>AC.icons[k];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr=(key,value)=>` ${key}="${esc(value)}"`;
const btn=(doIt,content,cls='',label='',extra='')=>`<button type="button" data-do="${esc(doIt)}" class="${cls}"${label?attr('aria-label',label):''} ${extra}>${content}</button>`;
const pressed=b=>`aria-pressed="${b}"`;
const sr=text=>{$('#status').textContent=text};
const cards=[...AC.stickersById.values()].filter(x=>x.collection!=='albums');
const get=id=>AC.stickersById.get(id);
const product=id=>AC.byId.get(id);
const color=s=>s.rarity?AC.rarityLabel(s.rarity):'';
const nameOf=s=>s.name.replace(/ \(Extra Sticker Legend\)$/i,'');
const typeOf=s=>({teams:'Seleções',coca:'Coca-Cola',specials:'Especiais',legends:'Extra Sticker Legend'})[s.collection];
const tagOf=s=>`${s.code} · ${s.edition}${color(s)?' · '+color(s):''}`;
const nameId=id=>product(id)?.shortTitle||nameOf(get(id));
const missingPictures=new Set();
const art=id=>missingPictures.has(id)?'':ampliaveis.has(id)?'../../../public/fotos/md/'+id+'.webp':
  id.startsWith('2026-')&&especiais26.has(id.slice(5))?'../especiais/fotos/2026/'+id.slice(5)+'.webp':
  AC.photos[id]?'../../../public/fotos/'+AC.photos[id]:'';
function sticker(id,style=''){
  const s=get(id),src=art(id);
  return `<span class="sticker ${style}" aria-hidden="true"><span class="no-photo">${icon('ImageOff')}<b>${esc(s.code)}</b></span>${src?`<img alt="" src="${src}" data-picture="${esc(id)}" draggable="false">`:''}</span>`;
}
const twinkle=`<svg class="twinkle" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 0Q17 15 32 16Q17 17 16 32Q15 17 0 16Q15 15 16 0" fill="currentColor"/></svg>`;
const bag=new Map();
const amount=id=>bag.get(id)||0;
const total=()=>[...bag.values()].reduce((n,v)=>n+v,0);
const actionLabel=id=>`${nameId(id)}, ${tagOf(get(id))}`;
const countBtn=(id,cls='')=>btn('toggle:'+id,icon(amount(id)?'Check':'Plus'),'toggle '+cls,
  (amount(id)?'Remover ':'Adicionar ')+actionLabel(id),pressed(amount(id)>0));
const editions=(y,all=false)=>`<div class="years" role="group" aria-label="Copa">${(all?['',...years]:years).map(year=>btn('year:'+year,year||'Todas','',year?'Copa '+year:'Todas as Copas',pressed(y===year))).join('')}</div>`;
function renderHeader(){
  $('.menu').innerHTML=icon('Menu');
  $('.quick').innerHTML=icon('Search');
  $('nav').innerHTML=navItems();
  const n=total();
  $('.bag').innerHTML=icon('ShoppingBag')+'<span>Minha lista</span><b>'+n+'</b>';
  $('.bag').setAttribute('aria-label','Minha lista, '+n+(n===1?' item':' itens'));
}
function navItems(){
  return Object.keys(titles).map(key=>btn('open:'+key,icon(key==='busca'?'Search':'BookOpen')+titles[key],'','',key===scene?'aria-current="page"':'')).join('');
}
function stepper(n,op,max=99){
  return `<div class="quantity">${btn(op+':-1',icon('Minus'),'','Diminuir quantidade',n<=1?'disabled':'')}<b>${n}</b>${btn(op+':1',icon('Plus'),'','Aumentar quantidade',n>=max?'disabled':'')}</div>`;
}
const focusKey=()=>document.activeElement?.dataset.do;
function focusControl(key,parent=document){
  if(!key)return;
  const c=[...parent.querySelectorAll('[data-do]')].find(e=>e.dataset.do===key&&e.offsetWidth&&!e.disabled);
  c?.focus({preventScroll:true});
  return !!c;
}
let previous='',toastTime,undo;
function message(text,change=null){
  clearTimeout(toastTime);undo=change;
  notice.innerHTML=icon('CircleCheck')+`<span>${esc(text)}</span>`+(change?btn('undo','Desfazer'):'');
  notice.hidden=false;sr(text);
  toastTime=setTimeout(hideMessage,4600);
}
function hideMessage(){notice.hidden=true;clearTimeout(toastTime)}
function updateCount(id,n){
  if(n>0)bag.set(id,Math.min(99,n));else bag.delete(id);
  renderHeader();
}
function changeList(id,n,feedback=true){
  const old=amount(id),key=focusKey();
  const fromPreview=!!document.activeElement?.closest('#preview');
  updateCount(id,n);
  if(scene==='busca')results();else updateBuy();
  if(modal.open){
    if(modal.dataset.kind==='bag')review();
    if(modal.dataset.kind==='detail')openSticker();
  }
  const scope=modal.open?modal:fromPreview?$('#preview'):document;
  if(!focusControl(key,scope)){
    if(key?.startsWith('qty:'))focusControl('qty:'+id+':'+(n<=1?'1':'-1'),scope);
    else if(modal.open)modal.querySelector('button')?.focus({preventScroll:true});
  }
  if(feedback){
    const label=product(id)?.shortTitle||get(id).code+(color(get(id))?' '+color(get(id)):'');
    const text=label+' · '+(n>old?amount(id)+' na lista':'Fora da lista');
    if(modal.open)modal.querySelector('[role=status]').textContent=text;
    else message(text,{id,old});
  }
}
function dialog(kind,title,body){
  hideMessage();
  const opened=modal.open,keepScroll=opened&&kind===modal.dataset.kind?modal.querySelector('.contents')?.scrollTop:0;
  if(!opened)previous=focusKey();
  modal.dataset.kind=kind;
  modal.innerHTML=`<div class="dialog-title"><h2 id="dialogTitle">${title}</h2>${btn('close',icon('X'),'close','Fechar')}</div><div class="contents">${body}<div class="dialog-status" role="status"></div></div>`;
  if(!opened)modal.showModal();
  else if(!keepScroll)modal.querySelector('button').focus({preventScroll:true});
  modal.querySelector('.contents').scrollTop=keepScroll||0;
}
function review(){
  const items=AC.listEntries(Object.fromEntries(bag));
  dialog('bag','Minha lista',items.length?`<p class="bag-size">${total()} ${total()===1?'item selecionado':'itens selecionados'}</p>`+
    items.map(({sticker:s,quantity:n})=>{
      const p=product(s.id);
      return `<div class="bag-item">${p?miniProduct(p):sticker(s.id)}
      <div><strong>${esc(nameId(s.id))}</strong><p>${p?'Copa '+s.edition:tagOf(s)}</p>${stepper(n,'qty:'+s.id)}</div>
      ${btn('remove:'+s.id,icon('Trash2'),'remove','Remover '+actionLabel(s.id))}</div>`;
    }).join('')+`<div class="review-action">${btn('copy',icon('Copy')+'Copiar lista','primary')}<div id="manual"></div></div>`:
    `<div class="empty">${icon('ShoppingBag')}<h3>Sua lista está vazia</h3><p>Escolha uma figurinha, um álbum ou um kit.</p>${btn('close','Continuar escolhendo','primary')}</div>`);
}
async function copyList(){
  const text=AC.formatRequest(AC.listEntries(Object.fromEntries(bag)));
  try{
    await navigator.clipboard.writeText(text);
    if(modal.dataset.kind==='bag')modal.querySelector('[role=status]').textContent='Lista copiada.';
  }catch{
    const fallback=$('#manual');
    if(!fallback)return;
    fallback.innerHTML=`<label>Copie o texto selecionado:<textarea readonly>${esc(text)}</textarea></label>`;
    fallback.querySelector('textarea').select();
  }
}
