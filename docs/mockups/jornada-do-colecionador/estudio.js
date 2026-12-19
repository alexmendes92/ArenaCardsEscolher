'use strict';
// A moldura e as telas compartilham apenas o estado desta aba.
const $ = selector => document.querySelector(selector);
const studio = $('#studio'), frame = $('#frame'), main = $('main'), dialog = $('dialog');
const brand = $('#brand').innerHTML, icon = name => AC.icons[name];
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const num = n => String(n).padStart(2,'0');
const units = n => n === 1 ? '1 unidade' : `${n} unidades`;
const sum = rows => rows.reduce((n,row) => n + row.quantity, 0);
const btn = (action,text,cls='',label='',attrs='') =>
  `<button type="button" data-do="${esc(action)}" class="${cls}" ${label ? `aria-label="${esc(label)}" title="${esc(label)}"` : ''} ${attrs}>${text}</button>`;
const ib = (act,name,label,cls='') => btn(act,icon(name),'square '+cls,label);
const pressed = active => `aria-pressed="${active}"`;
const option = (id,label,active) => `<option value="${esc(id)}" ${active===id?'selected':''}>${esc(label)}</option>`;
const tabs = (key,options,value,label) => `<div class="tabs" role="group" aria-label="${label}">${Object.entries(options).map(([id,name]) =>
  btn(key+':'+id,name,'','',pressed(value===id))).join('')}</div>`;
