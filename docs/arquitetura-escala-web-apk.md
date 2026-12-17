# Estudo histórico de escala — ArenaCards Escolher (Web + APK + Contas)

> Arquivo histórico, não operacional. Não execute instruções desta proposta. Para o sistema vigente use [manutenção](manutencao.md), [serviços](servicos.md) e [deploy](deploy.md).

**Data:** 15/12/2026 · **Status:** proposta anterior à implantação de contas, não vigente · **Escopo:** Evolução do `ArenaCardsEscolher` para **2.000+ usuários autenticados** acessando via **Web** e **Aplicativo Android (APK/AAB)**, mantendo 100% da interface visual atual.

---

> **Não usar este estudo como roteiro de implantação.** Preservado para comparar alternativas. Para alterar o sistema, comece pelo [guia de manutenção](manutencao.md), [contrato de contas](../server/accounts/README.md) e [operação na VPS](plano-acesso-whatsapp-crm.md). As expressões “atual”, “recomendada” e “decisão” no texto abaixo referem-se ao momento do estudo.

| Hipótese do estudo | O que foi implantado em 15/12/2026 |
|---|---|
| Contas no SQLite junto aos preços, porta 3202 | Preços continuam em 3202. Contas usam Hono + Zod em 3203 e PostgreSQL dedicado. |
| Google, código de seis dígitos e token para aplicativo | Atendimento manual pelo WhatsApp, código de uso único válido por 15 minutos e cookie de sessão. Nenhum provedor de autenticação. |
| Sincronização por item e aplicativo Android | Lista e progresso locais no navegador. Entrar na conta não sincroniza a lista. |
| Litestream, cópia externa contínua e capacidade para milhares de usuários | A publicação documentou um backup pontual. Hipóteses de capacidade exigem medição; o estudo não é um teste de carga. |

## 1. Resumo Executivo e Premissas Inegociáveis

Este documento registra **o que mudar, o que preservar e o porquê técnico, operacional e comercial de cada decisão** para escalar o seletor ArenaCards sem reescritas desnecessárias e sem colocar em risco a operação principal do Mercado Livre (`sistema externo`).

### Premissas de produto e restrições verificadas
1. **Preservação integral do design e da ergonomia atual:** a interface Light Editorial (*Papel de Álbum & Verde Floresta*, definida em [`GEMINI.md`](../GEMINI.md) e implementada em [`src/escolher/style.css`](../src/escolher/style.css)) já possui 34 componentes `.tsx` (~9.004 linhas) e 12 folhas `.css` (~5.066 linhas) homologados e cobertos por 13 suítes automatizadas.
2. **Acesso multiplataforma (Web + Android):** o mesmo cliente poderá montar, salvar e editar sua lista no navegador (celular ou desktop) e no aplicativo Android, com sincronização consistente da conta, das listas e do histórico de pedidos.
3. **Uso real offline / rede móvel ruim:** colecionadores consultam e marcam figurinhas em bancas, eventos e pontos de troca com 4G instável. O catálogo não pode depender do servidor para responder a cada toque.
4. **Blindagem absoluta do canal Mercado Livre (`?canal=ml`):** conforme [`AGENTS.md`](../AGENTS.md) e [`plano-evolucao-funil.md`](./plano-evolucao-funil.md), quando acessado com `?canal=ml`, o sistema **jamais** pode exibir login, cadastro, preços externos, WhatsApp ou convite para baixar aplicativo, sob pena de moderação por evasão nas 7 contas do Mercado Livre.
5. **Escala alvo inicial:** mais de **2.000 clientes cadastrados** (projetando margem tranquila para **20.000 a 50.000 contas** na mesma infraestrutura VPS atual, sem migrar para arquiteturas distribuídas caras).

---

## 2. Fotografia Verificada do Estado Atual (Baseline)

Antes de qualquer decisão, a inspeção direta do código confirma o que já está pronto e onde estão os limites reais hoje:

