# ArenaCards Escolher — Guia completo do sistema

Veja o [guia de manutenção](manutencao.md) para alterar o ArenaCardsEscolher.

## 1. Produto: da figurinha à solicitação

A ArenaCards Escolher é uma vitrine de colecionáveis das Copas de **2026, 2022 e 2018**. O cliente pode procurar figurinhas por código, navegar por edição e seleção, montar uma lista com quantidades, revisar e copiar. A vitrine também apresenta produtos de álbum e kits, conforme a edição. Nem login nem acesso a um banco são pré-requisitos para montar ou copiar a lista.

| Função | O que o usuário consegue fazer | Onde acontece |
|---|---|---|
| Explorar o catálogo | Alternar edição, navegar por seleções, especiais ou Legends quando disponíveis e abrir detalhes de um produto. | Navegador, sobre o catálogo embarcado. |
| Buscar rapidamente | Pesquisar por código e termos normalizados; encontrar figurinhas sem percorrer a vitrine inteira. | Navegador, sem API de busca. |
| Colar códigos ou uma lista | Interpretar o texto, consolidar quantidades e sinalizar entradas não reconhecidas, ambíguas ou acima do limite. | Navegador, antes de aplicar à lista. |
| Montar e revisar | Adicionar, ajustar e remover itens, conferir a edição e a quantidade, limpar com confirmação e desfazer quando oferecido. | Navegador; persistência local da seleção. |
| Preparar material para cotação | Acrescentar observação e, no fluxo aplicável, preparar arquivos ou gravação de áudio. | Diálogos do site direto; o texto exportado não transfere o conteúdo binário dos anexos. |
| Copiar | Gerar texto pronto para colar. Se a área de transferência falhar, selecionar e copiar manualmente. | Navegador, inclusive no canal Mercado Livre. |
| Consultar entrega e solicitar contato | Informar CEP, verificar opções quando houver resposta e, se o fluxo admitir, enviar a solicitação. | Serviço opcional, fora do canal Mercado Livre. |
| Usar Minha conta | Solicitar acesso assistido, resgatar um código de uso único e gerenciar endereços da própria conta. | API separada, no site direto quando habilitada. |
| Administrar preços | Ajustar regras e itens, consultar histórico e revisar uma importação CSV antes de aplicar. | Área administrativa separada, com sessão própria. |

**Lista ≠ cotação confirmada ≠ pedido pago.** O total mostrado, quando disponível, é uma referência. Copiar texto não envia uma solicitação. Uma confirmação de envio só aparece quando o serviço confirma o recebimento; não representa pagamento, reserva de estoque ou garantia de entrega.

### Site direto e canal Mercado Livre

| | Site direto | `?canal=ml` |
|---|---|---|
| Escolher, revisar e copiar | Sim, como visitante | Sim |
| Preços públicos fora do ML | Podem aparecer, conforme configuração e dados disponíveis | Ocultos, sem carregar a API de preços |
| Prazo, envio direto e Minha conta | Opcionais | Indisponíveis; não montar o fluxo nem chamar os serviços |
| Links externos, WhatsApp, telefones e Pix | Podem existir onde o fluxo direto os prevê | Não aparecem em tela, diálogos, rodapé nem texto copiado |

O modo restrito é decidido por `isMercadoLivreChannel` na entrada, com normalização de maiúsculas/minúsculas e espaços: `?canal=%20ML%20` deve funcionar igual. É uma regra de composição e comportamento, não algo para esconder apenas com CSS.

## 2. Stack e fronteiras de execução

