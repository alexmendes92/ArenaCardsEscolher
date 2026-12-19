'use strict';
// Só este visualizador é gerado. Os próprios controles da prancha fazem a seleção.
(()=>{
  const q=new URLSearchParams(location.search);
  // O estudo de boas-vindas troca a query ao entrar e voltar de uma Copa.
  document.documentElement.classList.toggle('galeria-desktop',q.has('desktop')||innerWidth>=960);
  const index=Math.max(0,(Number(q.get('modelo')||q.get('voltar'))||1)-1);
  const base=document.body.dataset.base;
  const select=selector=>document.querySelector(selector)?.click();
  if(base==='boas-vindas'){
    if(document.body.dataset.edition)document.querySelectorAll('.studio nav button')[index+1]?.click();
    else select(`[data-show="${index+1}"]`);
  }else if(base==='tela-principal'){
    select(`[data-action="solo"][data-value="${index}"]`);
  }else if(base==='albuns-kits-lista'){
    const group=q.get('grupo');
    if(['16','17','18'].includes(group))select(`[data-do="go:${group}"]`);
    // A prancha larga só oferece o seletor depois de ampliar o artigo.
    if(!document.querySelector('[data-field="variant"]'))select('[data-do="zoom"]');
    const picker=document.querySelector('[data-field="variant"]');
    if(picker){
      picker.value=String(index);
      picker.dispatchEvent(new Event('change',{bubbles:true}));
    }
  }
  window.scrollTo(0,0);
})();