| Camada atual | Evidência no repositório | Diagnóstico técnico |
|---|---|---|
| **SPA Estática** | [`package.json`](../package.json) e [`vite.config.ts`](../vite.config.ts) | Vite `8.0.9` (Rolldown), React `19.2.5`, apenas 3 dependências de produção (`react`, `react-dom`, `lucide-react`), chunks separados (`vendor`, `catalog-data`, `flags`) e [`manifest.webmanifest`](../public/manifest.webmanifest) já configurado. |
| **Persistência local e parser** | [`src/escolher/selection.ts`](../src/escolher/selection.ts) e [`src/lib/parser.ts`](../src/lib/parser.ts) | Lista anônima resiliente em `localStorage` (`arenacards:lista-do-cliente:v1`) como mapa `Record<string, number>` (`1..99`), com gramática rica de importação para as Copas 2018, 2022 e 2026. |
| **Chamadas HTTP no cliente** | [`PricesContext.tsx`](../src/escolher/PricesContext.tsx), [`DeliveryDetails.tsx`](../src/escolher/DeliveryDetails.tsx) e [`SendStep.tsx`](../src/escolher/SendStep.tsx) | Usam caminhos relativos fixos (`/api/precos`, `/precos.snapshot.json`, `/api/prazo-entrega`, `/api/solicitar-contato`). Funcionam sob o mesmo domínio no Nginx, mas **quebram dentro de um APK local** (`https://localhost`). |
| **Serviço `3202` (SQLite)** | [`server/index.ts`](../server/index.ts), [`server/auth.ts`](../server/auth.ts), [`server/db/client.ts`](../server/db/client.ts) e [`server/db/schema.sql`](../server/db/schema.sql) | ~2.300 linhas escritas à mão sobre `node:http` e `node:sqlite` (`DatabaseSync`, `WAL`, `busy_timeout = 5000`). Possui sessão por cookie assinado para **uma única senha administrativa**, sem tabela de usuários. |
| **Empacotamento e Deploy VPS** | [`scripts/build-server.mjs`](../scripts/build-server.mjs), [`vps-deploy-escolher.ts`] e [`arenacards-escolher-prices.service`] | O `esbuild` gera `dist-server/index.mjs` standalone (`external: ['node:*']`) no Windows e envia por SCP para a VPS Linux sem `node_modules`, preservando `/var/workspaces/arenacards-escolher/data/prices.sqlite`. *Achado:* `tsx` e `esbuild` são usados nos scripts, mas faltam nas `devDependencies` locais do subprojeto. |
| **Proxy Reverso e Integração** | [`arenacards-escolher.conf`] e [`request/route.ts`] | Nginx serve estáticos com cache imutável em `/assets/`, encaminha preços para `127.0.0.1:3202` e delega frete/pedido ao `sistema externo` (`127.0.0.1:3008`), que já possui idempotência e fila Outbox de WhatsApp. Ainda não há `proxy_cache` nem `limit_req` no Nginx. |
| **Base Mobile existente** | [`capacitor.config.ts`] e [`apks/manifest.json`] | O repositório já tem configuração inicial do Capacitor (`br.com.arenacards.copa2026`) e experiência consolidada com Bearer tokens e filas Outbox offline nos APKs operacionais internos. |

---

## 3. Visão Geral da Arquitetura Recomendada

```mermaid
flowchart LR
    subgraph Clientes["Clientes Finais (Mesma UI React + CSS)"]
        Web["Navegador Web\nhttps://arenacards.com.br"]
        APK["App Android (Capacitor)\nAssets locais + Offline Outbox"]
        ML["Visitante Mercado Livre\n?canal=ml (100% Estático / Sem Login)"]
    end

    subgraph VPS["VPS Linux (Hostinger) — Nginx + systemd"]
        Nginx["Nginx (TLS + Cache 30s + Rate Limit)"]
        Static["Arquivos Estáticos (dist/)"]
        Svc3202["Serviço Público 3202 (Node 22 + Hono)\nPreços + Auth + Contas + Sync de Listas"]
        SQLite[("SQLite WAL\nprices & users")]
        Svc3008["sistema externo 3008 (Next.js)\nFrete + Registro Comercial + WhatsApp Outbox"]
    end

    subgraph Externo["Durabilidade e Provedores"]
        R2[("Cloudflare R2\nBackup Contínuo Litestream")]
        Google["Google OAuth2 (PKCE)"]
    end

    ML -->|"Apenas leitura estática"| Nginx
    Web -->|"Cookie HttpOnly"| Nginx
    APK -->|"Authorization: Bearer"| Nginx

    Nginx --> Static
    Nginx -->|"/api/precos, /api/v1/*"| Svc3202
    Nginx -->|"/api/prazo-entrega, /api/solicitar-contato"| Svc3008

    Svc3202 --> SQLite
    SQLite -.->|"Replicação WAL contínua"| R2
    Svc3202 <-->|"Validação OAuth"| Google
    Svc3202 -.->|"Disparo OTP opcional"| Svc3008
```