const head = (title,desc='',over='') => `<div class="heading">${over?`<div class="over">${over}</div>`:''}<h1>${title}</h1>${desc?`<p>${desc}</p>`:''}</div>`;
const hint = (text,type='info') => `<div class="hint ${type}" ${type==='error'?'role="alert"':''}>${icon(type==='ok'?'CircleCheck':type==='info'?'Info':'CircleAlert')}<div>${text}</div></div>`;
const img = (src,alt='',cls='') => `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}">`;
const scenes = [
  ['kits','Álbuns e kits','BookOpen','Comparar capas e conteúdo'],
  ['importar','Importação de lista','ClipboardPaste','Conferir códigos de várias Copas'],
  ['anexos','Anexos e áudio','Paperclip','Preparar arquivos e gravações'],
  ['entrega','Contato e entrega','Truck','Escolher envio ou retirada'],
  ['cotacao','Finalização da cotação','Send','Conferir e simular a solicitação'],
  ['protocolo','Confirmação e protocolo','TicketCheck','Consultar o recibo da simulação'],
  ['acesso','Autenticação','LockKeyhole','Solicitar código ou seguir como visitante'],
  ['album','Meu Álbum','BookMarked','Marcar coladas e controlar repetidas'],
  ['ml','Mercado Livre','Copy','Revisar e copiar a lista'],
  ['estados','Estados de erro e vazio','WifiOff','Experimentar a recuperação'],
  ['admin','Administração','SlidersHorizontal','Editar e revisar preços fictícios']
];
const params = new URLSearchParams(location.search);
const fixedML = AC.isMercadoLivreChannel(location.search);
const allowed = () => scenes.filter(([id])=> !fixedML || ['kits','importar','album','ml','estados'].includes(id));
const narrow = matchMedia('(max-width: 760px)');
let isolated = params.has('tela'), mobile = false, page, ml;
const sample = () => ({'2026-BRA14':1,'2026-POR15':1,'2022-BRA10':2});
const example = 'BRA14, BRA19, BRA99\n2x POR15\n\nCopa 2022:\nARG10, BRA1';
const state = {
  list:sample(),year:'2026',filter:'all',draft:example,base:'2026',note:'',files:[],
  method:'documents',auth:'start',user:false,issue:'empty'
};
const entries = () => AC.listEntries(state.list);
const count = () => sum(entries());
const material = () => !ml && (state.files.length || state.note.trim());
const hasItems = () => !!(count() || material());
const message = () => ml ? AC.formatRequest(entries()) : AC.formatQuoteRequest(entries(),state);
const labelFor = s => s.name.replace(' (Extra Sticker Legend)','') + (s.rarity?' · '+AC.rarityLabel(s.rarity):'');
const photo = (s,missing=false) => {
  const src = AC.byId.get(s.id)?.artwork || (AC.photos[s.id] && '../../../public/fotos/'+AC.photos[s.id]);
  return `<span class="photo">${src && !missing ? img(src) : ''}<span ${src&&!missing?'hidden':''}>${esc(s.code)}</span></span>`;
};
document.addEventListener('error',e=>{
  const target=e.target;
  if(target instanceof HTMLImageElement){
    if(target.parentNode.classList.contains('photo')) target.nextElementSibling.hidden=false;
    target.hidden=true;
  }
},true);
const years = (id,value) => `<select id="${id}" aria-label="Edição da Copa">${AC.editions.map(y=>option(y,'Copa '+y,value)).join('')}</select>`;
let toastTimer;
function toast(text) {
  clearTimeout(toastTimer);
  const node = dialog.open ? $('#notice') : $('#toast');
  node.textContent=text;
  toastTimer=setTimeout(()=>node.textContent='',3400);
}
let opener;
function pop(title,content,wide=false) {
  if(!dialog.open) opener=document.activeElement;
  dialog.className=wide?'wide':'';
  dialog.innerHTML=`<div class="dhead"><h2 id="d-title" tabindex="-1">${title}</h2>${ib('close','X','Fechar')}</div><div class="dcontent">${content}</div><div id="notice" role="status"></div>`;
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  $('#d-title').focus({preventScroll:true});
}
function closePop() {
  if(dialog.open) {
    dialog.close();
    dialog.replaceChildren();
    if(opener?.isConnected) opener.focus({preventScroll:true});
  }
}
function focusAction(key,area=document) {
  if(!key) return;
  const target=[...area.querySelectorAll('[data-do]')].find(el=>el.dataset.do===key);
  (target|| (dialog.open ? $('#d-title'):main))?.focus({preventScroll:true});
}
function gallery() {
  pop('Todas as telas',`<p class="muted">Escolha um ponto de partida. A lista acompanha você nesta aba.</p><div class="directory">${allowed().map(([id,title,pic,desc],i)=>
    btn('go:'+id,`<b>${num(i+1)}</b><span>${title}<small>${desc}</small></span>${icon(pic)}`,'','',pressed(page===id))).join('')}</div>`,true);
}
function toolbar() {
  const items=allowed(), i=items.findIndex(([id])=>id===page);
  studio.hidden=isolated;
  $('#foot').hidden=isolated;
  document.body.classList.toggle('full',isolated);
  frame.classList.toggle('mobile',mobile&&!narrow.matches&&!isolated);
  studio.innerHTML=`<div class="signature">${btn('gallery',icon('LayoutGrid')+' Todas as telas','index-button')}<span>Jornada do colecionador</span></div>
    <nav aria-label="Navegar entre mockups">
    ${ib('go:'+items.at(i-1)[0],'ChevronLeft','Tela anterior')}
    ${btn('gallery',`<b>${num(i+1)}<span> / ${items.length}</span></b><span>${items[i][1]}</span>${icon('ChevronDown')}`,'choose','','aria-haspopup="dialog"')}
    ${ib('go:'+items[(i+1)%items.length][0],'ChevronRight','Próxima tela')}</nav>
    <div class="tools">${btn('mobile',icon(mobile?'Monitor':'Smartphone')+(mobile?'Desktop':'Celular'),'device','',pressed(mobile))}
    ${ib('expand','Maximize2','Ampliar tela')}${ib('reset','RotateCcw','Reiniciar demonstração')}</div>`;
  $('#foot').innerHTML=`<span>Protótipo local · Lista compartilhada nesta aba. Nada é enviado ou publicado.</span>${btn('gallery','Todas as telas '+icon('LayoutGrid'),'link')}`;
  document.title=items[i][1]+' · Mockups ArenaCards';
}
function masthead() {
  const admin=page==='admin';
  const navItems=[['kits','Loja'],['importar','Importar lista'],['album','Meu Álbum']];
  $('#mast').innerHTML=`<div class="mast-inner">
    ${!admin?ib('menu','Menu','Abrir menu','hamburger'):''}${brand}
    ${admin?`<strong>Painel de preços</strong><span class="spacer"></span>${btn('admin-session',icon(state.adminOut?'LockKeyhole':'LogOut')+(state.adminOut?'Entrar':'Sair'),'sub')}`:
    `<nav aria-label="Principal">${navItems.map(([id,n])=>btn('go:'+id,n,'','',pressed(page===id))).join('')}</nav>
    <span class="spacer"></span>
    ${ml?'<b class="channel">Mercado Livre</b>':btn('go:acesso',icon('UserRound')+(state.user?'Minha conta':'Entrar'),'login')}
    ${btn('list',icon('ShoppingBag')+'<span>Minha lista</span><b>'+count()+'</b>','bag',`Minha lista, ${units(count())}`)}`}
    ${isolated?ib('expand','Minimize2','Voltar à prancha'):''}
  </div>`;
}
function menu(){
  pop('Navegar',`<div class="menu">${allowed().filter(([id])=>['kits','importar','anexos','album','acesso'].includes(id)&&(!ml||!['acesso','anexos'].includes(id))).map(([id,n,pic])=>btn('go:'+id,icon(pic)+n+icon('ChevronRight'))).join('')}</div>`);
}
function stepper(id,q,cap=99) {
  return `<div class="stepper">${ib('minus:'+id,q===1?'Trash2':'Minus',q===1?'Remover '+id:'Diminuir '+id)}<b>${q}</b>${btn('plus:'+id,icon('Plus'),'square','Adicionar '+id,q>=cap?'disabled':'')}</div>`;
}
function rows(items,edit=false,missing=false){
  return items.map(({sticker:s,quantity:q})=>`<div class="line">${photo(s,missing)}<div><b>${esc(s.code)} <small>· ${s.edition}</small></b><span>${esc(labelFor(s))}</span></div>${edit?stepper(s.id,q):`<b class="qty">×${q}</b>`}</div>`).join('');
}
function attachments(){
  if(ml) return '';
  return `${state.note.trim()?`<p class="note">${esc(state.note)}</p>`:''}${state.files.length?`<small class="file-caption">${icon('Paperclip')} ${state.files.map(f=>esc(f.name)).join(' · ')}<br>Arquivos locais. Envie à parte no atendimento.</small>`:''}`;
}
function summary(next='Revisar lista',to='list'){
  const list=entries();
  return `<aside class="summary"><div class="between"><h2>Minha lista</h2><b class="counter">${count()}</b></div>
    ${rows(list.slice(0,4))}${list.length>4?btn('list','+ '+(list.length-4)+' outros itens','link'):''}
    ${attachments()}${!hasItems()?'<p>Adicione produtos ou cole seus códigos para começar.</p>':''}
    ${btn(to,next+icon('ArrowRight'),'primary block','',!hasItems()?'disabled':'')}
    ${btn('go:importar',icon('ClipboardPaste')+' Importar lista','link block')}
    </aside><div class="dock">${btn(to,`<b>${count()}</b>${next} ${icon('ArrowRight')}`,'primary block','',!hasItems()?'disabled':'')}</div>`;
}
function emptyList(){
  return `<div class="empty">${img('../../../src/escolher/empty-album.webp')}<h2>Sua lista está vazia</h2><p>Escolha um álbum ou cole os códigos das figurinhas que procura.</p>
    ${btn('go:kits','Ver álbuns e kits','primary')}${btn('go:importar','Importar lista','link')}</div>`;
}
function review(){
  const mixed=AC.editions.filter(y=>entries().some(e=>e.sticker.edition===y && AC.byId.get(e.sticker.id)?.includesStickers) && entries().some(e=>e.sticker.edition===y && ['teams','specials'].includes(e.sticker.collection)));
  pop('Minha lista · '+count(),!hasItems()?emptyList():`
    ${mixed.length?hint('Confira se deseja as avulsas além da coleção completa de '+mixed.join(' e ')+'.','warn'):''}
    ${AC.editions.map(y=>{const list=entries().filter(e=>e.sticker.edition===y);return list.length?`<h3 class="section">Copa ${y}</h3>${rows(list,true)}`:''}).join('')}
    ${attachments()}
    ${ml?'':btn('go:anexos',icon('Paperclip')+' Anexos e observação','link')}
    <div class="stack">
    ${btn(ml?'go:ml':'go:entrega',(ml?'Revisar para copiar':'Contato e entrega')+icon('ArrowRight'),'primary block')}
    ${btn('copy',icon('Copy')+' Copiar lista','sub block')}
    ${btn('clear','Limpar lista','link danger')}</div>`);
}
async function copyText(value,manual=false){
  if(!value) return;
  if(!manual) {
    try { await navigator.clipboard.writeText(value); toast('Copiado para a área de transferência.'); return; } catch {}
  }
  pop('Copiar manualmente',`<label for="manual">Selecione o texto e use a opção Copiar do dispositivo.</label><textarea id="manual" rows="9" readonly>${esc(value)}</textarea>${btn('close','Voltar','primary block')}`);
  $('#manual').focus(); $('#manual').select();
}
