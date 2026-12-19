'use strict';
// Cada ficha corresponde a uma tela, não a uma variação de resolução ou de estado.
const edicao40 = [
  ['envelope','boas-vindas','Abra o pacote','Abra o pacote para descobrir os destaques da Copa.'],
  ['mesa','principal','Mesa de coleção','Comece por uma peça do álbum aberto.'],
  ['estante','principal','Estante de Copas','Puxe uma edição pela lombada para ver a coleção.'],
  ['escudos','paises','Painel de escudos','Encontre o país pelo escudo impresso no cromo.'],
  ['chaves','paises','Chaves do Catar','Percorra os grupos de 2022 com as quatro bandeiras à vista.'],
  ['campo','regulares','Onze em campo','Escolha os jogadores pela posição no gramado.'],
  ['contato','regulares','Rolo de cromos','Marque rostos em sequência sem perder a posição.'],
  ['campeoes','especiais','Memória dos campeões','Viaje de 1930 a 2018 pelas figurinhas históricas.'],
  ['sedes','especiais','Volta aos estádios','Combine vistas de dentro e de fora de cada estádio.'],
  ['duelo','legends','Duelo de metais','Confronte dois acabamentos do mesmo craque.'],
  ['quarteto','legends','Quarteto de coleção','Complete uma série pelas cores que faltam.'],
  ['tampas','coca','Painel de tampinhas','Use a numeração da série para revelar o jogador.'],
  ['dupla','coca','Dentro e fora do álbum','Compare a regular com a especial do mesmo atleta.'],
  ['carreira','detalhes','Duas Copas','Confira a mudança de código de um craque entre edições.'],
  ['lupa','detalhes','Lupa do colecionador','Amplie rosto, acabamento e assinatura visual.'],
  ['teclas','busca','Discador de códigos','Combine o prefixo do país e o número da peça.'],
  ['rostos','busca','Busca por retrato','Filtre a galeria de jogadores pelo rosto e pelo nome.'],
  ['capas','kits','Ateliê de capas','Compare as capas especiais na mesma escala.'],
  ['aberto','kits','Kit aberto','Confira o que vem com ou sem o álbum físico.'],
  ['rascunho','importar','Bilhete anotado','Revise os códigos não reconhecidos antes de incluir.'],
  ['divisorias','importar','Duas divisórias','Separe a mesma numeração em duas Copas.'],
  ['foto','anexos','Mesa de luz','Inspecione uma foto de exemplo e confira os recortes.'],
  ['audio','anexos','Minutagem da lista','Navegue por trechos de uma transcrição de exemplo.'],
  ['tira','revisao','Conferência em tira','Confira a quantidade de cada peça em primeiro plano.'],
  ['malotes','revisao','Envelopes por Copa','Abra os lotes por edição para ajustar unidades.'],
  ['etiqueta','entrega','Etiqueta de entrega','Veja a etiqueta mudar ao escolher ou omitir o endereço.'],
  ['rota','entrega','Roteiro do pacote','Compare prazos simulados sem informar dados pessoais.'],
  ['carta','cotacao','Carta de cotação','Releia o pedido antes de simular a solicitação.'],
  ['via','protocolo','Via do colecionador','Copie o protocolo de exemplo e confira a lista.'],
  ['carteira','conta','Carteira de destinos','Escolha uma ficha confirmada ou revise uma sugestão.'],
  ['passe','acesso','Passe de acesso','Experimente o resgate e a expiração sem usar dados reais.'],
  ['ultimo','album','O último espaço','Cole a última peça da página e desfaça a conquista.'],
  ['trocas','album','Banca de trocas','Conte apenas as repetidas, sem mexer nas coladas.'],
  ['indice','album','Índice do álbum','Abra as páginas pelo progresso do exemplar físico.'],
  ['lotes','ml','Cópia por lote','Escolha a edição que vai na mensagem.'],
  ['guiada','ml','Cópia conferida','Confira os códigos e avance para a cópia.'],
  ['guia','ajuda','Manual de bolso','Descubra como ler códigos, cores e edições.'],
  ['resgate','estados','Lista a salvo','Recupere a lista em memória sem depender da rede.'],
  ['etiquetas','admin','Etiquetas de série','Ensaie uma alteração de valor nas quatro variantes.'],
  ['prova','admin','Prova de importação','Corrija uma linha de exemplo antes de simular o lote.']
].map(([id,area,name,description],i)=>({id,area,name,description,n:i+1}));
const canalRestrito = new URLSearchParams(location.search).getAll('canal').some(c => c.trim().toLowerCase()==='ml');
const soDireto = ['anexos','entrega','cotacao','protocolo','conta','acesso','admin'];
const emExposicao = edicao40.filter(t => !canalRestrito || !soDireto.includes(t.area));
const destino40 = t => 'index.html?tela='+t.id+((canalRestrito||t.area==='ml')?'&canal=ml':'');