---

## 4. Decisões Arquiteturais Detalhadas (O "Porquê" de Cada Escolha)

### Decisão 1 — Manter 100% TypeScript em vez de reescrever o backend em Ruby on Rails 8

- **Decisão:** evoluir o serviço existente em TypeScript/Node.js 22 na porta `3202`, sem introduzir Ruby/Rails no repositório.
- **Por que essa é a decisão certa (mesmo sob a filosofia do Fábio Akita):**
  1. **Princípio acima da ferramenta:** quando Akita recomenda Rails 8 + SQLite em projetos novos, o argumento central é *produtividade de time pequeno usando uma única stack coesa e madura, sem microserviços gratuitos*. No seu caso, 100% da operação em produção (`sistema externo`, daemon WhatsApp Baileys, scripts de Cloudflare R2, emissão fiscal, impressão térmica e 5 APKs) já é **TypeScript**. Introduzir Ruby criaria **duas linguagens, dois gerenciadores de pacotes, dois pipelines de deploy e dois runtimes** na mesma VPS — exatamente a complexidade acidental que o pragmatismo dele combate.
  2. **Compartilhamento direto das regras do catálogo:** o catálogo das 3 Copas e a validação de códigos/variantes (`2026-LM-ouro`, `2018-355x`, limites `1..99`) já estão escritos e testados em TypeScript ([`src/escolher/selection.ts`](../src/escolher/selection.ts)). Um backend em TypeScript importa os mesmos tipos e validadores diretamente no build, eliminando o risco de o servidor aceitar ou rejeitar um código de figurinha diferente do frontend.
- **Alternativa descartada:** *Reescrever o backend `3202` em Rails 8.* Descartada pelo custo operacional de manter duas stacks na mesma VPS e duplicar regras de catálogo em Ruby sem nenhum ganho de capacidade para 2.000–50.000 usuários.

---

### Decisão 2 — Manter Contas Públicas no Serviço `3202` (SQLite) separadas do `sistema externo` (`3008` / PostgreSQL)

- **Decisão:** hospedar `users`, `user_sessions`, `user_list_items` e vínculo de protocolos no serviço `3202` (SQLite local), mantendo o `sistema externo` (`3008` / PostgreSQL) restrito à operação comercial interna e às duas pontes já existentes (frete e registro final do pedido).
- **Por que essa é a decisão certa:**
  1. **Isolamento de segurança (Raio de Explosão / *Blast Radius*):** o banco PostgreSQL do `sistema externo` guarda tokens OAuth ativos de **7 contas do Mercado Livre**, notas fiscais, conciliação Mercado Pago e dados contábeis. Abrir cadastro público, login, recuperação de acesso e sincronização contínua diretamente na mesma aplicação/banco aumenta desnecessariamente a superfície de ataque sobre o ativo mais sensível da empresa.
  2. **Isolamento de performance e cota de conexões:** durante a Copa, um vídeo ou anúncio viral pode jogar milhares de colecionadores simultâneos marcando figurinhas. No SQLite local em disco NVMe da VPS, cada leitura/escrita acontece em memória/arquivo local em microssegundos (`~0,03 ms` a `0,2 ms`), sem consumir conexões do pool PostgreSQL/Neon e sem atrasar a bancada física de separação e impressão de etiquetas.
- **Alternativa descartada:** *Criar tabelas de clientes públicos no Prisma/PostgreSQL do `sistema externo`.* Descartada porque acopla o ciclo de deploy do painel interno do ML ao aplicativo público dos clientes e mistura domínios de risco distintos.

---

### Decisão 3 — Uma Única Interface (`Vite + React 19 + CSS Puro`) empacotada com Capacitor para o Android

