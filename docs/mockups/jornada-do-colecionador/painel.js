'use strict';
const editor={tab:'items',query:'',draft:{},history:[],csv:'id;override_price_brl\n2026-BRA14;4,50\n2026-BRA19;3,00'};
const rules=[['comum','Avulsas comuns',250],['foil','Escudos e especiais',950],['legend','Legends',null]];
const prices=Object.fromEntries(rules.map(([k,label,price])=>[k,{label,price}]));
for(const id of ['2026-BRA14','2026-BRA19','2026-BRA1','2026-LM-ouro','2026-POR15','2022-ARG10','2022-BRA10']){
  const s=AC.stickersById.get(id);
  prices[id]={s,label:labelFor(s),rule:s.type==='legend'?'legend':s.isFoil?'foil':'comum'};
}
const money=n=>n===null?'Sob consulta':(n/100).toLocaleString('pt-BR',{currency:'BRL',style:'currency'});
const currentPrice=(key,draft={})=>{
  const row=prices[key];
  if(Object.hasOwn(draft,key))return draft[key];
  return row.price!==undefined?row.price:currentPrice(row.rule,draft);
};
const changes=()=>Object.keys(editor.draft);
function table(){
  const items=Object.entries(prices).filter(([id,row])=>
    (editor.tab==='items')===!!row.s && (id+' '+row.label).toLowerCase().includes(editor.query.trim().toLowerCase()));
  return items.length?`<table><thead><tr><th>${editor.tab==='items'?'Item':'Grupo'}</th><th>Atual</th><th>Proposta</th><th>Ação</th></tr></thead>
  <tbody>${items.map(([id,row])=>`<tr><th scope="row"><div class="line">${row.s?photo(row.s):icon('Tags')}<div>${esc(row.label)}<small>${id}</small></div></div></th>
    <td data-label="Atual">${money(currentPrice(id))}</td><td data-label="Proposta"><b>${currentPrice(id)===currentPrice(id,editor.draft)?'—':money(currentPrice(id,editor.draft))}</b></td>
    <td>${btn('edit-price:'+id,icon('Pencil')+' Editar','sub','Editar '+id)}</td></tr>`).join('')}</tbody></table>`:
    `<div class="empty"><h2>Nenhum resultado</h2>${btn('reset-search','Limpar busca','sub')}</div>`;
}
function diff(change){
  return `<div class="diff">${change.map(([id,before,after])=>`<div><b>${id}</b><del>${money(before)}</del>${icon('ArrowRight')}<strong>${money(after)}</strong></div>`).join('')}</div>`;
}
function admin(){
  if(state.adminOut)return `<div class="paper empty">${icon('LockKeyhole')}<h1>Gestão de preços</h1><p>Ambiente de demonstração, sem credenciais nem acesso ao painel real.</p>${btn('admin-session','Entrar na simulação','primary')}</div>`;
  return `<div class="between admin-title">${head('Gestão de preços','Amostra fictícia. As alterações existem apenas nesta aba.','Administração')}
    ${btn('diff','Revisar alterações ('+changes().length+')','primary','',changes().length?'':'disabled')}</div>
    ${tabs('tab',{rules:'Regras',items:'Itens',csv:'Arquivo CSV',history:'Histórico'},editor.tab,'Seção de preços')}
    <div class="paper section admin">
    ${editor.tab==='csv'?`<div class="stack"><h2>Edição em lote</h2><p>Use o modelo reduzido da demonstração: ID e preço em reais separados por ponto e vírgula.</p>
      <label>Conteúdo CSV<textarea id="csv" rows="6">${esc(editor.csv)}</textarea></label>
      <div id="form-error" role="alert"></div>${btn('csv','Simular alterações','sub')}</div>`:
      editor.tab==='history'?`<h2>Histórico de simulações</h2>${editor.history.map((d,i)=>`<h3 class="section">Revisão ${editor.history.length-i}</h3>${diff(d)}`).join('')||'<p>Nenhuma alteração confirmada.</p>'}`:
      `<div class="between tools-row"><h2>${editor.tab==='rules'?'Regras por grupo':'Itens do catálogo'}</h2>
        <input type="search" id="search" aria-label="Buscar por código ou nome" value="${esc(editor.query)}" placeholder="Buscar por código ou nome"></div>
        <div id="table">${table()}</div>`}</div>`;
}
const parsePrice=v=>/^\d{1,6}([.,]\d{1,2})?$/.test(v.trim()) && Number(v.replace(',','.'))>0?Math.round(Number(v.replace(',','.'))*100):NaN;
function editPrice(id){
  const n=currentPrice(id,editor.draft);
  pop('Editar preço',`<div class="stack"><b>${esc(prices[id].label)} · ${id}</b>
    <label>Preço em reais<input id="price" inputmode="decimal" value="${n===null?'':(n/100).toFixed(2).replace('.',',')}" ${n===null?'disabled':''}></label>
    <label class="check"><input id="quote-only" type="checkbox" ${n===null?'checked':''}>Sob consulta</label>
    <div id="form-error" role="alert"></div>${btn('save-price:'+id,'Guardar no rascunho','primary')}
    ${btn('close','Cancelar','link')}</div>`);
}
function setPrice(id,n){
  if(n===currentPrice(id))delete editor.draft[id];
  else editor.draft[id]=n;
}
function importPrices(){
  const [header,...lines]=editor.csv.trim().split(/\r?\n/);
  if(header!=='id;override_price_brl'||!lines.length)return alertForm('Confira o cabeçalho e informe pelo menos uma linha.','csv');
  const updates={};
  for(const [i,line] of lines.entries()){
    const [id,v,extra]=line.split(';'),n=parsePrice(v||'');
    if(!Object.hasOwn(prices,id)||!prices[id].s||extra!==undefined||!Number.isFinite(n)||Object.hasOwn(updates,id))
      return alertForm(`Linha ${i+2}: confira o ID, o valor e as duplicatas. Nada foi aplicado.`,'csv');
    updates[id]=n;
  }
  for(const [key,n] of Object.entries(updates))setPrice(key,n);
  render();
  if(changes().length)confirmPrices();else toast('Os valores já são os mesmos.');
}
const pendingPrices=()=>Object.keys(prices).filter(id=>currentPrice(id)!==currentPrice(id,editor.draft)).map(id=>[id,currentPrice(id),currentPrice(id,editor.draft)]);
function confirmPrices(){
  pop('Conferir alterações',`<div class="stack">${hint('Veja também os itens afetados pelas regras. Esta confirmação não altera a loja.')}
    ${diff(pendingPrices())}
    ${btn('publish','Confirmar publicação simulada','primary')}${btn('close','Voltar e editar','sub')}${btn('discard','Descartar rascunho','link danger')}</div>`);
}
function publish(){
  editor.history.unshift(pendingPrices());
  for(const [key,n] of Object.entries(editor.draft))prices[key].price=n;
  editor.draft={};editor.tab='history';closePop();render('tab:history');toast('Simulação registrada no histórico local.');
}
