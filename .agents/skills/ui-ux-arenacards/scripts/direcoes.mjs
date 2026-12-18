// Cada alternativa muda a organização da informação, não só o acabamento.
export const surfaces = {
  album: {
    title: 'Meu álbum (estudo de compatibilidade)',
    files: 'CatalogStep.tsx CatalogCards.tsx CollectorIcons.tsx store-route.ts singles.css',
    task: 'Retomar a coleção sem confundir cromos colados com itens da lista.',
    ideas: [
      ['Página marcada', 'Abra na última seleção com uma aba lateral e o próximo espaço vazio. Favorece retorno; mostre uma saída para trocar de álbum.'],
      ['Faltam dois', 'Ordene páginas por proximidade real de conclusão. Mostre os códigos ausentes; sem progresso, comece pela ordem do álbum.'],
      ['Estante de capas', 'Use as capas como seletor e uma única ficha de progresso abaixo. A comparação ganha espaço, a retomada custa um toque.'],
    ],
    small: 'Edição e contagem juntas; última página antes da lista de grupos.',
    large: 'Índice à esquerda e página aberta à direita, sem um segundo cabeçalho.',
    test: 'Com zero, uma repetida e coleção completa, conferir totais. Colar ou descolar não muda o pedido.',
    copy: 'Ver faltantes',
  },
  catalogo: {
    title: 'Estante e catálogo',
    files: 'CatalogStep.tsx CatalogNavigation.tsx CategoryArt.tsx shopping.css style.css',
    task: 'Chegar à Copa e à categoria certas sem esconder a busca por código.',
    ideas: [
      ['Lombadas', 'Componha uma prateleira com uma capa de frente e as demais identificáveis por ano. Evite empurrar a busca para fora da dobra.'],
      ['Índice de estádio', 'Comece com a busca e um índice curto de regiões. Use a bandeira como pista e o país como rótulo; há menos espaço para capas.'],
      ['Lista em andamento', 'Destaque a última seleção com itens reais e uma linha para retomar. Se a lista estiver vazia, devolva o espaço ao catálogo.'],
    ],
    small: 'Deixe a busca alcançável e antecipe o próximo filtro na borda do trilho.',
    large: 'Compare seleções em colunas com resumo lateral persistente, não dois resumos.',
    test: 'Trocar 2026 → 2018 → 2022 com itens salvos. Confirmar edição, contagem e retorno sem apagar a lista.',
    copy: 'Buscar por código, nome ou país',
  },
  selecao: {
    title: 'Seleção e cromos',
    files: 'CatalogCards.tsx country-themes.ts CountryFlag.tsx CatalogStep.tsx country-themes.css style.css',
    task: 'Localizar um número e conferir se já está na lista, mesmo sem foto.',
    ideas: [
      ['Ficha técnica', 'Priorize uma matriz numérica regular, código completo e nome. Troque a foto por uma marca de seleção legível; favorece listas em papel.'],
      ['Álbum aberto', 'Dê o primeiro plano à arte em proporção original. Use legenda fixa fora da foto e aceite mais rolagem como modo de exploração, não como grade padrão.'],
      ['Súmula', 'Alinhe código, miniatura, nome e estado em linhas. Favorece nomes extensos e quantidades; custa densidade.'],
    ],
    small: 'Verifique BRA1 e BRA10 sem zoom. Na grade padrão tente enquadrar os 20 sem reduzir alvos; ofereça lista para quantidades.',
    large: 'Alinhe a primeira fileira com o topo do resumo. Não redimensione a grade ao selecionar.',
    test: 'Comparar com e sem imagens, navegar pelo teclado, marcar e remover BRA1 sem tocar em BRA10; confirmar 1 → 2 → 99 no modo lista.',
    copy: 'Revisar lista',
  },
  busca: {
    title: 'Busca e descoberta',
    files: 'SearchDialog.tsx search-palette.ts recent-searches.ts rows.ts search-dialog.css',
    task: 'Adicionar vários códigos em sequência sem perder a consulta nem o teclado.',
    ideas: [
      ['Um código, uma linha', 'Separe o resultado exato dos parciais e alinhe os controles à direita. Um único item exato, sem duplicá-lo abaixo.'],
      ['Atalhos de vestiário', 'Antes da digitação, priorize recentes locais, saltos por seleção e um exemplo. Remova a vitrine ao digitar, sem mover o campo.'],
      ['Bancada de conferência', 'Agrupe resultados por edição com subtítulos compactos e uma contagem de selecionados. Desconte o espaço dos cabeçalhos no teclado móvel.'],
    ],
    small: 'Campo e fechar sempre visíveis; resultados rolam dentro do dialog, sem uma segunda barra fixa.',
    large: 'Limite a coluna de leitura. Indique atalhos junto à ação, nunca no lugar do nome.',
    test: 'Abrir por Ctrl+K e por toque. Buscar BRA1, termo sem resultado e nome com acento. Verificar setas, Escape, anúncio e retorno do foco.',
    copy: 'Nenhum resultado. Confira a Copa ou tente só o código.',
  },
  legends: {
    title: 'Legends e raridades',
    files: 'CatalogCards.tsx ProductDialog.tsx StickerPhoto.tsx photos.ts legends.css',
    task: 'Distinguir cor, edição e atleta sem repetir o mesmo jogador quatro vezes.',
    ideas: [
      ['Mostruário 2 × 2', 'Uma ficha por atleta, artes na mesma escala com a cor escrita abaixo. Permite comparar variantes; controle o peso das miniaturas.'],
      ['Prova de cor', 'Com filtro ativo, dê espaço à arte daquela versão e mantenha a troca de cor próxima do nome. Não abra outra janela.'],
      ['Inventário de colecionador', 'Na busca, uma linha por atleta com quatro ações nomeadas e contador por cor. A foto é secundária, a conferência é rápida.'],
    ],
    small: 'Rótulos de cor fora da foto, área tocável por variante e seleção com marca além da cor.',
    large: 'Alinhe os nomes entre atletas e reserve a mesma proporção para todas as versões.',
    test: 'Alternar 2022 e 2026, conferir Bordô e Lilás, selecionar Ouro, filtrar e voltar. Manter cor e nome completo na exportação.',
    copy: 'Todas as cores',
  },
  kits: {
    title: 'Álbuns e kits',
    files: 'albums.ts shopping.ts ProductDialog.tsx purchase.css',
    task: 'Diferenciar capa, edição e conteúdo antes de adicionar uma unidade.',
    ideas: [
      ['Par comparativo', 'Alinhe vazio e completo pela base das capas, com a diferença de conteúdo na mesma linha. Evite sugerir itens que não existem.'],
      ['Ficha de produto', 'Mostre uma única edição por vez e descreva o conteúdo ao lado do contador. Útil para entender kits, menos para comparar anos.'],
      ['Catálogo de capas', 'Organize por ano com capas reais e indicação textual de variante. Use o filtro para encurtar a lista, não um carrossel automático.'],
    ],
    small: 'Não faça o contador disputar toque com o filtro. Exiba o tipo acima da quantidade.',
    large: 'Mantenha a linha do título e o controle de quantidade alinhados entre cartões.',
    test: 'Conferir filtros, 3 edições, capa indisponível, contagem da coleção principal e duas unidades da mesma variante.',
    copy: 'Álbuns completos',
  },
  importar: {
    title: 'Importar lista e materiais',
    files: 'IntakeDialog.tsx AudioRecorder.tsx RequestMaterials.tsx purchase-list.ts selection-input.ts style.css',
    task: 'Transformar uma anotação em lista revisável, sem descartar silenciosamente trechos.',
    ideas: [
      ['Papel pautado', 'Uma área de texto ampla, exemplo fora do campo e resumo da leitura logo abaixo. Favorece colagem rápida, não comparação longa.'],
      ['Prova lado a lado', 'Confronte texto original e interpretação por grupo. Sublinhe o que precisa ser revisto; no celular, empilhe na mesma ordem.'],
      ['Caixa de entrada', 'Separe texto de arquivos por ação explícita e indique o que ainda só existe nesta aba. Não peça permissão de mídia ao abrir.'],
    ],
    small: 'Preserve o texto ao trocar de app e mantenha a confirmação acima do teclado.',
    large: 'Alinhe o trecho incompleto com a sugestão sem trocar a ordem de leitura do DOM.',
    test: 'Colar linhas mistas, código inválido e repetido. Recusar mídia quando disponível. Cancelar sem alterar a lista.',
    copy: 'Confira os códigos antes de adicionar.',
    ml: 'Não ofereça anexos ou contato como alternativa externa à cópia.',
  },
  revisao: {
    title: 'Revisão',
    files: 'ReviewStep.tsx selection.ts RequestMaterials.tsx shared.tsx review.css',
    task: 'Encontrar uma divergência entre tipos e unidades antes de avançar.',
    ideas: [
      ['Súmula por Copa', 'Agrupe por edição e seleção; alinhe códigos e quantidades em colunas estáveis. Nomes e cores permanecem legíveis.'],
      ['Conferência por exceção', 'Indique repetidas e materiais que merecem atenção, com salto para a linha original. Não duplique itens nem trate repetidas como erro.'],
      ['Canhoto destacável', 'Separe a síntese do pedido por um filete e deixe as linhas editáveis acima. Na lista curta, elimine o espaço residual.'],
    ],
    small: 'Uma barra de avanço sem esconder o último item focado; feedback de remoção reversível.',
    large: 'Coluna editorial para itens e resumo curto alinhado às quantidades.',
    test: 'Misturar edições, mudar 9 → 10, remover o último, desfazer e voltar ao catálogo. Conferir persistência e foco.',
    copy: 'Ir para envio',
    ml: 'Use “Conferir mensagem”. Omitir totais monetários, inclusive na barra fixa.',
  },
  envio: {
    title: 'Envio e cópia',
    files: 'SendStep.tsx DeliveryDetails.tsx OrderConfirmation.tsx ReviewStep.tsx journey.ts send.css',
    task: 'Distinguir a preparação da lista da confirmação de uma ação efetiva.',
    ideas: [
      ['Cartão de instrução', 'Uma frase explica a próxima ação e uma área abaixo mostra seu resultado. Omitir informação que não ajuda a agir.'],
      ['Mensagem à vista', 'Mostre uma prévia legível do texto final junto ao controle correspondente. Reserve o espaço do feedback sem simular sucesso.'],
      ['Comprovante', 'Após a ação, destaque apenas a evidência disponível e ofereça retorno. Uma cópia local não confirma recebimento.'],
    ],
    small: 'Controle principal próximo ao texto. No fallback, permita selecionar a mensagem inteira.',
    large: 'Separe instrução e prévia sem afastar o botão de seu resultado.',
    test: 'Simular falha sem enviar dados. Preservar a lista; negar a área de transferência e testar a seleção manual no canal de cópia.',
    copy: 'Envie sua lista para cotação',
    ml: 'Apenas “Copiar lista” e instrução para colar na conversa do Mercado Livre. Sem formulário de contato.',
  },
  admin: {
    title: 'Administração de preços',
    files: 'PricesAdminApp.tsx PriceEditors.tsx admin.css',
    task: 'Conferir a mudança, seu alcance e o valor anterior antes de publicar.',
    ideas: [
      ['Livro-caixa', 'Alinhe números à direita e mantenha cabeçalhos de coluna visíveis. Não force uma tabela larga no celular.'],
      ['Revisão por diferença', 'Aproxime antes e depois por item e agrupe só alterações pendentes. Ofereça retorno à lista completa sem perder o rascunho.'],
      ['Bancada de edição', 'Deixe o contexto da linha visível enquanto se edita uma faixa de valores. Indique erros junto ao campo, não apenas no topo.'],
    ],
    small: 'Abaixo de 900 px confira o empilhamento, com rótulo em cada valor e ação após o resumo.',
    large: 'Tabela comparável, alinhamento decimal, foco visível e diferença expressa por texto e sinal.',
    test: 'Em fixture local, editar, cancelar, provocar validação e revisar ConfirmPanel. Não publicar nem usar dados reais.',
    copy: 'Revisar alterações',
  },
};

export function brief(id, channel = 'direto') {
  if (!Object.hasOwn(surfaces, id)) throw new Error('Superfície inválida. Consulte “mapa”.');
  if (!['direto', 'ml'].includes(channel) || (id === 'admin' && channel === 'ml')) {
    throw new Error('Use direto ou ml para a vitrine. Admin não tem canal ML.');
  }
  const { files, copy, ml, ...data } = surfaces[id];
  const dir = id === 'admin' ? 'admin' : 'escolher';
  return {
    ...data,
    files: files.split(' ').map(name => 'src/' + dir + '/' + name),
    context: id === 'admin' ? 'Admin local' : channel === 'ml' ? 'Mercado Livre · somente cópia' : 'Canal direto',
    hint: channel === 'ml' ? [
      'Sem links externos, contato, Pix, preços ou requisições de preços.',
      ml ?? 'Exemplo de texto: “' + copy + '”.',
    ].join(' ') : 'Exemplo de texto: “' + copy + '”.',
  };
}
