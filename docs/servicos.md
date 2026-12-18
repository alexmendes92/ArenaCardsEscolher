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
- **POST `/api/solicitar-contato`**: o limite de 64 KiB vale para o JSON inteiro em UTF-8. Envie `customerName`, `phone` brasileiro com DDD, `message` (1 a 8.000 caracteres), `anoCopa`, até 600 `items` com edição, `delivery` e os nomes de até oito anexos locais. Não envie os arquivos. Limite de 10 solicitações em 10 minutos por IP e telefone. [Validação da entrada](../server/commerce/requests/contact-input.ts) · [Processamento do contato](../server/commerce/requests/contact.ts).
- GET /health (loopback) verifica leitura do SQLite e informa contact e shipping locais, suporte configurado (support), cotação configurada (quotes) e contagens da fila. Não mede disponibilidade da SuperFrete nem do atendimento. Em produção AC_COMMERCE_DB deve apontar para arquivo absoluto privado. Use um único processo, armazenamento persistente, backup SQLite consistente e teste restauração. Nunca copie apenas o arquivo principal de um banco WAL ativo.

### Como interpretar o recibo do contato

| HTTP | Significado | Ação do cliente |
|---|---|---|
| 201 | A transação local terminou. A resposta inclui `success`, `id` e `protocol`. | Exibir o protocolo. A entrega ao operador é verificada na fila. |
| 200 | A mesma `idempotencyKey` em 30 minutos ou o mesmo telefone e mensagem em 5 minutos recuperaram o recibo anterior. | Reutilizar o protocolo, sem criar outro pedido. |
| 400 ou 413 | Dados inválidos ou corpo grande demais. | Corrigir a entrada ou oferecer a cópia manual. Nunca truncar a lista. |
| 429 ou 503 | Limite atingido ou serviço indisponível. | Não mostrar sucesso. Manter a lista e a mesma chave ao repetir a solicitação. |

Se a resposta se perder, a gravação pode ter ocorrido. Repita o mesmo pedido com a mesma chave. Um protocolo não confirma pagamento, reserva, estoque ou leitura pelo atendimento.

## Serviço independente

O ArenaCards é responsável pelo frete, pela validação, pelos limites, pelo protocolo e pela persistência. A cotação vai diretamente à SuperFrete com AC_SUPERFRETE_TOKEN e, opcionalmente, AC_SUPERFRETE_AGENT, definidos apenas no serviço privado. Nunca há consulta de frete ao painel. Sem credencial ou em falha, a resposta traz fallback: true. Não use variáveis VITE_ para segredos.

Escolha **um** AC_SUPPORT_MODE explicitamente em produção:

- panel: somente o [adaptador de atendimento](../server/commerce/integrations/panel.ts) chama POST /api/direct-sales/request em 127.0.0.1:3008. O painel cria o atendimento e avisa a equipe. Não há um segundo disparo. O pedido normalizado segue com a mesma chave, sem cookies nem autorização do cliente. Quando cabe, a mensagem inclui o protocolo local para conciliação; nunca é truncada.
- off: apenas armazenamento local, sem atendimento automático. Padrão de desenvolvimento. Os contatos ficam em local e **não** serão encaminhados ao ativar um destino depois.
- relay: alternativa exclusiva ao painel, exige AC_RELAY_URL HTTPS e AC_RELAY_TOKEN Bearer. O receptor precisa deduplicar pela idempotencyKey e persistir antes de responder. Mudar a URL não redireciona a fila já autorizada.

## Fila privada

O recibo ao cliente confirma **gravação local**, não entrega ao operador. Na mesma transação, o serviço cria apenas o trabalho autorizado (support_jobs). A [fila](../server/commerce/integrations/relay.ts) não varre históricos sem trabalho. O IP confiável é retido no trabalho do painel para o limite por origem e excluído ao concluir ou encaminhar para revisão. Restringir o diretório, os backups e os acessos aos dados pessoais.

- pending: verificar destino, disponibilidade e horário da próxima tentativa (due em ms). Falha antes da conexão e 429 do painel voltam à fila com espera persistida. Não criar outro contato.
- sending: envio em andamento. Ao reiniciar, uma entrega interrompida passa a review.
- sent: recibo válido (painel 200/201, relay 2xx, success true, id e protocol não vazios). external_id e external_protocol correlacionam o atendimento ao protocolo original. Não comprova leitura pelo cliente.
- review: timeout, falta de confirmação, rejeição ou falha ambígua. Conferir no atendimento pelo protocolo, horário e chave antes de decidir manualmente. Não há reenvio automático nem troca de destino.

Monitorar queue em GET /health no loopback. Se review aumentar, sending persistir ou pending acumular, verificar o serviço e reconciliar em ambiente restrito. Para contagem sem conteúdo: SELECT state, count(*) FROM requests GROUP BY state; em conexão somente leitura. Nunca colar conteúdo de contatos, tokens ou arquivos de ambiente em tickets.
