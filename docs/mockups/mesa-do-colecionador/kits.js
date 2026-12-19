'use strict';
const kit={year:'2026',mode:'complete',finish:'dura',quantity:1};
const modes={complete:'Álbum + figurinhas',empty:'Só o álbum',kit:'Só figurinhas'};
const binding={dura:'Capa dura',brochura:'Brochura',ouro:'Ouro',prata:'Prata'};
const info={dura:'Encadernação rígida',brochura:'Capa flexível',ouro:'Capa dura ouro',prata:'Capa dura prata'};
const family=p=>p.includesAlbum?p.category:'kit';
const choices=()=>AC.products[kit.year].filter(p=>family(p)===kit.mode);
const current=()=>choices().find(p=>p.finish===kit.finish)||choices()[0];
const countText=p=>p.stickerCount+' figurinhas soltas';
function describes(p){
  return p.includesAlbum?(p.includesStickers?countText(p)+', sem repetidas':'Sem figurinhas'):'Kit com '+p.stickerCount+' · Sem álbum';
}
function cover(p){
  return `<span class="cover ${p.finish}"><img alt="" src="${p.artwork}" draggable="false"></span>`;
}
function fanOf(p){
  if(p.edition==='2018')return `<span class="backs" aria-hidden="true">${[1,2,3].map(()=>`<i>${icon('Trophy')}</i>`).join('')}</span>`;
  const ids=p.edition==='2026'?['ARG17','BRA14','POR15']:['ARG20','BRA17','POR18'];
  return `<span class="bundle" aria-hidden="true">${ids.map(c=>sticker(p.edition+'-'+c)).join('')}</span>`;
}
function miniProduct(p){
  return `<span class="mini-product ${family(p)}" aria-hidden="true">${p.includesAlbum?cover(p):''}${p.includesStickers?fanOf(p):''}</span>`;
}
function showcase(p,large=false){
  const label=p.includesAlbum&&['dura','brochura'].includes(p.finish)?'Capa ilustrativa · '+binding[p.finish]:
    p.includesAlbum?info[p.finish]:p.edition==='2018'?'Ilustração do kit':countText(p);
  return `<div class="stage year${p.edition} ${family(p)}">
    <div class="rays"></div><div class="orbit"></div>${twinkle}${twinkle}${twinkle}
    <b class="year-mark">Copa ${p.edition}</b>
    ${large?'':btn('zoom',icon('ZoomIn'),'magnify','Ampliar produto')}
    <div class="still" role="img" aria-label="${esc(p.fullName)}">
      ${p.includesAlbum?cover(p):''}${p.includesStickers?fanOf(p):''}
    </div>
    <span class="art-note">${label}</span></div>`;
}
function kitScreen(){
  const p=current();
  main.innerHTML=`<section class="shop-title"><div><span class="eyebrow">Coleção oficial Panini</span><h1>Álbuns e kits</h1></div>${editions(kit.year)}</section>
  <div class="shop"><section class="visual">${showcase(p)}
    <div class="included">${icon('BadgeCheck')}<span>${p.includesStickers?'Figurinhas da coleção principal, soltas e sem repetidas.':'Álbum vazio para colar as suas figurinhas.'}</span></div></section>
    <section class="options">
      <div class="option-title"><h2>O que você procura?</h2>${btn('compare',icon('ListChecks')+'Comparar','link')}</div>
      <div class="offers" role="group" aria-label="Conteúdo do pedido">
      ${Object.entries(modes).map(([key,title])=>{
        const v=AC.products[kit.year].find(x=>family(x)===key&&(key==='kit'||x.finish===kit.finish))||
          AC.products[kit.year].find(x=>family(x)===key);
        return btn('mode:'+key,miniProduct(v)+`<span><strong>${title}</strong><small>${describes(v)}</small></span><i>${icon('Check')}</i>`,'offer','',pressed(key===kit.mode));
      }).join('')}</div>
      ${p.includesAlbum?`<h2 class="binding-title">Escolha a capa</h2>
      <div class="bindings" role="group" aria-label="Acabamento da capa">
      ${choices().map(v=>btn('finish:'+v.finish,`<span class="spine ${v.finish}"></span><span>${binding[v.finish]}<small>${info[v.finish]}</small></span>`+
        (p.finish===v.finish?icon('Check'):''),'finish','',pressed(p.finish===v.finish))).join('')}</div>`:
      `<div class="kit-info">${icon('Layers')}<div><h2>Já tem o álbum?</h2><p>O kit traz as ${p.stickerCount} figurinhas da coleção principal da Copa ${p.edition}. O álbum não está incluído.</p></div></div>`}
      <div class="buy"></div>
    </section></div>`;
  updateBuy();
}
function updateBuy(){
  const p=current(),n=amount(p.id),room=99-n;
  kit.quantity=Math.max(1,Math.min(room,kit.quantity));
  const title=esc(p.shortTitle);
  const summary=p.includesAlbum?btn('bindings',title+icon('ChevronsUpDown'),'edit-binding','Trocar capa: '+title):'<strong>'+title+'</strong>';
  $('.buy').innerHTML=`<div class="summary">${summary}<small>${n?n+' na lista · ':''}Copa ${p.edition}</small></div>
    <div class="buy-actions">${stepper(kit.quantity,'step',room)}${btn('add',icon('ShoppingBag')+(room?'Adicionar à lista':'Limite na lista'),'primary','',room?'':'disabled')}</div>`;
}
function compareKits(){
  const p=current();
  dialog('compare','Compare as opções',`<p class="bag-size">Copa ${p.edition} · Coleção principal</p>
    <table><thead><tr><th>Opção</th><th>Álbum</th><th>Figurinhas</th></tr></thead><tbody>
    ${Object.entries(modes).map(([key,title])=>`<tr><th>${title}</th><td>${key==='kit'?'Não':'1'}</td><td>${key==='empty'?'Nenhuma':p.stickerCount+' soltas'}</td></tr>`).join('')}</tbody></table>
    <h3>Qual a diferença entre as capas?</h3><p>A capa dura é rígida. A brochura é flexível. O conteúdo da coleção é o mesmo.</p>
    ${kit.year==='2026'?'<p>As capas duras Ouro e Prata estão entre as opções de álbum vazio.</p>':''}
    <div class="compare-pick">${Object.entries(modes).map(([key,title])=>btn('mode:'+key,title+icon(kit.mode===key?'Check':'ChevronRight'),'offer','',pressed(key===kit.mode))).join('')}</div>`);
}
