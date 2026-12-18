# Service Blueprint — ArenaCards Escolher

Este documento mapeia o **Service Blueprint ponta a ponta** do `arenacards-escolher`, conectando ações do cliente, estados visíveis da interface (**Frontstage**), regras e filas internas (**Backstage**), serviços de suporte, bancos de dados e modos de falha. Para visão de produto e manutenção cotidiana, consulte [visao-geral-do-sistema.md](visao-geral-do-sistema.md), [servicos.md](servicos.md), [manutencao.md](manutencao.md) e [deploy.md](deploy.md).

## 1. Arquitetura em camadas e Linha de Visibilidade

O núcleo da jornada (exploração das Copas 2026, 2022 e 2018, busca instantânea por `/`, interpretação de listas coladas em [parser.ts](../src/lib/parser.ts) e persistência da seleção em `localStorage`) roda **acima da Linha de Visibilidade**, dentro do navegador e sem dependência de rede depois que os módulos necessários foram carregados. Não há garantia de recarga offline ou de acesso a módulos ainda não baixados.

A **Linha de Visibilidade** de infraestrutura é governada pelo proxy reverso em [arenacards-escolher.conf](../infra/nginx/arenacards-escolher.conf). No modo restrito (`?canal=ml`, decidido por `isMercadoLivreChannel` em [selection.ts](../src/escolher/selection.ts)), a árvore React em [main.tsx](../src/escolher/main.tsx) encerra o fluxo antes da fronteira de rede: preços externos, conta, consulta de prazo, envio direto, links externos, Pix e WhatsApp não são montados e nenhuma chamada `/api/*` é emitida.

```mermaid
flowchart TB
  subgraph Frontstage["Acima da Linha de Visibilidade (Navegador SPA React 19)"]
    U["Acao do Cliente: Escolher, Buscar (/), Colar Lista"]
    LS["Motor Local: catalog.ts + parser.ts + localStorage v1"]
    ML["Modo ?canal=ml: Revisar -> ?fase=copiar (Zero /api/*)"]
    DIR["Site Direto: Escolher -> Revisar -> Entrega -> Enviar"]
    U --> LS
    LS --> ML
    LS --> DIR
  end

  NGINX["Linha de Visibilidade: Nginx + Cloudflare (Limites, Headers e Cache)"]
  DIR --> NGINX

  subgraph Backstage["Abaixo da Linha de Visibilidade (Servicos Isolados na VPS)"]
    P3202["Node 127.0.0.1:3202 (server/index.ts): Precos, Admin CSV e Metricas UX"]
    C3203["Hono 127.0.0.1:3203 (server/accounts/api.ts): Contas Assistidas e Cofre"]
    M3204["Hono 127.0.0.1:3204 (server/commerce/app.ts): Prazo e Fila de Contatos"]
    NGINX --> P3202
    NGINX --> C3203
    NGINX --> M3204
  end

  subgraph Suporte["Bancos, Operacao Humana e APIs Externas"]
    DBP["SQLite WAL: prices.sqlite + metricas.sqlite separados"]
    PG["PostgreSQL / PGlite + vault.ts + CLI Operador (accounts:operator:prod)"]
    DBC["SQLite WAL: commerce.sqlite (requests + support_jobs)"]
    SF["API SuperFrete (Origem CEP 03758030) + ViaCEP no cliente"]
    PNL["Painel ml-sticker (127.0.0.1:3008) ou Relay HTTPS -> WhatsApp Humano"]
    P3202 --> DBP
    C3203 --> PG
    M3204 --> DBC
    M3204 --> SF
    DBC --> PNL
  end
```

## 2. Matriz do Service Blueprint — Jornada pública (4 etapas)

Na loja, observação, imagem/PDF e áudio ficam na seção **Complementos** da revisão. `?etapa=revisar&fase=detalhes` continua abrindo essa seção com uma lista existente. A ação principal segue diretamente para a entrega. O canal ML conserva apenas Escolher → Revisar → Copiar, sem arquivos ou serviços comerciais.

No canal direto, [Stepper.tsx](../src/escolher/Stepper.tsx), [store-route.ts](../src/escolher/store-route.ts) e [journey.ts](../src/escolher/journey.ts) coordenam quatro posições combinando `step` (`1..3`) e subpainéis `?fase=` (`detalhes`, `entrega` ou `copiar`). Na montagem inicial em [main.tsx](../src/escolher/main.tsx), produtos legados da coleção `albums` presentes no armazenamento local são arquivados separadamente para não entrar silenciosamente em novas cotações de avulsas.

