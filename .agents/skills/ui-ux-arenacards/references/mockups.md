# Mockups ArenaCards · do pedido à prancha

O resultado é uma interface que a pessoa consegue abrir, experimentar e discutir. **A prancha serve a quem compara; cada tela serve ao colecionador.** Numeração, recomendação, canal simulado e controles de ampliação ficam fora do produto.

## 1. Escolha o acabamento e a estrutura separadamente

### Duas referências de qualidade

Veja as pranchas de [Boas-vindas](boas-vindas.jpg) e [Legends](legends.jpg) incluídas na skill. São capturas dos estudos originais, não componentes para colar na interface. Para experimentar, abra `docs/mockups/boas-vindas/index.html` ou `docs/mockups/legends/index.html` conforme o assunto. Se os estudos não estiverem no checkout, rode `node $studio mockup referencia` e abra a galeria do kit. Ali, **Por cor** demonstra a cena, **Por jogador** a leitura densa e **Mostruário** o destaque de uma peça.

| Referência | Como é construída | O que transferir para outro assunto |
| --- | --- | --- |
| **Boas-vindas · Arquibancada** | Fundo de estádio recortado em curva, faixa de luz e retícula discreta. Três cromos atravessam o limite do fundo. O central é maior, quase reto e cobre os laterais. Sombra de contato separa papel de papel. O título tem espaço próprio, com um traço de ouro. | Organize fundo, objeto e texto em planos. Decida **qual objeto merece estar na frente**. Deixe a cena conduzir à ação, sem pôr texto sobre rostos. Para escolher uma edição, use as capas; para conferir uma lista, o próprio bilhete pode ser a cena. |
| **Legends · Mostruário** | Um cromo real domina o palco verde. Luz, filetes e brilho acompanham o acabamento. A ficha clara ancora nome, país, código, versões e ação. | Mostre a diferença onde ela importa. Ao trocar a versão, atualize foto, luz, rótulo da ação e ID selecionado em conjunto. Use nome e marca de seleção além da cor. Em lista, comprima o palco, não a informação que distingue a peça. |

Não use estádio, ouro e brilhos como decoração universal. **A identidade também pode estar na precisão de uma fileira de cromos, na dobra de uma página ou no recorte de um ingresso.** Se retirar a marca e trocar o título por “Meus serviços” não mudar a leitura, falta conteúdo próprio da coleção.

### Bases de estrutura

Escolha pela tarefa, não pela data do arquivo. Verifique as bases instaladas com `node $studio mockup`. Em `docs/mockups/<base>/`, consulte o CSS/JS da interação que quer reaproveitar. As pastas podem existir apenas neste checkout; não são contratos do app.

| Base | Quando usar | O que observar e adaptar |
| --- | --- | --- |
| `boas-vindas` | Entrada, campanha, primeiro uso | Em `telas.css` e `estudio.js`: arquibancada com leque de cromos, escolha por capa, busca em lima, ingresso com canhoto ou duas ações. A arte antecipa a decisão. Cada entrada leva a um próximo estado. |
| `primeira-tela-mobile` | Comparar o que cabe na primeira dobra | `prancha.css` e `tela.html?v=1`: três janelas 390×844. Por seleção, por busca ou por álbum. Legenda curta explica o ganho; “Recomendada” só com justificativa. Alterne uma por vez no celular. |
| `selecoes` | Catálogo grande, navegação país → cromo | `prancha.css` desenha o estúdio; `telas.css` e `fluxos.js` desenham destaque, mosaico, grupos, índice ou camisas. Compare também a próxima etapa. Preserve edição, posição e lista ao voltar. |
| `por-grupo` | Refinar uma proposta já escolhida | `grupos.js` e `grupos.css`: mantenha o prefixo da ideia, como 03A/B/C. Troque o modo de reconhecer a seleção: bandeiras em quatro colunas, duas colunas com faixa de códigos ou camisas. Mantenha os grupos iguais. |
| `legends` | Comparar uma família de variantes | `legends.js` e `legends.css`: lista ilustrada, quatro versões, filtro por cor, índice por atleta ou cromo em destaque. Mostre arte e nome da versão, não apenas um círculo colorido. Uma entrada por atleta. |
| `revisao` | Conferência, quantidades, celular × desktop × ML | `prancha.css`, `tela.html?v=1` e `revisao.js`: capa editorial com resumo e cinco leituras da mesma amostra. Súmula por seleção, álbum, repetidas primeiro, bilhete por Copa ou uma por vez. Compare a mesma ação e os mesmos totais. |
| `entrega` | Jornada com decisões encadeadas | `entrega.css` e `entrega.js`: um modo por vez (guiado, expresso, visual). Desktop: painel verde com ilustração e resumo ao lado de uma folha de ação. Celular: resumo curto antes da tarefa. Inclua correção, retorno e resultado simulado. |
| `ajuda` | Família de páginas, 404, guia, dúvidas, privacidade | `ajuda.js` e `ajuda.css`: grupos de pranchas, seletor e links por hash. Abertura editorial curta, passos numerados, exemplos ou perguntas expansíveis. Na 404, bola entre dois cromos “4” e caminho de volta. Textos legais são rascunhos para revisão. |

