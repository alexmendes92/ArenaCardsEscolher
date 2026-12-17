# Manual de UX, Design System e Acessibilidade — `arenacards-escolher`

> Complementa [`AGENTS.md`](./AGENTS.md) do ArenaCardsEscolher. Esta interface adota identidade **Light Editorial ("Papel de Álbum & Verde Floresta")**, homologada na revisão completa de UI/UX (`e0288f2a-2e57-4eaf-8bbf-18c3538ce4af`).

---

## 1. Identidade Visual e Tokens CSS (`src/escolher/style.css`)

- **Esquema de cores:** `color-scheme: light` obrigatório (não converter para o Dark Theme `#090d16` usado nos APKs internos de bancada).
- **Paleta Semântica (`:root`, ArenaCards T2 v2 + aliases curtos):**
  - Superfícies e texto: `--ac-bg: #F6F4EC` (`--bg`, fundo papel quente), `--ac-surface: #FDFCF8` (`--paper`, cartões/folhas), `--ac-surface-muted: #EAE7DC` (`--tint`, realce suave), `--ac-ink: #101A15` (`--ink`, texto principal), `--ac-ink-muted: #55645C` (`--muted`, metadados), `--ac-border: #D5D1C3` (`--line`), `--ac-border-strong: #837F70` (`--line-strong`).
  - Marca e destaque: `--ac-brand-primary: #0F3527` (`--forest`), `--ac-surface-brand-hover: #164634` (`--forest-2`), `--ac-cta-bg: #CCE854` (`--lime`), `--ac-cta-hover: #B8D936` (`--lime-strong`), `--ac-focus-ring: #1F5C44`.
  - Categorias e feedback: `--ac-brand-accent-bg: #F8EED3` / `--ac-brand-accent-ink: #6B4B0A` (`--gold-bg` / `--gold-ink`, Foils/Especiais); `--ac-legend-bg: #EFE9F7` / `--ac-legend-ink: #4A276B` (`--violet-bg` / `--violet-ink`, Legends); `--ac-feedback-danger: #B82B21` (`--danger`, ações destrutivas).
  - Cores de raridade Legend (`.rarity-*`): Lilás (`#b9a1dc`), Bordô (`#7b2335`), Bronze (`#b87333`), Prata (gradiente `#e6e8ec -> #9ea3ab`), Ouro (gradiente `#f3d36b -> #b8891d`).
- **Tipografia (self-host em `public/fonts/`):**
  - Display e números da grade (`h1`, `.tile-number`, `.album-code`): `'Space Grotesk'`, peso `700` (`--ac-font-display`).
  - Interface e corpo: `'Plus Jakarta Sans'`, pesos `400` a `700` (`--ac-font-sans`), com `font-variant-numeric: tabular-nums` em `.code` e contadores de quantidade para evitar jitter horizontal.

---

## 2. Ergonomia, Hierarquia e Padrões de Interação

1. **Checklist Visual sem Rolagem Excessiva (`StickerTile` / `AlbumTile` em `CatalogCards.tsx`):**
   - Dentro de uma seleção, a visão padrão é a **Grade (`grid`)** exibindo `sticker.code` completo e o nome, permitindo marcar as 20 figurinhas da seleção numa única dobra mobile (`390×844`).
   - O modo **Lista (`list`)** permanece acessível pelo seletor `.view-toggle` para quem deseja ver detalhes completos ou pedir unidades repetidas (`2x..99x`).
2. **Legends Consolidadas (`LegendRow` na busca, `LegendGallery` na aba Legends — Copas 2026 e 2022):**
   - Nunca exiba 4 linhas repetidas para o mesmo jogador Legend. Mantenha 1 linha por atleta com `displayName()` (sem o sufixo redundante `(Extra Sticker Legend)`) e as 4 cores como pílulas `.rarity` clicáveis (`Lilás`, `Bronze`, `Prata`, `Ouro` em 2026; `Bordô`, `Bronze`, `Prata`, `Ouro` em 2022).
   - A aba `Legends` carrega `LegendGallery` sob demanda (`src/escolher/legends.css`): cabeçalho com progresso `x/80`, filtro por cor (*Todas as cores* mostra as 4 artes 2×2 em cada cartão; uma cor mostra a arte grande daquela versão para os 20 atletas), sem modal de zoom.
   - As artes são as originais em HD (`legends-ml/imagens/legends-hd-organizadas`), geradas por `npm run legends:import` (Copas 2026 e 2022) em `public/fotos/{thumb,md,}/<id>.webp` (240/480/1080 px). Ao regerar com o mesmo nome, incremente `?v=` em `photos.ts` para invalidar o cache.