| Camada do Blueprint | 1. Escolher (`/` e `/escolher/`) | 2. Revisar (`?etapa=revisar`) | 3. Entrega (`?etapa=enviar&fase=entrega`) | 4. Enviar (`?etapa=enviar`) |
| :--- | :--- | :--- | :--- | :--- |
| **Ações do cliente** | Alterna edição (`2026`, `2022`, `2018`), navega por `Seleções`, `Especiais`, `Legends` ou `Coca-Cola`, pesquisa via `/` ou cola lista (`?acao=colar`). | Revisa itens agrupados por Copa e categoria, ajusta quantidades (`1` a `99`), remove itens ou limpa lista com confirmação/desfazer.<br>Complementos opcionais: Escreve observação (até 2.000 caracteres), anexa imagens/PDFs ou grava áudio local de até 120 s. | Consulta CEP (`Calcular prazo`), escolhe opção de envio/retirada, preenche endereço opcional (ou da conta) ou segue sem endereço. | Informa `Nome *` e `WhatsApp com DDD *`; aciona `Solicitar cotação`, `Compartilhar no WhatsApp` ou `Copiar mensagem`. |
| **Frontstage (UI Light Paper e evidências)** | Cards com foto WebP, bandeira, preço unitário, seletor `- 1 +`, barra viva `Lista (códigos · unidades)` e diálogo multimodal de entrada. | Exibe subtotal estimado + itens sob consulta e o aviso contratual: cotação não gera cobrança, reserva de estoque nem pagamento automático.<br>Complementos opcionais: [RequestMaterials.tsx](../src/escolher/RequestMaterials.tsx) e [AudioRecorder.tsx](../src/escolher/AudioRecorder.tsx) exibem miniaturas, player `<audio>` de revisão e alertas de rejeição. | [DeliveryDetails.tsx](../src/escolher/DeliveryDetails.tsx) preenche rua/cidade/UF, lista prazos estimados e retirada presencial a combinar em São Paulo/SP, sem prazo de postagem nem endereço no pedido, ou libera avanço imediato sem bloqueio. | [OrderConfirmation.tsx](../src/escolher/OrderConfirmation.tsx) exibe `Protocolo #...`, alerta de envio manual dos anexos locais com botão de download e resumo copiável. |
| **Backstage no navegador (SPA)** | [PricesContext.tsx](../src/escolher/PricesContext.tsx) carrega `/precos.snapshot.json` primeiro e revalida `/api/precos` (timeout 3,5 s); [selection.ts](../src/escolher/selection.ts) grava `arenacards:lista-do-cliente:v1`. | [pricing.ts](../src/escolher/pricing.ts) calcula valores inteiros em centavos e separa itens `quote_only`; em `?canal=ml`, `destination()` redireciona para `?fase=copiar`.<br>Complementos opcionais: [request-extras.ts](../src/escolher/request-extras.ts) valida até 8 arquivos (15 MB por arquivo, 40 MB total) mantendo objetos `File` apenas em memória RAM. | [delivery.ts](../src/escolher/delivery.ts) ignora respostas com `fallback: true` em `readDeliveryOptions()` para não exibir estimativa local como prazo garantido. | [SendStep.tsx](../src/escolher/SendStep.tsx) assina o rascunho (`buildIdempotencyKey` → `req_...`), checa teto de 64 KiB / 600 itens e só confirma com id e protocolo. O aviso de saída para anexos fica em [main.tsx](../src/escolher/main.tsx) durante toda a jornada; depende do navegador e não garante recuperação. |
| **Backstage na VPS e APIs de suporte** | Nginx serve assets estáticos e roteia `GET /api/precos` e `POST /api/metricas-ux` (128 B, sem cookies nem logs) ao serviço [server/index.ts](../server/index.ts) (`:3202`). | Sem chamadas obrigatórias; se o cliente abrir `Conta`, [AccountDialog.tsx](../src/escolher/AccountDialog.tsx) é carregado sob demanda (`lazy`) e consulta `GET /api/conta/eu` (`:3203`).<br>Complementos opcionais: Sem upload de anexos; captura de voz usa `MediaRecorder` local (`opus`/`mp4`/`ogg`) e encerra as trilhas de microfone ao parar. | Cliente consulta `viacep.com.br` (timeout conjunto de 8 s) e `POST /api/prazo-entrega` (`:3204`), que consulta a SuperFrete ([quote.ts](../server/commerce/delivery/quote.ts), timeout 5 s). | `POST /api/solicitar-contato` grava via [contact.ts](../server/commerce/requests/contact.ts), com schema em [store.ts](../server/commerce/requests/store.ts) (`:3204`), responde `201`/`200` e enfileira `support_jobs` para o painel `:3008` ou relay HTTPS. |
| **Falha prevista e fallback** | Falha ou timeout em `/api/precos` preserva o snapshot local; códigos desconhecidos na colagem ficam destacados para correção ou envio em observação. | `localStorage` bloqueado ativa `StorageBadge` mantendo a lista funcional na sessão; itens sem preço nunca viram R$ 0,00.<br>Complementos opcionais: Permissão de microfone negada ou arquivo inválido mostra `role="alert"` local sem afetar a seleção de figurinhas. | Falha no ViaCEP ou na SuperFrete exibe mensagem não bloqueante permitindo combinar frete diretamente no atendimento. | Erro `400/413/429/503` ou timeout (15 s) foca alerta sem limpar a lista e mantém compartilhamento WhatsApp e cópia manual (`<textarea readonly>`). |

