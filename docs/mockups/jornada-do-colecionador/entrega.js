'use strict';
const exampleContact=()=>({name:'Colecionador Teste',phone:'(11) 90000-0000',cep:'00000-000',mode:'later',street:'',no:'',city:'',district:'',uf:'',extra:'',use:false});
let contact=exampleContact(),fromAccount=false, quoted=false;
const deliveryNames={later:'Combinar com o atendimento',post:'Envio pelos Correios',pickup:'Retirada em São Paulo/SP'};
const address=()=>`${contact.street}, ${contact.no}${contact.extra?' · '+contact.extra:''} · ${contact.district} · ${contact.city}/${contact.uf} · CEP ${contact.cep}`;
const contactOK=()=>contact.name.trim().length>1 && /^[1-9]{2}(?:9\d{8}|\d{8})$/.test(contact.phone.replace(/\D/g,''));
const addressOK=()=>['street','no','city','district','uf'].every(k=>contact[k].trim()) && /^[a-z]{2}$/i.test(contact.uf) && contact.cep.replace(/\D/g,'').length===8;
const input=(key,title,placeholder='',attrs='')=>`<label>${title}<input autocomplete="off" id="${key}" data-contact="${key}" placeholder="${placeholder}" value="${esc(contact[key])}" ${attrs}></label>`;
const stepBar = i=>`<div class="steps">${['Contato e entrega','Cotação','Protocolo'].map((s,n)=>`<span ${n===i?'aria-current="step"':''}><b>${n<i?icon('Check'):n+1}</b>${s}</span>`).join('')}</div>`;
function delivery(){
  return `${stepBar(0)}<div class="split forms"><section>
    ${head('Contato e entrega','Use apenas dados fictícios nesta demonstração.')}
    <div class="paper stack"><div class="between"><h2>Seu contato</h2>${btn('go:acesso',icon('UserRound')+(state.user?'Minha conta':'Entrar'),'link')}</div>
    ${state.user?hint(fromAccount?'Dados do perfil em uso. Ao sair, eles serão removidos.':`Endereço salvo · Vila Exemplo, SP ${btn('profile','Revisar endereço','link')}`):''}
    <div class="pair">${input('name','Nome *','Seu nome')}${input('phone','WhatsApp com DDD *','(00) 00000-0000','inputmode="tel"')}</div>
    <hr><div class="between"><h2>Como receber?</h2>${img(contact.mode==='pickup'?'sacola.svg':'caminhao.svg','','illustration')}</div>
    <div class="options">${Object.entries(deliveryNames).map(([key,title])=>btn('delivery:'+key,icon(key==='later'?'Headphones':key==='pickup'?'Store':'Truck')+title+`<i></i>`,'choice','',pressed(contact.mode===key))).join('')}</div>
    ${contact.mode==='post'?`<div class="pair end">${input('cep','CEP','00000-000','inputmode="numeric" maxlength="9"')}${btn('estimate','Consultar prazo','sub')}</div>
    ${quoted?'<div id="estimate">'+hint('Simulação: 3 a 6 dias úteis após a postagem. O atendimento confirma prazo e frete.')+'</div>':''}
    <details ${contact.use||contact.street?'open':''}><summary>Incluir endereço (opcional)</summary><div class="stack">
    ${input('street','Rua ou avenida *')}<div class="pair">${input('no','Número *')}${input('extra','Complemento')}</div>
    ${input('district','Bairro *')}<div class="pair">${input('city','Cidade *')}${input('uf','UF *','SP','maxlength="2"')}</div>
    <label class="check"><input type="checkbox" id="use" ${contact.use?'checked':''}>Confirmo este endereço para a cotação</label></div></details>`:
    `<p>${contact.mode==='pickup'?'Combine local e horário com o atendimento. O endereço não entra na solicitação.':'Você pode pedir a cotação sem informar endereço ou CEP.'}</p>`}
    <div id="form-error" role="alert"></div>
    ${btn('checkout','Conferir cotação '+icon('ArrowRight'),'primary block')}</div></section>
    ${summary('Editar lista')}</div>`;
}
function alertForm(text,field){
  $('#form-error').textContent=text;
  (field?$('#'+field):$('#form-error')).scrollIntoView({block:'nearest'});
  if(field) $('#'+field).focus();
}
function checkout(){
  if(!contactOK())return alertForm('Preencha o nome e um número com DDD.',contact.name.trim().length>1?'phone':'name');
  if(contact.use&&!addressOK())return alertForm('Revise os campos obrigatórios do endereço e o CEP.','cep');
  if(!hasItems())return review();
  go('cotacao');
}
function contactCard(){
  return `<div class="paper stack"><div class="between"><h2>Seus dados</h2>${btn('go:entrega','Editar '+icon('Pencil'),'link')}</div>
    ${contactOK()?`<strong>${esc(contact.name)}</strong><span>${esc(contact.phone)}</span>`:hint('Informe seu contato para solicitar uma cotação.','warn')}
    <hr><h3>${deliveryNames[contact.mode]}</h3>${contact.use?`<span>${esc(address())}</span>`:'<small>Sem endereço na solicitação.</small>'}</div>`;
}
let receipt=null, lastRequest='', receiptSerial=0, fault=false;
function quote(){
  if(!hasItems())return emptyList();
  return `${stepBar(1)}${head('Confira sua cotação','A solicitação não reserva produtos nem confirma uma compra.')}
    <div class="split forms"><section class="stack"><div class="paper">
    <div class="between"><h2>${units(count())}</h2>${btn('list',icon('Pencil')+' Editar lista','link')}</div>
    ${rows(entries())}${attachments()}${btn('go:anexos',icon('Paperclip')+' Anexos e observação','link')}</div>
    ${contactCard()}</section>
    <aside class="summary finish"><h2>Solicitar cotação</h2>
    <div class="between"><span>Produtos</span><b>Sob consulta</b></div><div class="between"><span>Frete</span><b>A combinar</b></div><hr>
    <p>O atendimento confirma os valores e a disponibilidade pelo WhatsApp.</p>
    ${fault?hint('Sem confirmação do serviço. Sua lista está aqui. Tente de novo ou copie a mensagem.','error'):''}
    ${btn('submit',icon('Send')+(fault?'Tentar novamente':'Simular solicitação'),'primary block')}
    ${btn('copy',icon('Copy')+' Copiar mensagem','sub block')}
    ${btn('see-message','Ver texto da cotação','link block')}
    <label class="check"><input type="checkbox" id="failure">Simular falha na próxima tentativa</label></aside></div>`;
}
function submit(){
  if(!contactOK() || (contact.use&&!addressOK()))return go('entrega');
  if(!message()||message().length>8000||entries().length>600) return pop('Revise sua solicitação',hint('A solicitação excede o limite. Nenhum item foi removido.','error')+btn('copy','Copiar lista completa','primary block'));
  const fail=$('#failure').checked;
  const button=$('[data-do="submit"]');
  button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Conferindo…';
  const key=JSON.stringify([message(),contact,state.files.map(f=>[f.name,f.size])]);
  setTimeout(()=>{
    if(!button.isConnected)return;
    fault=fail;
    if(fail){render('submit');return;}
    const duplicate=key===lastRequest;
    if(!duplicate)receiptSerial++;
    lastRequest=key;
    receipt={duplicate,code:'AC-DEMO-'+String(receiptSerial).padStart(4,'0'),body:message(),qty:count(),mode:contact.mode,files:state.files.map(f=>f.name)};
    go('protocolo');
  },460);
}
function confirmation(){
  const r=receipt || {code:'AC-DEMO-0000',body:AC.formatRequest(AC.listEntries(sample())),qty:4,mode:'later',files:[]};
  return `${stepBar(2)}<section class="receipt"><div class="ticket-top">${icon('BadgeCheck')}
    <div class="over">${receipt?'Simulação local':'Exemplo de recibo'}</div><h1>${receipt?'Cotação simulada':'Protocolo de exemplo'}</h1>
    <p>Nenhuma solicitação real foi enviada.</p></div>
    <div class="stub"><small>Protocolo</small><div class="between"><strong>${r.code}</strong>${ib('protocol','Copy','Copiar protocolo')}</div>
    ${r.duplicate?hint('Já registrada na simulação. Reutilizamos o mesmo protocolo.','ok'):''}
    <div class="between"><b>${units(r.qty)}</b><span>${deliveryNames[r.mode]}</span></div>
    ${r.files.length?hint('Envie os anexos separadamente: '+r.files.map(esc).join(', '),'warn'):''}
    <p>Guarde o protocolo para consultar o atendimento. Ele não confirma leitura, estoque, reserva ou pagamento.</p>
    ${btn('receipt-copy',icon('Copy')+' Copiar cotação','primary block')}
    ${btn('go:cotacao','Voltar à cotação','link block')}</div></section>`;
}
let codeError=false;
function access(){
  const code=state.auth==='code', pending=state.auth==='pending';
  return `<div class="access"><section class="stadium pass">
    <div class="over">${icon('TicketCheck')} Acesso do colecionador</div>
    <h2>Minha conta</h2><p>Use um endereço confirmado na sua próxima cotação.</p>
    <div class="credential">${brand}<div class="barcode"></div><b>COLECIONADOR</b><small>EXEMPLAR DE TESTE</small></div></section>
    <section class="paper stack">
    ${state.user?`${head('Você entrou','Perfil de demonstração. A lista e o álbum continuam separados.')}
    ${hint('Endereço confirmado · Vila Exemplo, SP')}
    ${btn('profile','Revisar para usar na entrega','primary block')}${btn('logout','Sair da conta','sub')}${btn('swap','Simular troca de sessão','link')}`:
    `${head(pending?'Código solicitado':code?'Digite o código':'Entrar na conta',pending?'O atendimento confere a solicitação antes de enviar o código manualmente pelo WhatsApp.':code?'O código é de uso único e vale por 15 minutos.':'Peça seu código ao atendimento. Você também pode continuar sem entrar.')}
    ${code?`<label>Código de demonstração<input id="code" autocomplete="off" placeholder="Use DEMO"></label>
      ${codeError?hint('Código inválido ou expirado. Tente DEMO ou solicite outro.','error'):''}
      ${btn('enter','Entrar','primary')}${btn('start','Solicitar novo código','link')}`:
    `${pending?hint('A solicitação não garante o envio. Neste protótipo, use DEMO.'):`<label>WhatsApp com DDD<input id="phone-test" autocomplete="off" inputmode="tel" value="(11) 90000-0000"></label>
    <small>Use o exemplo fictício. Nenhuma mensagem será enviada.</small><div id="form-error" role="alert"></div>
    ${btn('request','Solicitar código','primary')}`}
    ${btn('code',pending?'Digitar código de teste':'Já tenho um código',pending?'primary':'sub')}`}
    ${btn('guest','Continuar sem entrar '+icon('ArrowRight'),'link')}`}
    </section></div>`;
}
function profile(){
  pop('Endereço confirmado',`<div class="stack"><b>Colecionador Teste</b><p>Rua Exemplo, 10 · Vila Exemplo · São Paulo/SP</p>
    ${hint('Só usaremos os dados na entrega se você confirmar.')}
    ${btn('apply-profile','Usar estes dados','primary')}${btn('close','Cancelar','link')}</div>`);
}
function logout(change=false){
  if(fromAccount){ contact={...exampleContact(),name:'',phone:'',cep:''}; fromAccount=false; quoted=false; }
  state.user=false;state.auth='start';codeError=false;
  render();
  toast(change?'Sessão alterada. Entre de novo antes de continuar.':'Você saiu. Sua lista foi mantida.');
}
function market(){
  if(!count())return emptyList();
  return `<div class="split forms"><section>
    ${head('Confira sua lista','Copie o texto e cole na conversa da sua compra.','Mercado Livre')}
    <div class="paper">${rows(entries(),true)}${btn('go:importar','Adicionar códigos '+icon('Plus'),'link')}</div></section>
    <aside class="summary finish"><h2>Texto para copiar</h2><textarea readonly rows="9" aria-label="Lista pronta">${esc(message())}</textarea>
    ${btn('copy',icon('Copy')+' Copiar lista','primary block')}${btn('manual','Selecionar manualmente','link block')}</aside></div>`;
}
const urls=new Map();
let recording=0,clockId,mediaError='';
function release(file){URL.revokeObjectURL(urls.get(file));urls.delete(file);}
function attach(files){
  const result=AC.filterAttachments(files,state.files,state.method);
  for(const f of result.files){
    state.files.push(f);urls.set(f,URL.createObjectURL(f));
  }
  mediaError=result.rejected.join(' ');
  render();
  if(result.files.length)toast('Anexo adicionado nesta aba.');
}
function exampleFile(){
  const canvas=document.createElement('canvas');
  canvas.width=480;canvas.height=320;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f6f4ec';ctx.fillRect(0,0,480,320);
  ctx.fillStyle='#0f3527';ctx.fillRect(0,0,480,78);
  ctx.fillStyle='#fff';ctx.font='700 30px "Space Grotesk"';
  ctx.fillText('Lista de exemplo',30,50);
  ctx.fillStyle='#0f3527';
  ['Copa 2026','BRA14, BRA19, 2x POR15','Copa 2022','ARG10, BRA1'].forEach((s,i)=>{
    ctx.font=i%2?'500 24px "Plus Jakarta Sans"':'700 26px "Space Grotesk"';
    ctx.fillText(s,30,130+48*i);
  });
  canvas.toBlob(blob=>{
    if(blob&&page==='anexos'&&state.method==='documents')attach([new File([blob],'lista-exemplo.png',{type:'image/png',lastModified:0})]);
  });
}
function attachmentsPage(){
  const docs=state.method==='documents';
  return `<div class="split forms"><section>${head('Anexos e áudio','Os arquivos ficam nesta aba até recarregar. Você envia cada arquivo à parte no atendimento.','Minha lista')}
    <div class="paper stack">
    ${tabs('method',{documents:icon('Image')+' Imagem ou PDF',audio:icon('Mic')+' Áudio'},state.method,'Tipo de anexo')}
    ${docs?`<div class="drop">${icon('Upload')}<h2>Foto da lista ou PDF</h2><p>Deixe o ano da Copa e os códigos bem visíveis.</p>
      ${btn('pick','Escolher arquivos','primary')}${btn('sample-file','Usar imagem de exemplo','link')}</div>`:
    `<div class="drop">${icon('Mic')}<h2>${recording?'Gravação simulada':'Gravar uma lista'}</h2>
      <p>${recording?'<span id="clock">0:00</span> / 2:00':'Diga o ano da Copa, os códigos e as quantidades.'}</p>
      ${recording?btn('stop',icon('Square')+' Parar e ouvir','primary')+btn('cancel-audio','Descartar','link'):
      btn('permission','Simular gravação','primary')+btn('pick','Escolher áudio pronto','link')}</div>`}
    <input type="file" id="files" hidden multiple accept="${docs?'image/*,application/pdf,.pdf':'audio/*,.m4a,.weba'}">
    <small>Até 8 arquivos · 15 MB por arquivo · 40 MB no total</small>
    ${mediaError?hint(esc(mediaError),'error'):''}
    <label>Observação<textarea rows="3" maxlength="2000" id="note" placeholder="Ex.: preciso de duas de cada código.">${esc(state.note)}</textarea></label>
    </div></section>
    <aside class="summary finish"><div class="between"><h2>Nesta aba</h2><b class="counter">${state.files.length}/8</b></div>
    ${state.files.map((f,i)=>{
      const kind=AC.attachmentKind(f);
      return `<div class="file"><div class="between">${icon(kind==='Áudio'?'FileAudio':'FileText')}<b>${esc(f.name)}</b>
      ${ib('remove:'+i,'Trash2','Remover '+f.name,'danger')}</div>
      ${kind==='Áudio'?`<audio controls preload="metadata" src="${urls.get(f)}" aria-label="Ouvir ${esc(f.name)}"></audio>`:kind==='Imagem'?img(urls.get(f),'Prévia da imagem'):`<small>PDF · ${Math.ceil(f.size/1024)} KB</small>`}</div>`;
    }).join('')||'<p>Nenhum arquivo por enquanto.</p>'}
    ${btn('list','Conferir minha lista '+icon('ArrowRight'),'primary block')}
    ${btn('go:importar','Voltar aos códigos','link block')}</aside></div>`;
}
function permission(){
  pop('Permitir gravação?',`<div class="stack"><p>Nesta simulação o microfone não será ativado. Você ouvirá um tom de teste no lugar da sua voz.</p>
    ${btn('record','Permitir na simulação','primary')}${btn('deny','Simular acesso negado','sub')}</div>`);
}
function stopTimer(){clearInterval(clockId);recording=0;}
function startAudio(){
  closePop();recording=Date.now();render('stop');
  clockId=setInterval(()=>{
    const secs=Math.floor((Date.now()-recording)/1000);
    if(secs>=120)return stopAudio();
    if(!$('#clock'))return stopTimer();
    $('#clock').textContent=Math.floor(secs/60)+':'+num(secs%60);
  },500);
}
// Amostra PCM mono com pulsos de teste, sem permissão de microfone.
function stopAudio(){
  const n=8000*Math.max(1,Math.min(120,Math.ceil((Date.now()-recording)/1000)));
  stopTimer();
  const data=new Uint8Array(44+n), view=new DataView(data.buffer);
  for(const [i,text] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])data.set(new TextEncoder().encode(text),i);
  for(const [i,v] of [[4,36+n],[16,16],[24,8000],[28,8000],[40,n]])view.setUint32(i,v,true);
  for(const [i,v] of [[20,1],[22,1],[32,1],[34,8]])view.setUint16(i,v,true);
  for(let i=0;i<n;i++) data[44+i]=128+Math.round(13*Math.sin(2*Math.PI*440*i/8000)*Math.max(0,1-(i%4000)/1800));
  attach([new File([data],'audio-de-teste.wav',{type:'audio/wav'})]);
}
const failures={
  empty:['Lista vazia'], network:['Sem rede','WifiOff','Você está sem conexão','Continue montando e copiando a lista.'],
  missing:['Sem foto','ImageOff','Foto indisponível','Confira o código e o nome antes de escolher.'],
  storage:['Sem armazenamento','CircleAlert','Não foi possível salvar','A lista fica nesta aba. Copie antes de sair.'],
  manual:['Cópia bloqueada','Copy','Selecione a lista','A área de transferência não está disponível neste navegador.'],
  account:['Conta indisponível','UserRound','A conta não respondeu','Continue como visitante sem perder sua lista.'],
  delivery:['Falha no frete','Truck','Prazo indisponível','Você pode combinar a entrega depois.'],
  service:['Cotação sem resposta','Send','Sem confirmação','Não recebemos um protocolo. Sua lista foi mantida.']
};
function states(){
  const k=state.issue, [label,pic,title,desc]=failures[k];
  return `<div class="states"><section>${head('Erro e vazio','Escolha um cenário para testar o retorno.','Estados da interface')}
    <div class="menu">${Object.entries(failures).filter(([id])=>!ml||!['account','delivery','service'].includes(id)).map(([id,[n]])=>btn('issue:'+id,n+icon('ChevronRight'),'','',pressed(k===id))).join('')}</div></section>
    <section class="paper">${k==='empty'?emptyList():`<div class="empty">${icon(pic)}<h2>${title}</h2><p>${desc}</p>
      ${k==='missing'?rows(AC.listEntries({'2026-BRA14':1}),false,true)+btn('sticker-detail','Ver figurinha','primary'):
        k==='account'?btn('go:acesso','Tentar novamente','primary')+btn('guest','Continuar como visitante','link'):
        k==='delivery'?btn('later','Combinar a entrega','primary')+btn('go:entrega','Voltar à entrega','link'):
        k==='service'?btn('go:cotacao','Rever cotação','primary')+btn('copy','Copiar mensagem','link'):
        btn(k==='manual'?'manual':'copy',k==='manual'?'Selecionar texto':'Copiar lista','primary')+btn('go:kits','Continuar escolhendo','link')}</div>`}</section></div>`;
}
