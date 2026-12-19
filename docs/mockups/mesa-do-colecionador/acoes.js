'use strict';
const fieldObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.target.isConnected)document.body.classList.toggle('past-search',!entry.isIntersecting&&entry.boundingClientRect.top<70);
  }
},{rootMargin:'-70px 0px 0px 0px'});
function focusSearch(){
  window.scrollTo(0,0);
  const field=$('.search input');
  field.focus({preventScroll:true});field.select();
}
const paint=()=>{
  fieldObserver.disconnect();
  document.body.classList.remove('past-search');
  document.title=titles[scene]+' · ArenaCards';
  document.body.dataset.scene=scene;
  renderHeader();
  if(scene==='kits')kitScreen();else searchScreen();
};
function setText(text,focus=false){
  query.text=text;query.limit=12;query.selected=null;
  const field=$('.search input');
  if(field.value!==text)field.value=text;
  results();
  if(focus)field.focus({preventScroll:true});
}
function setting(key,value){
  const trigger=focusKey();
  if(scene==='kits'){
    kit[key]=value;
    if(!choices().some(p=>p.finish===kit.finish)&&kit.mode!=='kit')kit.finish='dura';
    kit.quantity=1;
    kitScreen();
    sr(current().fullName+' · Copa '+kit.year);
  }else{
    query[key]=value;query.limit=12;
    if(key!=='type')filters();
    results();
  }
  focusControl(trigger,main);
}
function act(action){
  const [cmd,arg,delta]=action.split(':');
  if(cmd!=='undo')hideMessage();
  switch(cmd){
    case 'find':return focusSearch();
    case 'menu':return dialog('menu','Coleção',`<div class="menu-list">${navItems()}</div>`);
    case 'close':return modal.close();
    case 'open':{
      if(modal.open){previous='';modal.close()}
      if(scene==='busca'&&arg===scene)return focusSearch();
      scene=arg;paint();main.focus({preventScroll:true});window.scrollTo(0,0);
      const url=new URL(location.href);url.searchParams.set('tela',arg);
      if(ml)url.searchParams.set('canal','ml');
      url.hash='';
      try{history.replaceState(null,'',url.href)}
      catch{history.replaceState(null,'','#'+arg)}
      return;
    }
    case 'year':return setting('year',arg);
    case 'bag':return review();
    case 'clear':return setText('',true);
    case 'try':return setText(arg,true);
    case 'unfilter':
      query.year='';query.type='';query.limit=12;filters();results();$('.search input').focus({preventScroll:true});return;
    case 'more':{
      const before=$('#results').querySelectorAll('article').length;
      query.limit+=12;results();
      $('#results').querySelectorAll('article')[before]?.querySelector('button')?.focus();return;
    }
    case 'detail':
      query.selected=arg;results();focusControl(action);
      if(compact.matches)openSticker();
      else sr('Em destaque: '+actionLabel(arg));
      return;
    case 'enlarge':return dialog('large',esc(nameId(arg)),`<div class="large">${sticker(arg)}<p>${tagOf(get(arg))}</p></div>${compact.matches?btn('back-detail','Voltar aos detalhes','more'):''}`);
    case 'back-detail':return openSticker();
    case 'toggle':
      query.selected=arg;return changeList(arg,amount(arg)?0:1);
    case 'qty':return changeList(arg,amount(arg)+Number(delta),false);
    case 'remove':return changeList(arg,0);
    case 'undo':
      if(undo){
        const {id,old}=undo;
        changeList(id,old,false);
        message('Alteração desfeita.');
        focusControl(scene==='kits'?'add':'toggle:'+id);
      }
      return;
    case 'copy':return copyList();
    case 'compare':return compareKits();
    case 'zoom':return dialog('product',esc(current().shortTitle),showcase(current(),true));
    case 'bindings':{
      const selected=$('.bindings [aria-pressed=true]');
      selected.focus({preventScroll:true});selected.scrollIntoView({block:'center'});return;
    }
    case 'finish':case 'mode':
      if(modal.open){previous=action;modal.close()}
      return setting(cmd,arg);
    case 'step':kit.quantity+=Number(arg);updateBuy();focusControl(action)||focusControl('add');return;
    case 'add':{
      const p=current(),n=amount(p.id)+kit.quantity;
      kit.quantity=1;return changeList(p.id,n);
    }
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-do]');
  if(btn)return act(btn.dataset.do);
  if(e.target===modal){
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  }
});
document.addEventListener('input',e=>{
  if(e.target.matches('.search input')&&!e.isComposing)setText(e.target.value);
});
document.addEventListener('change',e=>{
  if(e.target.matches('.type-filter select'))setting('type',e.target.value);
});
document.addEventListener('keydown',e=>{
  if(modal.open||scene!=='busca')return;
  const field=$('.search input');
  if(e.target===field){
    if(['ArrowDown','Enter'].includes(e.key)&&!e.isComposing){
      e.preventDefault();$('#results button.pick,#results button.piece,#results .empty button')?.focus();
    }
    if(e.key==='Escape'){e.preventDefault();setText('')}
  }else if(e.key==='/'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();focusSearch()}
});
modal.addEventListener('close',()=>{if(!modal.open){modal.replaceChildren();focusControl(previous)}});
document.addEventListener('error',e=>{
  const img=e.target;
  if(img.tagName!=='IMG')return;
  img.hidden=true;
  if(img.dataset.picture){
    missingPictures.add(img.dataset.picture);
    const spot=img.closest('.spot');
    if(spot){
      spot.querySelector('.magnify').hidden=true;
      if(!spot.querySelector('small'))spot.insertAdjacentHTML('beforeend','<small>Foto indisponível</small>');
    }
  }
  if(img.parentElement.classList.contains('cover')){
    img.parentElement.classList.add('unavailable');
    img.parentElement.innerHTML=icon('ImageOff')+'Capa indisponível';
  }
},true);
paint();
