# ArenaCards Escolher · Como fazer a próxima alteração

Execute comandos na [raiz do projeto](../package.json). Para publicar ou reverter, leia [deploy](deploy.md).

- [Operar contas e importar cadastros](plano-acesso-whatsapp-crm.md) · [contratos técnicos da conta](../server/accounts/README.md)
- [Regras de engenharia](../AGENTS.md) · [interface e acessibilidade](../GEMINI.md) · [mapa do aplicativo](../README.md)
- [Fluxo de compra](plano-evolucao-funil.md) é planejamento. O [estudo Web + APK](arquitetura-escala-web-apk.md) é histórico, não descreve a infraestrutura atual.

## 1. Descubra qual parte muda

| Se o pedido é… | Comece por | Teste de referência | Publicação |
|---|---|---|---|
| Entrada da loja, links e Voltar | [Vitrine](../src/escolher/CatalogStep.tsx), [layout](../src/escolher/layout.css), [rotas](../src/escolher/store-route.ts), [histórico](../src/escolher/useStoreHistory.ts), [orquestração](../src/escolher/main.tsx), [apresentação](../src/escolher/singles.css) | [Jornada](../tests/store-v3.test.ts), links e restauração de foco | Site |
| Importação mista e séries | [Leitura por Copa](../src/escolher/purchase-list.ts), [categorias](../src/escolher/shopping.ts) | [Jornada](../tests/store-v3.test.ts), teto e duplicação | Site |
| Contadores opcionais | [Cliente](../src/escolher/metrics.ts), [eventos](../src/escolher/events.ts), [servidor](../server/metrics.ts) | [Teste em base isolada](../tests/store-v3.test.ts) | Site, preços e Nginx; desligados por padrão |
| Catálogo, busca ou lista colada | [Catálogo](../src/escolher/catalog.ts), [busca](../src/escolher/search-palette.ts), [entrada](../src/escolher/IntakeDialog.tsx), [seleção](../src/escolher/selection.ts) | [Busca](../tests/search-palette.test.ts), [corpus](../tests/p1-real-corpus.test.ts), [catálogo](../tests/catalog.test.ts) | Site; conferir espelho de dados |
| Fotos, variantes, temas, grade ou movimento | [Fotos](../src/escolher/photos.ts), [cartões](../src/escolher/CatalogCards.tsx), [CSS](../src/escolher/style.css) | [Fotos e seleção](../tests/selection-and-photos.test.ts), [contraste](../tests/country-themes.test.ts), [movimento](../tests/motion-invariants.test.ts) | Site |
| Revisão, cotação, frete, anexos ou cópia | [Revisão](../src/escolher/ReviewStep.tsx), [envio](../src/escolher/SendStep.tsx), [entrega](../src/escolher/delivery.ts), [extras](../src/escolher/request-extras.ts) | [Funil](../tests/p0-funnel-contracts.test.ts), [entrega](../tests/delivery-and-extras.test.ts), [espelho](../tests/api-functions.test.ts) | Site; comércio se mudar a API |
| Preços públicos ou área administrativa | [Preços da interface](../src/escolher/PricesContext.tsx), [admin](../src/admin/PricesAdminApp.tsx), [servidor](../server/index.ts), [SQLite](../server/db/client.ts) | [Interface/canais](../tests/prices-ui-and-channel.test.ts), [API](../tests/prices-api.test.ts), [banco](../tests/prices-db.test.ts) | Site + serviço de preços |
| Botão, diálogo ou preenchimento da entrega | [Conta](../src/escolher/AccountDialog.tsx), [estilos](../src/escolher/account.css), [integração](../src/escolher/main.tsx), [endereço](../src/escolher/DeliveryDetails.tsx) | [Contas](../tests/accounts.test.ts) **e** navegação real com dados fictícios | Site; API se mudar o contrato |
| Identidade, sessão, endereços, emissão ou banco de contas | [Contrato de contas](../server/accounts/README.md), [serviço](../server/accounts/service.ts), [SQL](../server/accounts/schema.sql) | [Contas](../tests/accounts.test.ts), concorrência e alvos de banco isolados | Serviço de contas, separado |
| Nova base do CRM ou mapeamento | [Importador](../server/accounts/import.ts), [contrato JSON v1](../scripts/sync-accounts.ts), [publicador privado](../scripts/production-accounts.mjs) | Simulação, conferência agregada, repetição e integridade | Carga de dados; não é deploy |
| Rotas, TLS, cache ou limites | [Vite](../vite.config.ts), [Nginx](../infra/nginx/arenacards-escolher.conf), [unidade de contas](../infra/systemd/arenacards-contas.service) | Comparar a configuração ativa com o arquivo, testar cada rota afetada | Infraestrutura, não o bundle |

## 2. Ambiente e fronteiras

