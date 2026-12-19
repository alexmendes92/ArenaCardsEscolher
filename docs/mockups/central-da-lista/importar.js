'use strict';
const parse=()=>AC.parsePurchaseList(draft,year,selection);
function importView(){
  const editor=`<section class="editor ${dense?'compact-editor':'field-art'}">
    <div class="pair"><label for="codes">Seus códigos</label>
      <label class="year"><select aria-label="Copa dos códigos">${AC.editions.map(y=>`<option value="${y}" ${year===y?'selected':''}>Copa ${y}</option>`).join('')}</select>${icon('ChevronDown')}</label>
    </div>
    <textarea id="codes" maxlength="12000" aria-describedby="help" spellcheck="false" placeholder="Ex.: BRA14, ARG17, POR15 x2">${esc(draft)}</textarea>
    <div class="pair">${btn('example',icon('ClipboardList')+'Exemplo','text')}${btn('tips',icon('CircleHelp')+'Dicas','text')}${btn('clear',icon('X')+'Limpar','text')}</div>
  </section>
  <p class="fine" id="help">${icon('Info')}<span>Separe os códigos por espaço, vírgula ou linha. Para trocar de edição, escreva “Copa 2022:” em uma nova linha.</span></p>`;
  return heading(titles.importar,btn('go:anexos',icon('Paperclip')+'<span>Usar anexo</span>','link','Usar anexo'))+
    `<div class="split import"><div>${focusMode?`<div id="focus-piece"></div>`:''}${editor}</div>
    <section class="proof"><div id="matches"></div><div id="import-actions"></div></section></div>`;
}
function tile(s,q){
  const muted=omitted.has(s.id);
  return `<article class="tile ${muted?'muted':''}">
    ${btn('detail:'+s.id,photo(s),'thumb','Ampliar '+desc(s))}
    <div><strong>${esc(s.code)} ${s.rarity?esc(rarity(s)):''}</strong><small>${esc(label(s))}</small></div>
    ${btn('keep:'+s.id,icon(muted?'Plus':'Check'),'keep',(muted?'Incluir ':'Excluir ')+desc(s),press(!muted))}
    ${q>1?`<b class="qty-badge">×${q}</b>`:''}
  </article>`;
}
function batchRow(s,q){
  const muted=omitted.has(s.id);
  return `<article class="batch ${muted?'muted':''}">${btn('keep:'+s.id,icon(muted?'Plus':'Check'),'keep',(muted?'Incluir ':'Excluir ')+desc(s),press(!muted))}
    ${btn('detail:'+s.id,photo(s),'thumb','Ampliar '+desc(s))}
    <div><b>${esc(s.code)} ${esc(rarity(s))} · ${s.edition}</b><small>${esc(label(s))}</small></div><strong>×${q}</strong></article>`;
}
function importWarning(result){
  const pending=result.unrecognized,limits=result.limits;
  return (pending.length?`<div class="warning">${icon('CircleAlert')}<div>Fora da lista: <b>${pending.slice(0,5).map(esc).join(', ')}${pending.length>5?'…':''}</b></div>${btn('fix','Corrigir','link')}</div>`:'')+
    (limits.length?`<p class="warning">Limite de 99 unidades por código. Confira ${limits.slice(0,5).map(id=>esc(get(id)?.code||id)).join(', ')}.</p>`:'');
}
function paintImport(animate){
  const r=parse(),chosen=r.items.filter(i=>!omitted.has(i.sticker.id));
  pickIndex=Math.min(Math.max(0,pickIndex),Math.max(0,r.items.length-1));
  if(focusMode)$('#focus-piece').innerHTML=r.items.length?spotlight(r.items,pickIndex,'proof'):'';
  $('#matches').innerHTML=`<div class="pair"><h2>${dense?'Conferir códigos':'Prévia da lista'}</h2><span class="pill">${codes(chosen.length)}</span></div>`+
    importWarning(r)+
    (r.items.length?`<div class="${dense||focusMode?'batch-list':'tiles'} ${animate?'reveal':''}">${r.items.map(({sticker:s,quantity:q})=>dense||focusMode?batchRow(s,q):tile(s,q)).join('')}</div>`:
    `<div class="blank">${icon('ScanLine')}<p>${draft.trim()?'Nenhum código reconhecido nesta Copa.':'Cole a lista para ver as figurinhas aqui.'}</p></div>`);
  const repeats=chosen.some(i=>selection[i.sticker.id]);
  $('#import-actions').innerHTML=`${repeats?'<p class="fine">As quantidades serão somadas às da lista atual.</p>':''}<div class="dock">${btn('apply',icon('Plus')+'Adicionar '+units(sum(chosen)),'primary','',disabled(!chosen.length))}</div>`;
  say(`${units(sum(chosen))} para adicionar. ${r.unrecognized.length} não reconhecidos.`);
}
function changeDraft(value){
  draft=value;pickIndex=0;omitted.clear();paintImport(true);
}
function applyImport(force=false){
  const r=parse(),items=r.items.filter(i=>!omitted.has(i.sticker.id));
  if(!items.length)return;
  if(!force&&(r.unrecognized.length||r.limits.length))
    return pop('Importar só o que foi conferido?',`<p>Códigos inválidos e quantidades acima de 99 não entram na lista.</p>${importWarning(r)}${btn('apply-confirm','Adicionar '+units(sum(items)),'primary')}`);
  const old={selection,draft,omitted};
  selection=AC.mergePurchase(selection,items);
  draft='';omitted=new Set();reviewFilter='all';reviewIndex=0;
  go('revisao');notify(units(sum(items))+' adicionadas.',()=>{selection=old.selection;draft=old.draft;omitted=old.omitted;go('importar')});
}
