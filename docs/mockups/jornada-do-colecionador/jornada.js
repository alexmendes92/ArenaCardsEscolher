'use strict';
const screens={kits,importar:importer,anexos:attachmentsPage,entrega:delivery,cotacao:quote,protocolo:confirmation,acesso:access,album,ml:market,estados:states,admin};
function render(focus) {
  const key=focus??document.activeElement?.dataset.do;
  toolbar();masthead();
  main.dataset.page=page;
  main.innerHTML=screens[page]();
  if(key)focusAction(key);
}
function route(){
  stopTimer();closePop();$('#toast').textContent='';
  const [scope,sub]=location.hash.slice(1).split('/');
  const target=scope==='ml'&&sub?sub:scope||params.get('tela');
  ml=fixedML||scope==='ml'||target==='ml';
  page=allowed().some(([k])=>k===target)?target:(ml?'ml':'kits');
  if(ml&&!['kits','importar','ml','album','estados'].includes(page))page='ml';
  if(ml&&['account','delivery','service'].includes(state.issue))state.issue='empty';
  render();
  window.scrollTo(0,0);frame.scrollTop=0;
  main.focus({preventScroll:true});
}
function go(key,fromStudio=false){
  const dest=ml&&!fromStudio&&key!=='ml'?'ml/'+key:key;
  if(location.hash==='#'+dest)route();
  else location.hash=dest;
}
function refreshList(id,delta){
  if(!state.list[id])return;
  state.list[id]=Math.min(99,state.list[id]+delta);
  if(!state.list[id])delete state.list[id];
  const focus=`${delta>0?'plus':'minus'}:${id}`;
  if(dialog.open){
    const position=dialog.scrollTop;
    render();review();dialog.scrollTop=position;
    focusAction(focus,dialog);
  }
  else render(focus);
}
function activate(action,el){
  const [key,id]=action.split(':');
  switch(key){
    case 'go':return go(id,studio.contains(el)||el.closest('.directory'));
    case 'gallery':return gallery();
    case 'menu':return menu();
    case 'mobile':mobile=!mobile;toolbar();return focusAction('mobile');
    case 'expand':isolated=!isolated;toolbar();masthead();return focusAction('expand',isolated?$('#mast'):studio);
    case 'reset':return pop('Reiniciar demonstração?',`<p>As alterações nesta aba serão perdidas, inclusive arquivos e progresso fictício.</p><div class="stack">${btn('reload','Reiniciar','primary')}${btn('close','Cancelar','sub')}</div>`);
    case 'reload':return location.reload();
    case 'close':return closePop();
    case 'list':return review();
    case 'clear':return pop('Limpar minha lista?',`<p>${ml?'Os itens serão removidos.':'Itens, anexos e observação serão removidos.'} Seu álbum não muda.</p>${btn('clear-now','Limpar lista','destructive block')}${btn('list','Cancelar','link block')}`);
    case 'clear-now':
      state.list={};
      if(!ml){state.note='';state.files.forEach(release);state.files=[];}
      closePop();render();return review();
    case 'copy':case 'manual':return hasItems()?copyText(message(),key==='manual'):review();
    case 'minus':case 'plus':return refreshList(id,key==='minus'?-1:1);
    case 'year':state.year=id;break;
    case 'filter':state.filter=id;break;
    case 'product':return product(id);
    case 'increase':case 'decrease':{
      const field=$('#quantity'),cap=99-(state.list[dialog.dataset.product]||0);
      field.textContent=Math.max(1,Math.min(cap,+field.textContent+(key==='increase'?1:-1)));return;
    }
    case 'add':
      state.list[id]=Math.min(99,(state.list[id]||0)+Number($('#quantity').textContent));
      closePop();render('product:'+id);return toast('Adicionado à lista · '+units(count()));
    case 'example':state.draft=example;state.base='2026';break;
    case 'erase':state.draft='';render();return $('#draft').focus();
    case 'fix':{
      const token=parseDraft().unrecognized[0],p=state.draft.indexOf(token);
      $('#draft').focus();if(p!==-1)$('#draft').setSelectionRange(p,p+token.length);return;
    }
    case 'suggest':{
      const {token,edition,item}=parseDraft().suggestions[id];
      state.draft=state.draft.replace(token,'')+`\nCopa ${edition}:\n${item.quantity}x ${item.sticker.code}`;
      break;
    }
    case 'merge':return merge();
    case 'view':book.view=id;break;
    case 'find-missing':
      book.team=pools[book.year].find(s=>!amount(s.id)).teamCode;book.view='miss';break;
    case 'sticker':return sticker(id);
    case 'more':case 'less':
      if(key==='less'&&amount(id)===1)return;
      book.counts[id]=Math.max(1,amount(id)+(key==='more'?1:-1));book.undo=null;
      render();sticker(id);return focusAction(action,dialog);
    case 'mark':return changeBook(id,amount(id)?0:1);
    case 'unmark':{
      const undo=book.undo;
      book.counts[undo.id]=undo.n;book.undo=null;
      closePop();render('sticker:'+undo.id);return toast('Última marcação desfeita.');
    }
    case 'method':stopTimer();state.method=id;mediaError='';break;
    case 'sample-file':return exampleFile();
    case 'pick':return $('#files').click();
    case 'permission':return permission();
    case 'record':return startAudio();
    case 'cancel-audio':stopTimer();break;
    case 'deny':closePop();mediaError='Acesso negado. Escolha um áudio pronto ou tente outra vez.';break;
    case 'stop':return stopAudio();
    case 'remove':release(state.files.splice(+id,1)[0]);mediaError='';break;
    case 'delivery':contact.mode=id;contact.use=false;break;
    case 'estimate':
      if(contact.cep.replace(/\D/g,'').length!==8)return alertForm('Confira os oito dígitos do CEP.','cep');
      quoted=true;break;
    case 'checkout':fault=false;return checkout();
    case 'submit':return submit();
    case 'see-message':return pop('Texto da cotação',`<textarea rows="10" readonly aria-label="Mensagem">${esc(message())}</textarea>${btn('copy','Copiar mensagem','primary block')}`);
    case 'receipt-copy':return copyText(receipt?.body||AC.formatRequest(AC.listEntries(sample())));
    case 'protocol':return copyText(receipt?.code||'AC-DEMO-0000');
    case 'start':case 'code':state.auth=key;codeError=false;render();return $(key==='code'?'#code':'#phone-test').focus();
    case 'request':
      if(!/^[1-9]{2}9\d{8}$/.test($('#phone-test').value.replace(/\D/g,'')))return alertForm('Confira o número com DDD.','phone-test');
      state.auth='pending';break;
    case 'enter':
      codeError=$('#code').value.trim()!=='DEMO';state.user=!codeError;
      if(codeError){render();return $('#code').focus();}
      break;
    case 'profile':return profile();
    case 'apply-profile':
      contact={...exampleContact(),mode:'post',street:'Rua Exemplo',no:'10',district:'Vila Exemplo',city:'São Paulo',uf:'SP',use:true};
      fromAccount=true;quoted=false;return go('entrega');
    case 'guest':return go('entrega');
    case 'swap':case 'logout':return logout(key==='swap');
    case 'issue':state.issue=id;break;
    case 'later':contact.mode='later';contact.use=false;return go('entrega');
    case 'sticker-detail':return pop('BRA14 · Copa 2026',rows(AC.listEntries({'2026-BRA14':1}))+btn('go:importar','Importar códigos','primary block'));
    case 'admin-session':state.adminOut=!state.adminOut;editor.draft={};break;
    case 'tab':editor.tab=id;editor.query='';break;
    case 'reset-search':editor.query='';render();return $('#search').focus();
    case 'edit-price':return editPrice(id);
    case 'save-price':{
      const n=$('#quote-only').checked?null:parsePrice($('#price').value);
      if(Number.isNaN(n))return alertForm('Informe um valor positivo com até duas casas decimais.','price');
      setPrice(id,n);closePop();return render('edit-price:'+id);
    }
    case 'csv':return importPrices();
    case 'diff':return confirmPrices();
    case 'publish':return publish();
    case 'discard':editor.draft={};closePop();break;
    default:return;
  }
  render(action);
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-do]');
  if(el)activate(el.dataset.do,el);
  if(e.target.closest('.skip')){e.preventDefault();main.focus();}
  if(e.target===dialog){
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePop();
  }
});
document.addEventListener('input',({target:t})=>{
  if(t.dataset.contact){
    contact[t.dataset.contact]=t.value;
    if(t.id==='cep') {quoted=false;$('#estimate')?.remove();}
    if(!['name','phone'].includes(t.id)&&$('#use'))contact.use=$('#use').checked=false;
  }
  if(t.id==='draft'){state.draft=t.value;$('#preview').innerHTML=preview();}
  if(t.id==='note')state.note=t.value;
  if(t.id==='csv')editor.csv=t.value;
  if(t.id==='search'){editor.query=t.value;$('#table').innerHTML=table();}
});
document.addEventListener('change',({target:t})=>{
  if(t.id==='base'){state.base=t.value;$('#preview').innerHTML=preview();}
  if(t.id==='album-year'){
    book.year=t.value;book.team=pools[book.year].find(s=>s.teamCode==='BRA')?.teamCode||pools[book.year][0].teamCode;
    book.view='all';book.undo=null;render();$('#album-year').focus();
  }
  if(t.id==='team'){book.team=t.value;render();$('#team').focus();}
  if(t.id==='use')contact.use=t.checked;
  if(t.id==='files')attach(Array.from(t.files));
  if(t.id==='quote-only')$('#price').disabled=t.checked;
});
dialog.addEventListener('cancel',e=>{e.preventDefault();closePop();});
document.addEventListener('keydown',e=>{
  if(dialog.open)return;
  if(e.key==='Escape'&&isolated){isolated=false;toolbar();masthead();focusAction('expand');}
  if(e.key==='Enter'&&e.target.id==='code')$('#conteudo [data-do="enter"]').click();
});
window.addEventListener('hashchange',route);
narrow.addEventListener('change',toolbar);
route();
