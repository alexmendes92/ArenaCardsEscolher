'use strict';
const demo=()=>({name:'Colecionador Teste',phone:'(11) 90000-0000',cep:'',street:'',no:'',district:'',city:'',uf:'',extra:''});
let contact=demo(),mode='later',stage=1,estimate='',includeAddress=false,confirmed=false;
const options={
  later:['Combinar','No atendimento','Headphones'],
  post:['Correios','Envio para seu CEP','Truck'],
  pickup:['Retirada','São Paulo · SP','Store']
};
const address=()=>`${contact.street}, ${contact.no}${contact.extra?' · '+contact.extra:''} · ${contact.district} · ${contact.city}/${contact.uf.toUpperCase()} · ${contact.cep}`;
const digits=t=>t.replace(/\D/g,'');
const chosenAddress=()=>mode==='post'&&includeAddress;
const artMode=k=>k==='later'?`<svg class="talk" viewBox="0 0 160 112" fill="none" aria-hidden="true">
  <path fill="#e1eed9" d="M9 47C9 2 66 2 111 14c55 15 55 72-6 85C63 108 5 89 9 47Z"/>
  <g stroke="#0F3527" stroke-width="3.5" stroke-linejoin="round">
  <path fill="#f7c85b" d="M78 44h48q10 0 10 10v27q0 8-9 8v12l-19-12H78q-10 0-10-10V54q0-10 10-10Z"/>
  <path fill="#fffdfa" d="M35 19h62q11 0 11 11v30q0 10-11 10H60L38 86V70h-3q-11 0-11-10V30q0-11 11-11Z"/></g>
  <g fill="#0F3527"><circle cx="46" cy="44" r="5"/><circle cx="65" cy="44" r="5"/><circle cx="84" cy="44" r="5"/></g></svg>`:`<img alt="" src="${k==='post'?'caminhao':'sacola'}.svg">`;