Se não houver uma base adequada, use `estudio`, incluída na skill. Siga a [receita de geração](ferramentas.md); **a base é matéria-prima, não entrega**.

## 2. Defina o que fica igual e o que muda

- **Alternativas:** fixe tarefa, edição, dados, restrições e ponto de chegada. Varie o primeiro gesto, a ordem ou a unidade de leitura. Nomeie pelo mecanismo (“Por código”, “Por atleta”), não “Moderno A/B”. Compare o custo observável: quantos toques, quantos itens visíveis, o que fica escondido.
- **Família:** se o pedido listar páginas distintas, cubra cada uma. Reutilize cabeçalho, ritmo e retorno. Mude a ilustração e a estrutura conforme a pergunta. Não multiplique sete assuntos por três estilos sem necessidade.
- **Fluxo:** exponha início, próxima decisão, erro recuperável e fim. Um seletor discreto pode mudar o modo de realizar a tarefa; não exiba cinco formulários simultâneos. Uma única tela pode dispensar a moldura.
- **Refinamento:** se a pessoa escolheu “03”, segure o restante estável. Declare qual variável está sendo testada e o que justificaria a mudança.

Exemplo: “Quero comparar como achar uma figurinha que falta”. Uma ideia abre o teclado e filtra por `BRA14`; outra localiza Brasil pela bandeira antes da grade; outra percorre fotos grandes. Use os mesmos cromos e a mesma lista inicial. Não recomende a busca para quem só reconhece o rosto.

## 3. Desenhe em duas escalas

Antes de multiplicar telas, componha a principal **sem a moldura**, com dados reais de catálogo ou fictícios de atendimento. Teste também o estado que mais pressiona o layout. Exemplo: “O colecionador compara as encadernações pela lombada, escolhe uma e vê exatamente qual entrou na lista”. Se a frase descreve apenas cores ou componentes, ainda falta uma decisão.

### Como corrigir uma primeira versão genérica

| Se encontrar… | Refine assim |
| --- | --- |
| Álbuns ou kits com a mesma capa repetida e apenas uma etiqueta diferente | Mostre frente e lombada ou o conteúdo agrupado do kit. Sem imagens distintas confiáveis, use uma só capa comum e compare explicitamente encadernação e conteúdo. Não simule uma diferença física inexistente. |
| “Minha conta” → “Entrar na conta” → outra caixa “Acesso” | Use um título de tarefa, um campo ou ação principal e ajuda no ponto de dúvida. Um detalhe de credencial ou canhoto pode unir título e formulário sem empurrar o campo. |
| Importação ou anexos com um manual acima da ação | Comece com a área de entrada e um exemplo curto. Depois da entrada, transforme o espaço em conferência: amostra legível, itens reconhecidos e pendências corrigíveis. |
| Meu álbum ou progresso reduzido a cartões de métricas | Mostre uma página da edição, posições vazias e coladas, código e progresso. O gesto de marcar e desfazer atualiza a página; a lista de compra não muda. |
| Simulador de estados ocupa a primeira dobra ou cada seção parece um painel administrativo | Passe os controles de demonstração para a prancha. Dê prioridade ao estado que a pessoa vive, à recuperação e ao retorno. Retire bordas internas onde uma fileira, espaço ou filete resolve. |

