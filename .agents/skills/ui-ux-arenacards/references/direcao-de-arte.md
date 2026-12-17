# Direção de arte · da tarefa à composição

Use quando o pedido admitir exploração. Para trocar uma margem ou corrigir foco, vá direto ao componente. Para uma criação, **decida o que deve ser reconhecido primeiro**: edição, código, rosto, cor, quantidade, erro ou confirmação. Se tudo recebe uma moldura, nada tem prioridade.

## 1. Extraia um briefing em seis linhas

- **Pessoa, situação, intenção:** “Colecionador com uma lista de papel, celular em uma mão, precisa marcar 12 códigos”.
- **Evidência:** o que o DOM, a captura, o pedido ou o fluxo de hoje mostram. Separe observação de hipótese.
- **Ordem de leitura:** objeto → atributo que diferencia → próxima ação. Ex.: BRA10 → Casemiro → marcar.
- **Invariantes:** canal, edição, persistência, navegação de volta, arte que não pode ser cortada.
- **Assinatura:** uma decisão reconhecível, não uma lista de efeitos. Ex.: a aba da página indica a seleção em andamento.
- **Prova:** tarefa que permite rejeitar a proposta. Ex.: localizar BRA10 sem tocar em BRA1 com a foto indisponível.

Se receber imagem de referência, decomponha hierarquia, alinhamentos, escala, densidade, ponto de fuga e contraste. Recrie esses princípios com os objetos ArenaCards; não importe logotipo, textos, tokens ou enfeites de outra marca. Se faltar contexto, use a tela e os dados reais e indique a suposição em uma frase.

## 2. Famílias visuais combináveis

Escolha **uma estrutura** e, se ajudar, **um detalhe** de outra. São repertório, não novas identidades visuais. Use o gerador `brief` para alternativas específicas da superfície.

| Linguagem | Construção espacial | Sinal memorável | Quando evitar |
| --- | --- | --- | --- |
| Folha de álbum | Margem externa generosa, miolo regular, códigos alinhados pela base | Guia de página com bandeira e número | Quando a pessoa precisa comparar preços ou editar lotes |
| Índice de bolso | Faixas por prefixo, números tabulares, divisor delicado | Salto por código; letra inicial fixa | Quando a diferença é essencialmente visual, como raridades |
| Revista esportiva | Título curto assimétrico, uma imagem grande e legenda precisa | Recorte do campo no espaço negativo, sem cobrir nomes | Em telas de uso contínuo onde uma abertura grande custaria uma fileira |
| Mostruário de raridades | Mesmo atleta e escala; quatro variantes no mesmo campo visual | Pequena amostra de cor com nome legível, nunca só brilho | Ao comparar edições diferentes sem rótulo explícito |
| Súmula de jogo | Colunas para código, nome, unidades e ação; totais no alinhamento correspondente | Regra de fechamento abaixo do último grupo | Se os controles virarem alvos diminutos em 320 px |
| Canhoto de conferência | Dados variáveis de um lado e o total separado por filete | Picote estático discreto na fronteira entre blocos | Se parecer comprovante de pagamento, envio ou reserva antes da confirmação |
| Estante de capas | Uma base comum para capas de proporções distintas, seleção por ano | Lombada ativa; demais anos continuam identificáveis | Se esconder opções atrás de arraste, hover ou perspectiva excessiva |
| Bancada de revisão | Erro junto ao valor e comparação antes/depois na mesma linha | Sinal de mudança com palavra e número | Na vitrine, se introduzir controles internos ou informação de operação |

**Composição é estrutura.** Três opções com o mesmo esqueleto e sombras diferentes contam como uma. Mude pelo menos a forma de localizar o item e a distribuição de informação. Um exemplo com o mesmo conteúdo:

```text
A · conferir o código       B · reconhecer o rosto       C · ler o nome
┌──────┬──────┬──────┐     ┌──────────┬──────────┐      BRA3   [foto]  Alisson     ✓
│ BRA3 │ BRA4 │ BRA5 │     │  [arte]  │  [arte]  │      BRA4   [foto]  Ederson     +
│ nome │ nome │ nome │     │ BRA3 ✓   │ BRA4     │      BRA5   [foto]  Alex Sandro +
└──────┴──────┴──────┘     └──────────┴──────────┘
```

Na [prancha interativa](./ferramentas.md) alterne essas três leituras com a mesma seleção. A amostra explora **presença**, não substitui o controle de quantidades nem a grade padrão do produto.

## 3. Componha de fora para dentro

