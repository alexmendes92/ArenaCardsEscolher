'use strict';
// Acrescenta as propostas depois das originais para preservar a numeração dos links antigos.
(() => {
  const pasta='edicao-de-colecionador/';
  const novos=emExposicao.filter(t=>!canalRestrito||t.area==='ml');
  for (const t of novos) {
    const secao=library.find(a=>a.id===t.area);
    if(!secao)continue;
    const url=pasta+destino40(t);
    const canal=t.area==='ml'?'?canal=ml':'';
    secao.versions.push({name:'Colecionador · '+t.name,phone:url,desktop:url,source:pasta+'index.html'+canal+'#ver-'+t.id});
  }
  const link=document.createElement('a');
  link.href=pasta+'index.html'+(canalRestrito?'?canal=ml':'');
  link.setAttribute('aria-label','Abrir mural de novos mockups');
  link.className='novas-telas';
  link.innerHTML=canalRestrito?'Mural':'<span>40 novos</span><b>+40</b>';
  document.querySelector('.right').prepend(link);
})();