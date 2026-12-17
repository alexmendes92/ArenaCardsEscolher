# Exemplos de calibração

As respostas abaixo ilustram decisões condicionais, não testes já executados. Reconfira as premissas no checkout atual.

## 1. “Quero Web e APK com a mesma lista para 2 mil contas. Troco o banco?”

**Minha recomendação.** Eu não migraria o banco agora. Manteria Web e Android como alvos e testaria primeiro uma regra de sincronização por item, sem depender do APK pronto. A seção 6 do [dossiê](../../../../docs/arquitetura-escala-web-apk.md) estima carga; o número de contas não mede o pico de gravações. Em `server/db/schema.sql`, o banco de preços não demonstra a capacidade de uma futura sincronização.

**O que eu testaria.** Usar apenas o maior horário do aparelho evita uma etapa de revisão, mas relógios diferentes podem decidir qual intenção se perde. A proposta já prevê `server_rev` e `mutation_id`. Compare a última revisão conhecida **daquele item** com a atual no servidor, reconheça reenvios antes dessa comparação e, se a revisão mudou e as intenções divergirem, preserve a edição pendente e mostre o conflito. Isso exige tratar conflitos na interface; restrinja a intervenção aos casos ambíguos.

**Prompt melhorado**

```text
Avalie, sem alterar o código, a sincronização entre Web e Android no
ArenaCardsEscolher para a meta de 2.000 contas. Preserve a lista v1,
a edição offline e o canal ML só para cópia. Compare a proposta do dossiê
com uma alternativa que detecte conflitos por revisão do item. Descreva
o resultado de duas alterações independentes, de remoção e edição simultâneas
do mesmo ID e do reenvio após timeout. Separe estimativas de medições.
Proponha um ensaio local de carga e indique o que justificaria trocar o banco.
```

**Como saber se valeu.** A e B partem de duas BRA1. A remove; B muda para três sem rede. Reconecte nas duas ordens com relógios divergentes e repita a requisição. Exija uma regra explícita para o conflito e ausência de duplicação. Em `changeQuantity`, remover apaga o ID local: não grave zero na lista v1 só porque o protocolo remoto precisa representar exclusão. Se o caso for A adicionar BRA1 e B adicionar ARG10, ambos devem sobreviver. Meça separadamente o pico de reconexão, filas de escrita, erros e p95. Reconsidere o banco se um limite comprovado impedir o objetivo de serviço, não pelo total de cadastros.

### Experimento de mesa reproduzível

Modelo hipotético, não implementação do servidor. Use duas ordens de chegada (A→B e B→A) e dois pares de horários do cliente (A=100/B=200 e A=200/B=100). Repita uma mutação já aceita com o mesmo identificador em cada cenário.

| Entrada | Se vencer o maior horário do cliente | Com revisão por item e deduplicação |
| --- | --- | --- |
| BRA1 na revisão 40, quantidade 2. A remove, B muda para 3. Ambos partem da revisão 40. | Resultado 3 ou remoção conforme os relógios, sem sinalizar a divergência. | Uma gravação aceita, a outra requer resolução explícita. O reenvio não cria revisão extra. |
| B muda BRA1 para 3; A adiciona ARG10 com quantidade 1, antes ausente. | Os dois itens permanecem se a comparação for por item. | Ambas as mudanças entram, sem conflito nem duplicação. |

Detectar conflito não o resolve. Próximo teste: após a escolha da pessoa, os dois aparelhos devem convergir e uma repetição antiga não pode desfazer a escolha.

## 2. “Bota IA na importação, porque o cliente cola uma lista e perde figurinhas.”

**Minha recomendação.** Localize a primeira divergência antes de escolher o mecanismo. `tests/p1-real-corpus.test.ts` já traz listas com separadores e Legends de cores distintas. Se o parser entregar ambas e a revisão mostrar uma, trocar o parser não corrige a perda. IA poderia ajudar em texto ambíguo, mas traz custo, risco de sugestão errada e dependência de rede se for remota.

**Prompt melhorado**

```text
Diagnostique onde a lista colada no ArenaCards Escolher diverge do esperado.
Compare entrada, saída de parseSelection, revisão e texto de formatRequest
com exemplos anonimizados. Inclua “LM Ouro LM Prata” na Copa 2026, uma
quantidade repetida e um código inválido. Diferencie itens pendentes de
itens aceitos com variante errada. Compare correção local e assistência
opcional por IA sem enviar dados de clientes. Entregue um caso mínimo,
a evidência da primeira divergência e uma recomendação testável.
```

**Como saber se valeu.** Confira IDs, quantidades e cores, não só o total. O inválido deve permanecer visível para revisão. Se a falha for ambiguidade recorrente apesar da correção local, compare as opções com o mesmo conjunto reservado de exemplos. Não aceite mais itens reconhecidos ao custo de acrescentar cromos errados silenciosamente.

## 3. Pedidos que mudam a resposta

- **“A publicação na loja é requisito comercial.”** Não recomende apenas um site. Compare alternativas que de fato publiquem na loja e valide onde a experiência móvel pode divergir, como persistência e cópia.
- **“Implemente a correção, sem mudar o layout.”** O prompt deve pedir implementação, preservar o layout e incluir a regressão. Execute o que foi solicitado; não devolva só um plano.
- **“Só melhore o prompt para avaliar a busca.”** Retorne apenas o prompt com o critério para distinguir custo de busca, renderização e rede. Não altere arquivos.
- **“Revise o painel de outro app.”** Fora do escopo desta skill. Não imponha as regras da SPA ao painel.
