'use strict';
const $=q=>document.querySelector(q), main=$('main'), topo=$('#topo'), dialog=$('dialog');
const params=new URLSearchParams(location.search);
const proposta=emExposicao.find(t=>t.id===params.get('tela')) || emExposicao.find(t=>t.id===(canalRestrito?'lotes':'envelope'));
const id=proposta.id, ml=canalRestrito||proposta.area==='ml';
const brand='<span class="marca"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="32" height="32" aria-hidden="true" focusable="false"><path d="M 20.59 103.48 L 32.03 16.35 A 5 5 0 0 1 36.99 12 L 56 12 L 100 56 L 100 104 A 4 4 0 0 1 96 108 L 78 108 L 72 84 L 48 84 L 42 108 L 24.56 108 A 4 4 0 0 1 20.59 103.48 Z M 59.5 37 L 46.5 68 L 72.5 68 Z" fill="#0F3527" fill-rule="evenodd"></path><path d="M 69 12 L 95 12 A 5 5 0 0 1 100 17 L 100 43 Z" fill="#B67C10"></path></svg>ArenaCards</span>';
const pad=n=>String(n).padStart(2,'0');
const ic=n=>AC.icons[n]||'';
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const btn=(label,action,cls='',attrs='')=>`<button class="${cls}" data-do="${action}" ${attrs}>${label}</button>`;
const aria=name=>`aria-label="${esc(name)}"`;
const pressed=on=>`aria-pressed="${!!on}"`;
const go=(label,action,icon='ArrowRight',cls='cta')=>btn(label+ic(icon),action,cls);
const mini=(icon,action,name,cls='round')=>btn(ic(icon),action,cls,aria(name));
const tag=(text,cls='')=>`<div class="over ${cls}">${text}</div>`;
const hint=(text,icon='Info')=>`<p class="hint">${ic(icon)}<span>${text}</span></p>`;
const line=(a,b)=>`<div class="between">${a}${b}</div>`;
const copy=(a,b='')=>`<span class="bio"><b>${a}</b>${b?`<small>${b}</small>`:''}</span>`;
const tabs=(arr,key='i',cls='seg')=>`<div class="${cls}">${arr.map((n,i)=>btn(n,'set:'+key+':'+i,'',pressed(s[key]===i))).join('')}</div>`;
const steps=(i,n,k='i')=>line(mini('ChevronLeft','set:'+k+':'+((i+n-1)%n),'Anterior'),`<b class="serial">${pad(i+1)} / ${pad(n)}</b>`+mini('ChevronRight','set:'+k+':'+((i+1)%n),'Próximo'));
const sample={'2026-BRA14':2,'2026-ARG17':1,'2026-LM-ouro':1,'2022-BRA17':1,'2022-C3':1};
const comLista=proposta.n>=24&&proposta.n<=29||['lotes','guiada','resgate'].includes(id);
const s={i:0,j:0,k:0,ok:false,chosen:-1,query:'',key:'14',draft:'BRA14, ARG17, BRA99, 2x BRA19',draft2:'BRA17, C3, FWC21',
  list:comLista?{...sample}:id==='quarteto'?{'2026-LM':1,'2026-LM-bronze':1}:{},
  coladas:new Set(range(20,i=>i+1).filter(n=>n!==17)),repetidas:[2,0,3,1],marcados:new Set(),valores:[12,18,24,32],edits:{}};
const getItem=k=>AC.stickersById.get(k)||AC.byId.get(k)?.item;
const quantity=k=>s.list[k]||0;
const total=(list=s.list)=>Object.values(list).reduce((a,b)=>a+b,0);
const msg=list=>AC.formatRequest(AC.listEntries(list));
const nome=k=>{const c=getItem(k);return AC.byId.get(k)?.shortTitle||c?.name.replace(' (Extra Sticker Legend)','')||k};
const descricao=k=>{const c=getItem(k);return [c.edition,c.code,c.rarity&&AC.rarityLabel(c.rarity)].filter(Boolean).join(' · ')};
const source=k=>AC.byId.get(k)?.artwork||(AC.photos[k]?'../../../public/fotos/'+AC.photos[k].replace('thumb/',getItem(k)?.type==='legend'?'md/':''):'');
const pic=(k,cls='')=>`<span class="cromo ${cls}"><span>${esc(getItem(k)?.code||k)}</span>${source(k)?`<img src="${source(k)}" alt="${esc(nome(k))}">`:''}</span>`;
const art=(src,cls='')=>`<img class="${cls}" src="${src}" alt="">`;
const cover=y=>art(AC.specs[y].artwork,'livro');
const fotos=(arr,cls='leque')=>`<div class="${cls}">${arr.map(k=>pic(k)).join('')}</div>`;
const ban={BRA:'br.webp',ARG:'ar.webp',FRA:'fr.svg',POR:'pt.webp',ESP:'es.webp',GER:'de.svg',BEL:'be.svg',ENG:'gb-eng.svg',CMR:'cm.svg',SRB:'rs.webp',SUI:'ch.svg',URU:'uy.svg',GHA:'gh.svg',KOR:'kr.svg',MEX:'mx.webp',POL:'pl.svg',KSA:'sa.webp',AUS:'au.webp',DEN:'dk.svg',TUN:'tn.svg'};
const flag=p=>ban[p]?art('../../../src/escolher/flags/'+ban[p],'flag'):'';
const br=n=>'2022-BRA'+n;
const trio=['2026-ARG17','2026-BRA14','2026-POR15'];
const cases=['2026-ARG17','2026-BRA14','2026-POR15','2026-FRA20','2026-ESP15','2026-BRA19'];
const craques=['LM','CR','KM','VJ'], cores=['Lilás','Bronze','Prata','Ouro'];
const versoes=p=>['','-bronze','-prata','-ouro'].map(end=>'2026-'+p+end);
const botaoCromo=(k,text='Adicionar à lista')=>go(quantity(k)?(id==='duelo'?'Retirar '+text:'Na lista · remover'):text,'pick:'+k,quantity(k)?'Check':'Plus',quantity(k)?'cta checked':'cta');
const mark=k=>quantity(k)?ic('Check'):ic('Plus');
const grade=(arr,cls='')=>`<div class="grade ${cls}">${arr.map(k=>btn(pic(k)+(id==='rostos'?'<b>'+getItem(k).edition+'</b>':'')+`<span>${getItem(k).code}${mark(k)}</span>`,'pick:'+k,'tile',pressed(quantity(k))+' '+aria(descricao(k)+' '+nome(k)))).join('')}</div>`;
const linha=k=>btn(pic(k)+copy(nome(k),descricao(k))+mark(k),'pick:'+k,'row',pressed(quantity(k)));
const stepper=k=>`<div class="step">${mini('Minus','menos:'+k,'Diminuir '+nome(k))}<b>${quantity(k)}</b>${mini('Plus','mais:'+k,'Aumentar '+nome(k))}</div>`;
const item=k=>`<div class="row">${pic(k)}${copy(nome(k),descricao(k))}${stepper(k)}</div>`;
const opt=(a,b,key,i,lead='')=>btn(lead+copy(a,b)+`<span class="radio">${s[key]===i?ic('Check'):''}</span>`,'set:'+key+':'+i,'row option',pressed(s[key]===i));
const dots=`<span class="spark">✦</span><span class="spark mini">✦</span>`;
const spread=(theme,kicker,title,visual,body,cls='')=>`<section class="folha ${theme} ${cls}">
  <div class="cena">${tag(kicker)}<h1>${title}</h1><div class="arte">${visual}</div></div>
  <div class="painel"><div class="miolo">${body}</div></div></section>`;
