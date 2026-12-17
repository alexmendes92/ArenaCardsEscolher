# Serviço de contas · Contrato para desenvolvimento

O telefone identifica o pedido de acesso. **Não comprova a identidade nem autoriza a leitura de uma compra anterior.** A autorização vem do atendimento, em terminal privado. A API não emite códigos, não envia WhatsApp, não oferece busca de clientes e não autentica o administrador de preços.

[Operação e importação](../../docs/plano-acesso-whatsapp-crm.md) · [Manutenção e publicação](../../docs/manutencao.md) · [Testes do contrato](../../tests/accounts.test.ts)

## 1. Fluxo de uma solicitação

```text
Arquivo consolidado ─┐
CRM JSON v1   ───────┴─→ candidatos privados ──→ conferência do operador
                                                        │
Minha conta → solicitar → fila ───────────────→ emitir no terminal
                                                        │
                         cliente ← código entregue manualmente
                            ↓
                entrar → sessão → eu → endereços confirmados → usar na lista
```

1. [main.tsx](../../src/escolher/main.tsx) decide se a entrada existe. [AccountDialog.tsx](../../src/escolher/AccountDialog.tsx) carrega sob demanda e consulta a sessão ao abrir. Não consultar a conta na montagem do catálogo.
2. [api.ts](api.ts) valida o transporte; [service.ts](service.ts) valida o domínio e faz as transações. A normalização brasileira é de [vault.ts](vault.ts), não a máscara da tela. Repetir uma solicitação não deve revelar existência de cadastro.
3. [index.ts](index.ts) atende o HTTP e o terminal. O operador verifica o vínculo fora da API, registra uma referência sem dados pessoais e indica a origem aprovada. ID vazio não concede histórico. Uma conta existente exige confirmação de continuidade. Não trocar automaticamente o titular de um número reciclado.
4. A emissão tira uma cópia aprovada de telefone, nome e localização de origem. O resgate confere código, telefone, expiração e geração esperada. Só então cria ou atualiza a conta e abre uma sessão. Nova emissão substitui autorizações conflitantes; novo login invalida sessões anteriores da conta.
5. Endereço da compra é sugestão: o cliente revisa e salva. A interface pede confirmação e relê o perfil antes de preencher a entrega. Excluir um endereço salvo não apaga o CRM; uma sugestão de origem pode reaparecer. Sair encerra a sessão, não apaga a conta nem a lista.

## 2. HTTP do navegador

Prefixo `/api/conta`. Todas as chamadas usam `X-Arena-Conta: 1`. Para métodos diferentes de GET, exigir `Origin` exata e `Content-Type: application/json`, inclusive no DELETE sem corpo. Corpo limitado a 8 KiB. Respostas privadas sem cache. Não incluir telefone, código ou token na URL.

| Método e rota | Entrada | Resultado normal |
|---|---|---|
| `GET /eu` | Cookie se existente | 200, `{"profile":null}` ou perfil com `name`, `phone`, `version`, `legacyAddress` e `addresses` |
| `POST /solicitar` | `{phone}` | 202, `{ok:true}` significa pedido aceito, não mensagem enviada |
| `POST /entrar` | `{phone, code}` | 200, cria cookie `ac_customer_v1` com caminho `/api/conta` |
| `POST /sair` | `{}` | 200, invalida o token apresentado e remove o cookie |
| `PUT /enderecos/:id` | UUID na URL, campos do endereço no corpo | 200, cria ou atualiza endereço da própria conta |
| `DELETE /enderecos/:id` | UUID na URL | 200, remoção limitada à própria conta; não confirma se o ID existia |

PUT e DELETE exigem sessão e `X-Arena-Session` igual ao `profile.version` consultado. Essa versão detecta trocas de conta entre abas; **não é um token de login nem uma versão individual do endereço**. Ao receber conflito de sessão, reabrir a conta e conferir o perfil, não reenviar silenciosamente o formulário.

Endereço: `street` (1–180), `number` (1–20), `city` (1–100), `uf` válida, `cep` com oito dígitos, `neighborhood` (até 100) e `complement` (até 120). Enviar strings vazias para bairro ou complemento ausentes. `fromLegacy` é opcional e, quando presente, vale `true`. O servidor limita a 20 endereços por conta e rejeita duplicidade e segunda confirmação da mesma origem.

| Resultado | Interpretação para suporte e testes |
|---|---|
| 400 / 413 | Campos ou JSON inválidos / corpo acima do limite |
| 401 | Código inválido, expirado ou consumido; ou operação sem sessão válida |
| 403 | Cabeçalho, origem ou tipo da requisição incompatível |
| 404 / 409 | Atualização de ID não disponível / versão, limite ou duplicidade em conflito |
| 429 | Limite de solicitações ou tentativas atingido; não insistir em laço |
| 503 ou resposta não JSON | Serviço ou proxy indisponível; manter o uso sem conta |