function modeList(){
  const list=Object.entries(options).map(([k,[title,sub,pic]])=>btn('mode:'+k,
    (dense?icon(pic):`<span class="art">${artMode(k)}</span>`)+
    `<span><strong>${title}</strong><small>${sub}</small></span><i>${mode===k?icon('Check'):''}</i>`,'mode','',press(mode===k))).join('');
  const info=mode==='post'?postFields():`<p class="fine">${icon('Info')}${mode==='later'?'Você pode cotar sem informar CEP ou endereço.':'Combine o local e o horário com o atendimento.'}</p>`;
  return `<section class="methods"><h2>Como quer receber?</h2><div class="modes">${list}</div>${info}</section>`;
}
const field=(k,label,placeholder='',attrs='')=>`<label>${label}<input id="${k}" data-field="${k}" autocomplete="off" value="${esc(contact[k])}" placeholder="${esc(placeholder)}" ${attrs}></label>`;
function contactFields(){
  return `<section class="person">
    <div class="pair"><h2>Seu contato</h2>${btn('reset-contact',icon('RotateCcw')+'Exemplo','link')}</div>
    <div class="inputs">${field('name','Nome','Seu nome','maxlength="100" required')}${field('phone','WhatsApp com DDD','(00) 00000-0000','inputmode="tel" maxlength="15" required')}</div>
    <p class="fine">${icon('ShieldCheck')}Use dados fictícios. Nada será enviado.</p>
  </section>`;
}
function postFields(){
  return `<div class="shipping">
    <div class="postal">${field('cep','CEP','00000-000','inputmode="numeric" maxlength="9"')}${btn('estimate','Simular prazo','secondary')}</div>
    <div id="estimate" role="status">${estimate?`<p class="fine">${icon('Truck')}${estimate}</p>`:''}</div>
    <label class="check"><input id="address" type="checkbox" ${includeAddress?'checked':''}>Incluir endereço na cotação</label>
    ${includeAddress?`<div class="address">
     ${field('street','Rua ou avenida','','maxlength="180"')}
     <div class="inputs">${field('no','Número','','maxlength="20"')}${field('extra','Complemento (opcional)','','maxlength="120"')}</div>
     ${field('district','Bairro','','maxlength="100"')}
     <div class="inputs">${field('city','Cidade','','maxlength="100"')}${field('uf','UF','SP','maxlength="2"')}</div>
     <label class="check"><input id="confirm" type="checkbox" ${confirmed?'checked':''}>Confirmo este endereço para a cotação</label></div>`:''}</div>`;
}
function parcel(){
  return `<div class="parcel field-art" aria-hidden="true">
    <svg class="track" viewBox="0 0 430 210"><path d="M-5 148Q59 20 160 74T308 99Q382 10 450 40" stroke="currentColor" stroke-width="2" stroke-dasharray="6 7" fill="none"/></svg>${spark}
    <div class="box-art"><div class="lid"></div><div class="stamp">${icon('ShieldCheck')}<b>AC</b></div><div class="barcode"></div></div>
    <div class="vehicle">${artMode(mode)}</div>
  </div>`;
}
function deliverySummary(){
  return `<div class="dispatch ticket">${parcel()}<div class="ticket-body">
   <div class="pair"><h2>Sua cotação</h2>${btn('go:revisao','Revisar','link')}</div>
   <div class="pair"><span>${codes(entries().length)}</span><b>${units(count())}</b></div>
   <div class="pair"><span>Entrega</span><b>${options[mode][0]}</b></div>
   <div class="pair"><span>Frete</span><b>${mode==='pickup'?'Retirada':'A combinar'}</b></div>${mediaInfo()}</div></div>`;
}
function deliveryView(){
  if(!hasList())return heading()+emptyState();
  const next=focusMode&&stage===1;
  const parts=focusMode?(next?modeList():`${btn('stage:1',icon('ArrowLeft')+'Voltar · '+options[mode][0],'link')}${contactFields()}`):
    dense?modeList()+contactFields():contactFields()+modeList();
  return heading(titles.entrega,focusMode?`<b class="pill">Etapa ${stage} de 2</b>`:'')+
    `<div class="split delivery"><section>${focusMode?parcel():''}${parts}
      <div id="error" role="alert"></div></section>
      <aside class="sticky">${focusMode?ticket():deliverySummary()}
      <div class="dock">${btn(next?'stage:2':'finish',(next?'Continuar':'Conferir cotação')+icon('ArrowRight'),'primary')}</div></aside></div>`;
}
function flagError(id,message){
  const el=$('#'+id);
  $('#error').innerHTML=`<p class="warning">${icon('CircleAlert')}${message}</p>`;
  el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby','error');el.focus();el.scrollIntoView({block:'center'});
  return false;
}
function checkAddress(){
  if(mode!=='post')return true;
  if((includeAddress||contact.cep)&&digits(contact.cep).length!==8)return flagError('cep','Digite os oito números do CEP.');
  if(!includeAddress)return true;
  for(const id of ['street','no','district','city'])if(!contact[id].trim())return flagError(id,'Preencha o campo destacado para incluir o endereço.');
  if(!/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/i.test(contact.uf))return flagError('uf','Confira a sigla do estado.');
  if(!confirmed)return flagError('confirm','Confirme o endereço ou desmarque a opção de incluí-lo.');
  return true;
}
function finish(){
  if(contact.name.trim().length<2)return flagError('name','Informe o nome de contato.');
  if(!/^[1-9]{2}(?:9\d{8}|\d{8})$/.test(digits(contact.phone)))return flagError('phone','Confira o DDD e o número do WhatsApp.');
  if(!checkAddress())return;
  const location=chosenAddress()?address():mode==='post'&&contact.cep?'CEP '+contact.cep:options[mode][1];
  pop('Confira a cotação',`<div class="recap"><div class="seal">${icon('CheckCheck')}</div>
    <b>${subtotal()}</b><p>${esc(contact.name)} · ${esc(contact.phone)}</p>
    <h3>${options[mode][0]}</h3><p>${esc(location)}</p>${mediaInfo()}
    ${note?`<p class="note">${esc(note)}</p>`:''}
    <p class="fine">Prévia local. O atendimento confirma valores e disponibilidade. Nada foi enviado.</p>
    ${hasList()?btn('copy',icon('Copy')+'Copiar lista','primary'):''}${btn('close','Voltar e editar','link')}</div>`);
}
function editField(el){
  const k=el.dataset.field;
  let value=el.value;
  if(k==='phone'){
    const d=digits(value).slice(0,11);
    value=d.length<3?d:`(${d.slice(0,2)}) ${d.slice(2).replace(/(\d{4,5})(\d{4})$/,'$1-$2')}`;
  }
  if(k==='cep'){
    value=digits(value).slice(0,8).replace(/(\d{5})(\d+)/,'$1-$2');
    estimate='';$('#estimate').replaceChildren();
  }
  if(k==='uf')value=value.toUpperCase();
  if(el.value!==value)el.value=value;
  contact[k]=value;
  if(k!=='name'&&k!=='phone'){
    confirmed=false;if($('#confirm'))$('#confirm').checked=false;
  }
  el.removeAttribute('aria-invalid');$('#error').replaceChildren();
}