3. **Seção de Álbuns e Álbuns Completos (`AlbumsSection` / `AlbumsPromoStrip`, `src/escolher/albums.css`):**
   - Aba dedicada `Álbuns` nas 3 Copas (`2026`, `2022`, `2018`) com filtro (*Todos*, *Álbuns Completos*, *Álbuns Vazios*), capa real da edição, contagem exata da coleção principal, destaque para Álbuns Completos/Kit Completo e stepper `>= 44px`, mantendo 100% de compliance em `?canal=ml`.
4. **Sinalização de Progresso nas Seleções:**
   - Cartões `.team.has-picked` destacam quantas figurinhas daquela seleção já estão na lista (`4/20 na lista`), badge `.team-count` e barra inferior proporcional `.team-progress`. Sem itens marcados, o subtítulo mostra `código · ★ títulos · apelido` e a seta fica sempre à direita.
   - A capa do Passo 1 é uma estante de álbuns (`.album-shelf`): 3 rádios com a capa real de cada Copa, sedes abreviadas e contador do que já está na lista por edição; a paleta acompanha `main[data-edition]`.
   - O filtro de regiões (`.confed-bar`) fica numa linha só com rolagem horizontal no mobile (contadores visíveis) e quebra linha a partir de `680px`.
5. **Toolbar Fixa e Command Palette de Busca (`SearchDialog.tsx`, `search-dialog.css`):**
   - `.toolbar` (`position: sticky; top: 0`) mantém o gatilho `.search-trigger` (`min-height: 48px`) e as abas `.categories` acessíveis durante toda a rolagem.
   - O gatilho abre a Command Palette `<dialog className="search-dialog">` (montada de forma síncrona no `main.tsx` para garantir foco e teclado no iOS), com painel de descoberta (recentes, saltos por categoria, sugestões populares e atalho para `IntakeDialog`), filtros combináveis em 1 linha (Copa, escopo de seleção, *Brilhantes*, *Na minha lista* e facetas com contagem) e marcação contínua sem sair da busca.
   - Inputs de busca e `<textarea>` devem manter **`font-size: 16px`** para impedir auto-zoom intrusivo no iOS Safari.
6. **Barra Inferior Progressiva vs. Painel Desktop (`CatalogSummary.tsx`):**
   - **Mobile/Tablet (`< 1024px`):** `.bottom-bar` fica oculta e `inert` enquanto `ready === false`, surgindo após o 1º item com resumo, prévia dos códigos (`BRA1, 2× BRA5…`) e CTA *Revisar lista*, respeitando `env(safe-area-inset-bottom)`.
   - **Desktop (`>= 1024px`):** `.bottom-bar` é ocultada (`display: none`) e substituída pelo painel lateral fixo `aside.summary` (`340px`, `position: sticky; top: 16px`), com a lista de figurinhas do catálogo distribuída em 2 colunas.
7. **Revisão Agrupada, Confirmação e Prevenção de Erro (`ReviewStep.tsx` / `OrderConfirmation.tsx`):**
   - `ReviewStep` (Passo 2) e `CatalogSummarySidebar` agrupam os itens escolhidos por seleção/categoria (exibindo a edição `Copa 2026`/`2022`/`2018` no grupo).
   - O botão **Limpar lista** (`ClearListControl`) exige confirmação explícita em 2 etapas (`.clear-confirm`: *Limpar todo o conteúdo da lista? Sim, limpar tudo / Cancelar*), com toast *Desfazer* gerenciado via `useToast`.
   - Os temas das 58 seleções são centralizados em `country-themes.ts` (cache `WeakMap` para CSS vars) e `country-themes-types.ts`.
8. **Modo Seleção no Mobile/Tablet (`< 1024px`, `compactCountry`):**
   - A primeira dobra prioriza as figurinhas: `.toolbar` sai de cena e entra o dock fixo `CountryDock` (*Todas* · trilho horizontal de bandeiras com contador por seleção · lupa que abre a Command Palette `SearchDialog` em tela cheia com chip de escopo para a seleção ativa).
   - `CountryHero` vira capa compacta (sem `.country-hero-nav`; confederação/edição em `.country-meta-inline`) mantendo bandeira, apelido, títulos, lema em 1 linha, progresso e *Marcar/Completar seleção*.
   - A grade usa `AlbumTile` em `.country-page` (página tingida com `--team-surface`): 3 colunas e o cartão inteiro marca (sem opção de zoom). Sem foto (Copa 2018), o cartão mostra só código e nome.
   - Deslizar na página troca de seleção (limiar 70px, ignora 24px das bordas) com transição direcional `data-dir`; o desktop (`>= 1024px`) mantém `StickerTile` (cartão inteiro clicável) e o layout anterior.
