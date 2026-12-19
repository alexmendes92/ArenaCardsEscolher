'use strict';
if (!params.has('tela')) {
  document.body.classList.add('estudio');
  const capitulos = ['Todas','Descobrir','Especiais','Buscar e montar','Conferir e enviar','Conta e álbum','Canais e suporte'];
  const cap = n => n<=7?1:n<=15?2:n<=23?3:n<=29?4:n<=34?5:6;
  let filtro=0, atual, origem, desktop=false;
  const mini=t=>`<button class="preview" data-view="${t.id}">
    <span class="retrato"><img src="previas/${t.id}.webp" alt="" loading="lazy" width="390" height="844"></span>
    <span class="legenda"><small>${pad(t.n)}</small><b>${t.name}</b>${ic('ArrowUpRight')}</span>
    <span class="sinopse">${t.description}</span></button>`;
  const grupo=()=>emExposicao.filter(t=>!filtro||cap(t.n)===filtro);
  const menu=()=>{
    document.title='Edição de colecionador · ArenaCards';
    topo.innerHTML=brand+`<a href="../index.html${canalRestrito?'?canal=ml':''}">${ic('LayoutGrid')} Galeria geral</a>`;
    main.innerHTML=`<div class="chamada"><div><div class="over">Caderno de estudos  /  ArenaCards</div><h1>Edição de colecionador</h1></div>
       <p><b>${emExposicao.length} mockups interativos</b><br>Cada tela tem sua própria lista de exemplo.</p></div>
       <nav aria-label="Filtrar capítulos">${capitulos.map((c,i)=>emExposicao.some(t=>!i||cap(t.n)===i)?`<button data-filter="${i}" aria-pressed="${i===filtro}">${c}</button>`:'').join('')}</nav>
       <section class="mural">${grupo().map(mini).join('')}</section>`;
    if(origem){main.querySelector('[data-view="'+origem+'"]')?.focus();origem=null}
  };
  function foco(){
    document.body.classList.toggle('aberta',!!atual);
    if(!atual)return menu();
    document.title=atual.name+' · Estúdio';
    topo.innerHTML=`<button data-back aria-label="Voltar ao mural">${ic('ArrowLeft')}<span>Mural</span></button>
      <strong>${pad(atual.n)} <span>${atual.name}</span></strong>
      <button data-shift="-1" aria-label="Anterior">${ic('ChevronLeft')}</button>
      <button data-shift="1" aria-label="Próxima">${ic('ChevronRight')}</button>
      <button data-width aria-label="Alternar desktop" aria-pressed="${desktop}">${ic('Monitor')}</button>
      <a href="${destino40(atual)}" target="_blank" rel="noopener" aria-label="Abrir tela isolada">${ic('Maximize2')}</a>`;
    main.innerHTML=`<div class="palco"><iframe title="${atual.name}" src="${destino40(atual)}"></iframe></div><p>${atual.description}</p>`;
    redimensionar();
    topo.querySelector('[data-back]').focus({preventScroll:true});
  }
  function redimensionar(){
    const palco=main.querySelector('.palco');
    if(!palco)return;
    const pequeno=innerWidth<=650, w=desktop?1440:pequeno?innerWidth:390,h=desktop?900:pequeno?palco.clientHeight:844;
    const frame=palco.querySelector('iframe');
    frame.width=w;frame.height=h;
    frame.style.transform='scale('+Math.min(1,palco.clientWidth/w,palco.clientHeight/h)+')';
    frame.classList.toggle('grande',desktop);
  }
  function ler(){
    const id=location.hash.slice(1).replace(/^ver-/,'');
    atual=emExposicao.find(t=>t.id===id);
    if(atual){origem=atual.id;if(!grupo().includes(atual))filtro=0}
    foco();
  }
  function escapar(e){if(e.key==='Escape'&&atual)location.hash=''}
  addEventListener('message',e=>{if(atual&&e.data==='sair-do-estudo'&&e.source===main.querySelector('iframe')?.contentWindow)location.hash=''});
  addEventListener('hashchange',ler);
  addEventListener('resize',redimensionar);
  addEventListener('keydown',escapar);
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.filter){filtro=+d.filter;menu();main.querySelector('[data-filter="'+filtro+'"]').focus()}
    if(d.view)location.hash='ver-'+d.view;
    if('back' in d)location.hash='';
    if('width' in d){desktop=!desktop;b.setAttribute('aria-pressed',desktop);redimensionar()}
    if(d.shift){const all=grupo();location.replace('#ver-'+all[(all.indexOf(atual)+Number(d.shift)+all.length)%all.length].id)}
  });
  ler();
}