## 3. Bastidores transacionais: Fila Outbox (`:3204`) e Contas Assistidas (`:3203`)

### 3.1. Persistência local e fila privada de atendimento (`arenacards-commerce`)

O recibo devolvido por [contact.ts](../server/commerce/requests/contact.ts) comprova **gravação local durável** (`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL`), nunca reserva automática de estoque nem entrega confirmada ao operador. Na transação de [contact.ts](../server/commerce/requests/contact.ts), com tabelas e gatilhos de [store.ts](../server/commerce/requests/store.ts), o serviço verifica rate-limit (`10` requisições a cada `10 min` por IP resolvido pelo proxy e por telefone normalizado), deduplica tentativas repetidas (`30 min` pela `idempotencyKey` ou `5 min` pelo hash SHA-256 de `telefone:mensagem`) e cria o trabalho em `support_jobs` quando `AC_SUPPORT_MODE` é `panel` ou `relay`.

```mermaid
stateDiagram-v2
  [*] --> pending: Commit 201 (requests + support_jobs)
  [*] --> local: AC_SUPPORT_MODE=off (sem fila externa)
  pending --> sending: poll() a cada 1s (relay.ts)
  sending --> pending: Falha antes de conectar ou 429 do painel (respeita Retry-After)
  sending --> sent: Painel 200/201 com recibo ou relay 2xx
  sending --> review: Timeout pos-conexao, status invalido ou reinicio do processo
  sent --> [*]: Trigger finish_support remove job e client_ip
  review --> [*]: Trigger finish_support remove job e aguarda conciliacao manual
```

- **Prevenção contra duplicidade no atendimento**: apenas erros anteriores à abertura da conexão TCP (`ECONNREFUSED`, `ENETUNREACH`, `EHOSTUNREACH`) ou resposta explícita `429` do painel ([panel.ts](../server/commerce/integrations/panel.ts)) voltam para `pending` com *backoff* exponencial. Qualquer timeout após envio de bytes ou reinício do daemon (`recoverInterrupted`) move o pedido para `review`, exigindo conferência humana pelo protocolo antes de qualquer reenvio.
- **Privacidade de anexos**: o navegador nunca faz upload dos binários em `POST /api/solicitar-contato`; o payload carrega somente `hasLocalAttachments` e marcadores sanitizados (`Anexo local, numerado`), mantendo fotos, PDFs e áudios sob controle exclusivo do cliente até o envio na conversa.

### 3.2. Ciclo de conta assistida e cofre de candidatos CRM (`arenacards-contas`)

Conforme especificado em [server/accounts/README.md](../server/accounts/README.md) e [plano-acesso-whatsapp-crm.md](plano-acesso-whatsapp-crm.md), candidatos importados do CRM por [sync-accounts.ts](../scripts/sync-accounts.ts) (`npm run accounts:sync`) ficam cifrados por [vault.ts](../server/accounts/vault.ts) na tabela `ac_customer` ([server/accounts/schema.sql](../server/accounts/schema.sql)) e **não representam contas liberadas**:

1. **Solicitação sem enumeração**: `POST /api/conta/solicitar` grava em `ac_request` e responde `202 Accepted` sem revelar se o telefone consta no CRM e sem disparar mensagem automática.
2. **Outorga humana no terminal**: o operador executa `npm run accounts:operator:prod`, cruza a fila com indícios da view `ac_possible_match`, valida a titularidade fora da API, registra evidência sem dados pessoais em `ac_review` e gera um código de **30 caracteres hexadecimais** válido por **15 minutos** (`ac_grant`).
3. **Sessão e isolamento**: `POST /api/conta/entrar` consome o código único, valida a geração esperada (`expected_generation`), invalida sessões anteriores da mesma conta e emite o cookie `ac_customer_v1` (`HttpOnly`, `SameSite=Strict`, `Secure` em HTTPS, validade de **30 dias**, escopo `/api/conta`). Escritas em endereços (`PUT` e `DELETE /api/conta/enderecos/:id`, limite de 20 por conta) exigem `X-Arena-Session` idêntico ao `profile.version` atual para impedir condição de corrida entre abas.

## 4. Contratos HTTP, limites de fronteira e ambientes

| Rota pública | Serviço dono | Teto de corpo | Timeout | Proteções de rede e estado |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/precos` | Node `:3202` ([server/index.ts](../server/index.ts)) | — | `3,5 s` (cliente) | `ETag` (`304 Not Modified`), `Cache-Control: public, no-cache, must-revalidate`; suprimido em `?canal=ml` e `.pages.dev`. |
| `GET /api/precos/health` | Node `:3202` ([server/index.ts](../server/index.ts)) | — | `3 s` conn / `5 s` read | Valida seed completo, itens ativos e regras no SQLite; `no-store`. |
| `POST /api/metricas-ux` | Node `:3202` ([metrics.ts](../src/escolher/metrics.ts)) | `128 B` | Assíncrono (`keepalive`) | Nginx `2 r/s` (burst 12), `access_log off`, descarta headers/cookies; até 1 envio por evento por carregamento do app. |
| `/api/admin/precos/*` | Node `:3202` ([server/index.ts](../server/index.ts)) | `4 MiB` (`5m` Nginx) | Padrão HTTP | Cookie admin dedicado, `LoginRateLimiter`, prévia `dryRun` em CSV, trilha em `price_change_log` ([server/db/schema.sql](../server/db/schema.sql)) e atualização opcional do snapshot. |
| `/api/conta/*` | Hono `:3203` ([server/accounts/api.ts](../server/accounts/api.ts)) | `8 KiB` | `12 s` UI / `15 s` Nginx | Nginx `8 r/s` (burst 25), `access_log off`, `X-Arena-Conta: 1`, `Origin` exata e `Content-Type: application/json`. |
| `POST /api/prazo-entrega` | Hono `:3204` ([server/commerce/app.ts](../server/commerce/app.ts)) | `512 B` | `8 s` UI / `6,5 s` Pages / `5 s` SuperFrete | Ponte opcional em [prazo-entrega.ts](../functions/api/prazo-entrega.ts); nunca aciona o painel `:3008`. |
| `POST /api/solicitar-contato` | Hono `:3204` ([server/commerce/app.ts](../server/commerce/app.ts)) | `64 KiB` | `15 s` UI / `10 s` Pages / `12 s` Painel | Ponte opcional em [solicitar-contato.ts](../functions/api/solicitar-contato.ts); `10 req / 10 min` por IP resolvido pelo proxy e telefone; idempotência de `30 min`. |

### Diferenças operacionais por canal e hospedagem

| Superfície de entrada | Catálogo, busca e lista | Preços públicos | Prazo e contato (`:3204`) | Minha conta (`:3203`) |
| :--- | :--- | :--- | :--- | :--- |
| **VPS principal (canal direto)** | Local (`localStorage`) | Snapshot da origem, sem cache + revalidação em `GET /api/precos` | Proxy local Nginx para `127.0.0.1:3204` | Disponível quando `VITE_AC_COUNTS_ENABLED=true` |
| **Espelho Cloudflare Pages (`.pages.dev`)** | Local (`localStorage`) | Somente `/precos.snapshot.json` ([export-snapshot.ts](../server/db/export-snapshot.ts)) | Pages Functions encaminham via HTTPS à VPS | Desativada no espelho |
| **Canal Mercado Livre (`?canal=ml`)** | Local (`localStorage`) | Desativados (`DISABLED_PRICES`, sem API; assets locais permitidos) | Desmontados; jornada termina em `?fase=copiar` | Desativada incondicionalmente |

## 5. Governança operacional e verificação contínua

- **Validação de contratos e documentação**: sempre rodar `npm run docs:check` e `npm run check:fast` antes de publicar alterações de rota, esquema SQL ou fluxo; para validação completa dos bundles de servidor, usar `npm run check:all`.
- **Coerência de snapshot estático**: ao alterar preços fora de um fluxo que já sincronize o arquivo estático ou antes de atualizar o espelho Pages, exportar o snapshot atualizado com `npm run prices:snapshot`.
- **Saúde dos serviços e fila privada**: inspecionar periodicamente `npm run deploy:health` e o endpoint `/health` em loopback do serviço `:3204`. Qualquer incremento em `queue.review` indica entrega interrompida ou resposta ambígua do destino, exigindo conciliação manual pelo protocolo antes de novo contato com o cliente.

### Ensaio de navegador local

Com as dependências da raiz e de `tools/qa` instaladas e Chromium, Edge ou Chrome disponível, executar `npm run qa:blueprint` na raiz. O [ensaio](../tools/qa/blueprint.mjs) usa perfis descartáveis, servidor em loopback e dados simulados. Verifica retirada e recuperação de protocolo em quatro larguras; em 390×844 e 1440×900 cobre também ML offline, cópia manual, Pages, conta, falha de frete, armazenamento bloqueado, anexos e republicação administrativa. Capturas ficam no diretório temporário indicado na saída. Não valida integrações reais, DNS ou cache em produção.

Para testar o pacote que o usuário receberá, execute `npm run build` e `npm run qa:visual`. A revisão segue caminhos diferentes: no direto, “Ir para entrega” → “Continuar sem endereço” → “Copiar mensagem”; no ML, “Conferir mensagem” → “Copiar lista”. Em ambos, o ensaio desativa a área de transferência e confere o texto para cópia manual.

## 6. Operação, responsabilidades e evidências

Este é o contrato do código versionado, não uma auditoria do ambiente ativo. Ver [publicação e reversão](deploy.md). O canal ML também reconhece caixa e espaços, como `?canal=%20ML%20`. Não habilitar nele telemetria, conta, preços, envio ou atalhos de contato.

| Sinal | Responsável | Ação e critério de saída |
| --- | --- | --- |
| Sem protocolo, timeout, 5xx ou recibo incompleto | Cliente / atendimento | Manter lista e tentar novamente sem mudanças durante a janela de deduplicação. Antes de criar outro atendimento, conferir chave, horário e protocolo em canal privado. |
| Fila crescendo ou serviço indisponível | Operação | Verificar saúde local, destino configurado e conectividade. Não apagar a fila, repetir um lote nem alternar o destino para contornar a falha. Confirmar drenagem de pendentes. |
| `review` ou reinício durante envio | Atendimento + operação | Localizar o protocolo no destino, comparar com o registro local. Se recebido, não reenviar. Se ausente, autorizar um contato manual único, registrar evidência e responsável sem PII. Se inconclusivo, escalar. |
| Solicitação registrada, inclusive modo sem encaminhamento | Atendimento | Conferir estoque, preço, retirada ou frete, combinar pagamento na conversa. Oferecer substituição ou lista parcial somente com aceite. Registrar resultado e próximo contato. Prazo de resposta e cadência de retorno dependem da equipe; não prometer SLA. |
| Acesso pendente | Operador de contas | Conferir titularidade antes de emitir código; permitir cotação como visitante sem aguardar. Conta não sincroniza a lista; armazenamento bloqueado não impede cotar. |
| Snapshot pendente | Administrador | Conferir permissões e espaço; republicar apenas o arquivo. Verificar versão no health, sem repetir a mutação. Pages exige nova publicação independente. |

### Medição sem identificação

A [lista de eventos](../src/escolher/events.ts) é fechada. Métricas são opcionais, desligadas por padrão; exigem configuração de cliente e servidor. Acompanhar contagens agregadas de entrada, itens, revisão, envio, contato válido, consulta de prazo, retirada, tentativa, falha, protocolo e alternativas manuais. Não enviar campos livres, telefone, CEP, nome de arquivo, código ou protocolo. O fator `protocol / submit_attempt` é indicativo, não é conversão em venda nem rastreamento de pessoas: recargas, bloqueios e repetição podem enviesá-lo. Conferir separadamente pendências e revisão no health privado. Estabelecer linha de base antes de metas ou alertas quantitativos.