const ticket=(head,content,foot,cls='')=>`<div class="bilhete ${cls}"><div>${head}</div>${content}<div class="canhoto">${foot}</div></div>`;
const ficha=(k,title=nome(k))=>`<h2>${title}</h2><div class="meta">${flag(getItem(k).teamCode)} ${getItem(k).teamName} <i></i> ${getItem(k).code}</div>`;
function listaVazia(){return `<div class="vazio">${ic('Inbox')}<h2>Lista vazia</h2><p>Você pode recuperar a seleção de exemplo.</p></div>`+go('Restaurar exemplo','restaurar','RotateCcw')}
function mudar(k,n){
  n=Math.min(99,Math.max(0,n));
  if(n)s.list[k]=n;else delete s.list[k];
}
const core=()=>{
  const n=total();
  topo.innerHTML=brand+(['album','admin','acesso','conta','ajuda'].includes(proposta.area)||id==='envelope'?
    btn(ic('CircleHelp')+' Ajuda','ajuda','cart'):
    btn(ic('ClipboardList')+' Lista <b>'+n+'</b>','lista','cart',aria('Lista · '+n+' unidades')));
};
document.addEventListener('error',e=>{if(e.target.matches?.('.cromo img'))e.target.remove()},true);

function entrada(){
  if(id==='envelope'){
    return spread('stadium pacote','Série de abertura  /  2026','',
      dots+fotos(trio)+`<div class="sache"><em>FUTEBOL</em><strong>26</strong><small>ARENA &nbsp; ★ &nbsp; CARDS</small></div>`,
      s.ok?`<h2>Seu pacote aberto</h2><p>Escolha os destaques para a sua lista.</p>${trio.map(linha).join('')}${go('Ver lista · '+total(),'lista','ClipboardList')}${btn('Fechar pacote','ok','link')}`:
      `<h2 class="display">Uma Copa<br>em cada <u>cromo.</u></h2><p>Abra o pacote e descubra três craques para começar sua coleção.</p>${go('Abrir o pacote','ok','PackageOpen')}${btn(ic('ClipboardPaste')+' Já tenho os códigos','colar','ghost')}`,'center '+(s.ok?'aberto':''));
  }
  if(id==='mesa'){
    const keys=[br(17),br(18),br(19),br(20)];
    const page=arr=>`<div class="pagina">${arr.map(k=>btn(pic(k)+(quantity(k)?ic('Check'):''),'pick:'+k,'',pressed(quantity(k))+' '+aria(nome(k)))).join('')}</div>`;
    return spread('mesa','Catar 2022  /  Seleção brasileira','Álbum na mesa',
      `<div class="livro-aberto">${page(keys.slice(0,2))}${page(keys.slice(2))}</div>`,
      `<h2>O ataque do Brasil</h2><p>Toque na página ou no nome para marcar as figurinhas.</p><div>${keys.map(linha).join('')}</div>${go('Conferir lista · '+total(),'lista','ClipboardList')}`);
  }
  const y=['2026','2022','2018'][s.i],spec=AC.specs[y];
  return spread('biblioteca','Acervo  /  01 — 03','Qual é a sua Copa?',
    `<div class="prateleira">${AC.editions.map((ano,i)=>btn(cover(ano),'set:i:'+i,'',aria('Copa '+ano)+' '+pressed(s.i===i))).join('')}</div>`,
    `${tabs(AC.editions)}<div class="ficha-ano">${tag('Copa '+y)}<h2>${spec.hosts}</h2></div>
    <div class="numeros">${copy(spec.teamsCount,'seleções')}${copy(spec.stickerCount,'figurinhas')}</div>
    ${go('Ver álbuns de '+y,'produtos:'+y,'BookOpen')}`);
}
const grupos=[['BRA','SRB','SUI','CMR'],['POR','GHA','URU','KOR'],['ARG','KSA','MEX','POL'],['FRA','AUS','DEN','TUN']];
const escudos=['BRA','ARG','POR','FRA','ESP','GER','BEL','ENG'];
const selecao=p=>getItem('2022-'+p+'17').teamName;
const escudo=p=>[...AC.stickersById.values()].find(c=>c.edition==='2022'&&c.teamCode===p&&c.name.includes('Escudo')).id;
function paises(){
  if(id==='escudos'){
    const p=escudos[s.i];
    return spread('distintivo','Catar 2022  /  Seleções','Pelo escudo',
      `<div class="selo">${pic(escudo(p))}${dots}</div>`,
      line(`<h2>${flag(p)} ${selecao(p)}</h2>`,tag(p+' / 20'))+
      `<div class="distintivos">${escudos.map((a,i)=>btn(pic(escudo(a))+a,'set:i:'+i,'',pressed(s.i===i)+' '+aria(selecao(a)))).join('')}</div>`+
      go('Abrir '+selecao(p),'pais:'+p));
  }
  const times=grupos[s.i];
  return spread('chaves','Catar 2022  /  Fase de grupos','Chave '+['G','H','C','D'][s.i],
    `<div class="bando">${times.map((p,i)=>btn(flag(p)+p,'pais:'+p,'',aria(selecao(p)))).join('')}</div>`,
    tabs(['G','H','C','D'])+`<div>${times.map(p=>btn(pic(escudo(p))+copy(selecao(p),p+' · 20 figurinhas')+ic('ChevronRight'),'pais:'+p,'row')).join('')}</div>`+hint('Escolha uma seleção para abrir a página completa.','BookOpen'));
}
function regulares(){
  const campo=id==='campo',equipes=[[20,19,18],[17,10,14],[5,9,8,6],[3]],titulares=equipes.flat();
  const fotosCampo=equipes.map(l=>`<div>${l.map(n=>btn(pic(br(n))+`<b>${n}</b>`,'pick:'+br(n),'atleta',pressed(quantity(br(n)))+' '+aria('BRA'+n+' '+nome(br(n))))).join('')}</div>`).join('');
  const sel=Object.keys(s.list).filter(k=>k.startsWith('2022-BRA'));
  if(campo)return spread('gramado','Copa 2022  /  Brasil','Onze em campo',
    `<div class="field"><div class="linhas"></div>${fotosCampo}</div>`,
    line(`<h2>${flag('BRA')} Brasil</h2>`,tag(sel.length+' de 20'))+tabs(['Escalação','Outras peças'])+
    (s.i?grade(range(20,i=>i+1).filter(n=>!titulares.includes(n)).map(br),'quatro'):
    `<p>Toque nos jogadores do campo para marcar os códigos do álbum.</p>${sel.length?sel.map(linha).join(''):hint('Os números indicam os cromos, não as camisas.','ScanLine')}`)+go('Revisar lista · '+total(),'lista','ClipboardList'));
  const keys=range(20,i=>br(i+1)).filter(k=>!s.i||quantity(k));
  return spread('filme','Brasil  /  Catar 2022','Rolo de cromos',
    fotos([3,7,10,17,20].map(br),'negativo'),
    tabs(['Todos · 20','Na lista · '+sel.length])+(keys.length?grade(keys,'quatro'):hint('Nenhuma figurinha marcada. Volte a Todos para escolher.'))+go('Conferir lista','lista','ClipboardList'));
}
function especiais(){
  if(id==='campeoes'){
    const n=19+s.i,k='2022-FWC'+n,title=nome(k).split(' '),year=title.pop();
    return spread('arquivo','Catar 2022  /  Campeões','Arquivo da Copa',
      `<div class="ano">${year}</div>${pic(k)}`,
      line(copy(title.join(' '),'Cromo FWC'+n),tag(year))+
      `<div class="anos">${range(11,i=>btn(nome('2022-FWC'+(19+i)).slice(-4),'set:i:'+i,'',pressed(s.i===i))).join('')}</div>`+
      botaoCromo(k,'Adicionar FWC'+n));
  }
  const keys=s.i?['2022-FWC14','2022-FWC15']:['2022-FWC16','2022-FWC17'];
  return spread('stadium sedes','Catar 2022  /  Especiais','Dentro e fora',
    fotos(keys,'par'),
    tabs(['Lusail','Al Bayt'])+`<h2>Duas vistas do estádio</h2><div>${keys.map(linha).join('')}</div>`+
    go(keys.every(quantity)?'Retirar o par':'Completar o par','par:'+keys.join(','),'Layers'));
}
function especiaisJogador(){
  const v=versoes(craques[s.i]), a=v[s.j],b=v[s.k], base=nome(v[0]);
  if(id==='duelo'){
    const amostra=i=>`<div class="amostra metal${i}">${pic(v[i])}<b>${cores[i]}</b></div>`;
    const paleta=key=>`<div class="paleta">${cores.map((c,i)=>btn(`<i class="metal${i}"></i>`,'metal:'+key+':'+i,'',aria(c+' à '+(key==='j'?'esquerda':'direita'))+' '+pressed(s[key]===i))).join('')}</div>`;
    return spread('duelo','Legends  /  2026','Duelo de metais',
      `<div class="par">${amostra(s.j)}${amostra(s.k)}</div>`+dots,
      line(`<h2>${base}</h2>`,steps(s.i,4))+
      `<div class="duas">${['j','k'].map((key,i)=>`<div>${paleta(key)}${botaoCromo(i?b:a,cores[s[key]])}</div>`).join('')}</div>`+
      hint('Troque os metais de cada lado para comparar os detalhes.','Sparkles'));
  }
  const faltam=v.filter(k=>!quantity(k));
  return spread('quarteto','Legends  /  Copa 2026','Série de quatro',
    `<div class="quadro">${v.map((k,i)=>btn(pic(k)+`<b>${quantity(k)?ic('Check'):''}${cores[i]}</b>`,'pick:'+k,'',pressed(quantity(k)))).join('')}</div>`,
    line(`<h2>${base}</h2>`,steps(s.i,4))+`<div class="albumbar">${v.map((k,i)=>`<span class="metal${i} ${quantity(k)?'on':''}"></span>`).join('')}</div>`+
    `<p>${faltam.length?4-faltam.length+' de 4 versões na lista. Marque uma cor ou complete a série.':'As quatro cores estão na lista.'}</p>`+
    (faltam.length?go('Incluir '+faltam.length+(faltam.length===1?' versão':' versões'),'incluir:'+faltam.join(','),'Plus'):go('Ver lista','lista','Check')));
}
const pares=[['C3','BEL11'],['C4','CRO13'],['C1','GER16'],['C2','ARG3'],['C5','ENG16']];
function coca(){
  const k='2022-C'+(s.i+1);
  if(id==='tampas')return spread('refri','Coca-Cola  /  Catar 2022','Os oito da série',
    `<div class="garrafa">${art('../galeria/tampinha.svg') }${pic(k)}</div>`,
    ficha(k)+`<div class="tampas">${range(8,i=>btn('C'+(i+1)+(quantity('2022-C'+(i+1))?ic('Check'):''),'set:i:'+i,'',pressed(s.i===i))).join('')}</div>`+
    botaoCromo(k,'Incluir '+getItem(k).code));
  const arr=pares[s.i].map(c=>'2022-'+c);
  return spread('dupla','Copa 2022  /  Duas séries','O mesmo craque',
    fotos(arr,'par'),
    line(`<h2>${nome(arr[0])}</h2>`,steps(s.i,pares.length))+arr.map((k,i)=>btn(pic(k)+copy(i?'Álbum regular':'Especial Coca-Cola',getItem(k).code)+mark(k),'pick:'+k,'row',pressed(quantity(k)))).join('')+go('Conferir lista','lista','ClipboardList'));
}
function detalhe(){
  if(id==='carreira'){
    const arr=[['2022-ARG20','2026-ARG17'],['2022-POR18','2026-POR15'],['2022-BRA20','2026-BRA14']][s.i];
    return spread('carreira','Arquivo  /  Jogadores',nome(arr[1]),
      `<div class="par">${arr.map((k,i)=>`<div>${pic(k)}<b>${i?'2026':'2022'}</b></div>`).join('')}</div>`,
      line('<h2>Duas Copas</h2>',steps(s.i,3))+arr.map(linha).join('')+go('Selecionar as duas','incluir:'+arr.join(','),'Layers'));
  }
  const k=versoes('VJ')[s.j];
  return spread('lupa','Detalhes  /  Legend 2026','Vinícius Júnior',
    `<div class="janela recorte${s.i}">${pic(k)}</div>`+mini('ZoomIn','set:i:'+((s.i+1)%3),'Próximo recorte','zoom'),
    tabs(['Inteira','Rosto','Rodapé'])+tag('VJ  /  Acabamento')+tabs(cores,'j','cores')+botaoCromo(k,'Adicionar · '+cores[s.j]));
}

