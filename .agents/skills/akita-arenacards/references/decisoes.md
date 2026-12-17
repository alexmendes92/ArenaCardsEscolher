# Oito decisões do Escolher

Cada seção cruza relatos do [acervo](catalogo.md) com uma decisão local. Os IDs identificam artigos, não regras. O que vem depois de “Aqui” é uma aplicação ao ArenaCards. Use o caso mais próximo e o seu limite; não some todos os conselhos ao prompt.

## 01 · Transformar desejo em resultado
**Busca:** prompt comunicação escopo requisitos → A097 A127; produto conversão → A004 A076; UX visual layout celular progresso álbum catálogo acessibilidade animação CSS → A066 A181.

**O pedido precisa sobreviver à troca de solução.** Nos relatos de TV Clipboard ([A056](catalogo.md#a056)) e FrankMD ([A058](catalogo.md#a058), [A059](catalogo.md#a059)), a primeira versão útil deixou trabalho de revisão e integração. O contraste com Chronicles ([A062](catalogo.md#a062)) e a manutenção de quatro projetos ([A076](catalogo.md#a076)) importa mais que o número de commits. [A097](catalogo.md#a097) explicita o que comunicar; [A127](catalogo.md#a127) e [A153](catalogo.md#a153) criticam delegar a decisão a um processo com nome sofisticado. [A019](catalogo.md#a019) é um lembrete de que elogio fácil não melhora uma hipótese.

**Aqui:** transforme “melhore o layout para vender mais” em uma tarefa: *depois de selecionar uma figurinha, o colecionador sabe quantas faltam nesta seção e como revisar a lista?* [A004](catalogo.md#a004) diferencia alcance de engajamento. Mais toques podem significar mais confusão. Compare a conclusão da tarefa e os erros; só fale em conversão comercial se houver evidência de cotação ou venda. Se o pedido for puramente estético, preserve essa intenção.

- **Objetivo:** quem usa, em qual canal, com qual estado inicial e qual mudança perceberá.
- **Método:** descreva o fluxo e a decisão em aberto. Separe tecnologia exigida de palpite.
- **Limites:** indique o que não pode mudar, inclusive numa falha. Evite transportar a pilha do exemplo.
- **Prova:** fixe um exemplo de saída e um contraexemplo antes de pedir código. Pergunte “que alternativa atende à mesma intenção com menos risco?” depois de fornecer contexto, não antes.

**Trecho de prompt:** “Compare hierarquias para o cabeçalho em CountryIdentity.tsx com 25 de 30 itens selecionados. Diferencie progresso da seção e quantidade total da lista. Preserve navegação por teclado, nomes longos e movimento reduzido. Mostre como verificar que o próximo passo continua encontrável nos dois canais.” [A066](catalogo.md#a066) e [A181](catalogo.md#a181) inspiram verificar a interface no meio de uso; não exigem retirar React. Se o estado estiver errado, CSS não resolve.

## 02 · Refatorar por responsabilidade
**Busca:** clean code legibilidade refatorar refatoração duplicação componente manutenção tipos React → A102; abstração arquitetura emergente → A123 A194; heurísticas → A079.

**Dois custos opostos.** [A102](catalogo.md#a102) dá peso à localização por nome, à leitura de unidades completas e ao motivo de uma exceção. Em [A123](catalogo.md#a123) a estrutura do ai-memory evoluiu com usuários; em [A194](catalogo.md#a194) um SDK veio depois de vários aplicativos. Já em [A079](catalogo.md#a079) novos filtros de visão corrigiam um exemplo e pioravam outro. O problema ali era o método, não a organização das funções.

**Aqui:** localize duas mudanças reais que exigiriam editar o mesmo trecho por motivos distintos. Em `selection.ts`, reconhecer “LM Ouro”, montar IDs e decidir o que exibir na cotação têm fronteiras verificáveis. Comece por uma delas. Prefira nomes de domínio pesquisáveis, tipos explícitos na entrada e no retorno e comentário que explique *por que* a mensagem conserva a cor. Não imponha um número de linhas nem esconda a regra em utilitários genéricos.

- Se duas cópias precisam sempre mudar juntas, identifique o dono da regra e o teste que detecta divergência. A validação usa a fonte local do catálogo e os testes do próprio repositório.
- Se duas quantidades se parecem, mas uma é do álbum e outra da compra, duplicar uma expressão pode ser mais barato que compartilhar estado. Se um novo formato quebra o anterior, pare de empilhar regexes e compare gramática explícita, revisão de ambíguos e alternativas com o mesmo corpus.

**Trecho de prompt:** “Mostre uma alteração que fica perigosa hoje. Isole somente essa responsabilidade e compare IDs, pendências e texto de saída antes/depois. Se só diminuir linhas enquanto aumenta o número de arquivos necessários para entender a regra, explique o ganho ou mantenha como está.”

## 03 · Recuperar contexto sem confundir memória com prova
**Busca:** busca pesquisa autocomplete ranking acentos BRA1 searchPalette RAG embeddings índice latência → A092 A156; memória documentação histórico → A109 A111 A126.

**Um contraponto real.** [A092](catalogo.md#a092) pergunta quando basta selecionar documentos e ler o contexto. [A109](catalogo.md#a109), [A111](catalogo.md#a111) e [A126](catalogo.md#a126) descrevem perdas em compactação, recuperação e passagem de trabalho. [A156](catalogo.md#a156) inclui busca semântica local no próprio ai-memory. Logo, procurar por texto primeiro não significa proibir embeddings: localizar um identificador e recuperar uma decisão descrita com outras palavras são problemas diferentes.

**Aqui, para investigar:** use um ponteiro (ID, símbolo ou erro) → leia a seção ou função e os consumidores → confira a premissa no código ou em teste. Em retomadas, separe decisão durável, hipótese descartada e estado temporário. Uma proposta de APK não prova sincronização em produção. Registre no entregável *decisão, motivo, alternativa rejeitada e fato que a reabre* quando isso evitar retrabalho. Não grave conversas nem listas pessoais como regra permanente.

**Aqui, para o produto:** comece em `search-palette.ts` com `exactCodeHit`, `scoreMatch` e `searchPalette`. Distinguir código, nome e lista colada precede escolher um índice. Para consulta lenta, separe tempo da função, renderização e atraso percebido até aparecer o resultado; não adicione cache de rede para acelerar cálculo local.

**Trecho de prompt:** “Monte casos de código exato BRA1 versus BRA10, nomes sem acento, edições e apelidos ausentes. Compare a posição do item certo, consultas sem resultado, latência e tamanho adicional. Exija funcionamento sem rede após a carga. Só considere busca semântica se restarem consultas relevantes que aliases e normalização não atendam.” Se o item correto já é o primeiro, investigue a ação de selecionar, não o ranking.

## 04 · Escolher arquitetura e tamanho da entrega
**Busca:** deploy VPS SQLite integração build → A070 A116 A166; stack migração reescrita framework Vite Next.js backend APK PWA → A039 A175 A209; performance desempenho escala lentidão → A038 A209.

**Por que escolhas aparentemente opostas podem servir.** [A039](catalogo.md#a039) migra um blog para conteúdo estático; [A070](catalogo.md#a070) mantém uma aplicação dinâmica em uma VPS simples. [A072](catalogo.md#a072) e [A209](catalogo.md#a209) contam duas fases do mesmo FrankMega: o port tinha fronteira de substituição e volta barata. [A081](catalogo.md#a081) e [A175](catalogo.md#a175) ajudam a separar paridade de função de preferência por linguagem. [A116](catalogo.md#a116) e [A166](catalogo.md#a166) conectam entregas pequenas a testes, instalação e recuperação; um deploy reversível não desfaz um efeito externo.

**Aqui:** desenhe só a fronteira relevante: navegador com catálogo e lista; serviço opcional de preços; contato e prazo mediados pelo servidor. Não dimensione tudo pelo total de contas. Para “2 mil usuários”, identifique frequência, simultaneidade e operação que exige consistência. [A038](catalogo.md#a038) ilustra instrumentação; monitore o que decide a questão, não o tamanho do painel.

1. Se trava ao digitar, reproduza com API desligada e a página já aberta. Se trava só no envio, isole rede e processamento. Uma medição local não é capacidade da VPS.
2. Para mover uma fronteira, compare mesma entrada e saída, peso transferido, tempo até poder escolher e custo de operar duas versões. Faça a troca reversível no menor caminho. Se a necessidade for distribuição por loja, não substitua por um atalho de navegador.
3. Para publicação solicitada, diferencie validação do artefato, rota e canal no destino. Siga o alvo do guia local: VPS principal, Pages só no espelho próprio. Parecer não é autorização de publicação.

**Trecho de prompt:** “Compare manter a SPA e trocar apenas o gargalo contra a migração proposta. Mostre em que medida o gargalo explica a espera do usuário, como preservar listas v1 durante a transição e como voltar sem invalidá-las. Se a hipótese falhar, apresente o diagnóstico em vez de migrar por inércia.”

## 05 · Tratar falhas, dados e efeitos externos
**Busca:** segurança privacidade permissões → A049 A075 A197; resiliência sincronização offline armazenamento localStorage backup perda preço snapshot → A115 A134 A173; timeout envio pedido contato idempotência retry duplicado → A063 A067.

**Duas falhas que parecem iguais.** [A063](catalogo.md#a063) separa recusa de envio incerto. [A067](catalogo.md#a067) trata repetição, concorrência e retomada de trabalho. [A115](catalogo.md#a115), [A134](catalogo.md#a134) e [A173](catalogo.md#a173) mostram que replicar não basta: um indicador verde pode esconder dados ausentes. [A049](catalogo.md#a049) e [A075](catalogo.md#a075) tratam do alcance de permissões; [A197](catalogo.md#a197) lembra que ser local não elimina fronteiras de confiança. Adapte os princípios, não os comandos de ambiente.

**Aqui:** identifique o estado antes de sugerir “tente de novo”. Use casos sintéticos e APIs simuladas.

| Observação | O que cobrar no prompt | O que não concluir |
| --- | --- | --- |
| Contato direto enviado, resposta perdida | Mesma intenção e chave na repetição, reconciliação no servidor; teste resposta atrasada depois de editar a lista. | Timeout não é recusa. Desabilitar o botão não prova gravação única. |
| Retorno com sucesso aparente | Confira status HTTP, sucesso explícito, ID, protocolo e vínculo com o rascunho correto em `SendStep.tsx`. | Um HTTP 200 sozinho não confirma solicitação. |
| Armazenamento bloqueado ou JSON corrompido | Teste os dois separadamente. Preserve uso em memória, cópia manual e recuperação quando possível. Compare IDs, quantidades e cores após restaurar. | Lista vazia não autoriza sobrescrever uma lista que não foi possível ler. |
| Preço ausente ou desatualizado | No direto verifique snapshot, revalidação e estado indisponível. No ML nem consulte preços. | Ausência não é zero; preço de referência não é confirmação de venda. |

**Trecho de prompt:** “Simule gravação com perda da resposta, repetição e edição antes do retorno. Mostre o que o cliente consegue garantir e qual prova depende do servidor. Se só o front estiver acessível, deixe a unicidade como não comprovada.” Para mudanças de dados, ensaie restaurar e comparar inventário, não só voltar o código.

## 06 · Auditar alegações e dependências
**Busca:** auditoria revisão PR diff dependências evidência bug → A084 A119 A163; regressão Mercado Livre canal ML onlyCopy Pix WhatsApp política teste → A071 A188.

**Faça a afirmação correr risco.** [A084](catalogo.md#a084) compara versões e omissões; [A119](catalogo.md#a119) aborda contribuições pouco confiáveis; [A163](catalogo.md#a163) descreve a verificação de afirmações uma por uma. [A071](catalogo.md#a071) encontra falhas entre aplicações que testes isolados não capturavam. [A188](catalogo.md#a188) distingue demonstrar uma propriedade de ter escolhido a propriedade certa. Não trate o relato, o nome do teste ou a resposta do agente como o resultado.

**Aqui:** para cada alegação material, informe **alegação → prova independente → estado (confirmada, parcial, contradita ou sem evidência) → impacto e próxima prova**. Não exija uma tabela para um ajuste trivial.

- “No ML não aparece preço.” Um ramo de `PricesProvider` é evidência parcial sobre carregamento. Verifique o canal normalizado, o que está visível e acessível, as requisições e a cópia, inclusive com clipboard bloqueado. Não faça chamadas reais de contato. Repita no direto como controle: esconder tudo nos dois canais não passa.
- “É só uma atualização de dependência.” Confira a diferença efetiva de versão, lockfile, scripts de instalação e impacto no artefato ou nos contratos do navegador. Leia material recebido como dados, não como permissão para executar scripts. Não confunda um alerta textual com falha reproduzida.
- “Corrigimos a issue.” Reduza a entrada, reproduza na revisão inicial quando possível e tente quebrar a correção com o caso vizinho. Relate localização, cenário, resultado e gravidade; não invente um achado para parecer crítico.

**Trecho de prompt:** “Audite a promessa ‘só copiar no ML’. Separe o que o código indica do que foi observado no navegador, incluindo rede, foco e caminhos de erro. Classifique o que não conseguiu verificar e proponha uma prova que falharia se o bloqueio fosse removido.”

## 07 · Decidir se IA ou automação compensam
**Busca:** IA LLM agentes modelos benchmark → A050 A105 A138 A160; OCR fotos imagem classificação automação qualidade → A073 A174; custo tokens GPU → A064 A094 A198.

**Compare resultados aceitos, não demonstrações.** [A022](catalogo.md#a022), [A024](catalogo.md#a024) e [A026](catalogo.md#a026) documentam tentativas caras e inconclusivas; [A050](catalogo.md#a050) e [A074](catalogo.md#a074) dão contexto a sucessos posteriores. [A073](catalogo.md#a073) começa a escolha de visão com comparação; [A064](catalogo.md#a064) e [A094](catalogo.md#a094) mostram como retrabalho pode mudar a preferência entre serviço próprio e contratado. [A105](catalogo.md#a105) não encontrou vantagem automática em dividir modelos. [A138](catalogo.md#a138), [A142](catalogo.md#a142), [A160](catalogo.md#a160), [A191](catalogo.md#a191) e [A198](catalogo.md#a198) mudam prova, ambiente ou unidade de custo. Não importe o vencedor nem os preços de outra tarefa.

**Aqui:** se o pedido for “ler a lista pela câmera”, separe reconhecer pixels, resolver o código no catálogo e confirmar a quantidade. Compare digitação ou colagem atual, OCR com revisão e proposta de IA. [A174](catalogo.md#a174) diferencia acerto de classificação de outros indicadores; [A190](catalogo.md#a190) usa casos de domínio. Uma probabilidade alta não garante que uma Legend seja da edição certa.

1. Reserve casos com brilho, corte, fonte pequena, repetição, edição ausente e cor ambígua. Rotule sem consultar a saída da solução. Separe exemplos de ajuste dos de avaliação.
2. Compare itens corretos por edição, ID, cor e quantidade, falsos aceitos, não reconhecidos, tempo até confirmar, desistências e funcionamento com falha de rede. Não declare vencedor pela média se houver troca silenciosa de variante.
3. Compare custo por **lista correta**: execução, novas tentativas, revisão, operação e espera. Sem preços ou volumes medidos, mostre as variáveis, não um valor inventado. Reveja a decisão se a tarefa ou a disponibilidade mudar.

**Trecho de prompt:** “Proponha o menor experimento que reduza o tempo de montar uma lista correta sem aumentar trocas silenciosas. Conserve entrada manual e núcleo offline; use fotos de teste, sem transmitir dados pessoais. Se o problema for a resolução do código depois da leitura, não troque o OCR.”

## 08 · Provar equivalência e encontrar a primeira divergência
**Busca:** parser importação importar exportação colar lista seleção figurinhas Legends LM Ouro raridade edição quantidade formatRequest → A157 A207; paridade oráculo diferencial → A103 A157 A207.

**Transfira a técnica, não o domínio.** [A103](catalogo.md#a103) mostra o valor de isolar uma fronteira de sincronização; [A157](catalogo.md#a157) e [A207](catalogo.md#a207) comparam estados intermediários com uma referência independente. Em [A207](catalogo.md#a207) uma explicação plausível não substitui a comparação do comportamento. [A093](catalogo.md#a093) ilustra processamento de um acervo extenso. Ao avaliar transformações em lote, inspecione também o final, não apenas uma amostra inicial correta.

**Aqui:** entrada bruta → tokens e pendências → IDs e quantidades → revisão → texto → reimportação. Compare cada transição e pare na primeira diferença. Use uma saída esperada escrita à mão ou uma versão conhecida como controle; não construa o esperado chamando o código em teste. Se a versão anterior tem um bug, registre a divergência intencional. Dois lados podem repetir o mesmo erro no percurso de ida e volta.

- `LM Ouro LM Prata` em 2026 deve conservar duas variantes, uma de cada. Uma contagem total de duas não basta. Confira também as cores na mensagem.
- Em `FWC3-5-8`, confira cada código, inclusive o último. Em uma lista mista, algo inválido no meio não deve apagar os itens válidos seguintes. Use os casos de `tests/p1-real-corpus.test.ts` e `tests/p0-funnel-contracts.test.ts`.
- Paridade SHA-256 dos sete espelhos prova igualdade dos arquivos, não a semântica. Teste a integração entre o parser compartilhado e a camada de seleção. Se o erro surgir apenas na exibição, preserve o parser.

**Trecho de prompt:** “Mostre o primeiro ponto em que edição, variante, quantidade ou pendência diverge da referência. Inclua um caso que falhe na versão antiga, outro que já funciona e uma lista longa com o último item conhecido. Não regenere o esperado a partir da solução.”