- **Decisão:** não criar um segundo app em React Native/Expo nem migrar a UI para renderização de servidor (Hotwire); usar o mesmo bundle `dist/` tanto na Web quanto dentro do aplicativo Android via **Capacitor**.
- **Por que essa é a decisão certa:**
  1. **Garantia matemática de "mesma tela de design":** o visual atual depende de 5.066 linhas de CSS nativo do navegador (variáveis `--ac-*` em cascata, CSS Grid responsivo, `@keyframes` restritos ao compositor `transform`/`opacity`, `startViewTransition` e 58 temas de seleções). Em React Native ou Flutter não existe motor CSS do navegador: seria obrigatório reconstruir toda a interface do zero e manter **duas implementações visuais** para cada mudança futura.
  2. **Velocidade offline superior a WebViews remotas (Hotwire Native / TWA):** se o APK fosse apenas um navegador abrindo `https://arenacards.com.br` remotamente, o cliente ficaria diante de uma tela branca ou lenta num local com sinal ruim. Com Capacitor empacotando `dist/` dentro do binário Android, **HTML, CSS, JS, catálogo das 3 Copas e bandeiras já estão instalados no celular**: o app abre em `< 200 ms` mesmo em modo avião, usando rede apenas para atualizar preços, sincronizar a lista em segundo plano e enviar o pedido.
- **Ajuste estrutural exigido no código atual:**
  - Substituir todos os `fetch('/api/...')` relativos por um módulo central `src/escolher/api-client.ts` que prefixa `import.meta.env.VITE_API_BASE_URL ?? ''` (`''` na Web; `'https://arenacards.com.br'` no build Capacitor).
- **Alternativas descartadas:**
  - *Expo / React Native:* excelente para os seus apps internos de bancada (scanner de câmera intenso, Bluetooth térmico), mas inviável quando o requisito é preservar 100% do design CSS editorial existente sem duplicar código.
  - *Hotwire Native:* exigiria descartar 9.004 linhas de React já testadas e degradaria a marcação offline do catálogo.

---

### Decisão 4 — Adotar Hono + Zod no Servidor `3202` e Preservar `node:sqlite` (Bundle Único sem C++ Nativo)

- **Decisão:** substituir o roteamento artesanal em `node:http` ([`server/index.ts`](../server/index.ts)) pelo microframework **Hono** (`hono` + `@hono/node-server`) com validação **Zod**, mantendo **`node:sqlite`** (`DatabaseSync`) encapsulado em uma camada de repositório limpa.
- **Por que essa é a decisão certa:**
  1. **Preservação do deploy atômico Windows → Linux sem compilação C++:** a auditoria de [`scripts/build-server.mjs`](../scripts/build-server.mjs) e [`vps-deploy-escolher.ts`] revelou um detalhe crucial: você compila o servidor na sua máquina **Windows** com `esbuild` num único arquivo `dist-server/index.mjs` (`external: ['node:*']`) e envia para a VPS **Linux** sem rodar `npm install` remoto.
     - Se você trocasse hoje `node:sqlite` por `better-sqlite3`, o deploy quebraria porque `better-sqlite3` exige um binário C++ nativo (`better_sqlite3.node`) compilado especificamente para Linux x64 + ABI do Node da VPS.
     - Já **Hono**, **Zod** e bibliotecas OAuth Web Crypto puras (como **Arctic**) têm **zero dependências nativas**: o `esbuild` empacota tudo dentro do mesmo `dist-server/index.mjs` (~80–120 KB), mantendo seu deploy atual de poucos segundos intacto!
  2. **Capacidade real do `node:sqlite` em WAL para 2.000+ usuários:**
     - Com `PRAGMA journal_mode = WAL`, `PRAGMA synchronous = NORMAL` e `PRAGMA busy_timeout = 5000`, leituras não bloqueiam escritas.
     - Em um único processo Node 22 com disco SSD/NVMe local, o SQLite executa facilmente **10.000+ leituras simples/segundo** e **1.000+ transações curtas de escrita/segundo**.
     - **Conta realista para 2.000 usuários logados:** mesmo que todos os 2.000 usuários abram o app na mesma hora de pico e marquem 30 figurinhas cada (com *debounce* de 800 ms no envio em lote), isso representa `~2.000–4.000` requisições distribuídas em 3.600 segundos — cerca de **1 requisição/segundo**. Você tem mais de **500x de folga** antes de o SQLite sequer amornar a CPU.
  3. **Por que sair do `node:http` puro:** com contas, login, CORS do APK, rate limit por rota, cookies e sincronização, manter um `if/else` manual de URLs e headers como em [`server/index.ts`](../server/index.ts) vira fonte de falhas sutis de segurança (CORS mal configurado, parsing de cookie, falta de validação de schema). Hono resolve roteamento, CORS, headers seguros e tipagem ponta a ponta com impacto mínimo.

