'use strict';
function stepper(s,q){
  return `<div class="quantity">${btn('minus:'+s.id,icon(q===1?'Trash2':'Minus'),'',(q===1?'Remover ':'Diminuir ')+desc(s))}<b>${q}</b>${btn('plus:'+s.id,icon('Plus'),'','Aumentar '+desc(s),disabled(q===99))}</div>`;
}
function spotlight(list,i,mode){
  const {sticker:s,quantity:q}=list[i];
  const edit=mode==='review';
  return `<div class="spotlight field-art">${spark}
    <div class="pair"><b>Copa ${s.edition}</b><small>${i+1} / ${list.length}</small></div>
    <div class="spin">${btn('prev:'+mode,icon('ChevronLeft'),'round','Figurinha anterior',disabled(list.length===1))}
    ${btn('detail:'+s.id,photo(s),'featured','Ampliar '+desc(s))}
    ${btn('next:'+mode,icon('ChevronRight'),'round','Próxima figurinha',disabled(list.length===1))}</div>
    <h2>${esc(label(s))}</h2><p>${esc(s.code)} · ${esc(s.teamName)} ${badge(s)}</p>
    ${edit?stepper(s,q):btn('keep:'+s.id,icon(omitted.has(s.id)?'Plus':'Check')+(omitted.has(s.id)?'Incluir':'Incluída · ×'+q),'include','',press(!omitted.has(s.id)))}
  </div>`;
}
const visibleEntries=()=>entries().filter(i=>reviewFilter==='all'||i.sticker.edition===reviewFilter||reviewFilter==='multi'&&i.quantity>1);
function updateItem(id,n,key){
  const old=selection,oldIdx=reviewIndex;
  selection={...selection};
  if(n<=0)delete selection[id];else selection[id]=Math.min(n,99);
  if(!visibleEntries().length)reviewFilter='all';
  updateBag();render(key);$('.bag b').classList.add('bump');
  const counter=all('.quantity').find(el=>el.querySelector('button')?.dataset.do==='minus:'+id);
  counter?.querySelector('b').classList.add('bump');
  if(n===99)refocus('minus:'+id,main);
  if(n<=0){
    notify(get(id).code+' saiu da lista.',()=>{selection=old;reviewIndex=oldIdx;updateBag();render('minus:'+id)});
    (counter||$('.line .thumb, .cell .thumb, .featured, .empty button',main))?.focus({preventScroll:true});
  }else say(units(count())+' na lista');
}
function reviewItem({sticker:s,quantity:q}){
  return `<article class="${dense?'cell':'line'}">
    ${btn('detail:'+s.id,photo(s),'thumb','Ampliar '+desc(s))}
    <div class="identity"><div><b>${esc(s.code)}</b>${badge(s)}</div>
      <h3>${esc(label(s))}</h3><small>${esc(s.teamName)} · ${s.edition}</small></div>
    ${stepper(s,q)}</article>`;
}
function ticket(){
  return `<section class="ticket">
    <div class="ticket-head field-art"><div><small>MINHA LISTA</small><strong>${count()}</strong><span>${count()===1?'unidade':'unidades'}</span></div>${selectedFan()}</div>
    <div class="ticket-body"><div class="pair"><span>Figurinhas diferentes</span><b>${entries().length}</b></div>
    ${ml?'':`<div class="pair"><span>Valor e disponibilidade</span><b>Sob consulta</b></div>
    ${btn('go:anexos',icon('Paperclip')+(files.length?files.length+(files.length===1?' anexo':' anexos'):'Anexos e observação')+icon('ChevronRight'),'full-row')}`}
    ${note&&!ml?`<p class="note">${esc(note)}</p>`:''}
    </div></section>`;
}
function reviewView(){
  if(!hasList())return heading()+emptyState();
  const list=visibleEntries();
  reviewIndex=Math.max(0,Math.min(reviewIndex,list.length-1));
  const years=AC.editions.filter(y=>entries().some(i=>i.sticker.edition===y));
  const filters=[['all','Todas'],...years.map(y=>[y,y]),['multi','Repetidas']];
  const tabs=`<div class="filters" role="group" aria-label="Filtrar lista">${filters.map(([k,title])=>btn('filter:'+k,title,'','',press(k===reviewFilter))).join('')}</div>`;
  const body=list.length?(focusMode?`<div id="review-piece">${spotlight(list,reviewIndex,'review')}</div><div class="strip">${list.map(({sticker:s},i)=>btn('piece:'+i,photo(s),'',desc(s),press(i===reviewIndex))).join('')}</div>`:
    `<div class="${dense?'shelf':'lines'}">${list.map(reviewItem).join('')}</div>`):
    `<div class="blank">${icon(count()?'ListChecks':'Paperclip')}<p>${count()?'Sem figurinhas neste filtro.':'Seu pedido está nos anexos ou na observação.'}</p>${count()?btn('filter:all','Ver todas','link'):btn('go:anexos','Conferir anexos','link')}</div>`;
  const copy=btn('copy',icon('Copy')+'Copiar lista',ml?'primary':'secondary','',disabled(!hasList()));
  return heading(titles.revisao,ml?'':btn('go:importar',icon('Plus')+'Importar','link'))+
   `<div class="split review"><section>${count()?tabs:''}${body}</section>
   <aside class="sticky">${ticket()}
   <div class="dock review-dock"><div class="mobile-count"><b>${units(count())}</b><small>${codes(entries().length)}</small></div>${ml?'':btn('go:entrega','Ir para entrega'+icon('ArrowRight'),'primary')}${copy}</div></aside></div>`;
}