1. **Silhueta:** faça um esboço sem cor. Em cinco segundos deve ser possível apontar título, objeto e ação. Se a primeira coisa percebida for um painel decorativo, reduza-o.
2. **Ritmo:** use os espaçamentos existentes do seletor vizinho. Onde não houver escala, experimente 4–8 px para elementos inseparáveis, 12–16 px entre controles e 24–32 px entre seções. Ajuste pela tipografia e pelo conteúdo, não arredonde tudo por hábito.
3. **Tensão e respiro:** repita as linhas de base de código e quantidade. Concentre assimetria em uma capa ou cabeçalho, não nos controles. Um filete ou espaço em branco costuma separar grupos melhor que cartão dentro de cartão.
4. **Tipo:** Space Grotesk 700 em título e numerais de destaque; Plus Jakarta Sans no restante. Metadado curto, sem parágrafos em caixa alta. Teste “Vinícius Jr”, “Éder Militão”, a legenda de cor e o maior nome real da tela. Preserve acentos. Encolha decoração antes da fonte.
5. **Cor:** papel e tinta dão a base. Use Verde Arena para estrutura, Lima para o próximo passo, ouro para a conquista. Não pinte todas as opções de destaque. Se a camisa já traz cor forte, silencie a moldura. Teste sem cor: qual é a seleção? qual é o erro?
6. **Interação:** uma marca permanente confirma estado; a animação só reforça a mudança. Diferencie foco, hover, pressionado, selecionado e indisponível. Preserve o contorno ao selecionar com o teclado.

### Orçamento de dobra

Meça no navegador a altura real da barra superior, bloco introdutório, filtros, rodapé e área segura. Com `H` restante, `n` fileiras e vão `g`, o teto por fileira é `(H − (n − 1) × g) / n`. Ex.: 504 px, 5 fileiras e vão de 6 px deixam 96 px por fileira. Inclua borda e padding. Não use essa conta para forçar texto em uma altura fixa.

- **390 × 844:** se uma fileira não couber, retire repetição do cabeçalho, compare colunas e reduza a arte. Se ainda faltar espaço, preserve legibilidade e toque; relate a limitação. Barra fixa não deve esconder o último controle.
- **1366 × 860:** não estique o celular. Alinhe a primeira linha do resumo com o catálogo. A largura extra pode servir para comparar duas opções ou manter contexto da edição.
- **320 px, zoom e nomes longos:** deixe o eixo de leitura fluir. Use `minmax(0, 1fr)` e `min-width: 0`, permita quebra de nomes e preserve o código inteiro. Investigue overflow; não corrija com `overflow-x: hidden` global.

## 4. Imagens e ilustração

- Comece com `acervo`. Para capas reais use `albums.ts`; para cromos use `StickerPhoto`, `photoDimensions` e as fontes de `photos.ts`. O arquivo achado por nome é referência, não um novo URL de produção.
- `CollectorArt`: distintivo, contagem, emblema. `CategoryArt`: departamentos. `SportsArt`: taça e bola. `SendArt`: campo e medalha. Prefira reaproveitar a geometria existente a adicionar ícones desconexos. Lucide para ações convencionais, com rótulo acessível.
- **Objeto de compra:** preserve borda, proporção e variante com `object-fit: contain`. Não invente cor, logotipo, disponibilidade ou embalagem. **Imagem de atmosfera:** aceite recorte se o conteúdo importante sobreviver às duas larguras. Nunca coloque texto essencial na imagem.
- **Sem imagem:** mesma caixa reservada, código e nome visíveis, indicação discreta de indisponibilidade se necessária. Se o texto adjacente já identifica a foto, evite narrar o mesmo nome duas vezes.
- Para criar arte decorativa original quando solicitada, descreva **função, enquadramento, luz, material, área reservada e exclusões**. Ex.: “Fundo horizontal para a abertura de uma coleção, campo visto de cima impresso em papel verde fosco; linhas de marcação ocupam o terço direito, metade esquerda limpa para título em HTML. Sem letras, marcas, atletas ou cromos inventados.” Faça uma direção vertical própria se o recorte ocultar o motivo. Prefira SVG local para geometria simples.

## 5. Comparação sem nota inventada

Registre uma linha por alternativa. Use **observado / hipótese / falhou**, não percentuais de conversão sem dados. Primeiro descarte a que perde informação, fere o canal ou impede o uso. Entre as restantes, priorize a tarefa do pedido.

| Critério | Prova curta |
| --- | --- |
| Encontrabilidade | Qual informação aparece antes de rolar? Conte toques até o objeto. |
| Diferenciação | É possível distinguir edição, cor e quantidade sem depender da foto? |
| Continuidade | Ao voltar, ficam consulta, seleção e foco esperados? |
| Identidade | Sem o logotipo, qual detalhe ainda remete ao álbum ou à ArenaCards? |
| Custo real | Quantas imagens novas, quantos bytes e quantos elementos fixos? A alternativa mais simples entrega o mesmo? |

**Exemplo de decisão:** “A lista em papel identifica códigos, não rostos. Mantive a matriz numérica como padrão e deixei a arte grande para exploração. A súmula continua útil para quantidades. Verifiquei BRA1 e BRA10 sem fotos.” Só use o último período se o teste ocorreu.