---

### Decisão 5 — Login Sem Senha Obrigatória (Google 1-Toque + OTP 6 Dígitos) e Sessão Dual (Cookie + Bearer Opaco)

- **Decisão:**
  1. **Catálogo 100% aberto sem login** (o visitante escolhe figurinhas primeiro; cria/entra na conta apenas quando quiser salvar na nuvem, sincronizar entre aparelhos ou acompanhar pedidos).
  2. **Métodos de entrada:** **"Continuar com Google"** (OAuth2 + PKCE) como opção primária + **Código curto de 6 dígitos (OTP)** enviado por E-mail ou WhatsApp como alternativa universal.
  3. **Transporte duplo na mesma tabela `user_sessions`:** Cookie `HttpOnly; Secure; SameSite=Lax` na Web e cabeçalho `Authorization: Bearer <token>` no APK (armazenado no cofre seguro do Android).
- **Por que essa é a decisão certa:**
  1. **Conversão máxima no público colecionador:** exigir cadastro com criação de senha antes de marcar figurinhas derruba o topo do funil. Com Google 1-toque e OTP de 6 dígitos, não existe "esqueci minha senha", não há armazenamento de senhas fracas de clientes e, quando o OTP usa WhatsApp, você já confirma o número real para atendimento comercial.
  2. **Por que Cookie sozinho falha no APK Capacitor:** no Android, o Capacitor serve a UI local em `https://localhost`, enquanto a API responde em `https://arenacards.com.br`. Isso caracteriza requisição *cross-site*: `SameSite=Lax` bloqueia cookies em `POST`, e as políticas recentes de bloqueio de cookies de terceiros nas WebViews Chromium quebram sessões baseadas em `SameSite=None`. O header `Authorization: Bearer` funciona com 100% de confiabilidade em qualquer versão do Android.
  3. **Por que Token Opaco no SQLite (com hash SHA-256) é superior a JWT Stateless:**
     - No banco grava-se apenas `token_hash = SHA-256(token)` (se um backup vazar, ninguém consegue sequestrar sessões ativas).
     - Como o SQLite roda dentro da memória do próprio processo `3202`, consultar a sessão por índice leva `~0,03 ms` (tão rápido quanto verificar assinatura criptográfica de um JWT), mas permite **revogação instantânea** ("Sair de todos os aparelhos", bloqueio imediato de conta abusiva e rotação limpa de expiração).

---

### Decisão 6 — Sincronização de Lista Web ↔ APK por Item + Fila Outbox (Nunca Sobrescrever o JSON Inteiro)

- **Decisão:** manter o `localStorage` (`arenacards:lista-do-cliente:v1`) como cache instantâneo de leitura da UI, mas sincronizar com o servidor por **item individual com timestamp e tombstone** (`quantity = 0` para remoção), usando uma fila local de mutações pendentes (`Outbox`).

```mermaid
sequenceDiagram
    participant App as APK (Offline → Online)
    participant PC as Navegador PC (Online)
    participant API as Serviço 3202 (SQLite)

    Note over App: Sem internet na rua:\nCliente marca BRA1 (qty=1, t=10:00)\nSalva no localStorage + Outbox
    PC->>API: POST /api/v1/list/sync\n[{ id: "2026-ARG10", qty: 2, mutationId, clientTs: 10:05 }]
    API-->>PC: Lista consolidada: { ARG10: 2 }
    Note over App: 4G volta às 10:20
    App->>API: POST /api/v1/list/sync (sinceRev)\n[{ id: "2026-BRA1", qty: 1, mutationId, clientTs: 10:00 }]
    Note over API: Merge por sticker_id:\npreserva ARG10: 2 e aplica BRA1: 1
    API-->>App: Delta consolidado: { BRA1: 1, ARG10: 2, rev: 42 }
```

