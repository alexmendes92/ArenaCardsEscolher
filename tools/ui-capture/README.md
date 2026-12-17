# ArenaCards · UI Capture (bookmarklet)

Ferramenta de navegador para **apontar o que editar** na página e **dizer qual é a edição**. Ela gera um prompt Markdown para o agente (Antigravity/Codex) com arquivo e linha, regras CSS ativas e contexto da tela.

## Instalar

```powershell
npm run capture:build
```

Abra `tools/ui-capture/dist/instalar.html` e arraste **🎯 AC Capture** para a barra de favoritos. Se preferir, copie `dist/bookmarklet.txt` e cole no campo URL de um favorito novo. Rode o build de novo quando componentes ou classes mudarem: o índice estático é gerado nessa etapa. A pasta `dist/` fica fora do git.

## Usar

1. Abra `http://localhost:3201/escolher/` (dev, com linha exata) ou o site publicado. Depois, clique no favorito.
2. **Marcar:** passe o mouse e clique. Use Shift+clique para marcar vários, ↑↓←→ para subir ou descer no DOM, Enter para marcar e Esc para cancelar. Alt+C liga ou desliga a marcação.
3. **Dizer a edição:** escolha o tipo e o subtipo e use as ações rápidas ou descreva livremente.
   - **Texto novo · prévia ao vivo:** troca o texto na própria página.
   - **CSS de teste · prévia ao vivo:** aplica declarações inline, por exemplo `gap: 12px`.
   - As prévias são reversíveis. Use “Desfazer prévias”, remova o item ou encerre o painel.
4. **Copiar:** Ctrl+Enter copia o prompt. Você também pode baixar `.md` ou copiar o JSON.

## O que vai no prompt

| Informação | Origem |
|---|---|
| JSX exato (`arquivo.tsx:linha`) | `_debugStack` do React 19 + source map inline do Vite (só no dev) |
| Componentes e onde são definidos | Fiber do React + índice de componentes do build |
| `className` no TSX / classe no CSS | Índice estático de classes (funciona também em produção) |
| Regras CSS ativas com declarações | `document.styleSheets` (com `data-vite-dev-id` no dev) |
| Canal `?canal=ml`, passo, edição, seção, tamanho da lista | DOM e `localStorage` (somente leitura) |
| Erros JS e requisições HTTP com falha | Interceptação passiva, restaurada ao encerrar |

As regras de execução no fim do prompt seguem o `AGENTS.md` e o `GEMINI.md` deste app: stack isolada, tokens, `?canal=ml`, validação local.

## Garantias

- Sem dependência no app: nada é importado pelo bundle e nada é publicado em `dist/` do Vite.
- A chave `arenacards:lista-do-cliente:v1` só é lida. Os itens marcados ficam em `acCap:v1:*` no `localStorage`.
- O painel usa Shadow DOM, então o CSS da página não o afeta. Com um `<dialog>` modal aberto, ele entra no diálogo para continuar clicável.
- Enquanto você marca, os cliques na página são bloqueados, então marcar um botão não o aciona.

## Arquivos

- `capture.js`: fonte legível (edite aqui).
- `build.mjs`: indexa `src/escolher` e `src/lib`, minifica com `rolldown/utils` e gera `dist/`.