| Camada | Stack atual | Responsabilidade |
|---|---|---|
| Build e desenvolvimento web | [Vite 8.0.9, com Rolldown](../vite.config.ts) | Serve em `3201` no desenvolvimento, empacota vitrine e admin, divide o bundle e gera `dist/`. |
| Interface | React e React DOM 19.2.5, Lucide React 1.7.0 | Renderização no navegador, estado da jornada, componentes e ícones; SPA sem SSR. |
| Linguagem | [TypeScript 5.9.3 em modo estrito](../tsconfig.json) | Tipos e contratos do frontend, serviços, integrações e testes. |
| Design | CSS puro, variáveis semânticas, fontes WOFF2 locais, SVG/WebP | Tokens, estilos responsivos e assets próprios. Sem Tailwind, shadcn ou biblioteca de animação. |
| Preços, admin e métricas | Node.js, HTTP nativo, `node:sqlite` | Serviço em `3202`; preços públicos, edição autenticada e contadores opcionais em armazenamento separado. |
| Conta de cliente | Hono 4.13.27, Zod 4.6.7, PostgreSQL via `pg` 8.20.0 | Serviço em `3203`; PostgreSQL exclusivo na VPS e PGlite 0.4.1 para uso local. |
| Prazo e contato | [Comércio](servicos.md) | Serviço próprio em 3204 e integração opcional. |
| Publicação web | Nginx na VPS, com Cloudflare; espelho opcional em Cloudflare Pages | Nginx serve o site estático e direciona APIs. O espelho não hospeda as contas. |
| Ferramentas | Node.js ≥ 22.13.0 no [manifesto](../package.json), npm, tsx, `node:test` | Execução local, integração e testes de contrato. O app irmão usa Vitest para o catálogo compartilhado. |

CRM: contrato de arquivo independente e não consumido pelo navegador.