- **Por que essa é a decisão certa:**
  1. **Elimina perda silenciosa de figurinhas (*Lost Update*):** se o aplicativo enviasse o objeto inteiro do `localStorage` (`PUT /lista`), o celular reconectando depois de 20 minutos offline apagaria todas as figurinhas que o cliente acabou de marcar no computador. Ao sincronizar por `(user_id, sticker_id)`, `BRA1` marcado no celular e `ARG10` marcado no PC coexistem sem conflito.
  2. **Por que usar `quantity = 0` (*tombstone*) no banco em vez de `DELETE` físico imediato:** se o cliente remover `FRA7` no PC e o celular perguntar *"o que mudou desde a revisão 40?"*, o servidor precisa responder `FRA7 -> 0` para o celular também desmarcar `FRA7` localmente (um `DELETE` físico sem rastro impediria o outro aparelho de saber que houve remoção).
  3. **Regra segura no 1º login de visitante anônimo:** se o visitante já marcou 25 figurinhas anônimas no `localStorage` e entra numa conta que já possuía 40 figurinhas salvas de outro aparelho, o merge inicial aplica `MAX(qtd_local, qtd_conta)` por cromo e exibe um aviso claro (*"Mesclamos as 25 figurinhas deste aparelho com sua lista salva"*) com opção de desfazer. Zero perda de trabalho do cliente.

---

### Decisão 7 — Durabilidade com Litestream → R2, Cache de Borda no Nginx e Versionamento `/api/v1/*`

- **Decisão:**
  1. Rodar **Litestream** na VPS replicando continuamente o WAL de `/var/workspaces/arenacards-escolher/data/prices.sqlite` para um bucket privado no **Cloudflare R2**.
  2. Adicionar `proxy_cache` de 30s em `/api/precos` e `limit_req` nas rotas públicas mutáveis/custosas em [`arenacards-escolher.conf`].
  3. Versionar todas as rotas novas sob `/api/v1/*` com um endpoint `/api/v1/bootstrap` que informa `minSupportedAppVersion`.
- **Por que essa é a decisão certa:**
  1. **Elimina o único risco real do SQLite em servidor único:** SQLite não perde performance para PostgreSQL nessa escala, mas se o disco da VPS corromper sem replicação externa, você perde contas e listas. O Litestream replica cada transação em segundos para o Cloudflare R2 (que você já utiliza no projeto) a custo residual (centavos por mês).
  2. **Blindagem contra picos e bots no Nginx:** `GET /api/precos` retorna o mesmo JSON público para qualquer visitante. Com `proxy_cache_valid 200 30s` e `proxy_cache_lock on`, 10.000 visitantes abrindo o site ao mesmo tempo geram **1 única leitura** no Node.js a cada 30 segundos. Já `limit_req` protege `/api/prazo-entrega` (evitando abuso de cotação externa no `sistema externo`) e `/api/v1/auth/*` (evitando disparo abusivo de OTPs).
  3. **Ciclo de vida real de aplicativos instalados:** diferente da Web, onde `publicação histórica retirada` atualiza todo mundo na hora, usuários Android ficam semanas com versões antigas do app. Ter `/api/v1/bootstrap` com `minSupportedAppVersion` permite exigir atualização limpa na loja caso uma regra de negócio mude de forma incompatível.

---

### Decisão 8 — Distribuição via Google Play Store (`.aab`) + Exclusão de Conta (LGPD) + Isolamento `?canal=ml`

- **Decisão:**
  1. Distribuir a versão mobile primeiro como **PWA instalável** e, ao empacotar com Capacitor, publicar oficialmente na **Google Play Store** (formato `.aab`), **sem** oferecer download direto de `.apk` fora da loja para consumidores finais.
  2. Implementar desde o lançamento das contas a ação **"Excluir minha conta e todos os meus dados"** dentro do app e na Web.
  3. Desligar completamente a camada de autenticação e qualquer banner do aplicativo quando `isMercadoLivreChannel(window.location.search)` for verdadeiro (`?canal=ml`).
- **Por que essa é a decisão certa:**
  1. **Google Play Protect no Android 14/15+:** nos seus APKs internos ([`apks/manifest.json`]), operadores da equipe sabem liberar instalação de fontes externas. Para **2.000 clientes finais**, o Android moderno exibe alertas vermelhos severos (*"App bloqueado para sua proteção"*) e exige desbloqueio manual em *Configurações Restritas*, o que destrói a confiança na marca e gera suporte desnecessário. A conta da Google Play custa taxa única de USD 25 e elimina essa barreira.
  2. **Conformidade obrigatória Google Play + LGPD:** a Google Play **reprova automaticamente** qualquer aplicativo com criação de conta que não ofereça exclusão de conta tanto dentro do app quanto por URL pública na Web (e também **proíbe** auto-atualizadores de binário APK fora da Play Store). Projetar o `DELETE /api/v1/account` desde o início evita retrabalho na aprovação da loja e atende ao Art. 18 da LGPD.
  3. **Proteção das contas Mercado Livre:** um único banner *"Baixe o app ArenaCards"* ou botão *"Criar conta"* renderizado acidentalmente em `?canal=ml` viola a política anti-evasão do Mercado Livre. Por isso, em `?canal=ml`, o `AuthProvider` nem sequer é montado — regra garantida por teste automatizado bloqueante no deploy.

