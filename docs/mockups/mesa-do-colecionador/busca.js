'use strict';
const query={text:'Messi',year:'',type:'',selected:'2026-LM-ouro',limit:12};
const aliases={
  'vinicius junior':'vini vini jr vinijr','cristiano ronaldo':'cr7 cristiano ronaldo',
  'lionel messi':'leo messi messi la pulga','neymar jr':'neymar junior ney'
};
const norm=v=>String(v||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const pack=v=>norm(v).replaceAll(' ','');
const corpus=cards.map(s=>{
  const person=norm(nameOf(s)),code=pack(s.code);
  const alts=[s.code,s.id,...(s.aliases||[])].map(pack);
  const bagOfWords=norm([person,aliases[person],s.teamName,s.teamCode,s.edition,'Copa',s.code,s.alternateName,
    ...(s.aliases||[]),color(s),typeOf(s),s.collection==='legends'?'legends':s.isFoil?'brilhante':''].join(' '));
  return {s,code,person,alts,bagOfWords};
});
const codes=new Set(corpus.flatMap(v=>v.alts));
const countries=new Map();
for(const s of cards){
  if(s.collection==='teams'){
    countries.set(norm(s.teamName),norm(s.teamCode));
    countries.set(norm(s.teamCode),norm(s.teamCode));
  }
}
const typeNames={'':'Todos os tipos',teams:'Seleções',specials:'Especiais',legends:'Legends',coca:'Coca-Cola'};
const words=[...new Set(corpus.flatMap(v=>v.person.split(' ')).filter(w=>w.length>=4))];
const popular=['2026-BRA14','2026-ARG17','2026-POR15','2026-ESP15','2026-FRA20','2026-BRA19','2022-BRA17','2026-LM'];
const groupOrder={teams:0,specials:1,coca:2,legends:3};
const contextOf=s=>s.teamName.endsWith(' '+s.edition)?s.teamName:s.teamName+' · '+s.edition;
const allowed=s=>(!query.year||s.edition===query.year)&&(!query.type||s.collection===query.type);
function matchEntries(value){
  // Só juntar prefixo e número se formarem um código do catálogo. “Messi 2026” são dois termos.
  const text=norm(value).replace(/\bbrazil\b/g,'brasil')
    .replace(/\b([a-z]{2,5}) *0*(\d{1,3})\b/g,(raw,prefix,n)=>codes.has(prefix+n)?prefix+n:raw);
  const phrase=pack(text);
  const exact=corpus.filter(v=>v.alts.includes(phrase));
  if(exact.length)return exact.map(v=>v.s);
  const terms=text.split(' ').filter(Boolean);
  if(!terms.length)return [];
  return corpus.filter(v=>terms.every(t=>{
    if(years.includes(t))return v.s.edition===t;
    if(countries.has(t))return norm(v.s.teamCode)===countries.get(t);
    if(/^\d+$/.test(t))return v.code===t||v.code===norm(v.s.teamCode)+t;
    if(codes.has(t))return v.alts.includes(t);
    if(/^[a-z]+\d+$/.test(t))return v.bagOfWords.split(' ').includes(t);
    return v.bagOfWords.includes(t)||v.alts.some(alias=>alias.includes(t));
  })).sort((a,b)=>Number(b.person===text)-Number(a.person===text)).map(v=>v.s);
}
function matches(unmatched=[]){
  if(!query.text.trim()){
    const top=popular.map(get).filter(Boolean);
    return [...top,...cards.filter(s=>!popular.includes(s.id))].filter(allowed);
  }
  const found=new Map();
  for(const part of query.text.split(/[,;]+/).map(t=>t.trim()).filter(Boolean)){
    const options=matchEntries(part).filter(allowed);
    if(!options.length)unmatched.push(part);
    for(const s of options)found.set(s.id,s);
  }
  return [...found.values()];
}
// Sugestão explícita; nunca trocar o termo digitado ou escolher uma peça automaticamente.
function correction(){
  const input=norm(query.text);
  if(input.length<3||input.length>25||/\d| /.test(input))return '';
  const close=words.find(w=>{
    if(Math.abs(w.length-input.length)>1)return false;
    const [long,short]=input.length>=w.length?[input,w]:[w,input];
    for(let i=0;i<long.length;i++){
      const cut=long.slice(0,i)+long.slice(i+1);
      if(cut===(long.length===short.length?short.slice(0,i)+short.slice(i+1):short))return true;
      if(long.slice(0,i)+long[i+1]+long[i]+long.slice(i+2)===short)return true;
    }
    return false;
  });
  return close?close[0].toUpperCase()+close.slice(1):'';
}
function groupCards(list){
  const grouped=new Map();
  for(const s of list){
    const key=s.rarity?s.edition+'-legend-'+s.code:s.id;
    if(!grouped.has(key))grouped.set(key,[]);
    grouped.get(key).push(s);
  }
  if(query.text.trim())return [...grouped.values()].sort(([a],[b])=>
    b.edition-a.edition||groupOrder[a.collection]-groupOrder[b.collection]);
  return [...grouped.values()];
}
function searchScreen(){
  main.innerHTML=`<section class="finder">
    <div class="sweep"></div><div class="faces" aria-hidden="true">${['2026-ARG17','2026-BRA14','2026-POR15'].map(id=>sticker(id)).join('')}${twinkle}${twinkle}</div>
    <div class="intro"><span class="eyebrow">Busca inteligente</span><h1>Qual figurinha <em>falta?</em></h1></div>
    <div class="search" role="search">${icon('Search')}<input type="search" aria-label="Buscar por nome, seleção ou código" placeholder="Nome, seleção ou código" autocomplete="off" maxlength="120" value="${esc(query.text)}" spellcheck="false" enterkeyhint="search">
    ${btn('clear',icon('X'),'','Limpar busca')}</div>
    <div class="examples"><span>Experimente</span>${['BRA 14, ARG 17','Messi ouro','Vini Jr'].map(t=>btn('try:'+t,t)).join('')}</div></section>
    <div id="filters"></div><div class="search-layout"><section id="results" aria-label="Resultados"></section><aside id="preview" aria-label="Figurinha em detalhe"></aside></div>`;
  filters();results();
  fieldObserver.observe($('.search'));
}
function filters(){
  $('#filters').innerHTML=editions(query.year,true)+`<label class="type-filter">${icon('SlidersHorizontal')}<select aria-label="Tipo de figurinha">
    ${Object.entries(typeNames).map(([key,name])=>`<option value="${key}" ${query.type===key?'selected':''}>${name}</option>`).join('')}</select>${icon('ChevronDown')}</label>`;
}
function noResult(){
  const fixed=correction(),filtered=query.year||query.type;
  const scope=[typeNames[query.type||''],query.year&&'Copa '+query.year].filter(Boolean).join(' · ');
  return `<div class="empty">${icon('Search')}<h2>Nenhuma figurinha encontrada</h2>
    ${filtered?`<p>${scope}</p>`:''}
    ${fixed?`<p>Você quis dizer ${btn('try:'+fixed,esc(fixed)+'?','link')}</p>`:`<p>${filtered?'Tente outra Copa ou procure em todos os tipos.':'Confira o nome ou digite o código, como BRA14.'}</p>`}
    ${btn(filtered?'unfilter':'clear',filtered?'Remover filtros':'Limpar busca','primary')}</div>`;
}
function row(group){
  const s=group[0];
  if(!s.rarity)return `<article class="result" data-focus="${s.id===query.selected}">
    ${btn('detail:'+s.id,sticker(s.id)+`<span class="ident"><strong>${esc(nameOf(s))}</strong><small><b>${esc(s.code)}</b>${esc(contextOf(s))}</small></span>`,'pick','Ver '+actionLabel(s.id))}
    ${countBtn(s.id)}</article>`;
  return `<article class="legend-row"><div class="legend-head"><span class="legend-label">${icon('Sparkles')}Legend</span><strong>${esc(nameOf(s))}</strong><small>${esc(s.code)} · ${s.edition}</small></div>
    <div class="variants">${group.map(v=>`<div class="variant ${v.rarity}" data-focus="${v.id===query.selected}">${
      btn('detail:'+v.id,sticker(v.id)+`<span>${color(v)}</span>`,'piece','Ver '+actionLabel(v.id))}${countBtn(v.id)}</div>`).join('')}</div></article>`;
}
function detail(s){
  return `<div class="spot ${s.rarity||'regular'}">
    <span class="edition">Copa ${s.edition}</span>
    ${btn('enlarge:'+s.id,icon('ZoomIn'),'magnify','Ampliar figurinha',art(s.id)?'':'hidden')}
    ${twinkle}${twinkle}${sticker(s.id)}
    ${!art(s.id)?'<small>Foto indisponível</small>':''}</div>
    <div class="caption"><span class="eyebrow">${typeOf(s)}${s.rarity?' · '+color(s):''}</span>
    <h2>${esc(nameOf(s))}</h2><p>${esc(s.code)} · ${esc(contextOf(s))}</p>
    ${btn('toggle:'+s.id,icon(amount(s.id)?'Check':'Plus')+(amount(s.id)?'Na lista · Remover':'Adicionar à lista'),'primary','',pressed(!!amount(s.id)))}</div>`;
}
function openSticker(){dialog('detail','Detalhes da figurinha',detail(get(query.selected)))}
function results(){
  const unmatched=[],items=matches(unmatched),groups=groupCards(items);
  const warning=unmatched.length?'Sem resultado: '+unmatched.join(', '):'';
  const active=items.find(v=>v.id===query.selected)||groups[0]?.[0];
  query.selected=active?.id;
  $('[data-do=clear]').hidden=!query.text;
  const title=query.text.trim()||query.type||query.year?items.length+(items.length===1?' figurinha':' figurinhas'):'Explore a coleção';
  const clear=query.type?btn('unfilter',typeNames[query.type]+icon('X'),'active-type','Limpar filtros de Copa e tipo'):query.year?btn('unfilter','Limpar filtros','link'):'';
  $('#results').innerHTML=items.length?`<div class="result-title"><h2>${title}</h2>${clear}</div>`+
    (warning?`<p class="unmatched">${esc(warning)}</p>`:'')+
    groups.slice(0,query.limit).map(row).join('')+
    (groups.length>query.limit?btn('more','Ver mais figurinhas '+icon('ArrowDown'),'more'):''):noResult();
  $('#preview').innerHTML=active?detail(active):'';
  $('.search-layout').classList.toggle('without',!active);
  sr(items.length?[title,warning].filter(Boolean).join('. '):'Nenhuma figurinha encontrada');
}