Use Node 24, `npm ci`, [fontes locais](../catalog/README.md) e [contratos privados](servicos.md).

```powershell
# Na raiz do projeto
npm run dev
```

Se as dependências ainda não estiverem instaladas, use `npm ci` no respectivo pacote. Abra [localhost:3201/escolher/](http://localhost:3201/escolher/). Em outro terminal, suba apenas o serviço que a alteração precisa exercitar.

| Caminho do navegador | Destino | Como trabalhar |
|---|---|---|
| `/` e `/escolher/` | HTML/JS/CSS estáticos; Vite em 3201 no desenvolvimento | `npm run dev`. `npm run preview` mostra o build, não substitui os serviços. |
| `/admin/precos/`, `/api/precos` e `/api/admin/precos/*` | UI do admin no Vite; API Node em 3202, SQLite separado | `npm run prices:server`. Para ensaios de escrita, use `PRICES_DB_PATH` isolado. As rotinas de seed e snapshot não são testes. |
| `/api/conta/*` | Hono em 3203, PGlite local ou PostgreSQL na VPS | `npm run accounts:server`. Em desenvolvimento use `http://localhost:3201`; trocar host/porta muda a origem. Não aponte um teste para o banco real. |
| `/api/prazo-entrega` e `/api/solicitar-contato` | [Comércio](../server/commerce/app.ts), porta 3204 | `npm run commerce:server`; `VITE_API_TARGET` local por padrão. |
| `/api/metricas-ux` | Serviço de preços 3202, arquivo SQLite separado e opcional | Vite encaminha ao mesmo alvo dos preços. Não habilitar no espelho. |

**Antes de testar a conta:** `accounts:server` e `accounts:operator` usam o banco configurado; sem conexão PostgreSQL no desenvolvimento, o armazenamento no perfil do usuário é persistente e pode conter a carga do CRM. Para testar o serviço sem abrir essa base, use `node --import tsx --test tests/accounts.test.ts` (banco em memória). Para interface, intercepte `/api/conta/*` com respostas fictícias ou use um ambiente de desenvolvimento isolado. Confira também `VITE_PRICES_API_TARGET` antes de testar o admin.

`functions/api/` atende o espelho de prazo/contato. Não fornece uma API de contas. Não usar segredos em `VITE_*`: esses valores podem chegar ao navegador.

## 3. Contratos que não podem regredir

- **Visitante:** com os arquivos estáticos das etapas já carregados, selecionar, revisar e copiar não exige rede, preço, conta ou gravação no navegador. A primeira carga e a abertura de etapas ainda não baixadas podem precisar de rede. Falha de preço não significa valor zero. Falha de cotação não é confirmação.
- **Dados locais:** `arenacards:lista-do-cliente:v1` guarda quantidades inteiras de 1 a 99. Dados antigos de coleção ficam intactos e produtos descontinuados não entram na cotação. Mantenha a cópia manual.
- **Canal:** `isMercadoLivreChannel` normaliza espaços e caixa. Teste `?canal=ml` e `?canal=%20ML%20`. No ML: apenas copiar, sem conta, consulta de preços, dados de contato, links externos, Pix ou cotação direta. Verifique a aba Rede, não apenas o CSS.
- **Lista:** preservar IDs, variantes, anos e o texto completo de `formatRequest`. Ao atualizar o catálogo, altere a fonte, rode `npm run catalog:sync` e revise o resultado antes de validar. Não editar o JSON gerado como fonte manual.
- **Catálogo:** valide geração, parser e variantes com `npm run catalog:check`.
- **Conta:** nunca liberar histórico por coincidência de telefone, nome ou endereço. Não persistir perfil, código, token ou endereço em Web Storage. A seleção do endereço exige ação explícita. A saída remove da entrega os dados reaproveitados da conta.

## 4. Como provar a mudança

1. Verifique o estado dos caminhos que vai editar. Preserve trabalhos paralelos e faça cópia reversível antes de reorganizar documentos, configuração ou dados. Não versione `scratch/`, bases privadas nem pacotes gerados.
2. Para comportamento novo, reproduza com uma massa fictícia e registre o resultado esperado. Um teste rápido de contas é `node --import tsx --test tests/accounts.test.ts`. A lista de testes executados por `npm test` é explícita em [package.json](../package.json); inclua lá novos arquivos de teste.
3. Para alterações no aplicativo, execute o bloco abaixo. Paridade e matriz visual estão em [AGENTS](../AGENTS.md). O check da raiz não substitui estes comandos.

```powershell
npm run check:all  # check:fast + builds do site, contas, preços e captura; sem publicação
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

4. Para repetir só uma etapa, use `npm run build:server` (preços), `npm run build:accounts` (contas) ou `npm run docs:check` (documentação). O build Vite não compila as APIs. Confira os trechos alterados contra a implementação. O [verificador](../scripts/check-docs.mjs) confere links relativos, scripts dos dois pacotes e a primeira coluna das tabelas de rotas e objetos SQL do contrato. Ao adicionar um guia, inclua-o em `documents`. A checagem não avalia âncoras, links externos, semântica dos campos ou a VPS.
5. Para UI, use 390×844 e 1366×860 no direto e no ML. Confira teclado, foco, Escape, rolagem, contraste, lista preservada, cópia manual e ausência de requisições proibidas. Para conta: falha da API → continuar sem entrar; entrada → revisar → salvar uma vez → confirmar → conferir nome, número e endereço no checkout → sair → verificar limpeza. Não envie uma cotação ou mensagem real.

### Como conferir a loja e a cotação

- Abra `/` e `/escolher/` em 390×844 e 1440×900. Em “Todos os países”, use o seletor ou uma bandeira para ir ao título da seleção, sem filtrar as demais. “↑ Países” retorna ao seletor. Confira o salto em Grade, Lista e Códigos e a navegação isolada por `?time=BRA`. Teste também busca, categorias, troca de edição, quantidade e revisão.
- Cole `Copa 2026: 2x BRA1` e `Copa 2022: C4` em linhas separadas. Confira quantidades e edição. Sem cabeçalho, na Copa 2026, escolha a edição de `C4` antes de incluir. Confirme que um kit com avulsas da mesma coleção gera aviso, sem trocar ou apagar itens.
- No direto, avance até o contato. Teste endereço confirmado, edição pendente, omissão, saída da conta e indisponibilidade. Intercepte o envio: avançar não cria cotação; só o botão final deve fazer o POST. Protocolo válido não é pagamento, reserva nem confirmação de estoque. Conferir também erro, cópia e recarregamento sem repetir o POST. Acima de 600 códigos ou 8.000 caracteres na mensagem, use a alternativa manual. O corpo JSON inteiro também precisa caber em 64 KiB (UTF-8); não enviar uma lista truncada. Arquivos não são enviados pela API: combinar o envio na conversa.
- Repita com `?canal=ml` e `?canal=%20ML%20`: a revisão leva à mensagem para cópia, sem links externos, preço, conta, contato ou métricas. Bloqueie Clipboard e armazenamento; conferir a cópia manual e a lista em memória.
- O [serviço de contato](../server/commerce/requests/contact.ts) distingue Copas e produtos. Confira os [testes](../tests/commerce.test.ts).

### Contadores de uso opcionais (somente canal direto)

1. **Desligados por padrão.** Para ativar, configure no serviço 3202 `AC_UX_METRICS_DB` com caminho absoluto de um SQLite exclusivo em diretório gravável já existente, fora dos arquivos públicos. A origem exata em `AC_UX_METRICS_ORIGIN` é `https://arenacards.com.br` por padrão; para um ensaio isolado use `http://localhost:3201`. Sem caminho, a API responde 404.
2. Confira o [Nginx versionado](../infra/nginx/arenacards-escolher.conf) separadamente: limite por IP, corpo de até 128 bytes, sem log de acesso nessa rota. Com serviço e proxy disponíveis, compile o site com `VITE_AC_UX_METRICS=true`. Em Pages deixe ausente ou `false`. Não há dependência da coleta para escolher ou enviar.
3. Teste com origem local e dados fictícios: `POST /api/metricas-ux`, `Content-Type: application/json`, corpo `{"event":"review"}` → 204; campo extra → 400; origem diferente → 403. O cliente não envia cookies ou referenciador e só tenta cada evento uma vez por documento. O banco guarda somente dia UTC, evento e total em `ux_daily`. São contagens agregadas, não usuários únicos nem taxa de conversão por sessão.
4. Para interromper, retire a configuração do banco e reinicie o serviço; recompile o site sem a flag. Para reverter a jornada, restaure os artefatos anteriores de cada componente publicado, inclusive o proxy se alterado. Preserve os bancos e as duas chaves locais v1. Não há migração de contas ou de listas.

### Como conferir a flag de contas

Teste os **builds estáticos**, não o servidor de desenvolvimento: no Vite em modo de desenvolvimento a conta já vem habilitada no site direto. O arquivo `AccountDialog-*.js` pode existir em `dist/assets/` mesmo com a flag desligada. Para saber se a conta está acessível, abra uma sessão limpa, confira o botão **Minha conta** e inspecione a aba Rede.

| `VITE_AC_COUNTS_ENABLED` no build | Canal | Resultado esperado |
|---|---|---|
| `true` | Direto | O botão aparece. O navegador só carrega o diálogo e consulta `GET /api/conta/eu` ao clicar. |
| `false` ou ausente | Direto | Sem botão, sem carregar o diálogo e sem chamadas a `/api/conta/*`. |
| Qualquer valor | `?canal=ml` ou `?canal=%20ML%20` | Sem botão, diálogo ou chamadas de conta e preços, inclusive ao arquivo de preços estáticos. |

Conferido em 15/12/2026 no Chrome com dois builds locais (`true` e `false`), três URLs e duas larguras (390 e 1366 px). Nas 12 combinações, nenhuma consulta de conta antes do clique. As duas aberturas usaram perfil fictício sem sessão. Esse teste valida o carregamento da interface, não a disponibilidade do serviço em produção.

## 5. Escolha a publicação correta

**Publicar código, publicar dados e operar o atendimento são ações independentes.** Execute apenas as que fizerem parte do pedido. A aplicação de alterações em produção deve ter um ponto de retorno específico daquela versão.

| Comando ou artefato | O que muda | O que não muda |
|---|---|---|
| `npm run build` | Gera `dist/`; a conta depende da flag no build | Não publica, não gera serviços |
| `npm run deploy:vps` | [Simula o site](deploy.md); conta habilitada por padrão | Não publica serviços, dados nem infraestrutura |
| `npm run build:accounts` | Gera `dist-accounts/index.mjs`, `cli.mjs`, `schema.sql` | Não envia os arquivos nem reinicia o serviço |
| `npm run accounts:publish` | Escreve a fotografia local conferida no PostgreSQL de produção por SSH | Não publica código nem ativa clientes |
| `npm run accounts:operator:prod` | Abre o atendimento por SSH; as ações digitadas operam a base real | Não inicia o serviço local ou uma publicação |

**API de contas:** mantenha compatibilidade com o frontend já aberto. Antes de mudanças de esquema, valide migração e restauração em cópia isolada. Faça backup do banco, preserve a chave separada e anote a release anterior. Envie os artefatos da API para uma nova pasta em `/opt/arenacards-contas/releases/`, confira hashes e permissões, altere `current` e reinicie somente `arenacards-contas.service`. Se alterar o operador remoto, confira também [seu script](../scripts/accounts-operator.sh) e `/usr/local/sbin/arenacards-contas`. O serviço de preços possui [unidade própria](../infra/systemd/arenacards-escolher-prices.service).

**Mudança coordenada:** primeiro o servidor compatível com clientes novos e antigos, depois a interface, por último a retirada do contrato antigo em outra release. Não executar uma carga de CRM para corrigir um botão. Para o espelho estático, siga o [README](../README.md) e gere um build próprio sem habilitar conta.

**Validação pública sem escrita:** conferir `/` e `/escolher/` com o bundle novo, `/api/precos/health` disponível, `/api/admin/precos/overview` sem sessão retornando 401 e `/api/conta/eu` com o cabeçalho do app retornando perfil nulo e `no-store`. Abrir o diálogo sem preencher nada. Não testar emissão real em produção. Se o problema for só de interface, voltar o site; para a API, voltar `current` à release compatível. **Não restaurar um dump antigo por reflexo:** as contas e os endereços posteriores podem ser perdidos.

## 6. Diagnóstico antes de mudar código ou dados

| Sintoma | Primeira verificação |
|---|---|
| “Minha conta” não aparece | Verifique canal, ambiente e pacote servido. No ML é intencional; fora do desenvolvimento a flag é lida **ao compilar**. Reiniciar a API não altera o HTML ou o JavaScript publicado. |
| O botão aparece, mas o diálogo informa indisponibilidade | Separe a resposta do proxy da resposta do serviço. Confira a origem exata, o cabeçalho `X-Arena-Conta: 1` e o estado da unidade. Use a [verificação sem sessão](plano-acesso-whatsapp-crm.md), sem emitir código. |
| O cliente solicitou acesso e não recebeu mensagem | `202` confirma o pedido, não o envio. O operador deve consultar a fila do ambiente correto e seguir o [roteiro de atendimento](plano-acesso-whatsapp-crm.md). Não reimporte o CRM. |
| Endereço antigo não preenche a entrega | Diferencie candidato, vínculo aprovado, sugestão, endereço salvo e confirmação de uso. Confira a sessão da aba e o passo de confirmação. Não unifique cadastros pelo telefone. |
| O site mudou, mas a API ainda responde no formato anterior | Confira separadamente o pacote estático e a release apontada por `current`. Publicar o site não muda `dist-accounts/`. |

## 7. O que deixar para a próxima pessoa

Registre no documento que descreve o contrato: **o que mudou; de onde vem o dado; qual comportamento continua compatível; como testar; o que foi publicado ou não; como reverter**. Diferencie resultado medido de hipótese. Só inclua contagens reais com data e origem, sem dados pessoais. Ao alterar uma rota, comando, campo ou flag, atualize o exemplo e o teste no mesmo trabalho.
