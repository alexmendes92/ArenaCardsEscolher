'use strict';
let method=focusMode?'audio':'documents',started=0,interval,mediaError='';
const urls=new Map();
const voice=()=>method==='audio';
const duration=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const size=f=>f.size<1048576?Math.max(1,Math.round(f.size/1024))+' KB':(f.size/1048576).toFixed(1).replace('.',',')+' MB';
function fileRow(f,i){
  const kind=AC.attachmentKind(f);
  const image=kind==='Imagem',audio=kind==='Áudio';
  return `<article class="file-line">
    ${btn('file:'+i,image?`<img src="${urls.get(f)}" alt="">`:icon(audio?'Headphones':'FileText'),'file-preview','Abrir '+f.name)}
    <div><b>${esc(f.name)}</b><small>${kind} · ${size(f)}</small></div>${btn('delete:'+i,icon('Trash2'),'remove','Remover '+f.name)}
    ${audio?`<audio controls preload="metadata" aria-label="Ouvir ${esc(f.name)}" src="${urls.get(f)}"></audio>`:''}
    </article>`;
}
const folder=()=>`<div class="folder" aria-hidden="true"><div class="pocket"></div><div class="sheet"><b>Copa 2026</b><span>BRA14</span><span>ARG17</span><span>POR15</span></div>
  ${photo(get('2026-BRA14'))}${photo(get('2026-ARG17'))}<div class="front">${icon('Paperclip')}</div>${spark}</div>`;
