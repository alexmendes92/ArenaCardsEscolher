'use strict';
// Cada registro possui a tela de celular, a de desktop e a origem íntegra.
// Estados internos, anos e filtros do mesmo desenho não são contados como versões.
const library=(()=>{
  const both=(name,url,source=url)=>({name,phone:url,desktop:url,source});
  // Nas pranchas de celular o desktop é uma adaptação local, nunca a prancha reduzida.
  const adapted=(name,phone,source)=>{
    const [url,anchor]=phone.replace('primeira-tela-mobile/tela.html','galeria/primeira-tela-mobile.html').split('#');
    const desktop=url+(url.includes('?')?'&':'?')+'desktop'+(anchor?'#'+anchor:'');
    return {name,phone,desktop,source,adapted:true};
  };
  const journey=(id,name,ml=false)=>both(name,
    `jornada-do-colecionador/index.html?tela=${id}${ml?'&canal=ml':''}`,
    'jornada-do-colecionador/index.html'+(ml?'?canal=ml':'#'+id));
  const boards=(folder,names,params='',prefix='')=>names.map((title,i)=>adapted(prefix+title,
    `galeria/${folder}.html?modelo=${i+1}${params?'&'+params:''}`,
    `${folder}/index.html${params?'?'+params:''}`));
  const countries=(team)=>[
    ...boards('selecoes',team?['Grade por nome','Códigos rápidos','Por grupo','Lista de jogadores','Galeria de cromos']:
      ['Em destaque','Mosaico de bandeiras','Por grupo','Índice A–Z','Camisas'],team?'pais=BRA':''),
    ...boards('por-grupo',team?['Grade por nome','20 à vista','Lista ilustrada']:['Bandeiras','Duas colunas','Camisas'],team?'pais=BRA':'','Grupo · ')
  ];
  const pair=(n,a,b)=>[a,b].map((name,i)=>{
    const code=n+(i?'b':'a');
    return both(name,'coca-detalhes-busca/index.html?tela='+code,'coca-detalhes-busca/index.html#'+code);
  });
  const first=(ml=false)=>['Por seleção','Busca direta','Por álbum'].map((name,i)=>adapted(
    (ml?'Entrada · ':'Primeira tela · ')+name,`primeira-tela-mobile/tela.html?v=${i+1}${ml?'&canal=ml':''}`,
    'primeira-tela-mobile/index.html'+(ml?'?canal=ml':'')));
  const albums=(group,source,titles)=>titles.map((name,i)=>adapted(name,
    `galeria/albuns-kits-lista.html?grupo=${group}&modelo=${i+1}`,`albuns-kits-lista/${source}.html`));
  const revision=(ml=false)=>['Súmula por seleção','Álbum aberto','Repetidas primeiro','Bilhete por Copa','Uma por vez'].map((name,i)=>{
    const url=`revisao/tela.html?v=${i+1}${ml?'&canal=ml':''}`;
    return {...both((ml?'Revisão · ':'')+name,url,'revisao/index.html'+(ml?'?canal=ml':'')),desktop:url+'&desktop'};
  });
  const guides={guia:'Como funciona',origem:'Originalidade',envio:'Envio',privacidade:'Privacidade',lgpd:'LGPD',termos:'Termos da cotação',erro:'Página 404'};
  const guide=(key,ml=false)=>adapted((ml?'Ajuda · ':'')+guides[key],
    `galeria/ajuda.html${ml?'?canal=ml':''}#${key}`,`ajuda/index.html${ml?'?canal=ml':''}#${key}`);
  const area=(id,title,icon,versions)=>({id,title,icon,versions});
  return [
    area('boas-vindas','Boas-vindas','Hand',boards('boas-vindas',['Arquibancada','Por edição','Busca rápida','Ingresso','Dois caminhos'])),
    area('principal','Tela principal','House',[
      ...boards('tela-principal',['Vitrine','Marcação rápida','Por seleção','Por álbum']),...first(),
      ...boards('boas-vindas',['Por seleção','Vitrine de craques','Grade de códigos'],'copa=2026','Após a escolha · ')]),
    area('paises','Navegação por países','Globe',countries(false)),
    area('regulares','Figurinhas regulares','GalleryVerticalEnd',countries(true)),
    area('especiais','Especiais','Sparkles',boards('especiais',['Lista ilustrada','Álbum compacto','Galeria com filtros','Índice por tema','Em destaque'])),
    area('legends','Legends','Trophy',boards('legends',['Lista ilustrada','Quatro versões','Por cor','Por jogador','Cromo em destaque'])),
    area('coca','Coca-Cola','CupSoda',pair('2','Por jogador','Um por vez')),
    area('detalhes','Detalhes da figurinha','ScanSearch',pair('3','Em destaque','Versões lado a lado')),
    area('busca','Busca inteligente','Search',[
      both('Busca com prévia','mesa-do-colecionador/index.html?tela=busca'),
      ...pair('4','Busca rápida','Por coleção')]),
    area('kits','Álbuns e kits','BookOpen',[
      both('Monte seu kit','mesa-do-colecionador/index.html?tela=kits'),
      journey('kits','Jornada · Vitrine por Copa'),
      ...albums(16,'index',['Vitrine','Por objetivo','Galeria','Lado a lado','Por capa']),
      ...albums(17,'detalhes',['Detalhes · Em destaque','Detalhes · O que vem','Detalhes · Comparar opções'])]),
    area('importar','Importação de lista','ClipboardPaste',[
      journey('importar','Jornada · Importação mista'),...albums(18,'colar',['Cola rápida','Passo a passo','Conferência','Por Copa','Prévia visual'])]),
    area('anexos','Anexos e áudio','Paperclip',[journey('anexos','Imagem, PDF e áudio')]),
    area('revisao','Revisão','ListChecks',revision()),
    area('entrega','Contato e entrega','Truck',[journey('entrega','Jornada · Contato e entrega'),
      both('Guiado','entrega/index.html'),both('Expresso','entrega/index.html#expresso'),both('Visual','entrega/index.html#visual')]),
    area('cotacao','Finalização da cotação','Send',[journey('cotacao','Conferência e solicitação')]),
    area('protocolo','Confirmação e protocolo','TicketCheck',[journey('protocolo','Recibo de cotação')]),
    area('conta','Minha conta','UserRound',[both('Perfil e endereços','minha-conta/index.html'),both('Serviço indisponível','minha-conta/index.html?falha=1')]),
    area('acesso','Autenticação','LockKeyhole',[journey('acesso','Código de uso único')]),
    area('album','Meu Álbum','BookMarked',[journey('album','Coladas e repetidas')]),
    area('ml','Mercado Livre','ShoppingBag',[journey('ml','Jornada · Copiar lista',true),...revision(true),...first(true),
      both('Cópia · Resumo por Copa','entrega/index.html?canal=ml'),both('Cópia direta','minha-conta/index.html?canal=ml'),
      ...Object.keys(guides).map(key=>guide(key,true))]),
    area('ajuda','Ajuda e páginas jurídicas','BookText',Object.keys(guides).map(key=>guide(key))),
    area('estados','Estados de erro e vazio','CircleAlert',[journey('estados','Erros e recuperação'),guide('erro'),both('Falha de conta','minha-conta/index.html?falha=1')]),
    area('admin','Administração','Settings2',[journey('admin','Preços, CSV e histórico')])
  ];
})();