---

## 5. Modelo de dados proposto para SQLite — não aplicar

O SQL abaixo é histórico. Não o execute no banco de preços ou na base de contas. O esquema em uso está em [server/accounts/schema.sql](../server/accounts/schema.sql).

As novas tabelas convivem no mesmo banco WAL atual (`prices.sqlite`), preservando 100% das tabelas existentes (`app_settings`, `price_rules`, `catalog_items`, `price_change_log`):

```sql
-- 1. Contas de clientes (sem senha obrigatória; suporta Google e/ou OTP)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                      -- UUIDv7 ou ULID
  email TEXT UNIQUE,                        -- normalizado lowercase (quando informado/Google)
  phone_e164 TEXT UNIQUE,                   -- ex.: +5511999999999 (quando login via WhatsApp OTP)
  google_sub TEXT UNIQUE,                   -- ID imutável da conta Google (OAuth2 sub)
  display_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 2. Sessões unificadas (Cookie HttpOnly na Web + Bearer Token no APK)
CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,          -- SHA-256 do token opaco (nunca salvar token puro!)
  platform TEXT NOT NULL CHECK (platform IN ('web', 'android')),
  device_label TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions (user_id);

-- 3. Desafios de código curto (OTP 6 dígitos com limite de tentativas)
CREATE TABLE IF NOT EXISTS auth_otp_challenges (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  destination TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_otp_dest ON auth_otp_challenges (destination, created_at DESC);

-- 4. Itens da lista do cliente sincronizados por cromo (quantity = 0 atua como tombstone)
CREATE TABLE IF NOT EXISTS user_list_items (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sticker_id TEXT NOT NULL,                 -- ex.: '2026-BRA1', '2026-LM-ouro', '2018-355X'
  quantity INTEGER NOT NULL CHECK (quantity >= 0 AND quantity <= 99),
  client_updated_at INTEGER NOT NULL,       -- epoch ms monotônico por cliente
  server_rev INTEGER NOT NULL,              -- contador incremental por mudança para sync delta
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, sticker_id)
);
CREATE INDEX IF NOT EXISTS idx_user_list_rev ON user_list_items (user_id, server_rev);

-- 5. Idempotência das mutações vindas da fila Outbox offline (Web e APK)
CREATE TABLE IF NOT EXISTS sync_applied_mutations (
  mutation_id TEXT PRIMARY KEY,             -- UUID gerado no cliente
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  applied_at TEXT NOT NULL
);

-- 6. Histórico de cotações/pedidos vinculados à conta (espelha protocolo gerado no sistema externo)
CREATE TABLE IF NOT EXISTS user_order_requests (
  protocol TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  items_count INTEGER NOT NULL,
  units_count INTEGER NOT NULL,
  estimated_subtotal_cents INTEGER,
  payload_snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_user_orders_user ON user_order_requests (user_id, created_at DESC);
```

---

## 6. Capacidade Estimada e Quando (Não) Trocar de Infraestrutura

Um erro comum ao planejar crescimento é superdimensionar banco e servidores cedo demais. A tabela abaixo mostra onde estão os limites reais da arquitetura **Nginx + Node 22 + SQLite WAL em 1 VPS**:

| Patamar de escala | Carga típica no pico | Comportamento da stack recomendada | Ação necessária |
|---|---|---|---|
| **2.000 contas** *(meta atual)* | ~1 a 5 req/s na API; estáticos no Nginx | Uso de CPU `< 3%`, RAM do serviço `3202` `< 120 MB`, banco SQLite `< 30 MB`. | **Nenhuma troca.** Apenas Fase 0–3 abaixo. |
| **20.000 contas** | ~15 a 50 req/s na API | Nginx absorve 99% de `/api/precos` no `proxy_cache`; SQLite WAL atende leituras/escritas em `< 1 ms`. | Manter limpeza periódica (`cron`/timer) de `sync_applied_mutations` e OTPs expirados (> 30 dias). |
| **100.000+ contas** ou múltiplos nós de escrita | Centenas de escritas concorrentes sustentadas por segundo | Limite físico de **1 único escritor por vez** no arquivo SQLite em uma única máquina. | Só neste estágio migrar o repositório de dados do `3202` para PostgreSQL dedicado — sem tocar em 1 linha do React ou do Capacitor. |

