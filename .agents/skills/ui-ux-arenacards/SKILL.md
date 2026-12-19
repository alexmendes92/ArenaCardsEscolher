---
name: ui-ux-arenacards
description: >-
  Use para criar mockups interativos em HTML/CSS/JS, pranchas comparativas e
  protótipos mobile/desktop com o acabamento de Boas-vindas e Legends em
  docs/mockups da ArenaCards, ou para
  redesenhar e auditar o app: direção de arte, imagens, tipografia, microcopy,
  conversão, acessibilidade, responsividade, movimento e performance. Inclui
  Meu Álbum, catálogo, busca, seleções, Legends, kits, importação, revisão,
  envio, boas-vindas, ajuda, 404, canal Mercado Livre, admin e AC Capture.
  Restrita a ArenaCardsEscolher.
---

# Estúdio de UI e UX · ArenaCards

Crie uma interface que ajude o colecionador a **reconhecer, escolher e conferir**. Comece pela tarefa real e pelo conteúdo mais difícil de acomodar. Um resultado rico pode ser uma capa expressiva, uma comparação precisa de raridades ou uma lista que permite marcar vinte códigos sem hesitação.

Siga [AGENTS.md](../../../AGENTS.md) e [GEMINI.md](../../../GEMINI.md) deste app. O código e as evidências atuais prevalecem sobre exemplos e números históricos das referências.

## Escolha a rota mais curta

| Pedido | Como agir | Material sob demanda |
| --- | --- | --- |
| “Mockup”, “prancha”, “protótipo”, “nesse estilo”, “variações”, “não ficou bom” | Crie ou refine a experiência fora do app. Compare com as referências visuais, não só com a última versão. | [Direção e revisão de mockups](references/mockups.md) · `mockup` |
| “Crie”, “quero algo novo”, “mais bonito”, “mais premium” | Identifique a tarefa, explore alternativas estruturais e implemente a melhor quando solicitado. | [Direção de arte e composição](references/direcao-de-arte.md) · `brief` · `acervo` · `prancha` |
| “Só ideias”, “compare” | Mostre as opções com o mesmo conteúdo e recomende uma. Não altere o produto. | [Ferramentas e exemplos](references/ferramentas.md) |
| Ajuste pontual ou AC Capture | Confirme o seletor e o estado no código atual. Corrija a causa local sem redesenhar a tela inteira. | [UI Capture](../../../tools/ui-capture/README.md) · `audit-ui-ux-perf.mjs --file` |
| “Simplifique”, “melhore a conversão”, “está confuso” | Reproduza a jornada e localize a escolha ambígua, erro ou toque dispensável. Compare antes/depois. | [Interações e microcopy](references/interacoes-e-textos.md) · [Hierarquia e ergonomia](references/visual-hierarchy-ergonomics-cro.md) |
| “Animação”, “travando”, “pesado” | Separe carregamento, layout, pintura e interação. Meça o trecho específico. | [Movimento e performance](references/performance-motion-budgets.md) · auditor estático |
| Auditoria visual, mobile, teclado ou ML | Mostre achado, impacto, estado, `arquivo:linha` e correção. Se for apenas auditoria, não edite. | [QA local](scripts/qa-visual.mjs) · [Roteiros manuais](references/interacoes-e-textos.md) |

Não carregue todos os manuais de uma vez. Evite abrir um processo de ideação para uma correção simples. Se a pessoa pediu execução, não espere votação entre alternativas. Se forneceu uma direção clara, trabalhe nela.

## Quando o pedido for um mockup

**Referências de acabamento: [Boas-vindas](references/boas-vindas.jpg) e [Legends](references/legends.jpg).** A primeira ensina a compor uma cena com o acervo; a segunda, a mostrar no próprio cromo o efeito de uma escolha. Use outras telas como referência de fluxo, não como padrão visual por serem recentes. Uma referência explícita da pessoa tem prioridade.

