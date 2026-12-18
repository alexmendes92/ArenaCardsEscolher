# Interações, estados e escrita de interface

Não comece pela tela perfeita. Escolha o caminho mais frequente e o erro mais caro. Desenhe ambos antes de finalizar o visual. Use apenas estados e ações sustentados pelo código. As frases abaixo são sugestões de UI, **não** mudanças na mensagem exportada.

## Mapa prático

| Situação | Sinal e resposta | Exemplo de texto | O que verificar |
| --- | --- | --- | --- |
| Primeira visita | Um ponto de entrada com exemplo, sem celebração prematura | “Marque as que você já tem.” | A pessoa distingue álbum de lista de compra? |
| Coleção parcial | Fração e uma ação para ver faltantes | “Faltam 2 nesta página” | O denominador vem da edição e da página certas? |
| Repetida | Quantidade separada do progresso único | “1 colada · 2 repetidas” | A terceira unidade não aumenta a porcentagem da coleção. |
| Seleção no catálogo | Borda e marca, além da cor; contador atualiza sem deslocar a linha | “BRA10 entrou na lista.” | Uma mudança, um anúncio. Reabrir não dispara o efeito de entrada. |
| Busca sem resultado | Manter consulta, edição, foco e saída útil | “Não encontramos esse código. Confira a Copa.” | Não culpar a pessoa nem limpar filtros por conta própria. |
| Colagem parcial | Exibir o que entrou e o que ficou de fora; permitir corrigir | “2 códigos precisam de revisão.” | Só afirmar um número calculado. Não perder as linhas de origem. |
| Último item removido | Estado vazio e possibilidade de desfazer quando suportada | “Lista vazia. Voltar ao catálogo” | O foco não fica no controle removido. |
| Dados não salvos | Aviso persistente, sem bloquear consulta e cópia | “A lista pode se perder ao fechar esta página.” | Não prometer sincronização. Manter o trabalho em memória. |
| Sem rede ou preço | Preservar identificação e lista. No canal direto seguir o estado real do provedor | “Valor a consultar” quando a regra permitir | Indisponível não significa grátis. No ML nem renderizar a área de preço. |
| Cópia negada | Mensagem em campo somente leitura, selecionável | “Selecione e copie o texto abaixo.” | Conferir saudação, Copa, nome completo e cor. Sem toast de sucesso. |
| Cópia feita | Dizer o que aconteceu e a próxima ação | “Mensagem copiada. Cole na conversa.” | Não confundir copiar com enviar. |
| Formulário direto | Erro associado ao campo, preservar dados ao voltar | “Confira o CEP e tente novamente.” | Mensagem coerente com o erro. Nunca exibir contato no ML. |
| Publicação no admin | Diff com escopo e valor antigo → novo. Cancelar deve ser simples | “Revisar alterações” | Simular com fixture. Não publicar para testar. |

### Tom e precisão

- Um verbo específico e um objeto por ação. Troque “Continuar” por “Revisar lista”, “Conferir mensagem” ou “Ir para envio” de acordo com o destino. Não chame cotação de compra.
- Mostre **tipos** e **unidades** como conceitos diferentes quando coexistirem. Ex.: `BRA1 × 2 + BRA10 × 1` são dois códigos e três unidades. Não use o total de unidades como progresso do álbum.
- Prefira linguagem de colecionador: “colada”, “repetida”, “faltante”, “na lista”. Evite contagem regressiva, urgência sem estoque conhecido, depoimento fabricado, escassez fictícia e opção já marcada para forçar conversão.
- Evite eco: título “Minha lista”, subtítulo “Veja sua lista” e botão “Lista” competem e não orientam. Mantenha o título e use o espaço para quantidade ou instrução útil.

## Padrões técnicos para adaptar

Leia a implementação atual antes de usar um trecho. Não crie uma segunda versão de um componente que já existe.

### Código fixo, nome flexível, quantidade estável

```css
/* Exemplo de anatomia; aplique os seletores e tokens locais. */
.linha-cromo {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
}
.linha-cromo__nome { min-width: 0; overflow-wrap: anywhere; }
.linha-cromo__codigo,
.linha-cromo__quantidade { font-variant-numeric: tabular-nums; white-space: nowrap; }
.linha-cromo__quantidade { min-inline-size: 2ch; text-align: end; }
```

Quando o stepper completo não couber, reposicione o conjunto em outra linha por breakpoint. Não oculte a unidade ou a variante mais importante. Teste `1 → 9 → 10 → 99` sem deslocar o código.