Os códigos têm 30 caracteres hexadecimais e duram 15 minutos. A sessão dura 30 dias, com cookie HttpOnly, SameSite Strict e Secure em HTTPS. A fila mostra no máximo 30 entradas por consulta. Os limites do processo e os do Nginx são camadas diferentes. A API não é uma fila de envios automáticos.

## 3. O que há no banco

O [SQL](schema.sql) é a referência. [db.ts](db.ts) abre PGlite local ou um pool PostgreSQL. [runtime.ts](runtime.ts) carrega a chave e valida a assinatura do banco. A execução de `schema.sql` na abertura **não** transforma `CREATE TABLE IF NOT EXISTS` em migração de colunas existentes.

| Objeto | Responsabilidade e limite |
|---|---|
| `ac_identity` | Verifica a chave do banco. Se falhar, não substituir a chave nem reinicializar a base. |
| `ac_batch` | Identifica a fotografia importada pelo resumo. Uma fotografia já recebida não restaura versões antigas. |
| `ac_customer` | Candidato por ID de origem, carga protegida, índice de telefone e assinatura da projeção. Pode existir sem telefone e sem conta. |
| `ac_possible_match` | Visão de pares por telefone ou ID de origem. Indício para revisão; não é vínculo aprovado. |
| `ac_request` | Solicitação pendente indexada pelo telefone protegido. Repetição dentro de um dia não renova o horário. A limpeza de pedidos com mais de sete dias é oportunista. |
| `ac_grant` | Autorização de uso único, com validade, dados aprovados, conta e geração esperadas. |
| `ac_account` | Identidade interna; telefone único e origem opcional única. A cópia aprovada é separada do candidato. |
| `ac_session` | Resumo do token, conta e expiração; não armazena o token em claro. |
| `ac_address` | UUID e proprietário; conteúdo protegido pelo contexto da conta e do endereço. |
| `ac_review` | Ações de emissão, resgate e revogação com referência protegida. Não é histórico completo de todas as alterações. |

**Concorrência:** emitir, revogar e resgatar serializam mudanças em `ac_grant` dentro da transação. Isso também protege a primeira entrada, quando não existe uma linha de conta para bloquear. Não mover conferência humana ou chamada de rede para dentro do bloqueio. Salvar endereço bloqueia a conta, verifica os outros endereços e condiciona a atualização ao proprietário. Não retirar o filtro de conta da exclusão.

## 4. Mudanças com risco de incompatibilidade

- **Campo vindo do CRM:** acompanhe o caminho inteiro: [importação JSON v1](../../scripts/sync-accounts.ts) → `row` e `candidate` em [import.ts](import.ts) → [publicador](../../scripts/production-accounts.mjs) → `importSnapshot` → cópia aprovada em `issue` → `profile` → diálogo. Dado importado não deve se tornar público automaticamente. A projeção enviada à VPS preserva indicação de compra, não o histórico completo.
- **Leitura de registros antigos:** preservar as propriedades, a serialização e o contexto autenticado usados pelo cofre. Alterar ordem de campos pode afetar o resumo calculado com `JSON.stringify`. Alterar a normalização do número ou os contextos do HMAC exige estratégia de reindexação e resolução de colisões. Trocar uma variável de ambiente não rotaciona dados já cifrados.
- **Campo de endereço:** alterar o validador estrito, o tipo/formulário, a leitura de dados antigos, a comparação de duplicidade e, se aplicável, [o contrato de entrega](../../src/escolher/delivery.ts). Testar endereço anterior, novo e incompleto. A versão antiga do servidor pode rejeitar campos novos: publicar o leitor compatível primeiro.
- **Mudança SQL:** começar com alteração aditiva compatível. Ensaiar em base vazia e cópia não produtiva de versão anterior. Confirmar repetição, eventuais transformações e restauração. PGlite não substitui a validação da migração em PostgreSQL. Recuar o binário não desfaz uma alteração de dados.
- **Outra forma de login:** é uma decisão nova. Nem OAuth, nem provedor de verificação, sincronização da lista, API para APK ou emissor HTTP fazem parte deste contrato. Preserve a separação entre comprovar o número e liberar histórico.

## 5. Evidência mínima para revisar

Use dados fictícios, nunca códigos reais em logs. Além do caminho feliz, cubra o que a mudança puder afetar: telefone conhecido e desconhecido com a mesma resposta; código antigo, expirado, repetido e concorrente; número trocado; sessão revogada; formulário em aba antiga; conta B tentando modificar endereço de A; reimportação que não altera a entrega aprovada. Verifique também visitante e canal ML. Um teste que examina um arquivo-fonte não demonstra ausência de chamadas de rede.
