# Contratos de integração

## Candidatos do CRM

O [importador](../scripts/sync-accounts.ts) recebe um arquivo JSON UTF-8 privado de até 64 MiB. Exporte somente campos autorizados. O [schema v1](../server/accounts/operational.ts) rejeita chaves extras, IDs duplicados e contatos sem status CLIENTE. Mantenha IDs estáveis. Exemplo fictício:

```json
{
  "version": 1,
  "customers": [
    {"id":"demo-1","name":"Exemplo","phone":null,"address":null,"city":null,"state":null,"zipCode":null,"orderCount":0}
  ],
  "contacts": [
    {"id":"demo-2","name":"Exemplo Dois","phone":null,"email":null,"status":"CLIENTE"}
  ]
}
```

1. Guarde o arquivo em imports/ (ignorado) ou fora do checkout com acesso restrito. Execute `npm run accounts:sync -- imports/entrada.json`. A simulação valida e conta em memória, sem consultar a base persistente. Não indica duplicatas já existentes no destino.
2. Só com aprovação, pare o servidor local e acrescente `--apply`. O comando usa o PGlite do perfil local, recusa conexão remota e mantém o modelo criptografado de candidatos. Não cria sessão nem aprova vínculos. Não troque a chave nem mova o banco aberto.
3. Repita o mesmo lote para confirmar `unchanged`. Publicar candidatos é [operação separada](plano-acesso-whatsapp-crm.md), não parte do deploy.

## Frete e solicitações

O [serviço](../server/commerce/app.ts) atende em 127.0.0.1:3204. O proxy deve substituir X-Real-IP pelo endereço confiável e não registrar corpo, telefone, mensagem ou tokens. Respostas sem cache. Apenas o site direto chama estas rotas.

- POST /api/prazo-entrega: até 512 bytes JSON, `{"toCep":"03758030","quantity":10}`. A [cotação](../server/commerce/delivery/quote.ts) mantém a retirada, os limites de peso e as estimativas. Sem token SuperFrete ou com falha, confira `fallback`; não trate estimativa como garantia.
- POST /api/solicitar-contato: até 64 KiB; customerName, phone brasileiro com DDD, message (1–8000 caracteres), anoCopa, até 600 items com edição, delivery e nomes de até oito anexos locais. Não envia arquivos. [Validação completa](../server/commerce/requests/contact.ts). Limite de 10 em 10 minutos por IP e telefone. Recibo local 201 com success, id e protocol só após commit. Repetição em 30 min pela idempotencyKey ou em 5 min pelo telefone e mensagem retorna 200 e o mesmo protocolo. Não troque a chave em um retry. Trate 400/413, 429 e 503 sem declarar sucesso.
- GET /health (loopback) verifica leitura do SQLite e informa os modos contact e shipping, não a saúde do painel. Em produção AC_COMMERCE_DB deve apontar para arquivo absoluto privado. Use um único processo, armazenamento persistente, backup SQLite consistente e teste restauração. Nunca copie apenas o arquivo principal de um banco WAL ativo.

## Transição sem dois atendimentos

Defina os dois modos explicitamente em produção; valores ausentes ou desconhecidos impedem a inicialização. Em desenvolvimento o padrão é local. As URLs do navegador não mudam.

| Configuração | local | panel |
|---|---|---|
| AC_CONTACT_MODE | Persistência, recibo e fila SQLite descritos aqui | O painel continua sendo o **único** gravador e operador; não há cópia nem fila local dos pedidos |
| AC_SHIPPING_MODE | SuperFrete com AC_SUPERFRETE_TOKEN próprio ou estimativa identificada | Mantém cotação, opções, estimativas e credenciais no serviço atual |

A [integração transitória](../server/commerce/integrations/panel.ts) usa apenas o loopback :3008, rotas POST /api/direct-sales/request e /api/direct-sales/frete. Não usa cookies nem repassa autorização. O contato validado segue com a mesma chave e o IP definido pelo proxy; o painel mantém a deduplicação, os limites e o aviso à equipe. Não configure relay nesse modo. Só 200 ou 201 com confirmação, id e protocolo são aceitos. Uma resposta incerta vira 503, sem segunda escrita, reenvio automático ou troca silenciosa de destino. Confira o painel antes de repetir. Falha de cotação não substitui o preço por outro cálculo.

Para retirar a dependência, homologue primeiro as cotações com credencial própria. Para contatos, só mude para local quando houver responsável pela fila e plano de reconciliação. Aguarde as solicitações em trânsito e respeite a janela de deduplicação; os dois armazenamentos não compartilham chaves.

## Fila privada

A equipe responsável deve acompanhar a fila independentemente de integrações. Em console restrito, abra o SQLite em modo somente leitura e consulte `SELECT state,count(*) FROM requests GROUP BY state;`. Localize por id; alert é o resumo do operador e payload contém dados pessoais: não exporte nem registre em logs. Sem relay, as solicitações ficam em pending para atendimento local. Defina responsáveis, retenção, controle de acesso e reconciliação antes de habilitar tráfego real.

O [relay](../server/commerce/integrations/relay.ts) é opcional e desativado por padrão. Configure URL HTTPS de um receptor autorizado e token Bearer juntos **somente após revisar todas as pendências**, inclusive antigas. Envia um payload normalizado por vez, com idempotencyKey. Receptor deve deduplicar, persistir e responder 2xx com success true, id e protocol não vazios. O protocolo local não muda. Não presume que o receptor ou o WhatsApp já estão integrados. Confira sent pelo recibo externo; em review ou sending interrompido, reconcilie a chave com o destino antes de qualquer reenvio manual. Nunca reenvie cegamente.