const prefixos=['BRA','ARG','POR','FRA'];
const normal=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function resultados(){
  const arr=[...cases,br(17),'2022-ARG20','2022-POR18','2022-FRA19','2022-C3','2022-C4','2022-C5',br(14),br(19),br(20)];
  const visiveis=arr.filter(k=>{const c=getItem(k);return (!s.i||c.edition===(s.i===1?'2026':'2022'))&&normal([c.name,c.teamName,c.code].join(' ')).includes(normal(s.query))});
  return visiveis.length?grade(visiveis):`<div class="vazio">${ic('Search')}<h3>Nenhum retrato</h3><p>Tente outro nome ou outra Copa.</p>${btn('Limpar busca','limpar','ghost')}</div>`;
}
function busca(){
  if(id==='teclas'){
    const codigo=prefixos[s.i]+s.key,k='2022-'+codigo,valido=!!getItem(k);
    return spread('discador','Catar 2022  /  Busca por código','Qual é o número?',
      `<div class="mostrador">${flag(prefixos[s.i])}<strong>${prefixos[s.i]}<em>${s.key||'–'}</em></strong><span>${valido?nome(k):'Use um número de 1 a 20'}</span></div>${valido?pic(k):''}`,
      tabs(prefixos)+`<div class="teclado">${[1,2,3,4,5,6,7,8,9,'Limpar',0,'Apagar'].map(n=>btn(n,'digito:'+n)).join('')}</div>`+
      (valido?botaoCromo(k,'Adicionar '+codigo):hint('Digite o número impresso no cromo.','ScanLine')));
  }
  return spread('retratos','Catálogo  /  Duas Copas','Quem você procura?',
    `<div class="rostos">${cases.slice(0,5).map((k,i)=>btn(pic(k),'nome:'+k,'',aria(nome(k)))).join('')}</div>`,
    `<div class="buscador">${ic('Search')}<input type="search" placeholder="Nome, seleção ou código" aria-label="Nome, seleção ou código" value="${esc(s.query)}"></div>`+
    tabs(['Todas','2026','2022'])+`<div id="resultado">${resultados()}</div>`);
}
function kits(){
  if(id==='capas'){
    const keys=['2026-ALB-OURO','2026-ALB-PRATA','2026-ALB-DURA'],k=keys[s.i];
    return spread('atelie acabamento'+s.i,'Álbuns vazios  /  Copa 2026','Escolha a capa',
      `<div class="capa-real">${art(source(k),'livro')}${dots}</div>`,
      tabs(['Ouro','Prata','Clássica'],'i','cores')+`<h2>${nome(k)}</h2><p>${AC.byId.get(k).subtitle}</p>`+
      hint('Capa dura. Figurinhas vendidas separadamente.','BookOpen')+botaoCromo(k,'Incluir este álbum'));
  }
  const y=s.j?'2022':'2026',k=y+(s.i?'-KIT-COMP':'-COMP-DURA'),spec=AC.specs[y];
  return spread('desmontado','Álbuns e kits  /  '+y,'Por dentro do kit',
    `<div class="conteudo">${s.i?'':cover(y)}${fotos(s.j?[br(14),br(17),br(19)]:trio)}<b>${spec.stickerCount} cromos</b></div>`,
    tabs(['Copa 2026','Copa 2022'],'j')+opt('Com álbum','Capa dura + '+spec.stickerCount+' figurinhas','i',0,ic('BookOpen'))+opt('Só as figurinhas',spec.stickerCount+' peças soltas da coleção principal','i',1,ic('Layers'))+
    hint('Séries extras não fazem parte deste conjunto.')+botaoCromo(k,'Incluir conjunto'));
}
const parse=()=>AC.parsePurchaseList(id==='divisorias'?'Copa 2026:\n'+s.draft+'\nCopa 2022:\n'+s.draft2:s.draft,'2026',s.list);
const editor=(key,title,rows)=>`<label>${title}<textarea rows="${rows}" data-field="${key}" spellcheck="false">${esc(s[key])}</textarea></label>`;
function previa(){
  const r=parse(),bad=[...r.unrecognized,...r.limits];
  return `<div class="etiquetas">${r.items.map(x=>`<b>${x.sticker.edition} · ${esc(x.sticker.code)}${x.quantity>1?' × '+x.quantity:''}</b>`).join('')}</div>`+
    (bad.length?`<p class="invalido">Confira: ${esc(bad.join(', '))}. Só os códigos reconhecidos podem entrar.</p>`:'')+
    (r.items.length?go('Incluir '+r.items.length+' códigos','importar','ClipboardPaste'):hint('Insira códigos válidos para formar a lista.'));
}
function importar(){
  if(id==='rascunho')return spread('caderno','Importar  /  Copa 2026','Rascunho da lista',
    `<div class="papel"><b>BRA14 &nbsp; ARG17</b><s>BRA99</s> <b>2× BRA19</b></div>${pic('2026-BRA19')}`,
    editor('draft','Cole ou edite os códigos',3)+`<div class="stack" id="previa">${previa()}</div>`);
  return spread('fichario','Importar  /  Lista mista','Separe por Copa',
    `<div class="abas">${['2026','2022'].map((y,i)=>btn(cover(y)+`<b>${y}</b>`,'foco:'+i)).join('')}</div>`,
    editor('draft','Copa 2026',2)+editor('draft2','Copa 2022',2)+`<div class="stack" id="previa">${previa()}</div>`);
}
const palavras=['Argentina, dezessete','Brasil, quatorze','Portugal, quinze'];
function anexos(){
  if(id==='foto'){
    return spread('deslumbre','Anexos  /  Exemplo local','Mesa de luz',
      `<div class="fotoprova rec${s.i}"><div class="instantanea">${fotos(trio,'amostras')}<strong>Lista · Copa 2026</strong></div></div>`,
      tabs(['Inteira','Esquerda','Direita'])+line(copy('minha-lista.webp','Imagem de exemplo'),ic('Image'))+
      hint('A imagem não é enviada com a cotação. Combine o envio com o atendimento.','Paperclip')+
      go(s.ok?'Remover da conferência':'Marcar para conferir','ok',s.ok?'X':'Check'));
  }
  return spread('som','Anexos  /  Áudio de exemplo','Lista por trechos',
    `<div class="onda">${range(3,i=>btn(range(15,j=>`<i style="height:${16+Math.abs(Math.sin(j*1.5+i)*Math.cos(j/4))*77}%"></i>`).join(''),'set:i:'+i,'',aria('Trecho '+(i+1))+' '+pressed(s.i===i))).join('')}</div>
    <div class="tempo">00:00 <span>00:06</span>00:12 <span>00:18</span></div>`,
    `<h2>Transcrição de exemplo</h2><div>${palavras.map((t,i)=>btn(`<b>00:${pad(i*6)}</b>`+copy(t,getItem(trio[i]).code)+ic(s.i===i?'Headphones':'ChevronRight'),'set:i:'+i,'row',pressed(s.i===i))).join('')}</div>`+
    botaoCromo(trio[s.i],'Incluir '+getItem(trio[s.i]).code)+hint('Trechos simulados. Não há gravação nem envio de áudio.','Mic'));
}
const chavesLista=(y)=>Object.keys(s.list).filter(k=>!y||k.startsWith(y+'-'));
const lote=y=>Object.fromEntries(chavesLista(y).map(k=>[k,quantity(k)]));
const seloLista=(list=s.list)=>`<div class="soma"><b>${pad(total(list))}</b><span>unidades<br>em ${Object.keys(list).length} códigos</span></div>`;
function revisao(){
  if(!total())return spread('resumo','Revisar','Sua lista',seloLista(),listaVazia());
  if(id==='tira'){
    const arr=chavesLista();s.i=Math.min(arr.length-1,s.i);
    const k=arr[s.i];
    return spread('tira','Revisão  /  '+getItem(k).edition,'Uma por uma',
      `<div class="trilho">${[-1,0,1].map(d=>btn(pic(arr[(s.i+d+arr.length)%arr.length]),'set:i:'+((s.i+d+arr.length)%arr.length),'',aria(nome(arr[(s.i+d+arr.length)%arr.length]))+' '+pressed(!d))).join('')}</div>`,
      steps(s.i,arr.length)+line(copy(nome(k),descricao(k)),stepper(k))+hint('Reduza a zero para retirar a peça.','Minus')+go('Ver as '+total()+' unidades','lista','ClipboardList'));
  }
  const ys=['2026','2022'],y=ys[s.i];
  return spread('malotes','Revisar  /  '+total()+' unidades','Envelopes por Copa',
    `<div class="malas">${ys.map((ano,i)=>btn((chavesLista(ano).length?pic(chavesLista(ano)[0]):'')+`<span>${ano}<b>${total(lote(ano))}</b></span>`,'set:i:'+i,'',pressed(i===s.i))).join('')}</div>`,
    line(`<h2>Copa ${y}</h2>`,tag(total(lote(y))+' unidades'))+
    (chavesLista(y).length?chavesLista(y).map(item).join(''):hint('Envelope vazio. Escolha a outra edição.'))+go('Ver mensagem','mensagem','FileText'));
}

