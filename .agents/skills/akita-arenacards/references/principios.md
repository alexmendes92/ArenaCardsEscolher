# Do material público à prática no Escolher

Síntese de ideias públicas de Fábio Akita. As perguntas, os exemplos e as decisões sobre ArenaCards são adaptações para este app, não falas ou opiniões dele sobre o produto. Use a pergunta relativa à decisão; não é preciso recitar autores na resposta.

| Referência primária | Pergunta de engenharia | Aplicação local |
| --- | --- | --- |
| [Modelagem de Software é Difícil? — Akitando #144](https://akitaonrails.com/2023/08/11/akitando-144-modelagem-de-software-e-dificil-ver-vs-enxergar/) | Quais casos reais quebram o modelo que parece óbvio? | “Tenho duas”, “quero comprar duas” e “pedi cotação de duas” são fatos diferentes. Não unifique álbum, lista e protocolo só porque todos têm quantidades. |
| [Como fazer o Ingresso.com escalar? — #110](https://akitaonrails.com/2021/12/08/akitando-110-como-fazer-o-ingresso-com-escalar-conceitos-intermediarios-de-web/) | Onde a demanda se concentra e qual operação exige consistência? | Ler o catálogo, consultar preço e registrar uma solicitação têm padrões de carga e consequências de falha diferentes. Trocar a linguagem não resolve uma confirmação duplicada. |
| [Tornando sua App Web Mais Rápida! — #133](https://akitaonrails.com/2022/12/12/akitando-133-tornando-sua-app-web-mais-rapida-4-tecnicas-de-otimizacao/) | Qual recurso satura primeiro? Qual é o preço da otimização? | Para lentidão ao digitar, separe processamento e renderização da rede. Para uma API, compare vazão, latência de cauda e erros sob a mesma carga. Cache de preço exige critério de validade; não acelera o parser. |
| [Projetos, testes e estimativa — #130](https://akitaonrails.com/2022/10/25/akitando-130-rant-projetos-testes-e-estimativa-rated-r/) | O que dá para descobrir com uma prova pequena antes de prometer prazo? | Reproduza a perda de uma variante com uma entrada e uma saída esperada. Transforme a correção em teste de regressão. Explicite incógnitas em vez de prometer datas exatas. |
| [IA e estudantes de programação](https://ailair.akitaonrails.com/pt-br/students/) e [Meu workflow de programação com IA](https://ailair.akitaonrails.com/pt-br/workflow/) | O que precisa continuar verdadeiro e como uma pessoa confere o resultado? | O prompt delimita a tarefa, conserva o contrato e pede uma prova independente. Uma resposta confiante, um teste que só procura texto no código ou um build verde não provam o comportamento no navegador. |

## Quando dois artigos parecem discordar

Consulte os [casos aplicados](decisoes.md) pelos IDs do [catálogo](catalogo.md). Compare as condições dos relatos antes de transformar uma preferência em regra.

- **A022 e A050:** um desafio difícil envolvendo Zig reaparece com outras ferramentas. Se o resultado mudar, investigue tarefa, versão, contexto e verificação antes de concluir que toda IA falha ou toda IA serve.
- **A092 e A156:** achar um código exato e recuperar uma decisão antiga por significado são tarefas distintas. O custo de não achar o item justifica ou não uma camada adicional.
- **A064 e A094:** um serviço próprio que funciona em uma demonstração pode perder quando se mede quantas saídas precisam ser refeitas. Para OCR, conte também o tempo de revisão manual.
- **A072 e A209:** uma reescrita pode compensar quando a fronteira é pequena e o retorno foi ensaiado. Aqui, trocar o executável e recuperar dados alterados no navegador são problemas diferentes.

## Disciplina de decisão

- **Dê a melhor defesa da alternativa concorrente.** Se a distribuição pela loja é obrigatória, abrir uma página no celular não atende. Se o objetivo é apenas recuperar a lista em outro aparelho, instalar um aplicativo sozinho também não atende.
- **Conte o trabalho depois da entrega.** Para cada serviço novo, identifique estado, falha, recuperação, atualização e quem o opera. Compare com o custo de manter o problema. Simplicidade não é minimizar linhas de código às custas da integridade dos dados.
- **Faça uma previsão que possa falhar.** Exemplo: “Se a causa for o parser, as divergências aparecerão ao chamar a função sem React.” Se o caso passar, siga para a próxima fronteira; não reescreva o parser para justificar a hipótese.
- **Aprenda sem aumentar a burocracia.** Se encontrar uma regressão, prefira um caso mínimo que falhe antes e passe depois, quando a implementação fizer parte da tarefa. Não adicione política permanente por causa de um caso hipotético.