1. Abra o [guia de mockups](references/mockups.md) e veja a referência renderizada em `docs/mockups` ou, na ausência dela, a base `estudio`. Observe a primeira dobra e um estado alterado. Identifique **o que atrai o olhar, o que distingue as opções e o que muda ao tocar**.
2. Separe alternativas para a mesma tarefa, páginas complementares e etapas de um fluxo. Respeite a quantidade pedida. Em exploração aberta, compare três estruturas com os mesmos dados, não três pinturas do mesmo layout.
3. Para um estudo novo, use `mockup` e edite a cópia; para refinamento, trabalhe no alvo indicado. Não altere o app para apresentar a proposta. Resolva primeiro a tela principal e o estado mais difícil a 390 px, antes de replicar um padrão nas demais.
4. Dê a cada tela um elemento próprio da coleção que ajude a decidir: capa, cromo, ficha, canhoto, página marcada. Em tarefas densas, prefira um detalhe preciso a um banner. Retire títulos duplicados, cartões redundantes e instruções que substituam uma interação. Faça funcionar escolha, consequência e retorno.
5. **Revise antes de entregar.** Compare referência e resultado no mesmo tamanho, primeiro isolados e depois na prancha. Se só a marca identifica o produto, a arte não distingue as escolhas ou a primeira ação se perde, corrija e confira de novo. Testes técnicos não aprovam o acabamento.
6. Valide estados, teclado, larguras e canais. Entregue o caminho de `index.html`, o que experimentar, a decisão de design e os limites da simulação. Uma cópia renomeada, uma captura estática ou a prancha didática não substituem o mockup.

## Ferramentas prontas

PowerShell na raiz de `ArenaCardsEscolher`. Rode só o que contribui para o pedido. O [manual do kit](references/ferramentas.md) detalha pré-requisitos, opções, saídas e limites.

```powershell
$kit = '.\.agents\skills\ui-ux-arenacards\scripts'
$studio = Join-Path $kit 'estudio.mjs'
node $studio mapa
node $studio brief selecao
node $studio brief envio --canal ml
node $studio acervo '2022 messi ouro'
node $studio contraste cta-ink cta-bg
node $studio mockup
node $studio mockup destaques
node $studio mockup guia-do-album --base ajuda --docs
node $studio prancha
```

- [Estúdio](scripts/estudio.mjs): mapa e roteiros de criação com **três abordagens por superfície**, pesquisa de arte local, matriz de contraste da vitrine/admin e HTML interativo offline. Aceita `--json`.
- **Mockup**: `mockup` lista bases instaladas; `mockup <slug>` gera fontes editáveis em `scratch/mockups/`. Use `--base` para partir de um estudo local e `--docs` para criar `docs/mockups/<slug>/` sem sobrescrever. Sem referências locais, o kit inclui sua própria galeria. [Comandos e arquivos](references/ferramentas.md).
- **Prancha didática**: abra o `index.html` gerado em `scratch/`. Compare matriz numérica, galeria e lista com os mesmos 20 cromos do Brasil de 2022. Simule seleção, imagens ausentes e largura de 390 px. As abas de roteiros e contraste ajudam outras telas. A prancha é uma amostra de composição, **não** uma reprodução de todo o app nem evidência de que a implementação passou.
- **Galeria**: na aba Acervo, selecione capas ou variantes e compare-as lado a lado com os caminhos de origem. Gere uma prancha temática com `node $studio prancha --busca '2026 ouro'`.
- [Auditor](scripts/audit-ui-ux-perf.mjs): antes de editar UI, registre a linha de base no alvo. Depois, rode completo. Distinga `FAIL`, avisos anteriores e regressões.
- [QA visual](scripts/qa-visual.mjs): exercita o build local em contextos isolados, sem enviar pedidos. `--prancha` testa a amostra didática. `--mockup caminho/index.html --minimo` testa uma galeria da base `estudio` e suas telas isoladas, sem build. `--capturas` grava imagens em `scratch/` após inspecionar o DOM.

## Método de criação

### 1. Observe e enquadre

Descreva em uma frase **quem faz o quê, com qual informação e em qual canal**. Reproduza o estado atual. Confira DOM, estilos computados, arquivos próximos e dados reais antes de propor mudanças. Em prompts do bookmarklet, valide `arquivo:linha`; índices podem envelhecer.

Antes de reescritas amplas, na raiz do projeto, confira `git status --short -- src` e proteja os alvos com cópia reversível em `scratch/`. Não altere telas alheias ao pedido.