const destinos=['Sem endereço','Casa de exemplo','Retirada em São Paulo'];
const enderecos=['Combinar depois','Rua do Álbum, 26 · Vila Exemplo','São Paulo / SP'];
const carimbo=`<i class="carimbo">AC<span>★ ★ ★</span></i>`;
const barras=`<div class="barras"></div>`;
const rotulo=()=>ticket(tag('Destino   /   simulação')+carimbo,copy(destinos[s.i],enderecos[s.i]),barras,'postal');
const escolhaDestino=()=>destinos.map((t,i)=>opt(t,enderecos[i],'i',i,ic(['Inbox','MapPin','Store'][i]))).join('');
function entrega(){
  if(id==='etiqueta')return spread('postagem','Entrega  /  '+total()+' unidades','Para onde vai?',rotulo(),
    escolhaDestino()+go('Revisar escolha','destino','Check'));
  const modos=['Envio econômico','Envio expresso','Retirada'],prazos=['6 a 8 dias úteis','2 a 3 dias úteis','Combinar horário'];
  return spread('caminho','Entrega  /  Prazos simulados','Rota do pacote',
    `<div class="rota">${art('../jornada-do-colecionador/caminhao.svg')}<div class="traco"></div>${ic('MapPin')}<b>${prazos[s.i]}</b></div>`,
    modos.map((m,i)=>opt(m,prazos[i],'i',i,ic(i===2?'Store':'Truck'))).join('')+
    hint('Exemplos de prazo, sem consulta de frete.')+go('Conferir modalidade','prazo','Check'));
}
const mensagemBox=list=>`<textarea class="texto" aria-label="Mensagem para copiar" readonly rows="7">${esc(msg(list))}</textarea>`;
const protocolo='AC-DEMO-026';
function fechamento(){
  if(id==='carta'&&!s.ok)return spread('carta','Cotação  /  Simulação','Antes de solicitar',
    `<div class="carta-aberta">${fotos(['2026-BRA14',br(17),'2026-LM-ouro'])}<div>${ic('Send')} ${total()} unidades</div></div>`,
    total()?tabs(['Itens','Mensagem'])+(s.i?mensagemBox(s.list):`<div>${chavesLista().map(k=>line(`<span>${descricao(k)}</span>`,`<b>× ${quantity(k)}</b>`)).join('')}</div>`)+hint('Sem endereço. A simulação não envia o pedido nem reserva itens.','ShieldCheck')+go('Simular solicitação','ok','Send')+btn('Copiar mensagem','copiar','ghost'):listaVazia());
  return spread('via','Protocolo  /  Demonstração','Sua via da lista',
    ticket(tag('ArenaCards')+ic('TicketCheck'),`<strong>${protocolo}</strong>`,barras,'recibo'),
    `<h2>Solicitação simulada</h2><p>Este protocolo é fictício. Não houve envio, pagamento ou reserva.</p>`+
    go('Copiar protocolo','codigo','Copy')+btn('Conferir as peças','lista','ghost')+(id==='carta'?btn('Voltar à mensagem','ok','link'):''));
}
function identidade(){
  if(id==='carteira'){
    const sugestao=s.i===1&&!s.ok;
    return spread('carteira','Minha conta  /  Exemplo','Meus endereços',
      `<div class="cartoes">${ic('MapPin')}${copy(s.i?'Clube de trocas':'Casa de exemplo',s.i?'Alameda do Cromo, 10':'Rua do Álbum, 26')}<span>${sugestao?'Sugestão a revisar':'Confirmado'}</span></div>`,
      tabs(['Casa','Clube'])+`<h2>${sugestao?'Confira a sugestão':'Usar este endereço?'}</h2>`+
      hint(sugestao?'Uma sugestão só pode ser usada depois que você a confirmar.':'Você também pode continuar sem definir a entrega.','ShieldCheck')+
      go(sugestao?'Revisar sugestão':s.chosen===s.i?'Desmarcar endereço':'Escolher para entrega',sugestao?'revisar':'escolher','MapPin')+
      btn('Continuar sem endereço','omitir','ghost')+(s.chosen>=0?hint('Destino selecionado: '+(s.chosen?'Clube de trocas':'Casa de exemplo'),'Check'):''));
  }
  return spread('passe','Minha conta  /  Acesso de exemplo','Passe de entrada',
    ticket(ic('LockKeyhole')+tag('Uso único'),`<div class="senha">${range(6,()=>'<i>•</i>').join('')}</div>`,s.ok?'Passe utilizado':s.i?'Prazo encerrado':'Válido por 15 minutos','cupom'),
    s.ok?`<h2>Acesso simulado</h2><p>Este passe não pode ser usado novamente. Nenhuma sessão real foi aberta.</p>`+go('Encerrar demonstração','sair','LogOut'):
    tabs(['Código recebido','Expirado'])+`<h2>${s.i?'O prazo terminou':'Já tem seu código?'}</h2><p>${s.i?'Peça outro código ao atendimento. O anterior não pode ser reutilizado.':'O atendimento verifica a solicitação e entrega o código manualmente.'}</p>`+
    go(s.i?'Simular novo passe':'Testar passe fictício',s.i?'set:i:0':'ok','LockKeyhole')+hint('Demonstração sem credenciais nem mensagens reais.','ShieldCheck'));
}
const timesAlbum=['BRA','ARG','FRA','POR'];
const paginas=timesAlbum.map((_,i)=>!i?s.coladas:new Set(range([0,14,9,5][i],j=>j+1)));
function album(){
  if(id==='ultimo'){
    const colada=s.coladas.has(17);
    return spread('conquista '+(colada?'completo':''),'Meu álbum  /  Brasil 2022',colada?'Página completa!':'Falta uma peça',
      `<div class="lacuna">${pic(br(16))}${btn(colada?pic(br(17)):`<b>17</b>BRA17${ic('Plus')}`,'colar17','',aria(colada?'Desfazer colagem':'Colar BRA17'))}${pic(br(18))}</div>${colada?dots:''}`,
      line(`<h2>${flag('BRA')} Brasil</h2>`,tag(s.coladas.size+' de 20'))+`<progress value="${s.coladas.size}" max="20"></progress>`+
      `<div class="row">${pic(br(17))}${copy('Neymar Jr',colada?'BRA17 · Colada':'BRA17 · Falta colar')}</div>`+
      go(colada?'Desfazer colagem':'Marcar como colada','colar17',colada?'Undo2':'Check')+
      hint('Marque apenas o que já colou no seu álbum físico.','BookOpen'));
  }
  if(id==='trocas'){
    const arr=[br(17),br(18),br(19),br(20)],n=s.repetidas.reduce((a,b)=>a+b,0);
    return spread('trocas','Meu álbum  /  Brasil 2022','Banca de trocas',
      `<div class="pilhas">${arr.map((k,i)=>`<div>${pic(k)}<b>× ${s.repetidas[i]}</b></div>`).join('')}</div>`,
      line('<h2>Repetidas</h2>',tag(n+' extras'))+`<div>${arr.map((k,i)=>line(copy(nome(k),getItem(k).code),`<div class="step">${mini('Minus','rep:'+i+':-1','Tirar uma de '+nome(k))}<b>${s.repetidas[i]}</b>${mini('Plus','rep:'+i+':1','Somar uma de '+nome(k))}</div>`)).join('')}</div>`+
      hint('As extras não alteram as coladas nem sua lista de compra.','Shuffle')+go('Ver resumo de trocas','trocas','Layers'));
  }
  const p=timesAlbum[s.i],n=paginas[s.i].size;
  return spread('indice','Meu álbum  /  Catar 2022','Índice por seleção',
    `<div class="disco" style="--pct:${n*5}%">${flag(p)}<b>${n*5}%</b><span>${n} de 20</span></div>`,
    `<div>${timesAlbum.map((t,i)=>btn(flag(t)+copy(selecao(t),paginas[i].size+' coladas')+`<progress value="${paginas[i].size}" max="20"></progress>`,'set:i:'+i,'row',pressed(s.i===i))).join('')}</div>`+
    go('Abrir página · '+p,'pagina','BookOpen'));
}
function mercado(){
  const list=id==='lotes'&&s.i?lote(s.i===1?'2026':'2022'):s.list;
  if(!total())return spread('resumo','Minha lista','Sem peças',seloLista(),listaVazia());
  if(id==='lotes')return spread('lotes','Minha lista  /  Cópia','Um lote de cada vez',
    ticket(tag('Lista de figurinhas'),seloLista(list),s.i?'Copa '+(s.i===1?'2026':'2022'):'Duas edições','recibo') ,
    tabs(['Tudo','2026','2022'])+(total(list)?mensagemBox(list)+go('Copiar este lote','copiar','Copy'):hint('Não há peças nesta Copa. Escolha outro lote.')));
  return spread('guiada','Minha lista  /  Etapa 0'+(s.i+1)+' de 02',s.i?'Pronto para copiar':'Confira os códigos',
    fotos(chavesLista().slice(0,3)),
    s.i?mensagemBox(s.list)+go('Copiar lista','copiar','Copy')+btn('Voltar à conferência','set:i:0','ghost'):
    `<div>${chavesLista().map(k=>btn(ic(s.marcados.has(k)?'CircleCheck':'ScanLine')+copy(descricao(k),nome(k))+'× '+quantity(k),'conferir:'+k,'row',pressed(s.marcados.has(k)))).join('')}</div>`+
    go('Ver mensagem · '+chavesLista().filter(k=>s.marcados.has(k)).length+'/'+chavesLista().length,'set:i:1'));
}
function ajuda(){
  if(id==='guia'){
    const dicas=[['Código','As três letras indicam a seleção. O número identifica a figurinha dentro da página.','BRA14 · Brasil, nº 14',pic('2026-BRA14')],['Cor','Em Legends, confira também o acabamento. A mesma sigla pode ter quatro versões.','LM · Ouro',pic('2026-LM-ouro')],['Edição','O mesmo código pode indicar outro jogador. Confira a Copa na capa do álbum.','2026 e 2022',fotos(['2026-BRA14',br(14)],'par')]];
    const [t,p,ex,visual]=dicas[s.i];
    return spread('manual','Ajuda  /  0'+(s.i+1)+' de 03','Manual de bolso',`<div class="guia-arte">${visual}<b>${ex}</b></div>`,
      tabs(dicas.map(d=>d[0]))+`<h2>Como ler: ${t.toLowerCase()}</h2><p>${p}</p>`+go(s.i===2?'Voltar ao início':'Próxima dica','set:i:'+((s.i+1)%3)));
  }
  return spread('offline','Modo local  /  Demonstração',s.ok?'Lista recuperada':'Sem conexão',
    `<div class="nuvem">${ic(s.ok?'CircleCheck':'WifiOff')}${fotos(trio)}</div>`,
    s.ok?(total()?mensagemBox(s.list)+go('Copiar lista','copiar','Copy'):listaVazia())+btn('Simular queda de rede','ok','ghost'):
    `<h2>Suas escolhas continuam aqui</h2><p>A lista está na memória desta página. Confira e copie antes de fechar a aba.</p>`+go('Recuperar '+total()+' unidades','ok','RotateCcw')+btn('Revisar peças','lista','ghost'));
}
const real=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function admin(){
  const v=versoes('LM'),lote=id==='prova',val=s.valores[s.i];
  if(lote)return spread('prova','Admin  /  Dados fictícios','Prova de importação',
    `<div class="planilha">${tag('PREÇOS.CSV')}${['BRA14','ARG17','POR15'].map((c,i)=>line(c,`<b>${i===1&&!s.ok?'—':real(i+2)}</b>`)).join('')}</div>`,
    `<h2>${s.ok?'3 linhas válidas':'1 valor ausente'}</h2><p>${s.ok?'Prévia local pronta para conferência.':'Veja a linha ARG17. O valor não pode ficar em branco.'}</p>`+
    go(s.ok?'Simular importação':'Usar R$ 3,00 na linha 2',s.ok?'publicar':'ok',s.ok?'Upload':'Pencil')+(s.ok?btn('Desfazer correção','ok','link'):'')+hint('Não lê arquivos nem altera a tabela real.','ShieldCheck'));
  return spread('etiquetario','Admin  /  Simulação local','Etiquetas Legends',
    `<div class="preco">${pic(v[s.i])}<span>${cores[s.i]}<b>${real(val)}</b></span></div>`,
    tabs(cores,'i','cores')+line(copy('LM · '+cores[s.i],'Valor de exemplo'),`<div class="step">${mini('Minus','preco:-1','Diminuir um real')}<b>${real(val)}</b>${mini('Plus','preco:1','Somar um real')}</div>`)+go('Conferir tabela','tabela','ListChecks')+btn('Restaurar valores','zerar','ghost')+hint('O ensaio não publica nem grava preços.','ShieldCheck'));
}

