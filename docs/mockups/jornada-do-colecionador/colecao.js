'use strict';
function fan(y){
  if(y==='2018')return '';
  const ids=y==='2026'?['BRA14','POR15','BRA19']:['BRA10','ARG19','BRA1'];
  return `<span class="fan">${ids.map(id=>photo(AC.stickersById.get(y+'-'+id))).join('')}</span>`;
}
function covers(year) {
  const books=AC.editions.filter(y=>y!==year).map(y=>AC.specs[y].artwork);
  return `<div class="covers" aria-hidden="true">${[...books,AC.specs[year].artwork].map(s=>img(s)).join('')}</div>`;
}
const category = p => !p.includesAlbum?'kit':p.category;
const groups={all:'Todos',complete:'Completos',empty:'Vazios',kit:'Kits'};
const productArt = p=>`<div class="art ${p.finish} ${category(p)}">${img(p.artwork)}${p.includesAlbum&&p.includesStickers?fan(p.edition):''}</div>`;
function kits(){
  const list=AC.products[state.year].filter(p=>state.filter==='all'||category(p)===state.filter);
  return `<section class="hero stadium">
    <div><div class="over"><i></i>Coleção oficial Panini</div><h1>Álbuns e kits</h1>
    <p>Do álbum vazio à coleção completa.</p>
    <div class="tabs" role="group" aria-label="Edição da loja">${AC.editions.map(y=>btn('year:'+y,'Copa '+y,'','',pressed(y===state.year))).join('')}</div></div>
    ${covers(state.year)}</section>
    <div class="split shelf"><section><div class="between filters">${tabs('filter',groups,state.filter,'Tipo de produto')}<small>${list.length===1?'1 opção':list.length+' opções'}</small></div>
    <div class="products">${list.map(p=>btn('product:'+p.id,`
      ${productArt(p)}${state.list[p.id]?`<span class="added">${icon('Check')}${state.list[p.id]} na lista</span>`:''}
      <span class="description"><small>${p.includesAlbum?(p.includesStickers?'Álbum completo':'Álbum vazio'):'Kit completo'}</small>
      <strong>${p.includesAlbum?p.shortTitle.split(' · ')[1]:'Só figurinhas'}</strong>
      <span>${p.includesStickers?p.stickerCount+' soltas'+(p.includesAlbum?'':' · sem álbum'):'Sem figurinhas'}</span></span>
      <span class="round">${icon('Plus')}</span>`,'product',`${p.shortTitle}, Copa ${p.edition}`)).join('')}</div>
      <p class="muted">${esc(AC.specs[state.year].extrasNote)}</p></section>${summary()}</div>`;
}
function product(id) {
  dialog.dataset.product=id;
  const p=AC.byId.get(id), cap=99-(state.list[id]||0);
  pop('Copa '+p.edition,`<div class="detail">${productArt(p)}<h2>${esc(p.shortTitle)}</h2>
    <ul>${p.highlights.map(t=>`<li>${icon('Check')}${esc(t)}</li>`).join('')}</ul>
    <small>${esc(AC.specs[p.edition].extrasNote)}</small>
    ${cap?`<div class="between section"><b>Quantidade</b><div class="stepper">${ib('decrease','Minus','Diminuir quantidade')}<b id="quantity">1</b>${ib('increase','Plus','Aumentar quantidade')}</div></div>
    ${btn('add:'+id,'Adicionar à lista '+icon('Plus'),'primary block')}`:hint('Limite de 99 unidades na lista.','warn')}
    ${btn('close','Voltar às opções','link block')}</div>`);
}
const parseDraft=()=>AC.parsePurchaseList(state.draft,state.base,state.list);
function preview() {
  const result=parseDraft();
  return `<div class="between"><h2>Conferência</h2><b class="counter">${sum(result.items)}</b></div>
    ${result.unrecognized.length?hint(`Não reconhecemos <b>${result.unrecognized.map(esc).join(', ')}</b>. Corrija o texto ou adicione só os válidos.${btn('fix','Corrigir na lista','link')}`,'warn'):''}
    ${result.limits.length?hint('Limite de 99 por item: '+result.limits.map(esc).join(', '),'warn'):''}
    ${result.suggestions.map(({token,edition,item},idx)=>btn('suggest:'+idx,esc(token)+' → '+item.sticker.code+' da Copa '+edition+'?','sub')).join('')}
    ${result.items.length?`<div class="items">${rows(result.items)}</div>`:'<p class="muted">Os códigos reconhecidos vão aparecer aqui.</p>'}
    ${result.items.some(e=>state.list[e.sticker.id])?'<small>As quantidades se somam às que já estão na lista.</small>':''}
    ${btn('merge',result.items.length?'Adicionar '+units(sum(result.items))+icon('Plus'):'Adicionar à lista','primary block','',result.items.length?'':'disabled')}`;
}
function importer(){
  return `<div class="split forms"><section>
    ${head('Importar lista','Cole os códigos separados por vírgula, espaço ou quebra de linha.','Minha lista')}
    <div class="paper">
    <div class="between"><label for="draft">Códigos</label>${years('base',state.base)}</div>
    <textarea id="draft" rows="7" spellcheck="false" placeholder="BRA1, BRA14, 2x POR15">${esc(state.draft)}</textarea>
    <div class="between">${btn('example','Usar exemplo','link')}${btn('erase','Limpar texto','link')}</div>
    ${hint('A edição selecionada vale até o próximo cabeçalho, por exemplo <b>Copa 2022:</b> Confira as quantidades antes de adicionar.')}
    </div>${ml?'':btn('go:anexos',icon('Paperclip')+' Usar foto, PDF, áudio ou texto','link')}</section>
    <section class="paper preview" id="preview" aria-live="polite">${preview()}</section></div>`;
}
function merge(){
  const result=parseDraft();
  state.list=AC.mergePurchase(state.list,result.items);
  state.draft=result.unrecognized.join('\n');
  render();
  pop('Lista atualizada',`<div class="empty">${img('cromos.svg')}<h2>Adicionado: ${units(sum(result.items))}</h2>
    <p>${state.draft?'O que ficou pendente continua no campo de códigos.':'Todos os códigos reconhecidos foram adicionados.'}</p>
    ${btn('list','Conferir minha lista','primary block')}${btn('close',state.draft?'Corrigir pendências':'Colar outra lista','link block')}</div>`);
}