### 2. Desenhe com o conteúdo

- Determine a primeira informação que precisa ser vista: código, rosto, cor, edição ou diferença de valor. Faça a hierarquia funcionar sem cor, sombra ou animação.
- Para criação aberta, compare **estrutura, não skins**. Ex.: matriz para transcrever uma lista, álbum para reconhecer rostos, súmula para conferir unidades. Mantenha os mesmos nomes longos, fotos e quantidades nas alternativas. Use os [roteiros](scripts/direcoes.mjs) como ponto de partida, não como catálogo fechado.
- Escolha por encontrabilidade, legibilidade, continuidade da tarefa, identidade e custo, nessa situação. Diga qual ganho compensa a perda. Se a proposta exigir diminuir o alvo, esconder a edição ou depender de hover, refaça.
- Dê uma assinatura ao conjunto: lombada, índice, campo, mostruário ou canhoto. Evite juntar todos. Elimine banners sem função, números fictícios, cartões aninhados e ação repetida sem necessidade.
- Desenhe primeiro o fluxo principal e a recuperação do erro mais provável; complete vazio, carregando, parcial, selecionado, foco, falha, sucesso, retorno e offline **quando aplicáveis**. Não prometa envio, estoque ou preço sem confirmação.

### 3. Aplique a linguagem ArenaCards

| Decisão | Regra local |
| --- | --- |
| Base | Tema claro. Papel `--ac-bg`, folha `--ac-surface` e áreas auxiliares `--ac-surface-muted`. Verde Arena `--ac-brand-primary`. Um foco de ação por contexto; Lima `--ac-cta-bg` com `--ac-cta-ink` escura, nunca branco. |
| Marca | `ArenaCardsMark.tsx` é cópia oficial decorativa, nunca link. Canto ouro para identidade/conquista, não erro. Erro: `--ac-feedback-danger` na vitrine, `--ac-danger` no admin. Não sobrescrever `--team-*`, camisas, bandeiras, raridades ou `main[data-edition]`. |
| Tipo | Space Grotesk 700 nos títulos e destaques numéricos existentes. Plus Jakarta Sans 400–700 na interface. Fontes locais, só o preload atual. `tabular-nums` em códigos, unidades e totais. Admin usa `--ac-*`, sem aliases exclusivos da vitrine. |
| Imagem | Reaproveite capas, arte e `StickerPhoto`. Preserve a proporção do cromo, reserve a caixa e garanta leitura sem foto. Não troque a arte real da variante por ilustração inventada. |
| Toque e teclado | Alvos de 44 px; ações principais, busca e colagem de 48 px ou mais. Campos de 16 px ou mais. Foco visível de 3 px, inclusive em fundo escuro. Texto comum ≥ 4,5:1; elementos gráficos essenciais ≥ 3:1. Verifique contraste real, não só o par de tokens. |
| Layout | 390×844: respeite área segura, teclado virtual, último item e barra móvel. 1366×860: use a largura para comparar e mantenha `aside.summary` em vez de duplicar a barra. Teste também perto dos breakpoints afetados. |

### 4. Implemente sem quebrar o fluxo

**Mapa rápido:** arquivos relativos a [src/escolher](../../../src/escolher) salvo indicação. Consulte `brief <id>` para a relação detalhada.