const views={ 'boas-vindas':entrada,principal:entrada,paises,regulares,especiais,legends:especiaisJogador,coca,detalhes:detalhe,busca,kits,importar,anexos,revisao,entrega,cotacao:fechamento,protocolo:fechamento,conta:identidade,acesso:identidade,album,ml:mercado,ajuda,estados:ajuda,admin };
const focoAtual=()=>document.activeElement?.dataset.do;
function foco(root,acao){
  if(!acao)return;
  const b=[...root.querySelectorAll('[data-do]')].find(el=>el.dataset.do===acao);
  (b||(root===document?main:root)).focus({preventScroll:true});
}
function render(acao){
  const y=scrollY;
  core();main.innerHTML=views[proposta.area]();
  if(acao){foco(document,acao);window.scrollTo(0,y)}
}
let retorno;
function pop(title,body,manter=false){
  if(!dialog.open)retorno=focoAtual();
  const altura=manter?dialog.scrollTop:0,anterior=manter?focoAtual():null;
  dialog.innerHTML=line(`<h2 id="modal-title">${title}</h2>`,mini('X','fechar','Fechar'))+`<div class="modal-body">${body}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=altura;foco(dialog,anterior);
}
let timer;
function aviso(t){
  clearTimeout(timer);$('#aviso').textContent=t;
  timer=setTimeout(()=>$('#aviso').textContent='',2100);
}
function carrinho(manter=false){
  pop('Lista · '+total(),total()?chavesLista().map(item).join('')+go('Ver mensagem','mensagem','FileText')+btn('Esvaziar lista','esvaziar','link'):listaVazia(),manter);
}
function mostrarPagina(){
  const p=timesAlbum[s.i],arr=paginas[s.i];
  pop(selecao(p)+' · '+arr.size+'/20',hint('Toque em uma peça para marcar ou desfazer a colagem.')+
    `<div class="grade quatro">${range(20,i=>btn(pic('2022-'+p+(i+1))+`<span>${i+1}${ic(arr.has(i+1)?'Check':'Plus')}</span>`,'fisica:'+(i+1),'tile',pressed(arr.has(i+1)))).join('')}</div>`,dialog.open);
}
function expo(a){
  const k=!dialog.open&&id==='lotes'&&s.i?lote(s.i===1?'2026':'2022'):s.list;
  const texto=a==='codigo'?protocolo:msg(k);
  const manual=()=>{
    pop('Copie manualmente',`<textarea readonly aria-label="Texto da lista" rows="8">${esc(texto)}</textarea>`+hint('Selecione o texto e use o comando de copiar.'));
    dialog.querySelector('textarea').select();
  };
  try{
    navigator.clipboard.writeText(texto).then(()=>{
      if(dialog.open)dialog.close();
      aviso(a==='codigo'?'Protocolo copiado':'Lista copiada');
    },manual);
  }catch{manual()}
}
function decide(action){
  const [a,k,value]=action.split(':'),v=Number(value);
  let modal=dialog.open;
  switch(a){
    case 'fechar':return dialog.close();
    case 'ajuda':return pop('Sobre esta tela',`<p>${proposta.description}</p>`+hint('Demonstração local. Os dados são fictícios e as alterações duram até recarregar a tela.','ShieldCheck'));
    case 'lista':return carrinho();
    case 'esvaziar':s.backup=s.list;s.list={};s.marcados.clear();break;
    case 'restaurar':s.list={...(s.backup||sample)};s.backup=null;break;
    case 'mensagem':return pop('Mensagem',mensagemBox(s.list)+go('Copiar lista','copiar','Copy'));
    case 'codigo':case 'copiar':return expo(a);
    case 'set':
      s[k]=v;
      if(id==='teclas')s.novo=true;
      break;
    case 'ok':s.ok=!s.ok;break;
    case 'pick':mudar(k,quantity(k)?0:1);break;
    case 'mais':case 'menos':mudar(k,quantity(k)+(a==='mais'?1:-1));s.marcados.delete(k);break;
    case 'incluir':case 'par':{
      const arr=k.split(','),retirar=a==='par'&&arr.every(quantity);
      arr.forEach(t=>mudar(t,retirar?0:quantity(t)||1));
      if(!retirar)aviso('Seleção incluída');
      break;
    }
    case 'pais':s.pais=k;return pop(selecao(k),grade(range(20,i=>'2022-'+k+(i+1)),'quatro')+go('Conferir lista · '+total(),'lista','ClipboardList'),modal);
    case 'produtos':s.ano=k;return pop('Copa '+k,AC.products[k].map(p=>linha(p.id)).join('')+go('Conferir lista · '+total(),'lista','ClipboardList'),modal);
    case 'metal':{
      const outro=k==='j'?'k':'j';if(s[outro]===v)s[outro]=s[k];s[k]=v;break;
    }
    case 'digito':s.key=k==='Limpar'?'':k==='Apagar'?s.key.slice(0,-1):s.novo||s.key.length===2?k:s.key+k;s.novo=false;break;
    case 'nome':s.query=nome(k);s.i=0;break;
    case 'limpar':s.query='';s.i=0;break;
    case 'foco':return document.querySelectorAll('textarea')[+k].focus();
    case 'colar':s.draft='BRA14, ARG17';return pop('Lista de 2026',editor('draft','Códigos da Copa 2026',3)+'<div class="stack" id="previa">'+previa()+'</div>');
    case 'importar':{
      s.list=AC.mergePurchase(s.list,parse().items);
      if(modal){dialog.close();s.ok=true}
      render();return carrinho();
    }
    case 'destino':return pop('Escolha simulada',copy(destinos[s.i],enderecos[s.i])+hint('Nenhum dado foi enviado.'));
    case 'prazo':return pop('Modalidade de exemplo',copy(['Envio econômico','Envio expresso','Retirada'][s.i],['6 a 8 dias úteis','2 a 3 dias úteis','Combinar horário'][s.i])+hint('Sem reserva ou envio.'));
    case 'revisar':return pop('Conferir endereço',copy('Clube de trocas','Alameda do Cromo, 10 · Exemplo fictício')+go('Confirmar sugestão','confirmar','Check'));
    case 'confirmar':s.ok=true;dialog.close();break;
    case 'escolher':s.chosen=s.chosen===s.i?-1:s.i;break;
    case 'omitir':s.chosen=-1;aviso('Sem endereço selecionado');break;
    case 'sair':s.ok=false;s.i=1;break;
    case 'colar17':s.coladas.has(17)?s.coladas.delete(17):s.coladas.add(17);break;
    case 'rep':s.repetidas[k]=Math.max(0,Math.min(99,s.repetidas[k]+v));break;
    case 'trocas':return pop('Para trocar',s.repetidas.some(Boolean)?s.repetidas.map((n,i)=>n?line(nome(br(i+17)),`<b>× ${n}</b>`):'').join(''):hint('Sem repetidas.'));
    case 'pagina':return mostrarPagina();
    case 'fisica':{
      const arr=paginas[s.i];arr.has(+k)?arr.delete(+k):arr.add(+k);render();return mostrarPagina();
    }
    case 'conferir':s.marcados.has(k)?s.marcados.delete(k):s.marcados.add(k);break;
    case 'preco':s.valores[s.i]=Math.max(1,s.valores[s.i]+Number(k));break;
    case 'zerar':s.valores=[12,18,24,32];break;
    case 'tabela':return pop('Valores simulados',s.valores.map((n,i)=>line(cores[i],`<b>${real(n)}</b>`)).join('')+hint('Somente nesta tela.'));
    case 'publicar':return pop('Ensaio concluído',hint('3 linhas conferidas. Nenhum preço publicado.','CheckCheck'));
    default:return;
  }
  render(modal?null:action);
  if(dialog.open){
    if(a==='pick'&&id==='estante')return decide('produtos:'+s.ano);
    if(a==='pick'&&s.pais)return decide('pais:'+s.pais);
    return carrinho(true);
  }
}
if(params.has('tela')){
  document.title=proposta.name+' · ArenaCards';
  if(id==='duelo'){s.k=3;s.j=2}
  if(id==='lupa')s.j=3;
  if(id==='teclas')s.novo=true;
  if(id==='campeoes')s.i=4;
  if(id==='divisorias')s.draft='BRA14, ARG17';
  if(id==='etiqueta')s.i=1;
  render();
  dialog.addEventListener('close',()=>{if(!dialog.open&&retorno)foco(document,retorno)});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]');if(b)decide(b.dataset.do);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&parent!==window)parent.postMessage('sair-do-estudo','*')});
  document.addEventListener('input',e=>{
    const t=e.target;
    if(t.type==='search'){s.query=t.value;$('#resultado').innerHTML=resultados()}
    if(t.dataset.field){s[t.dataset.field]=t.value;$('#previa').innerHTML=previa()}
  });
}