// Exemplar fictício, sem acesso ao localStorage do app ou ao pedido.
const pools = Object.fromEntries(AC.editions.map(y=>[y,[...AC.stickersById.values()].filter(s=>
  s.edition===y && ['teams','specials'].includes(s.collection) && (y!=='2018'||/^\d+$/.test(s.code)))]));
function specimen(y,missing,repeat) {
  return Object.fromEntries(pools[y].map(s=>[s.id,s.code===missing?0:s.code===repeat?3:1]));
}
const book={year:'2022',team:'BRA',view:'all',counts:{...specimen('2022','BRA10','BRA1'),...specimen('2026','BRA14','BRA19')},undo:null};
const amount = id=>book.counts[id]||0;
function album(){
  const y=book.year, set=pools[y], missing=set.filter(s=>!amount(s.id)), owned=set.length-missing.length;
  const completed=!missing.length;
  const extras=set.reduce((n,s)=>n+Math.max(0,amount(s.id)-1),0);
  const teams=Object.fromEntries(set.map(s=>[s.teamCode,s.teamCode==='FWC'?'Especiais':s.teamName]));
  const current=set.filter(s=>s.teamCode===book.team);
  const visible=current.filter(s=>book.view==='all'||(book.view==='miss'?!amount(s.id):amount(s.id)>1));
  return `<section class="hero album stadium">
    <div><div class="over">${completed?icon('Trophy')+' Coleção completa':'Meu exemplar · Copa '+y}</div><h1>Meu Álbum</h1>
    <div class="progress"><b>${owned} <small>/ ${set.length} coladas</small></b><strong>${completed?'100':Math.floor(owned*100/set.length)}%</strong></div>
    <progress value="${owned}" max="${set.length}"></progress>
    <p>${missing.length===1?'Falta 1 figurinha':`Faltam ${missing.length} figurinhas`} · ${extras} repetidas</p></div>
    <div class="album-cover">${img(AC.specs[y].artwork)}${completed?`<span>${icon('Trophy')}</span>`:''}</div></section>
    <div class="between section book-tools"><div>${years('album-year',y)}
    <select id="team" aria-label="Página do álbum">${Object.entries(teams).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')).map(([key,title])=>option(key,title,book.team)).join('')}</select></div>
    ${book.undo?btn('unmark',icon('Undo2')+' Desfazer','link'):''}
    ${tabs('view',{all:'Todas',miss:'Faltam',extra:'Repetidas'},book.view,'Filtrar página')}</div>
    <div class="between"><h2>${esc(teams[book.team])} · ${current.filter(s=>amount(s.id)).length}/${current.length}</h2>
    ${missing.length?btn('find-missing','Ir à próxima falta '+icon('ArrowRight'),'link'):''}</div>
    <p class="muted">Abra um cromo para marcar como colado ou contar repetidas. A lista de compra não muda.</p>
    <div class="stickers">${visible.map(s=>btn('sticker:'+s.id,`${photo(s)}<strong>${esc(s.code)}</strong><span>${esc(labelFor(s))}</span>
      <b>${amount(s.id)?icon('Check')+(amount(s.id)>1?' +'+(amount(s.id)-1):''):icon('Plus')}</b>`,'tile',`${s.code}, ${esc(labelFor(s))}, ${amount(s.id)?'colada, '+(amount(s.id)-1)+' repetidas':'falta'}`,pressed(!!amount(s.id)))).join('')}</div>
    ${!visible.length?hint('Nenhuma figurinha neste filtro. '+btn('view:all','Mostrar todas','link')):''}
    <p class="muted">Só a coleção principal conta para a conquista. Esta demonstração usa um exemplar fictício e reinicia ao recarregar.</p>`;
}
function sticker(id) {
  const s=AC.stickersById.get(id), n=amount(id);
  pop(`${s.code} · Copa ${s.edition}`,`<div class="empty big-photo">${photo(s)}
    <h2>${esc(labelFor(s))}</h2><p>${esc(s.teamName)} · ${n?'Colada':'Falta no álbum'}</p>
    ${n?`<div class="between"><b>Repetidas</b><div class="stepper">${ib('less:'+id,'Minus','Diminuir repetidas')}<b>${n-1}</b>${ib('more:'+id,'Plus','Adicionar repetida')}</div></div>`:''}
    ${btn('mark:'+id,n?'Desmarcar colada':icon('Check')+' Marcar como colada',n?'sub block':'primary block')}
    ${btn('close','Voltar ao álbum','link')}</div>`);
}
function changeBook(id,n){
  book.undo={id,n:amount(id)};
  book.counts[id]=n;
  closePop();render('sticker:'+id);
  if(n && !book.undo.n && pools[book.year].every(s=>amount(s.id))){
    pop('Álbum completo!',`<div class="empty trophy">${icon('Trophy')}<h2>Copa ${book.year}</h2>
    <p>${pools[book.year].length} figurinhas coladas. Você completou a coleção principal!</p>
    ${btn('close','Ver meu álbum','primary block')}${btn('unmark','Desfazer última colagem','link')}</div>`);
  }
}
