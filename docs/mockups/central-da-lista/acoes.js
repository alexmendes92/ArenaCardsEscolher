'use strict';
function replay(){
  const animated=all('*',main).flatMap(el=>el.getAnimations()).filter(a=>a instanceof CSSAnimation&&a.animationName!=='wave');
  if(!animated.length){
    const focus=toolKey();
    render(focus,true);
  }else animated.forEach(a=>{a.currentTime=0;a.play()});
  say('Animação da etapa repetida.');
}
function action(key){
  const [cmd,arg]=key.split(':');
  if(cmd!=='undo')clearToast();
  if(ml&&!['plus','minus','filter','copy','detail','close','replay','undo','prev','next','piece','go'].includes(cmd))return;
  switch(cmd){
    case 'replay':return replay();
    case 'go':return go(arg);
    case 'close':return dimiss();
    case 'copy':return copyList();
    case 'detail':return detail(arg);
    case 'undo':{
      const callback=undo;clearToast();callback?.();return say('Alteração desfeita.');
    }
    case 'keep':
      if(omitted.has(arg))omitted.delete(arg);else omitted.add(arg);
      paintImport(false);refocus(key);return;
    case 'tips':return pop('Como importar', '<p>Separe os códigos por espaço, vírgula ou linha. Use x2 para duas unidades e escreva “Copa 2022:” em uma nova linha para mudar de edição.</p>');
    case 'fix':{
      const token=parse().unrecognized[0],input=$('#codes');
      beforeModal='';dimiss();input.focus();
      const i=draft.toUpperCase().indexOf(token?.toUpperCase());
      if(i>=0)input.setSelectionRange(i,i+token.length);
      return;
    }
    case 'clear':case 'example':{
      const el=$('#codes');el.value=cmd==='clear'?'':sample;
      if(cmd==='example'){year='2026';$('.year select').value=year}
      changeDraft(el.value);el.focus();return;
    }
    case 'apply':return applyImport();
    case 'apply-confirm':return applyImport(true);
    case 'prev':case 'next':case 'piece':{
      const move=cmd==='prev'?-1:1;
      if(arg==='proof'){
        const length=parse().items.length;
        pickIndex=(pickIndex+move+length)%length;
        $('#focus-piece').innerHTML=spotlight(parse().items,pickIndex,'proof');
      }else{
        const list=visibleEntries();
        reviewIndex=cmd==='piece'?Number(arg):(reviewIndex+move+list.length)%list.length;
        $('#review-piece').innerHTML=spotlight(list,reviewIndex,'review');
        all('.strip button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===reviewIndex)));
        $('.strip [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
      }
      $('.featured').classList.add('flip');refocus(key);say($('.spotlight h2').textContent);return;
    }
    case 'filter':reviewFilter=arg;reviewIndex=0;render(key);$('.lines,.shelf,.spotlight')?.classList.add('reveal');return;
    case 'plus':case 'minus':return updateItem(arg,selection[arg]+(cmd==='plus'?1:-1),key);
    case 'method':method=arg;mediaError='';render(key);$('#drop').classList.add('reveal');return;
    case 'pick':return chooseFiles(arg);
    case 'example-file':return exampleImage();
    case 'file':return previewFile(+arg);
    case 'delete':return removeFile(+arg);
    case 'record':return startSample();
    case 'stop':finishSample();refocus('record');return;
    case 'cancel-audio':stopSample();render('record');return;
    case 'mode':
      if(mode===arg)return;
      mode=arg;confirmed=includeAddress=false;estimate='';render(key);
      $('.vehicle')?.classList.add('arrive');$('.mode[aria-pressed=true] .art')?.classList.add('bump');
      $('.shipping')?.classList.add('reveal');say(options[mode].join(' · '));return;
    case 'stage':
      if(arg==='2'&&!checkAddress())return;
      stage=Number(arg);render('',true);main.focus({preventScroll:true});window.scrollTo(0,0);return;
    case 'reset-contact':Object.assign(contact,{name:demo().name,phone:demo().phone});render(key);return;
    case 'estimate':
      if(digits(contact.cep).length!==8)return flagError('cep','Digite os oito números do CEP para simular.');
      estimate='Simulação: 3 a 6 dias úteis após a postagem. Frete a confirmar.';
      $('#estimate').innerHTML=`<p class="fine reveal">${icon('Truck')}${estimate}</p>`;return;
    case 'finish':return finish();
  }
}
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-do]');
  if(target)return action(target.dataset.do);
  if(e.target===modal){
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dimiss();
  }
});
modal.addEventListener('close',()=>{
  if(!modal.open){modal.replaceChildren();refocus(beforeModal)}
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='codes'&&!e.isComposing){main.classList.remove('enter');changeDraft(el.value)}
  if(el.id==='memo')note=el.value;
  if(el.dataset.field)editField(el);
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.matches('.year select')){year=el.value;changeDraft(draft)}
  if(el===picker&&page==='anexos'&&el.files.length){addFiles([...el.files],el.dataset.method);el.value=''}
  if(el.id==='address'){
    includeAddress=el.checked;confirmed=false;render();$('#address').focus({preventScroll:true});$('.address')?.classList.add('reveal');
  }
  if(el.id==='confirm'){confirmed=el.checked;$('#error').replaceChildren();el.removeAttribute('aria-invalid')}
});
for(const type of ['dragover','dragleave','drop'])document.addEventListener(type,e=>{
  if(!e.dataTransfer?.types.includes('Files'))return;
  e.preventDefault();
  if(page!=='anexos'||modal.open)return;
  $('#drop').classList.toggle('over',type==='dragover');
  if(type==='drop')addFiles([...e.dataTransfer.files]);
});
document.addEventListener('error',e=>{
  if(e.target.matches?.('img'))e.target.hidden=true;
},true);
window.addEventListener('pagehide',e=>{
  if(!e.persisted){stopSample();urls.forEach(u=>URL.revokeObjectURL(u))}
});
go(page,true);
