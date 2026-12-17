# ArenaCards | Minha conta pelo WhatsApp

[Guia para alterações e publicação](manutencao.md) · [Contrato HTTP, banco e migrações](../server/accounts/README.md) · [Visão geral](../README.md)

**15/12/2026 · Publicado em [arenacards.com.br](https://arenacards.com.br/) · Acesso assistido, sem provedor de autenticação**

O site direto usa o número de WhatsApp como identificador. Digitar o telefone não revela se existe cadastro. O atendimento verifica a solicitação e entrega manualmente um código de uso único, válido por 15 minutos. Para acessar dados anteriores, é preciso confirmar o vínculo por outra via. Nenhum número ou endereço importado libera acesso por si só.

**Estado:** 9.019 registros de origem carregados e conferidos no PostgreSQL exclusivo da VPS. Sem ativação em massa, alteração do CRM de origem ou disparo de mensagens. A lista funciona sem entrar; o canal `?canal=ml` não mostra conta nem chama a API de contas.

## 1. O que os três arquivos demonstram

Fotografia gerada em **14/12/2026**. Esta seção descreve só os arquivos. A conferência separada do painel está na seção 2. Não houve consulta ao WhatsApp nem envio de mensagens.

| Arquivo em Projetos/CRM | Linhas de clientes | Papel na incorporação | SHA-256, prefixo |
|---|---:|---|---|
| `base_clientes_consolidada.json` | 4.155 | Uma fonte de entrada, lendo só os campos necessários | `677bc1c476bf` |
| `base_clientes_consolidada.csv` | 4.155 | Controle: mesmos IDs e valores dos 34 campos comuns | `a9e2540a304a` |
| `base_clientes_whatsapp_validos.csv` | 2.456 | Controle: subconjunto exato com `whatsapp_valido=SIM` e `opt_out=NAO` | `75fecbef1d2b` |

Não concatenar os arquivos. Há 4.155 IDs distintos e 2.456 telefones não vazios distintos por dígitos. Isso não prova unicidade de pessoas, titularidade, consentimento nem alcance real. Só dois registros têm e-mail. Para separar contatos de prováveis compradores, usei **total_pedidos > 0**, não o status do CRM.

| Triagem mutuamente exclusiva | Cadastros | Com pedido declarado | Com endereço | Encaminhamento |
|---|---:|---:|---:|---|
| Celular com formato e DDD compatíveis | 1.994 | 1.794 | 1.792 | Candidato a verificação, somente por iniciativa do usuário |
| Fixo com formato compatível | 449 | 449 | 449 | Aceitar tentativa se a pessoa usa WhatsApp no número; senão, informar o atual |
| Formato ou DDD para revisão | 13 | 13 | 13 | Não corrigir por suposição; pedir o número atual |
| Sem telefone | 1.699 | 1.698 | 1.697 | Verificar o novo número e tratar o vínculo histórico à parte |
| **Total** | **4.155** | **3.954** | **3.951** | **Zero contas verificadas por importação** |

**Como reproduzir a triagem.** Ler CSV UTF-8 com BOM e delimitador `;`, mantendo CEP e telefone como texto. Comparar cada linha por ID contra o JSON. A função real [validPhone](../src/escolher/delivery.ts#L50) aceitou 2.445 telefones: 1.996 celulares e 449 fixos. Dos 2.007 classificados como celular no arquivo, 11 falharam (9 sem o início móvel esperado após DDD, 2 sem o prefixo 55 esperado). Dois outros passaram no site, mas não na conferência de DDD com os [metadados brasileiros do libphonenumber](https://github.com/google/libphonenumber/blob/master/resources/PhoneNumberMetadata.xml#L4637-L4669). O teste adicional aplicou as faixas de DDD, não consultou operadoras. **Formato não é confirmação.**

**O número que importa para o negócio:** 1.794 de 3.954 compradores declarados (45,37%) têm celular compatível na base. Outros 449 são fixos e 1.711 precisam informar ou corrigir o número. Entre os 201 sem compra declarada, 198 vieram de grupo de WhatsApp: não tratá-los como compradores nem fazer disparos. O JSON detalha 2.482 pedidos, mas os totais informados somam 4.676; em 1.721 cadastros o detalhe está incompleto. Não usá-lo como histórico completo nem como única prova de titularidade.

**Endereços:** 3.951 registros contêm endereço textual, cidade, UF e CEP com 8 dígitos; 204 não têm endereço. Há 490 CEPs com zero inicial e 653 endereços sem bairro. Como triagem, 127 textos não têm dígitos e 167 contêm marcadores como “não informado”, “ignorado”, “desconhecido” ou “N/A”; seis estão nos dois grupos: **288 para revisão prioritária**, não necessariamente inválidos. Em 13 pares de cadastros distintos, CEP e texto do endereço coincidem. Nunca unir pessoas por endereço. Guardar o texto original restrito; não inventar número ou complemento separando por vírgula.

## 2. Resultado da incorporação

| Origem | Registros | Com telefone | Formato compatível | Endereço textual | Apenas dados parciais de localização |
|---|---:|---:|---:|---:|---:|
| Arquivo consolidado | 4.155 | 2.456 | 2.443 | 3.951 | 0 |
| CRM operacional · Customer | 4.794 | 393 | 379 | 1.179 | 350 |
| CRM manual · Contact com status CLIENTE | 70 | 23 | 23 | 0 | 0 |
| **Total por origem** | **9.019** | **2.872** | **2.845** | **5.130** | **350** |

**Não são 9.019 pessoas distintas.** Há 2.813 números normalizados distintos em formato compatível, 27 registros com telefone a revisar e 6.147 sem telefone. Nem formato nem indicação de WhatsApp no CRM comprovam disponibilidade. A tabela manual também tinha 1.918 leads avulsos: não foram tratados como clientes. As origens não são somadas para inferir compras, nem fundidas por endereço, nome, documento ou número.

A conferência por ID e telefone sinalizou 35 pares por número e um par por ID de origem. Essas regras podem se sobrepor e não identificam todos os homônimos ou duplicados. Não copiamos CPF, mensagens, notas internas, fotos ou pedidos completos. O importador mantém o contato, a indicação de compra, o canal, a origem declarada, o opt-out quando fornecido e a localização original. A lista de revisão não concede acesso.

## 3. Atendimento em produção

O site e a API ficam ativos sem o computador local. A entrega de código continua dependendo do atendimento. Para atender pedidos abra o PowerShell na pasta do app com a identidade SSH já configurada e execute **`npm run accounts:operator:prod`**. Isso abre um terminal privado no servidor. Não é preciso iniciar o Vite ou o servidor local. Use o roteiro de atendimento abaixo, sem executar as instruções de testes locais. `sair` nesse terminal desconecta o operador, sem parar o site.

Para conferir a fila, digite `pendentes`. Para emitir um código, digite `emitir` **só após** a comprovação do vínculo. Não coloque dados dos clientes ou códigos nas linhas de comando nem os cole em chamados públicos. A entrega é manual por WhatsApp, sem intermediário de autenticação.

### Testes locais no Windows

Use cadastros fictícios e uma base de desenvolvimento isolada. O comando `npm run accounts:server` não é um simulador: ele usa o banco configurado no [runtime](../server/accounts/runtime.ts). Na raiz do projeto, abra dois terminais.

1. No primeiro, execute `npm run accounts:server`. A API escuta apenas em `127.0.0.1:3203` e o mesmo terminal recebe os comandos do atendimento.
2. No segundo, use `npm run dev` se o Vite ainda não estiver ativo. Abra [o site local](http://localhost:3201/escolher/) pelo nome `localhost`. O Vite encaminha `/api/conta/` para esse serviço. Não envie uma cotação para testar a conta. Se a API estiver parada, a lista continua funcionando.
3. Em **Minha conta**, peça um código para o número fictício. Confira a fila no primeiro terminal. Não envie mensagens.

### Roteiro de atendimento no terminal escolhido

1. O cliente abre **Minha conta** e solicita o código com seu WhatsApp atual. A solicitação entra na fila, sem envio automático. O mesmo número pode ser informado mesmo se a compra não tinha telefone. Não é necessário ativar uma conta para concluir uma lista.
2. No terminal privado, use `pendentes` para ver até 30 solicitações e `buscar` para consultar candidatos pelo número. `conferir` lista pares para revisão. `dispensar` remove só a solicitação. Não grave o terminal: ele pode mostrar dados pessoais e o código temporário.
3. Confira a identidade e a compra em uma fonte independente, por exemplo na conta autenticada onde o pedido foi feito. Não revele endereço ou nome como pista. Para mudança de telefone, localize o ID da compra na origem mesmo quando a busca pelo novo número não encontra nada. Use o ID do arquivo, `operacional:<id>` para Customer ou `operacional:contato:<id>` para Contact. Se o vínculo for duvidoso, não entregue dados da conta anterior.
4. Use `emitir`, informe o número, uma referência interna sem dados pessoais e o ID conferido. Deixe o ID vazio **apenas** para uma conta sem histórico. Para conta existente, confirme a continuidade independentemente do telefone; uma colisão não é resolvida por fusão. Entregue o código só pelo WhatsApp confirmado e em resposta ao pedido do cliente. Não há envio pelo sistema.
5. O cliente cola o código, revisa o endereço anterior ou cria outro. Só **Usar na minha lista → Confirmar entrega** preenche a entrega. O endereço original não é separado automaticamente em rua e número. **Sair** encerra a sessão; `revogar` no terminal invalida sessões e códigos do número. `sair` encerra o terminal do operador. No processo combinado de desenvolvimento (`accounts:server`), também encerra o servidor local. Em `accounts:operator:prod`, o site continua ativo.

Sem um WhatsApp acessível ou sem atendimento disponível, não há login autônomo. Em caso de número reciclado ou contestação, interrompa a recuperação, registre a referência e preserve o acesso de visitante. Consentimento para o atendimento não é autorização para marketing.

## 4. Dados e reexecução

**Confira o destino antes de gravar.** Sem `AC_COUNTS_DATABASE_URL` em desenvolvimento, a importação e a conferência usam PGlite local. Se a variável estiver configurada, `accounts:import`, `accounts:check` usam a conexão PostgreSQL indicada. Não imprima o valor. A simulação roda em memória e não substitui a revisão da carga.

Use `sair` antes de abrir outro processo do banco local. Em PowerShell, na pasta do app:

```powershell
$arquivo = 'imports/base_clientes_consolidada.json'
npm run accounts:simulate -- "$arquivo"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run accounts:import -- "$arquivo"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run accounts:check
```

A carga rejeita IDs repetidos no mesmo lote, grava em transação e não reaplica um lote já recebido. Novas fotografias atualizam candidatos alterados por ID, sem apagar registros ausentes nem substituir automaticamente dados de contas aprovadas. A verificação decifra e confere cada registro sem listar nomes ou telefones. Não importar os CSVs novamente.

Para atualizar os candidatos, siga o [contrato JSON v1 e a simulação](servicos.md). O arquivo substitui o acesso direto à origem.

Após atualizar e conferir o banco local, `npm run accounts:publish` envia os candidatos por entrada padrão do SSH com verificação do host. O [publicador](../scripts/production-accounts.mjs) não transfere a chave DPAPI, sessões, contas, códigos ou endereços editados pelos clientes. Os dados são cifrados de novo no servidor. A carga é idempotente por fotografia e não remove registros ausentes. Este comando modifica o banco de produção; não faz parte de um teste local.

O armazenamento local fica em `%USERPROFILE%\.arenacards\contas-v1`, fora do Vite. O PostgreSQL embarcado (PGlite) permite um processo por vez. A chave local no Windows fica protegida por DPAPI no contexto do usuário. Guarde cópias privadas do banco e da chave protegida; o arquivo DPAPI sozinho não permite mover os dados para outro computador. Não publique a pasta nem reconfigure chaves em um banco existente. Para nova instalação, use a importação de origem em vez de copiar o banco local.

## 5. Arquitetura e operação da VPS

- **Interface:** Vite + React, [diálogo sob demanda](../src/escolher/AccountDialog.tsx). Nada de dados do CRM no pacote estático ou na lista do navegador. Conta opcional, separada de estoque e preços.
- **Serviço:** Node + Hono + Zod. [API](../server/accounts/api.ts): `GET eu`, `POST solicitar`, `POST entrar`, `POST sair`, `PUT/DELETE enderecos/:id` sob `/api/conta/`. Não existe rota HTTP para emitir códigos ou procurar clientes. Origem exata para mutações, sessão HttpOnly/SameSite Strict, Secure em HTTPS, validade de 30 dias, nova entrada invalida a sessão anterior. O formulário de endereço rejeita troca de sessão em outra aba.
- **[Modelo PostgreSQL](../server/accounts/schema.sql):** `ac_batch` e `ac_customer` guardam origem e candidatos; `ac_possible_match` sinaliza colisões; `ac_request` é a fila; `ac_grant` autoriza uma ativação; `ac_review` registra ações e referência; `ac_account` guarda vínculo e cópia aprovada; `ac_session` vincula a sessão; `ac_address` guarda endereços confirmados, separados dos dados importados. `ac_identity` impede usar uma chave diferente no mesmo banco.
- **Proteção:** campos pessoais cifrados com AES-256-GCM e contexto por registro; índices de telefone e resumos de códigos e sessões por HMAC. Códigos, sessões e pedidos expirados são removidos oportunamente. A fila descarta pedidos com mais de sete dias na próxima leitura ou solicitação. O serviço limita a fila a 60 pedidos por minuto por processo e o resgate a seis tentativas por número por minuto.

**Produção ativa em 15/12/2026.** O Nginx encaminha `/api/conta/` somente para `127.0.0.1:3203`, sem cache ou log de acesso nessa rota. O serviço `arenacards-contas.service` inicia com o sistema e roda como usuário sem acesso administrativo. A unidade usa o bundle Node compilado em `/opt/arenacards-contas/current`. O PostgreSQL 16 é exclusivo do serviço: contêiner `arenacards-contas-db` sem rede, volume `arenacards-contas-pg` e socket Unix privado. A configuração root-only no servidor contém `NODE_ENV`, `AC_COUNTS_ORIGIN`, `AC_COUNTS_DATABASE_URL` e `AC_COUNTS_MASTER_KEY`. Não copiar para o Vite, trocar a chave em uso ou apontar para a base do painel.

- `npm run deploy:vps` simula só o site, com conta habilitada por padrão. Para desabilitar, configure VITE_AC_COUNTS_ENABLED=false no processo de publicação. APIs e dados são [operações separadas](deploy.md).
- `npm run build:accounts` gera `dist-accounts/index.mjs`, `cli.mjs` e `schema.sql`. Atualizações dessa API são separadas do site. Publicar uma nova pasta de release, conferir os hashes, trocar `current`, reiniciar apenas a unidade de contas e validar a rota. O terminal usa `sudo /usr/local/sbin/arenacards-contas` no host autorizado.
- Verificações: `systemctl is-active arenacards-contas`, `sudo /usr/local/sbin/arenacards-contas check` e `GET /api/conta/eu` com `X-Arena-Conta: 1` sem cookie (HTTP 200, perfil nulo e `private, no-store`). Sem cabeçalho, a resposta esperada é 403. Não emitir códigos reais em testes.
- Backup privado da publicação: `/var/backups/arenacards-contas/20261215T205021Z/`. Contém o site e serviço de preços anteriores, a configuração anterior do Nginx e o dump de contas pós-carga com soma de verificação. É uma cópia pontual na mesma VPS, não um backup externo automático. A chave deve ser preservada separadamente.
- Reversão da primeira publicação: restaurar `dist` e `dist-server` do arquivo `site.tar.gz` em uma pasta de preparação; conferir antes da troca e preservar `data`. Restaurar o Nginx anterior, validar com `nginx -t` e recarregar. Desativar a unidade de contas se for necessário retirar a API. Não desfazer o banco junto com a interface: preservar contas e endereços criados após a abertura.

Validação do pacote: `npm run check`, `npm run catalog:check` e `npm run build`. Os [testes de conta](../tests/accounts.test.ts) usam dados fictícios e banco isolado.