### Cartão, link ou vários controles?

- Há **uma** escolha binária? Use botão real com nome estável e `aria-pressed`. O indicador gráfico é decorativo. Evite anunciar “selecionado” duas vezes. Nunca coloque botões dentro de botão.
- Há **quantidade e remoção**? Faça um agrupamento com controles irmãos. Dê nomes distintos como “Adicionar BRA1” e “Remover BRA1”. Use o mesmo padrão de `CatalogCards.tsx`/`shared.tsx`.
- Há **escolha exclusiva** de edição? Preserve a semântica de rádio e identificação do grupo. Filtro selecionado precisa ser identificável sem mouse.
- Há **navegação**? Use o elemento correspondente ao contrato do app. Não converta o símbolo da marca em link. Arrastar para trocar de seleção deve ter alternativa visível.

### Foco e anúncio por transição

| Evento | Destino ou prova |
| --- | --- |
| Abrir busca pelo controle | `dialog.showModal()` e foco síncrono em `input[type=search]`. Testar também `/` e `Ctrl/Cmd+K` fora de campos e modais. |
| Digitar e navegar | `↑`, `↓`, `Home`, `End` conforme o componente. Preservar botões internos nativos, sem `listbox` artificial. |
| Adicionar sem sair do diálogo | Manter contexto. Anúncio em `role="status"` e feedback dentro da camada ativa, não apenas no fundo inerte. |
| Escape no campo preenchido | Primeiro limpa; com campo vazio fecha e devolve foco ao acionador se ainda existir. |
| Navegar para uma seleção | Foco em `#result-heading`, não no antigo gatilho. Conferir que a toolbar não encobre o título. |
| Mudar de etapa | `#step-heading` e skip link correspondente. No álbum, mirar `#album-title`; no catálogo, `#catalogo`. |
| Remover ou limpar | Disponibilizar próximo foco útil. Limpeza total conserva confirmação em duas etapas e “Desfazer”. Evitar depender só de aviso efêmero. |

### Movimento que explica uma ação

| Intenção | Solução | Movimento reduzido |
| --- | --- | --- |
| Dizer que o cromo entrou | Reutilizar `useJustSelected`, efeito de colagem só na transição de estado; manter marca visível | Marca aparece imediatamente |
| Alterar contagem | Animar só o dígito com `useScoreDirection`; manter a caixa estável | Número atualizado sem deslocamento |
| Revelar progresso | Preenchimento em `scaleX` com origem à esquerda; fração em texto fora do desenho | Fração e barra já no novo valor |
| Confirmar envio | Se confirmado pelo fluxo real, usar o carimbo existente, sem confete | Evidência textual no lugar do efeito |
| Foto indisponível | Reservar o mesmo espaço e mostrar o identificador; sem shimmer ocioso | Mesma solução |

Para duração, atraso acumulado, condições de ponteiro e custo de fotos, consultar o [manual de movimento](./performance-motion-budgets.md).

## Roteiros de verificação manual

1. **Sem mouse:** Tab desde o skip link, busca e inclusão, Escape, revisão, voltar. Conferir contorno em papel e verde, ordem do DOM e foco nunca atrás da barra.
2. **Somente toque:** selecionar dois códigos vizinhos e editar quantidade. Deslizar fora das bordas e iniciar rolagem vertical. Testar ações sem hover e teclado virtual sem cobrir campo ou fechar.
3. **Estado hostil, em contexto isolado:** lista vazia, item salvo, 99 unidades, nome longo, fotos bloqueadas, armazenamento indisponível, cópia negada. Reabrir a página para observar o que realmente persiste.
4. **ML desde a entrada:** passar por menu, ajuda, busca, revisão, rodapé, cópia e fallback. Inspecionar links, nomes acessíveis, texto copiado e rede. Nada de valor, contato, Pix, WhatsApp ou link externo. Não enviar nada.
5. **Admin alterado:** usar sessão de teste/fixture local, navegar por abas, editar um valor, revisar a diferença e cancelar. Inspecionar 899 e 900 px. Não usar o painel real para demonstrar publicação.

### Ficha de entrega

**Problema observado → decisão visual → evidência.** Informe rotas e dimensões verificadas, a interação que passou e limitações reais. Se for apenas diagnóstico, ordene achados por impacto com `arquivo:linha`, estado reproduzível e correção. Não use “mais premium” como evidência.
