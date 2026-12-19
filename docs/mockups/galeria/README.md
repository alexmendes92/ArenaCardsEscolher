# Galeria ArenaCards

Abra [a galeria](../index.html) diretamente no navegador, dentro do checkout. Não precisa de servidor, build ou conta. Os estudos usam caminhos relativos: mover só o HTML não leva os arquivos de apoio.

- **Comparar** abre a mesma proposta em 1440 × 900 e 390 × 844. Em uma janela estreita, os quadros ficam um abaixo do outro. **Mobile** e **Desktop** isolam uma tela.
- **A/B** compara duas propostas da área no mesmo formato. Escolha as versões nos dois seletores. Se escolher a versão do outro quadro, elas trocam de lado.
- **Desktop adaptado** identifica uma composição de tela larga criada para a galeria, a partir do estudo mobile. **Abrir estudo original** leva à prancha anterior, sem as adaptações.
- **/** busca áreas e versões. **Esc** fecha o painel ou a ampliação quando o foco está na galeria. Cada protótipo tem seu próprio estado de demonstração. Ampliar preserva as escolhas. Reiniciar recria as telas.
- A URL guarda a visualização, não as escolhas dentro das telas. Exemplos: `#kits/1/compare` e `#boas-vindas/1/ab/5/desktop`. O parâmetro `?canal=ml` limita a navegação ao Mercado Livre.

## Busca e kits

[Prancha das quatro telas](../mesa-do-colecionador/comparativo.webp) · Para testar as interações, abra os links abaixo na galeria.

- [Busca com prévia](../index.html#busca/1/compare): experimente `Messi ouro`, `Brasil 14`, `Vini Jr` ou `BRA 14, ARG 17`. Selecione uma foto para ver os detalhes. A tecla `/` seleciona a busca quando o foco está no protótipo. [Comparar com Busca rápida](../index.html#busca/1/ab/2/phone).
- [Monte seu kit](../index.html#kits/1/compare): escolha a Copa, compare as opções, troque a capa e ajuste a quantidade. [Comparar com Vitrine por Copa](../index.html#kits/1/ab/2/desktop).
- As duas propostas compartilham a lista ao navegar **dentro do mesmo protótipo** pelo cabeçalho ou pelo menu do celular. Cada quadro é independente. A lista é temporária e só é copiada mediante ação explícita. Os estudos usam o catálogo de demonstração da Jornada e as fotos locais; itens sem foto continuam selecionáveis pelo código.

## Manutenção

[acervo.js](acervo.js) organiza as propostas por área e aponta para cada origem. Um estado pode estar em mais de uma área, como a página 404 em Ajuda e em Estados de erro e vazio.

Depois de alterar o HTML das pranchas que agrupam vários celulares, os ícones ou as dependências copiadas pelo gerador, execute `node docs/mockups/galeria/preparar.mjs` a partir da raiz do repositório, com as dependências do projeto instaladas. O gerador reescreve somente os visores e seus recursos gerados nesta pasta. Os ajustes de leitura e layout estão em [visor.css](visor.css), [visor.js](visor.js) e [desktop.css](desktop.css). A navegação e a moldura da galeria ficam em [galeria.js](galeria.js) e [galeria.css](galeria.css).