---

## 7. Roteiro histórico de execução e validação — não é a fila de trabalho atual

Cada fase entrega valor isolado em produção, é 100% reversível e não interrompe o funil atual:

### Fase 0 — Higiene, Cache Nginx, Rate Limit e Backup Contínuo (1 dia)
- **Escopo:**
  - Declarar `tsx` e `esbuild` nas `devDependencies` de [`package.json`](../package.json).
  - Configurar `proxy_cache` (30s) para `GET /api/precos` e `limit_req` para `/api/prazo-entrega` e `/api/solicitar-contato` em [`arenacards-escolher.conf`].
  - Configurar `litestream.yml` + unit `systemd` replicando `data/prices.sqlite` para bucket privado no Cloudflare R2.
- **Oráculo de validação:**
  - `npm ci` isolado dentro de `ArenaCardsEscolher` seguido de `npm run check`, `npm run catalog:check`, `npm run build` e `npm run build:server`.
  - Cabeçalho `X-Cache-Status: HIT` confirmado em chamadas repetidas a `/api/precos` e restauração de teste do arquivo `.sqlite` a partir do R2 validada com `PRAGMA integrity_check;`.

### Fase 1 — Preparação Multiplataforma do Cliente (`api-client` + Contratos `/api/v1`) (1–2 dias)
- **Escopo:**
  - Centralizar os `fetch` de [`PricesContext.tsx`](../src/escolher/PricesContext.tsx), [`DeliveryDetails.tsx`](../src/escolher/DeliveryDetails.tsx) e [`SendStep.tsx`](../src/escolher/SendStep.tsx) em um cliente único com suporte a `VITE_API_BASE_URL`, credenciais por plataforma (Cookie vs. Bearer) e endpoint `/api/v1/bootstrap` (`minSupportedAppVersion`).
  - Adicionar teste automatizado garantindo que `?canal=ml` jamais renderiza elementos de conta/app nem dispara requests autenticados.
- **Oráculo de validação:**
  - Suíte `node:test` simulando origem `https://localhost` (Capacitor) e origem `https://arenacards.com.br` (Web), além de zero chamadas órfãs sem `VITE_API_BASE_URL` no bundle de mobile.

### Fase 2 — Contas, Login Sem Atrito, Sync por Item e LGPD na Web (3–5 dias)
- **Escopo:**
  - Migrar o roteador de [`server/index.ts`](../server/index.ts) para **Hono + Zod** mantendo o bundle `dist-server/index.mjs` e todas as rotas atuais de `/api/precos` e `/api/admin/precos/*` 100% compatíveis.
  - Implementar Google OAuth2 (PKCE via `arctic`) + OTP 6 dígitos, tabela `user_sessions` (Cookie + Bearer), merge automático do `localStorage` no 1º login, sincronização delta com Outbox (`user_list_items`), histórico de protocolos e exclusão completa da conta (`DELETE /api/v1/account`).
- **Oráculo de validação:**
  - Testes automatizados de concorrência em `node:test` (sessão Web + sessão Bearer editando cromos distintos offline → online sem perda de nenhum item; tombstone propagando remoção; revogação instantânea de token; exclusão cascata LGPD).

### Fase 3 — Empacotamento Capacitor Android e Publicação na Google Play Store
- **Escopo:**
  - Configurar build dedicado Capacitor apontando para o `dist/` de `ArenaCardsEscolher` com `VITE_API_BASE_URL=https://arenacards.com.br`, plugin de armazenamento seguro nativo para o Bearer token e Deep Link / Redirect OAuth no Android.
  - Gerar Android App Bundle (`.aab`), publicar faixa de teste interno na Google Play Console, homologar em aparelhos reais (incluindo teste em modo avião → reconexão 4G) e liberar em produção.
- **Oráculo de validação:**
  - Jornada ponta a ponta: marcar 15 figurinhas em modo avião no APK → religar dados móveis → abrir navegador no desktop na mesma conta → conferir os mesmos 15 itens sincronizados e enviar cotação com protocolo gravado no histórico da conta.
