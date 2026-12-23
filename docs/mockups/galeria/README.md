# Galeria ArenaCards

Abra [a galeria](../index.html) diretamente no navegador, dentro do checkout. Não precisa de servidor, build ou conta. Os estudos usam caminhos relativos: mover só o HTML não leva os arquivos de apoio.

- **Comparar** abre a mesma proposta em 1440 × 900 e 390 × 844. Em uma janela estreita, os quadros ficam um abaixo do outro. **Mobile** e **Desktop** isolam uma tela.
- **A/B** compara duas propostas da área no mesmo formato. Escolha as versões nos dois seletores. Se escolher a versão do outro quadro, elas trocam de lado.
- **Desktop adaptado** identifica uma composição de tela larga criada para a galeria, a partir do estudo mobile. **Abrir estudo original** leva à prancha anterior, sem as adaptações.
- **/** busca áreas e versões. **Esc** fecha o painel ou a ampliação quando o foco está na galeria. Cada protótipo tem seu próprio estado de demonstração. Ampliar preserva as escolhas. Reiniciar recria as telas.
- A URL guarda a visualização, não as escolhas dentro das telas. Exemplos: `#kits/1/compare` e `#boas-vindas/1/ab/5/desktop`. O parâmetro `?canal=ml` limita a navegação ao Mercado Livre.

## Referências da implementação local

A ★ no seletor identifica a versão escolhida para cada área. A navegação por área abre essa referência; links antigos com uma versão específica continuam abrindo a versão solicitada. Em **A/B** a estrela vale nos dois seletores.

O critério foi facilitar a escolha pelo código, mostrar o efeito de cada ação e manter o caminho até a revisão curto no celular. O site combina essas propostas com o catálogo e os serviços do projeto. Os protótipos continuam independentes e usam dados de demonstração. Esta tabela não indica publicação em produção.

| Área | Comparar mobile e desktop | Aplicação no site |
| --- | --- | --- |
| Boas-vindas | [01 · Arquibancada](../index.html#boas-vindas/1/compare) | Primeira visita sem lista: explorar a coleção ou colar códigos. |
| Tela principal | [08 · Após a escolha · Por seleção](../index.html#principal/8/compare) | Copa, busca, colagem, seis seleções em destaque e atalhos para outras séries. |
| Navegação por países | [07 · Grupo · Duas colunas](../index.html#paises/7/compare) | Dois países por linha, com pesquisa por nome ou sigla. |
| Figurinhas regulares | [08 · Grupo · Lista ilustrada](../index.html#regulares/8/compare) | Bandeiras do grupo, busca na seleção, miniaturas e quantidades. |
| Especiais | [01 · Lista ilustrada](../index.html#especiais/1/compare) | Nome, código e tema. As duas partes do emblema de 2026 mantêm quantidades independentes. |
| Legends | [02 · Quatro versões](../index.html#legends/2/compare) | Uma linha de quatro acabamentos por jogador, com busca por nome ou seleção. |
| Coca-Cola | [01 · Por jogador](../index.html#coca/1/compare) | Série em destaque, com identificação por jogador. |
| Detalhes da figurinha | [04 · Lupa do colecionador](../index.html#detalhes/4/compare) | Ampliação da foto e seleção de variantes no mesmo diálogo. |
| Busca inteligente | [01 · Busca com prévia](../index.html#busca/1/compare) | Busca por jogador, código ou seleção com prévia e acesso aos detalhes. |
| Álbuns e kits | [01 · Monte seu kit](../index.html#kits/1/compare) | Edição, conteúdo, capa e quantidade com inclusão na mesma lista das avulsas. |
| Importação de lista | [09 · Prévia visual da lista](../index.html#importar/9/compare) | Conferência dos códigos, quantidades e pendências antes de adicionar. |
| Anexos e áudio | [04 · Pasta de anexos](../index.html#anexos/4/compare) | Pasta para imagens e PDFs, indicação dos limites e opção de gravar ou anexar áudio. |
| Revisão | [08 · Lista por edição](../index.html#revisao/8/compare) | Separação por Copa, filtro de repetidas e aviso de sobreposição com kits. |
| Contato e entrega | [08 · Entrega em duas etapas](../index.html#entrega/8/compare) | Preferência, depois contato e dados opcionais. A retirada depende da consulta de CEP. |
| Finalização da cotação | [01 · Conferência e solicitação](../index.html#cotacao/1/compare) | Lista ilustrada, contato e entrega com edição antes de solicitar. |
| Confirmação e protocolo | [01 · Recibo de cotação](../index.html#protocolo/1/compare) | Recibo e cópia do protocolo devolvido pelo serviço. |
| Minha conta | [03 · Carteira de destinos](../index.html#conta/3/compare) | Carteira de endereços com confirmação antes do uso e limpeza ao sair. |
| Autenticação | [01 · Código de uso único](../index.html#acesso/1/compare) | Solicitação opcional, código do atendimento e acesso sem envio automático. |
| Meu Álbum | [01 · Coladas e repetidas](../index.html#album/1/compare) | Progresso por Copa, grade por seleção, próxima falta e repetidas sem alterar a lista. |
| Mercado Livre | [10 · Cópia · Resumo por Copa](../index.html#ml/10/compare) | Resumo por Copa e cópia com alternativa manual, sem venda direta. |
| Ajuda e páginas jurídicas | [08 · Manual de bolso](../index.html#ajuda/8/compare) | Guia do fluxo, privacidade e termos da cotação em seções expansíveis. |
| Estados de erro e vazio | [04 · Lista a salvo](../index.html#estados/4/compare) | Recuperação da busca e ação para iniciar uma lista vazia. |
| Administração | [03 · Prova de importação](../index.html#admin/3/compare) | Painel de preços com cobertura do catálogo e conferência da simulação de CSV. |

## Busca e kits

[Prancha das quatro telas](../mesa-do-colecionador/comparativo.webp) · Para testar as interações, abra os links abaixo na galeria.

- [Busca com prévia](../index.html#busca/1/compare): experimente `Messi ouro`, `Brasil 14`, `Vini Jr` ou `BRA 14, ARG 17`. Selecione uma foto para ver os detalhes. A tecla `/` seleciona a busca quando o foco está no protótipo. [Comparar com Busca rápida](../index.html#busca/1/ab/2/phone).
- [Monte seu kit](../index.html#kits/1/compare): escolha a Copa, compare as opções, troque a capa e ajuste a quantidade. [Comparar com Vitrine por Copa](../index.html#kits/1/ab/2/desktop).
- As duas propostas compartilham a lista ao navegar **dentro do mesmo protótipo** pelo cabeçalho ou pelo menu do celular. Cada quadro é independente. A lista é temporária e só é copiada mediante ação explícita. Os estudos usam o catálogo de demonstração da Jornada e as fotos locais; itens sem foto continuam selecionáveis pelo código.

## Manutenção

[acervo.js](acervo.js) organiza as propostas por área e aponta para cada origem. Um estado pode estar em mais de uma área, como a página 404 em Ajuda e em Estados de erro e vazio.

Depois de alterar o HTML das pranchas que agrupam vários celulares, os ícones ou as dependências copiadas pelo gerador, execute `node docs/mockups/galeria/preparar.mjs` a partir da raiz do repositório, com as dependências do projeto instaladas. O gerador reescreve somente os visores e seus recursos gerados nesta pasta. Os ajustes de leitura e layout estão em [visor.css](visor.css), [visor.js](visor.js) e [desktop.css](desktop.css). A navegação e a moldura da galeria ficam em [galeria.js](galeria.js) e [galeria.css](galeria.css).