function audioPanel(){
  const bars=Array.from({length:47},(_,n)=>`<i style="--h:${10+Math.round(83*Math.abs(Math.sin(n*.19)*Math.sin(n*1.38)))}%;--d:${(n%6)*22}ms"></i>`).join('');
  return `<div class="recorder" aria-busy="${!!started}"><div class="wave" aria-hidden="true">${bars}</div>
    <strong id="duration">${duration(started?Math.floor((Date.now()-started)/1000):0)}</strong>
    <p>${started?'Gerando áudio de teste…':'Até 2 min · Simulação sem microfone'}</p>
    ${started?btn('stop',icon('Square')+'Parar e anexar','primary')+btn('cancel-audio','Descartar','text'):
    btn('record',icon('Mic')+'Simular gravação','primary')+btn('pick:audio','Escolher áudio pronto','text')}</div>`;
}
function mediaView(){
  const tabs=['documents','audio'].map((m,i)=>btn('method:'+m,icon(i?'Mic':'Image')+(i?'Áudio':'Foto ou PDF'),'','',press(m===method)+' '+disabled(!!started))).join('');
  const docs=`${folder()}<h2>Foto da lista ou PDF</h2><p>Deixe a Copa e os códigos visíveis.</p>
    ${btn('pick:documents',icon('Upload')+'Escolher arquivos','primary')}${btn('example-file','Usar exemplo','text')}`;
  const inbox=`<div class="inbox">${icon('Inbox')}<h2>Solte os arquivos aqui</h2>
    <p>Fotos, PDF ou áudio</p><div>${btn('pick:all',icon('Plus')+'Anexar','primary')}${btn('method:audio',icon('Mic')+'Gravar','secondary')}</div></div>`;
  return heading()+`<div class="split media"><section>${!dense?`<div class="switch">${tabs}</div>`:''}
  <div id="drop" class="${dense&&!voice()?'plain':'field-art'}">${voice()?audioPanel():dense?inbox:docs}</div>
  ${dense?btn(voice()?'method:documents':'example-file',voice()?'Voltar aos arquivos':'Usar imagem de exemplo','link','',''+disabled(started)):''}
  <p class="fine">${icon('Info')}Até 8 arquivos · 15 MB por arquivo · 40 MB no total</p>
  ${mediaError?`<p role="alert" class="warning">${esc(mediaError)}</p>`:''}</section>
  <aside><div class="pair"><h2>Na sua lista</h2><b class="pill">${files.length} / 8</b></div>
    <div class="files">${files.length?files.map(fileRow).join(''):`<div class="blank">${icon('Paperclip')}Nenhum arquivo adicionado.</div>`}</div>
    <label class="note-label" for="memo">Observação <small>Opcional</small></label>
    <textarea maxlength="1000" id="memo" placeholder="Ex.: preciso de duas de cada.">${esc(note)}</textarea>
    <p class="fine">${icon('ShieldCheck')}Os arquivos ficam só nesta aba. Envie cada um à parte no atendimento.</p>
    <div class="dock">${btn('go:revisao','Revisar lista'+icon('ArrowRight'),'primary')}</div>
  </aside></div>`;
}
function chooseFiles(type){
  picker.accept=type==='audio'?'audio/*':type==='documents'?'image/*,application/pdf':'image/*,application/pdf,audio/*';
  picker.dataset.method=type;picker.value='';picker.click();
}
function addFiles(incoming,type='all'){
  const errors=[];let added=0;
  for(const file of incoming){
    const actual=type==='all'?(AC.attachmentKind(file)==='Áudio'?'audio':'documents'):type;
    const r=AC.filterAttachments([file],files,actual);
    errors.push(...r.rejected);
    for(const f of r.files){files.push(f);urls.set(f,URL.createObjectURL(f));added++}
  }
  mediaError=errors.join(' ');
  if(page!=='anexos')return;
  render(toolKey());
  if(added){
    all('.file-line').at(-1).classList.add('land');
    notify(added===1?'Arquivo adicionado nesta aba.':added+' arquivos adicionados.');
  }else if(mediaError)$('.warning')?.scrollIntoView({block:'center'});
}
function exampleImage(){
  const c=document.createElement('canvas');c.width=560;c.height=380;
  const x=c.getContext('2d');
  x.fillStyle='#fffdf3';x.fillRect(0,0,c.width,c.height);
  x.fillStyle='#0f3527';x.fillRect(0,0,c.width,99);
  x.font='700 35px "Space Grotesk",sans-serif';x.fillStyle='#e1f77c';x.fillText('Minha lista · Copa 2026',25,65);
  ['BRA14   Vinicius Júnior','ARG17   Lionel Messi','POR15   Cristiano Ronaldo'].forEach((s,i)=>{
    x.fillStyle='#d5dacf';x.fillRect(0,180+i*76,c.width,2);
    x.fillStyle='#153f31';x.fillText(s,27,160+i*76);
  });
  c.toBlob(blob=>{if(blob&&page==='anexos')addFiles([new File([blob],'lista-copa-2026.png',{type:'image/png',lastModified:0})])});
}
function previewFile(i){
  const f=files[i],kind=AC.attachmentKind(f);
  pop(f.name,kind==='Imagem'?`<img class="file-full" alt="Imagem anexada" src="${urls.get(f)}">`:
    kind==='Áudio'?`<audio controls src="${urls.get(f)}"></audio>`:
    `<p>PDF · ${size(f)}. Arquivo mantido nesta aba, sem envio.</p>`);
}
function removeFile(i){
  const [file]=files.splice(i,1);URL.revokeObjectURL(urls.get(file));urls.delete(file);
  mediaError='';render();refocus('delete:'+Math.min(files.length-1,i))||$('#memo').focus({preventScroll:true});
  notify('Arquivo removido.',()=>{urls.set(file,URL.createObjectURL(file));files.splice(i,0,file);render('delete:'+i)});
}
function startSample(){
  started=Date.now();mediaError='';render('stop');
  interval=setInterval(()=>{
    const elapsed=Math.floor((Date.now()-started)/1000);
    if(elapsed>=120)finishSample();else if($('#duration'))$('#duration').textContent=duration(elapsed);
  },500);
}
function stopSample(){clearInterval(interval);started=0}
// Amostra WAV de teste; não solicita acesso a dispositivos.
function finishSample(){
  const n=8000*Math.max(1,Math.min(120,Math.ceil((Date.now()-started)/1000)));
  stopSample();
  const data=new Uint8Array(44+n), view=new DataView(data.buffer);
  for(const [i,text] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])data.set(new TextEncoder().encode(text),i);
  for(const [i,v] of [[4,36+n],[16,16],[24,8000],[28,8000],[40,n]])view.setUint32(i,v,true);
  for(const [i,v] of [[20,1],[22,1],[32,1],[34,8]])view.setUint16(i,v,true);
  for(let i=0;i<n;i++) data[44+i]=128+Math.round(13*Math.sin(2*Math.PI*440*i/8000)*Math.max(0,1-(i%4000)/1800));
  addFiles([new File([data],'audio-de-teste.wav',{type:'audio/wav'})]);
}