### Prancha

- **Galeria de estúdio** (`selecoes`, `legends`, `ajuda`): fundo sálvia claro `#e5e9e3`, marca decorativa + divisor + assunto à esquerda, controles à direita. Filete discreto, legenda numerada e ampliar. Verde Arena marca o modo ativo. Rodapé curto informa o que é simulado ou compartilhado.
- **Comparativo editorial** (`revisao`, `primeira-tela-mobile`): papel, nome da proposta e uma frase sobre a diferença. Capa lateral somente quando introduz a tarefa ou resume a amostra. Para tela larga, dê largura real ao layout de desktop.
- **Fluxo** (`entrega`): use a janela como produto. Não envolva o painel de desktop em uma imagem de telefone.
- Na galeria, componha a **390×844** e reduza a janela inteira só para comparação. Cantos suaves, contorno fino e sombra curta, sem notch ou aparelho decorativo. Ao ampliar ou usar o celular, devolva tamanho real de texto/toque, rolagem e foco. Não comprima cinco miniaturas numa tela pequena.

### Tela

- Desenhe de cima para baixo: marca e utilidade real → edição/assunto → gesto principal → consequência visível. Em tela de marcação ou revisão, sacrifique altura da arte antes de esconder o conteúdo.
- Pontos de partida em 390 px: respiro lateral 16–24 px, título Space Grotesk 700 de 30–46 px e entrelinha próxima de 1,05, subtítulo de 20–24 px, corpo Plus Jakarta Sans de 14–16 px. Use os tokens de [identidade](../../../../GEMINI.md), contraste conferido e foco de 3 px. Máscaras e recortes não podem cobrir nomes, códigos ou controles.
- **Uma cena por proposta.** Arquibancada: foto de estádio, faixa diagonal e 2–3 cromos em leque com o central legível. Estante: capa inclinada e título no campo oposto. Mostruário: fundo verde profundo, órbitas douradas finas e uma arte grande com ficha clara. Guia: faixa ilustrada e passos secos. Ingresso: canhoto/picotado ligado ao resumo. Não some os efeitos em todas as telas.
- Use forma e cor para orientar: papel quente e floresta, lima em **uma** ação ou seleção por contexto, ouro em conquista/foil, vermelho em erro. CTA verde também funciona em fundo claro. Não converter a prancha inteira em tema escuro. Evite cartões dentro de cartões, hero genérico, emoji como ícone e molduras de aparelho realistas.
- Confira `src/escolher/hero-stadium.webp`, `album-<ano>.webp`, `empty-album.webp`, `flags/`, `public/fotos/destaques-2026/`, `public/fotos/thumb/` e `public/fotos/` com `acervo` e a fonte local. Reaproveite SVGs da base quando pertinentes. Não invente fotos, faces, raridades ou bandeiras. Se faltar foto, preserve caixa, nome e código.
- Use o catálogo atual para nomes, variantes e contagens; amostras antigas não são fonte de estoque/preço. Não use saldos, custos, dados pessoais ou números de contato reais. Não invente prazos, garantias, política de dados ou confirmação de pedido.

## 4. Adapte a cópia