9. **Micro-interações Compositor-Only e Oráculo de Movimento (`shared.tsx`, `tests/motion-invariants.test.ts`):**
   - **"Colar o Cromo" e `foil-sweep`:** a aba dobrada (`.tile-card::after` / `.album-card::after`), `sticker-paste` (`190 ms`) e `foil-sweep` (`420–450 ms`) disparam **somente** na transição desmarcado → marcado via `useJustSelected` (`data-just-selected="true"`), evitando reanimação ao montar seleções ou `LegendGallery` com itens já salvos.
   - **Placar mascarado:** `.top-list b` (`overflow: hidden`) permanece estacionária e anima apenas `.score-digit` interno (`useScoreDirection`, `160 ms`); `.bottom-count` acompanha a direção da contagem.
   - **Brilho especular físico:** `useFoilPointer` atualiza `--foil-x`/`--foil-y` via `rAF` (sem re-render React) nos cartões de `LegendGallery` e `.fan-card` (`SendHero`) apenas em `@media (hover: hover) and (pointer: fine)`.
   - **View Transitions e Passo 3:** `openTeam` usa `document.startViewTransition` + `flushSync` + alinhamento síncrono de scroll (`alignResultHeading`) para morph da bandeira (`country-flag-morph`); no Passo 3 (`send.css`), todas as barras usam `transform: scaleX(...)`, o protocolo entra como carimbo (`protocol-stamp`) e todas as animações não-`aria-busy` assentam em `<= 600 ms` (`0%` GPU em repouso).

---

## 3. Diretrizes de Acessibilidade (WCAG 2.2 AA)

- **Navegação por Teclado e Foco:**
  - Preservar o link `.skip` (*Pular para o catálogo* -> `#catalogo` no Passo 1 e *Pular para a etapa atual* -> `#step-heading` nos Passos 2 e 3), os atalhos `/` e `Ctrl+K` / `Cmd+K` para abrir a busca fora de modais, roving focus (`↑`/`↓`/`Home`/`End`) entre itens da busca (sem `role="listbox"` para manter botões internos nativos) e o anel `:focus-visible` (`outline: 3px solid var(--ac-focus-ring)`).
  - Ao abrir/fechar uma seleção (`openTeam`) ou navegar a partir da busca, mover o foco para `#result-heading` (`tabIndex={-1}`, `scroll-margin-top: calc(var(--toolbar-h) + 16px)`).
- **Semântica e Leitores de Tela:**
  - Usar `aria-pressed` em `.tile`, `.categories button`, `.view-toggle button`, `.palette-chip` e `.rarity`.
  - Manter a live region `<div className="sr-only" role="status">{announcement}</div>` anunciando adições, remoções, importações e limpeza (espelhada também dentro de `SearchDialog` junto com `ToastView` para não ficar inerte sob `showModal()`).
  - Usar `<dialog>` nativo (`IntakeDialog` e `SearchDialog` com `showModal()` e fechamento no clique do backdrop).
- **Alvos de Toque e Movimento:**
  - Alvos interativos com altura mínima de `44px` (`48px` em `.primary`, `.secondary`, `.search-trigger`, `.paste` e `.more`).
  - Preservar `@media (hover: none)` (evita hover "preso" em telas touch) e `@media (prefers-reduced-motion: reduce)` global (desativa animações e transições, auditado por `tests/motion-invariants.test.ts`).

## 4. Minha conta e dados de entrega

Referências: [diálogo](src/escolher/AccountDialog.tsx), [CSS](src/escolher/account.css), [integração com a lista](src/escolher/main.tsx) e [contrato de sessão](server/accounts/README.md).

- **Visitante primeiro.** No site direto, oferecer a conta como opção. Abrir o diálogo por ação do usuário, não bloquear o catálogo se o serviço estiver fora do ar. No canal ML, não mostrar nem carregar a conta e não consultar preços.
- **Pedido não é envio.** Dizer que o código foi solicitado, não que foi entregue. Explicar o atendimento manual sem revelar se o número já consta da base. Evitar repetir uma ação enquanto houver resposta pendente.
- **Entrega sob controle do cliente.** Diferenciar sugestão importada de endereço salvo. Na prévia da sugestão, mostrar só a referência necessária; a máscara de CEP é apresentação, não autorização. Permitir revisar e confirmar antes de usar. Não sobrescrever a entrega pela simples abertura da conta.
- **Sessão e saída.** Se a conta mudar em outra aba, orientar a reabrir o diálogo; nunca reenviar o formulário na nova sessão. Ao sair, limpar os dados de entrega vindos da conta, sem apagar figurinhas ou progresso do álbum.
- **Como verificar.** Em 390×844 e 1366×860, testar teclado, foco inicial e retorno ao fechar, Escape, rolagem com teclado virtual, mensagens de erro e continuidade sem login. Usar apenas dados fictícios e não registrar informações privadas em capturas. Incluir o cenário de cópia manual e a inspeção de rede no ML do [guia de manutenção](docs/manutencao.md).