~~~text
Navegador
│
├─ / e /escolher/ → SPA + catálogo + assets locais
│  └─ seleção, busca, revisão e cópia → navegador, sem API
│
├─ /admin/precos/ → entrada React independente
│
└─ APIs da mesma origem, quando aplicáveis
   ├─ /api/precos e /api/admin/precos/* → Node :3202 → SQLite de preços
   ├─ /api/metricas-ux                → Node :3202 → SQLite de métricas (opcional)
   ├─ /api/conta/*                    → Hono :3203 → PostgreSQL (VPS) / PGlite (local)
   └─ /api/prazo-entrega e /api/solicitar-contato → comércio :3204 na VPS
~~~

O caminho sem rede pressupõe os **arquivos estáticos necessários já carregados**. Não significa que uma primeira visita offline funcione ou que frete, login e envio direto estejam disponíveis sem suas APIs.

## 3. Design system e comportamento da interface

O visual **Light Paper** usa o álbum e a cultura de coleção como referência: fundo de papel, verde de marca, tabulações por edição e seleção, fotos dos produtos e tratamento especial para Legends. A base está em [style.css](../src/escolher/style.css); a referência editorial é o [GEMINI.md](../GEMINI.md).

| Elemento | Implementação / regra |
|---|---|
| Papel e superfícies | `--ac-bg: #F6F4EC`, `--ac-surface: #FDFCF8` e superfícies neutras para diferenciar módulos sem competir com as fotos. |
| Marca e ação principal | Verde floresta `--ac-brand-primary: #0F3527`; lima `--ac-cta-bg: #CCE854` com texto verde escuro. Uma ação primária dominante por etapa/dobra: avançar, revisar, copiar ou enviar conforme o contexto. |
| Hierarquia de cor | Ouro como acento editorial; violeta para Legends. Feedback de sucesso, aviso e erro usa tokens próprios e texto, sem depender apenas da cor. |
| Tipografia | **Space Grotesk** para destaque e marca, **Plus Jakarta Sans** para leitura, controles e dados. Os arquivos são servidos pelo próprio site, com fallback de sistema. |
| Identidade por edição e seleção | Temas de edição e de país, bandeiras locais e artes de categoria mudam a identidade da vitrine sem mudar a hierarquia da ação. |
| Layout responsivo | Em telas estreitas, leitura vertical e ações essenciais ao alcance; em telas largas, mais espaço para navegação, catálogo e revisão. O CSS usa grids, quebras por componente e áreas seguras do dispositivo. |
| Interação e feedback | Estado selecionado, controle de quantidade, foco visível, ação desabilitada e avisos de vazio/erro. A contagem e o toast dão retorno sem exigir que a pessoa mude de tela. |
| Acessibilidade | Diálogos nativos com foco/restauração, navegação por teclado, rótulos, link de salto e regiões de anúncio. Metas de revisão: WCAG AA (4,5:1 para texto normal e 3:1 para elementos de UI aplicáveis), CTA de toque ≥ 44 × 44 px e controles ≥ 36 px. |
| Movimento | Recursos CSS com `transform`/`opacity`; colagem e brilho só em seleção nova, sem reanimar o catálogo ao montar. Ações repetitivas ≤ 200 ms, orçamento total ≤ 600 ms e suporte a `prefers-reduced-motion`. Não usar animações ociosas, blur ou transições de layout. |

**Estados importantes de produto:** lista vazia orienta a escolher ou importar; código não reconhecido permanece visível para correção; preço ausente não vira zero; falha no clipboard abre a cópia manual; serviço indisponível não apaga a lista. Envios precisam distinguir processando, confirmado e erro.

**Onde mexer no visual:** `style.css` centraliza tokens e base; `layout.css`, `store.css`, `shopping.css`, `singles.css` e `purchase.css` cuidam da vitrine e navegação; folhas de busca, Legends, jornada, revisão, envio, conta e preços isolam os ajustes de cada superfície. O painel tem [admin.css](../src/admin/admin.css) próprio; alterações no admin não devem depender da montagem da vitrine.

## 4. Estrutura do repositório

~~~text
ArenaCardsEscolher/
├── escolher/index.html          # entrada pública do Vite
├── admin/precos/index.html      # segunda entrada, administrativa
├── src/
│   ├── escolher/                # jornada, catálogo, busca, lista, conta e estilos
│   ├── admin/                   # aplicativo e cliente HTTP de administração
│   ├── data/                    # coleções, seleções, especiais e Legends
│   ├── lib/parser.ts            # parsing compartilhado com o app irmão
│   └── types/sticker.ts         # tipos compartilhados de figurinha
├── public/                      # fotos, fontes, ícones e arquivos públicos
├── server/
│   ├── index.ts, auth.ts, csv.ts # API de preços, sessão administrativa e CSV
│   ├── db/                      # esquema SQLite, consultas, seed e snapshot
│   └── accounts/                # HTTP, serviço, cofre, banco e CLI de contas
├── functions/api/               # pontes de prazo/contato só para o espelho Pages
├── scripts/                     # catálogo, documentação, builds e carga operacional
├── tests/                       # regras de produto, integrações e regressões
├── tools/ui-capture/            # inventário e auxiliares de captura da interface
└── docs/                        # visão geral, manutenção, operação e estudos
~~~

### Frontend: quem controla o quê

| Área | Arquivos principais | Responsabilidade |
|---|---|---|
| Entrada de dados dos serviços | [Preços](../server/price-input.ts), [contas](../server/accounts/account-input.ts) e [contato](../server/commerce/requests/contact-input.ts) | Cada serviço valida sua própria entrada. A autenticação, a autorização e a gravação continuam a cargo do serviço correspondente. |
| Inicialização e estado | [main.tsx](../src/escolher/main.tsx), [vite.config.ts](../vite.config.ts) | Monta a SPA; coordena edição, catálogo ativo, seleção, extras, revisão, entrega, diálogos e modo restrito. |
| Navegação | [store-route.ts](../src/escolher/store-route.ts), [useStoreHistory.ts](../src/escolher/useStoreHistory.ts), [journey.ts](../src/escolher/journey.ts), [Stepper.tsx](../src/escolher/Stepper.tsx) | Interpreta parâmetros como `copa`, `secao`, `time` e `etapa`, mantém voltar/avançar e valida etapas/painéis conforme canal e lista. A URL representa a navegação, não o conteúdo da lista. |
| Vitrine | [CatalogStep.tsx](../src/escolher/CatalogStep.tsx), [CatalogCards.tsx](../src/escolher/CatalogCards.tsx), [ProductDialog.tsx](../src/escolher/ProductDialog.tsx), [shopping.ts](../src/escolher/shopping.ts) | Categorias, filtros, cartões, edição/seleção, produtos e ações rápidas. |
| Catálogo e imagem | [catalog.ts](../src/escolher/catalog.ts), [albums.ts](../src/escolher/albums.ts), [photos.ts](../src/escolher/photos.ts), [StickerPhoto.tsx](../src/escolher/StickerPhoto.tsx), [CountryFlag.tsx](../src/escolher/CountryFlag.tsx) | Organiza itens, códigos e IDs; define produtos de álbum e kits; resolve fotos, bandeiras e apresentação. |
| Busca e entrada | [SearchDialog.tsx](../src/escolher/SearchDialog.tsx), [search-palette.ts](../src/escolher/search-palette.ts), [recent-searches.ts](../src/escolher/recent-searches.ts), [IntakeDialog.tsx](../src/escolher/IntakeDialog.tsx), [purchase-list.ts](../src/escolher/purchase-list.ts) | Busca local, recentes, atalhos e interpretação de listas coladas; sinaliza o que não pôde aplicar. |
| Seleção e revisão | [seleção e exportação](../src/escolher/selection.ts), [parser](../src/escolher/selection-input.ts), [quantidades](../src/escolher/selection-model.ts), [persistência](../src/escolher/selection-storage.ts), [ReviewStep.tsx](../src/escolher/ReviewStep.tsx) | Quantidades, leitura/gravação local, agrupamento, revisão e geração do texto de cotação. |
| Materiais | [RequestMaterials.tsx](../src/escolher/RequestMaterials.tsx), [AudioRecorder.tsx](../src/escolher/AudioRecorder.tsx), [request-extras.ts](../src/escolher/request-extras.ts) | Observações, tipos e limites de arquivo, gravação com permissão e resumo do material. |
| Entrega e envio | [SendStep.tsx](../src/escolher/SendStep.tsx), [DeliveryDetails.tsx](../src/escolher/DeliveryDetails.tsx), [delivery.ts](../src/escolher/delivery.ts), [OrderConfirmation.tsx](../src/escolher/OrderConfirmation.tsx) | Consulta prazo, valida CEP/contato e endereço, monta payload, controla idempotência da solicitação e exibe confirmação ou fallback. |
| Preço e conta | [PricesContext.tsx](../src/escolher/PricesContext.tsx), [pricing.ts](../src/escolher/pricing.ts), [AccountDialog.tsx](../src/escolher/AccountDialog.tsx) | Resolve e formata preços, indica valores em aberto e oferece conta quando a flag e o canal permitem. |
| Administração | [administração](../src/admin/PricesAdminApp.tsx), [editores](../src/admin/PriceEditors.tsx), [api.ts](../src/admin/api.ts) | Login separado, interface de regras e itens, validação de valores em centavos, revisão das mudanças e histórico. |

## 5. Dados, armazenamento e contratos

### Catálogo e lista

- A fonte de catálogo vive em `src/data/`. O adaptador `catalog.ts` organiza as entradas que a interface usa. O catálogo gerado deve permanecer coerente com a fonte; confira com `npm run catalog:check`.
- As [fontes públicas](../catalog/README.md), os tipos, os dados e o parser são versionados aqui.
- A lista do usuário usa `localStorage`, chave `arenacards:lista-do-cliente:v1`, no formato `Record<string, number>` com inteiros entre **1 e 99** por ID. Ex.: `2026-BRA1`, `2026-LM` (variante base de uma Legend) e `2026-LM-ouro`. Não trocar IDs nem chaves sem plano de compatibilidade.
- Se o armazenamento estiver bloqueado ou corrompido, a jornada não deve quebrar. Se a cópia automática falhar, o texto aparece em um campo somente leitura para cópia manual. A conta não sincroniza a lista entre dispositivos.
- O texto é um contrato: começa com `Olá, ArenaCards! Gostaria de cotar estas figurinhas:`, agrupa as linhas por Copa e preserva o nome completo e a cor das Extra Sticker Legends, mesmo quando a tela abrevia o nome.

### Preços e administração

O [servidor de preços](../server/index.ts) é dono da configuração, regras, exceções por item e histórico no [esquema SQLite](../server/db/schema.sql). O frontend recebe o catálogo público de preços via `GET /api/precos` quando aplicável, com possibilidade de usar o [snapshot estático](../public/precos.snapshot.json) no fluxo direto. [pricing.ts](../src/escolher/pricing.ts) resolve e resume os valores em **centavos**, mantendo separados os itens sem preço; não os transforma em brindes nem soma um total como se todos estivessem cotados.

O admin usa `/api/admin/precos/*` para sessão, configuração, regras, itens, histórico e CSV. Na importação, `dryRun` é a prévia da mudança, não uma gravação. A confirmação aplica a alteração na base de preços e mantém trilha de alterações. A sessão do admin não dá acesso à conta do cliente, nem o contrário.

### Conta, CRM e privacidade

A projeção do CRM passa por [sync-accounts.ts](../scripts/sync-accounts.ts) e pela importação do serviço. Um candidato importado **não é uma conta liberada**. A pessoa solicita acesso e o operador verifica e emite o código no fluxo assistido. O WhatsApp ajuda no atendimento; não é provedor de autenticação, não comprova titularidade sozinho e não dispara mensagem automaticamente.

O [serviço de contas](../server/accounts/README.md) valida origem e requisições, consome código de uso único, cria sessão em cookie e aplica autorização por proprietário aos endereços. O banco separa candidato importado, concessão, identidade aprovada, sessão, endereço e revisão. O cofre protege os campos sensíveis; o frontend não recebe o CRM, só a projeção autorizada. Endereço importado é uma **sugestão**, não uma confirmação de entrega. Credenciais e dados privados nunca pertencem a `VITE_*`, assets públicos, URLs, Web Storage ou fixtures.

## 6. Integrações HTTP

| Rota | Dono | Contrato funcional |
|---|---|---|
| `GET /api/precos` e `/api/precos/health` | Serviço de preços | Payload de preços públicos e diagnóstico do serviço, respectivamente. |
| `/api/admin/precos/*` | Serviço de preços | Sessão administrativa, leitura e alterações explícitas; CSV com prévia. |
| `POST /api/prazo-entrega` | Painel, via proxy na VPS ou Pages Function | Consulta de prazo por CEP e quantidade; não conclui a compra. |
| `POST /api/solicitar-contato` | Painel, via proxy na VPS ou Pages Function | Registra a solicitação. O cliente monta uma chave de idempotência para a tentativa associada ao rascunho. Falhas não devem aparecer como confirmação. |
| `/api/conta/*` | Hono | Perfil em `/eu`, solicitar/entrar/sair e gerenciar endereços. A resposta de solicitação significa pedido de acesso aceito, não envio automático. [Métodos, erros e dados](../server/accounts/README.md). |
| `POST /api/metricas-ux` | Serviço de preços | Contadores opcionais de eventos da interface, no canal direto, sem bloquear o fluxo principal. |

## 7. Desenvolvimento, testes e publicação

Na pasta do app:

~~~powershell
npm ci
npm run dev
~~~

Abra `http://localhost:3201/escolher/`. Para os testes opcionais de serviços, rode em terminais separados `npm run prices:server` (3202) e `npm run accounts:server` (3203), exclusivamente com dados fictícios e bases isoladas. O admin local fica em `http://localhost:3201/admin/precos/`. O [guia de manutenção](manutencao.md) detalha flags, origem e configuração local. Não use o importador, o operador de produção ou a publicação de contas como teste.

| Comando | Resultado |
|---|---|
| `npm run check` | TypeScript sem gerar arquivos. |
| `npm run docs:check` | Valida links locais, nomes de scripts e o contrato documentado da API/banco de contas. |
| `npm run catalog:check` | Confere o catálogo gerado e roda a suíte com `node:test`: parsing, seleção, preços, contas, integração, modo ML, jornada e movimento. |
| `npm run check:fast` | Combina TypeScript, documentação e catálogo/testes. |
| `npm run build` / `npm run preview` | Compila o site e o admin para `dist/` / serve o build local, sem substituir os serviços. |
| `npm run build:server` / `npm run build:accounts` | Compila os serviços de preços e contas em `dist-server/` e `dist-accounts/`; não publica. |

**Checklist de revisão de interface:** testar em **390 × 844** e **1440 × 900**, com e sem `?canal=%20ML%20`; verificar overflow, foco/teclado, redução de movimento, lista vazia, atualização de quantidade, restauração após recarga, cópia manual e falha de serviço. No canal restrito, olhar tanto a interface e o texto exportado quanto a aba de rede: ocultar um botão não prova a ausência da chamada. Para mudanças com conta, cobrir também sessão expirada e tentativa de alterar endereço de outra conta, com dados fictícios.

**Publicação:** [procedimento independente](deploy.md).

## 8. Para aprofundar

- [README do app](../README.md): referências e instruções rápidas.
- [Guia de manutenção](manutencao.md): o que editar, como testar e qual publicação usar.
- [Design system editorial](../GEMINI.md) e [skill de UI/UX](../.agents/skills/ui-ux-arenacards/SKILL.md): linguagem visual e roteiro de inspeção.
- [Contrato do serviço de contas](../server/accounts/README.md) e [operação do acesso assistido e CRM](plano-acesso-whatsapp-crm.md): sessão, endereços, importação e atendimento.
- [Plano de evolução do funil](plano-evolucao-funil.md) e [estudo Web + APK](arquitetura-escala-web-apk.md): material de planejamento; não são descrição automática da infraestrutura em operação.