1. Crie o destino com `mockup <slug> [--base nome] [--docs]`. Prefira `docs/mockups/<slug>/` para uma nova entrega do projeto e `scratch/mockups/` para ensaio. Se o estudo já existe e é o alvo, preserve-o antes de reestruturar.
2. Troque assunto, títulos, nomes de proposta, texto, amostra, artes e eventos em conjunto. Remova controles sem função, referências ao assunto anterior e dados desnecessários. Não substitua só o título e a paleta.
3. Na base `estudio`, cada `main > article` com `id` único, `data-nome` e uma `.phone` é uma proposta. `prancha.js` cuida da comparação, hash, ampliação e seletor móvel; `prancha.css` da moldura. Edite o conteúdo em `index.html`, `telas.css`, `telas.js` e `amostra.js`. Ao remover uma tela, remova também seus seletores e eventos específicos. `tema.css` é um recorte local dos tokens sólidos.
4. Mantenha scripts clássicos com `defer`, URLs relativas e dados locais para abrir por `file://` sem build. Em pastas de estudo, `../../../` aponta para a raiz. Não copie a biblioteca inteira. Se for preciso compartilhar fora do checkout, trate a portabilidade como entrega separada e confira fontes/licenças e caminhos.
5. Estado em memória. Declare se a lista é compartilhada ou independente. Ampliar não pode apagar alterações. Faça funcionar o gesto central, o contador, o vazio e o retorno; use `button`, `aria-pressed`, `dialog.showModal()` e Escape com restauração de foco. Ações simuladas não enviam, publicam ou gravam nada real.
6. **ML:** quando o canal muda a tela, normalize `canal` antes de compor a UI e propague-o a iframes, navegação e retorno. Não renderize contato, preços, links externos, Pix ou conta nem consulte serviços. No fim da jornada, apenas cópia; preveja `textarea readOnly` se a área de transferência falhar. Não use CSS para ocultar o canal direto.

## 5. Valide o que será entregue

- **Revisão de arte:** depois de inspecionar o DOM, coloque lado a lado a referência e a nova primeira dobra a 390×844. Onde o olhar pousa primeiro? A arte permite reconhecer a escolha? Alguma quebra parece acidental, um recorte come a peça ou uma sombra suja o texto? A ação e sua consequência são claras? Corrija a causa e reabra o estado afetado, não apenas a capa.
- **Revisão de conjunto:** afaste a vista na prancha. As alternativas continuam diferentes sem a legenda? Se forem páginas do mesmo fluxo, repetem alinhamentos e navegação sem repetir a mesma abertura? Verifique o estado selecionado, o mais denso e o vazio. Se só variou a cor, refaça a estrutura antes de recomendar.
- Abra o `index.html` gerado. Leia o DOM e o texto antes de capturar. Compare em 1440×900 e experimente em 390×844; inclua 320 px se houver controles justos. Confira também a **tela isolada**, sem confundir a miniatura escalada com uma prova de responsividade.
- Experimente cada direção: alternar, ampliar, escolher, desfazer, navegar e voltar. Teste teclado, foco, rolagem até a última ação, nomes grandes, foto ausente, erro e estado vazio pertinentes. Verifique console, imagens e requisições. Repita no direto, `?canal=ml` e `?canal=%20ML%20`, inclusive nos diálogos e páginas filhas.
- No modelo `estudio` use `index.html#ver-sumula` para ampliar ou `index.html?tela=sumula` para ver o produto sem moldura. Outros exemplos: `?tela=album`, `?tela=craque&canal=ml`. Execute `npm run qa:visual -- --mockup <caminho-do-index.html> --minimo` para verificar a galeria e cada tela em três larguras e canais. As bases históricas têm controles próprios; use o roteiro manual acima, sem presumir parâmetros universais.
- Se houver pedido de imagens, capture a interface renderizada depois de carregar fontes e arte: `comparativo.png`, `01-<nome>.png`, `01-<nome>-desktop.png` e `ml/` quando fizer sentido. Não transforme imagens antigas em controles nem reaproveite capturas como se fossem da nova versão.
- Entregue um link local para abrir, o que testar e o que é simulação. Recomende uma alternativa quando houver comparação, explicando ganho e perda. Não declare uma interface publicada nem um texto jurídico aprovado.
