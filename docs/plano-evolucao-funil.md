# Plano de evolução do funil ArenaCards Escolher

**Data:** 14/12/2026 · **Status na data:** em execução (P0) · **Escopo:** app `arenacards-escolher`

> Este plano registra prioridades, não o estado da última publicação. Antes de retomar um item, confira a implementação e as suítes indicadas no [guia de manutenção](manutencao.md). A [conta pelo WhatsApp](plano-acesso-whatsapp-crm.md) é uma opção do site direto, não um passo obrigatório do funil. Preserve a cópia sem login e o isolamento do canal ML.

**Objetivo:** o colecionador consegue montar uma lista mista, revisar quantidades e variantes e entregá-la inteira pelo canal correto. No Mercado Livre, isso termina com a lista pronta para colar. No canal direto, termina com a cotação registrada ou com uma alternativa manual claramente identificada.

O relatório do Stitch é uma referência de interface e uma lista de cenários de falha, não uma especificação de migração. O app existente já tem [navegação e estado](../src/escolher/main.tsx), [persistência e importação](../src/escolher/selection.ts), [vitrine de avulsas](../src/escolher/CatalogStep.tsx) e [envio por canal](../src/escolher/SendStep.tsx). A evolução parte desses módulos; não parte dos quatro HTMLs.

## 1. P0 — Fechar os contratos do funil com oráculo automatizado

Todos os cenários abaixo viram **proteção automatizada permanente** (`npm run catalog:check` + validação de UI/rede em `localhost`), nunca apenas uma tabela manual. Regressões reais encontradas na auditoria inicial são corrigidas com a menor intervenção cirúrgica e reversível.

| Cenário | Aceite e contratos verificados |
| --- | --- |
| **Lista existente e recarga** | Pré-carregar `arenacards:lista-do-cliente:v1` com IDs válidos de 2026 e 2022 (`2026-LM`, `2026-LM-ouro`, regulares). Abrir não sobrescreve o storage no mount; editar quantidade, recarregar e conferir os mesmos IDs, variantes e quantidades na revisão e no texto. Nenhuma migração de chave ou IDs. |
| **Armazenamento indisponível** | Com leitura ou escrita bloqueada, a lista continua utilizável na sessão e `storageOk` reflete o estado real desde a carga inicial (a UI não afirma que salvou quando leitura ou gravação falhou). Com clipboard bloqueado, aparece `<textarea readOnly>` selecionável sem indicação de sucesso falso. |
| **Importação e revisão (gramática unificada)** | Unificar multiplicadores (`1..99`, prefixados e sufixados) e rejeição de limites inválidos (`0` ou `>= 100`) em `src/lib/parser.ts` e `src/escolher/selection.ts`. `bra1 x2, invalido99` importa `BRA1 ×2` e mantém `invalido99` explícito; `BRA1 x123` e `123x BRA1` vão para não reconhecidos sem virar `1` unidade silenciosamente; entradas válidas de 2018 (`355x`, `355 x2`, `355x x2`) são preservadas e `355 x123` é rejeitado. |
| **Limites da lista** | Ajustar repetidas, remover a última unidade e voltar ao catálogo sem contagem obsoleta. Não confirmar lista realmente vazia; preservar modos de pedido por texto ou anexo quando admitidos pelo canal. |
| **Mercado Livre — `?canal=ml`** | Detecção case-insensitive e tolerante a espaços (`?canal=ml`, `?canal=ML`). Revisão e passo final não expõem links externos, WhatsApp, telefone comercial, Pix, promoções fora do ML ou formulário de contato, nem disparam `/api/prazo-entrega` ou `/api/solicitar-contato`. Exportação mantém agrupamento por Copa, quantidade, nome completo de Legend e cor. |
| **Canal direto — confirmação, payload e retentativa** | Payload JSON estruturado preserva `id`, `code`, `rarity` e cor no `nome` das Legends sem valores fictícios (`precoVenda: 0`, `disponivel: true`). Timeout explícito no cliente (`15s`) com erro visível mantendo rascunho e `idempotencyKey`, guarda pré-envio de `8000` chars, confirmação somente com resposta válida e cópia manual desbloqueada como alternativa sem fingir envio recebido. |
| **Acessibilidade do fluxo principal** | Jornada por teclado com foco visível, retorno de foco ao fechar busca (`SearchDialog`) e importação (`IntakeDialog`), anúncio de seleção/erro em live region e estado marcado sem depender apenas de cor. |

**Saída:** suíte automatizada de contratos P0 rodando em `npm test`/`catalog:check`, evidências reais nos dois canais (`390×844` e `1366×860`) e zero falha aberta que cause perda de item, cor ou quantidade, vazamento de canal ou confirmação falsa.

## 2. P1 — Reduzir o trabalho para montar a lista

**Um experimento por vez, guiado por corpus real.** Antes de propor mudança de UI, montar uma fixture determinística anonimizada com 50–100 listas reais recebidas de clientes (WhatsApp/ML) para medir onde ocorrem falhas de importação, ambiguidades e retrabalho. A primeira intervenção ataca o maior gargalo comprovado sem criar outra busca, outro parser nem outro painel lateral.

Na validação de UI (mobile e desktop), comparar antes e depois nas tarefas de seleção mista e colagem de lista real, registrando ações, erros e divergências entre esperado e exportado, sem degradar teclado nem feedback.

## 3. P2 — Melhorias comerciais só com regra operacional e medição agregada

- **Cotação:** manter o catálogo sem preço ou saldo presumido. Testar texto curto de “como funciona” apenas onde reduzir dúvida comprovada. Não prometer estoque, reserva, retirada ou desconto sem processo confirmado.
- **Contato e entrega no canal direto:** manter o formulário atual até existir evidência operacional. Como fonte sem-PII no front, usar **métricas agregadas já existentes no servidor/Nginx** (status de `/api/solicitar-contato` e `/api/prazo-entrega`) combinadas com amostragem de atendimentos reais para comparar pedidos que exigem pergunta extra vs. falhas/abandono. Não adicionar telemetria com PII no navegador.
- **Preço/Pix:** fora deste plano até existir fonte de preço por ID/variante, regra de arredondamento e política comercial definidas. Não reintroduzir números do mockup.

## Validação e entrega

- Após cada etapa que alterar código, rodar nesta pasta: `npm run check`, `npm run catalog:check` e `npm run build`.
- Para UI, conferir `http://localhost:3201/escolher/` e `?canal=ml` em **390×844** e **1366×860**, interceptando os endpoints `/api/*` para não registrar solicitações reais.
- Entregar mudanças pequenas e reversíveis. Nenhuma etapa depende de deploy; produção só com autorização explícita.

**Primeira entrega:** suíte automatizada P0 + correções cirúrgicas das falhas confirmadas + evidência nos dois canais. O redesenho não é o primeiro commit.