| ID | Ponto de entrada | Não perder |
| --- | --- | --- |
| `album` | Estudo de compatibilidade; `CatalogStep`, `CatalogCards` | Coleção, repetidas e faltantes não são o pedido. |
| `catalogo` | `CatalogStep`, `CatalogNavigation`, `ReviewStep` | Edição, filtros, barra móvel inerte quando vazia, resumo desktop. |
| `selecao` | `CatalogCards`, `CountryFlag` | Grade por código e nome; buscar 20 cromos na dobra de referência. Lista com quantidades. No modo compacto, preservar dock, toque e gesto com alternativa. |
| `busca` | `SearchDialog`, `search-palette.ts`, `rows.ts` | Abertura síncrona, foco, recentes, teclado e marcação contínua. |
| `legends` | `CatalogCards`, `LegendRow` | Um atleta e quatro cores nomeadas. Lilás em 2026, Bordô em 2022. |
| `kits` | `ProductDialog`, `albums.ts` | Capas, edição, vazio/completo, conteúdo e unidades. |
| `importar` | `IntakeDialog`, `AudioRecorder`, `RequestMaterials` | Texto não reconhecido, materiais e consentimento de mídia. |
| `revisao` | `ReviewStep`, `shared.tsx` | Agrupar por Copa e seleção; revisão, limpeza em duas etapas e desfazer. |
| `envio` | `SendStep`, `DeliveryDetails`, `OrderConfirmation` | Diferenciar cotação, cópia e envio confirmado. |
| `admin` | [PricesAdminApp](../../../src/admin/PricesAdminApp.tsx), `admin.css` | Tabelas empilhadas abaixo de 900 px, diff e `ConfirmPanel` antes da publicação. |

**Contratos que nenhuma exploração visual deve alterar:**

1. SPA estática Vite + React 19 + TypeScript estrito + CSS puro + Lucide. Sem Next, Tailwind, UI pesada, fontes remotas ou dependência obrigatória de rede no boot. Preserve divisão de chunks e fallbacks. Não introduza bibliotecas de animação.
2. `isMercadoLivreChannel` → `onlyCopy`: em `?canal=ml` e `?canal=%20ML%20`, zero WhatsApp, telefones, links externos, Pix, preços externos, conta ou chamadas de conta, preços, métricas e venda direta. Inclua diálogos, rodapé e texto copiado. `PricesProvider` desativado. Não esconder violações só com CSS.
3. Preserve `arenacards:lista-do-cliente:v1` (IDs como `2026-BRA1`, `2026-LM`, `2026-LM-ouro`, inteiros 1–99) e `arenacards:meu-album:v1`. Mantenha `try/catch`, aviso de armazenamento e cópia manual com `textarea readOnly`. Não modifique `formatRequest`/`formatQuoteRequest`, saudação, agrupamentos nem nome completo de Legend e cor na exportação.
4. Preserve `dialog.showModal()`, retorno de foco, atalhos, links de salto, `aria-pressed` e anúncios dentro da camada ativa. No campo de busca preenchido, Escape limpa; o seguinte fecha. Seletores exatos: `{ name: 'Adicionar BRA1', exact: true }` na lista e `{ name: /^BRA1,/ }` na grade.
5. `@keyframes` só com `transform`/`opacity`; sem blur, backdrop, transição de layout, sombra ou `all`. Sem ciclo ocioso; `infinite` só em `[aria-busy="true"]`. Repetições ≤ 200 ms, duração + atraso ≤ 600 ms. Colagem e `foil-sweep` só em `data-just-selected="true"`. Preservar redução de movimento, `hover: none` e ausência de reanimação no mount.
6. Siga o [checklist](../../../AGENTS.md). Se criar ou renomear componentes/classes em `src/escolher`, atualize o índice com `npm run capture:build`.

## Verifique e entregue

Para alterações implementadas na interface, execute na pasta do app:

```powershell
$kit = '.\.agents\skills\ui-ux-arenacards\scripts'
node "$kit\audit-ui-ux-perf.mjs"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run check
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run catalog:check
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
node "$kit\qa-visual.mjs"
```

- Valide geração e testes conforme [checklist](../../../AGENTS.md).
- Inspecione `http://localhost:3201/escolher/` com e sem `?canal=ml` em 390×844 e 1366×860. Inclua `/admin/precos/` se afetado, em ambiente isolado, sem publicar. Compare o mesmo estado antes/depois. Teste teclado, toque, redução de movimento e o erro relevante. [Roteiros manuais](references/interacoes-e-textos.md).
- Registre o que mudou para o usuário, o motivo e a validação efetiva. Não declare FPS, GPU, CLS, acessibilidade integral ou aumento de conversão sem medição adequada. Diferencie achado, hipótese e limite do teste.
- Para um mockup isolado, siga a [validação da proposta](references/mockups.md), sem exigir build da vitrine. Para a skill, valide [testes e links](scripts/estudio.test.mjs), prancha didática e bases afetadas. Nenhum deploy faz parte desse fluxo.
