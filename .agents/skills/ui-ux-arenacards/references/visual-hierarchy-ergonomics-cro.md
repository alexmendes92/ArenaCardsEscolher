# Hierarquia Visual, Ergonomia Mobile, CRO e Acessibilidade — ArenaCards Escolher

Referência da skill [ui-ux-arenacards](../SKILL.md) para design visual, ergonomia, conversão e acessibilidade em `ArenaCardsEscolher`. Combine com os [limites de movimento](./performance-motion-budgets.md), o [auditor estático](../scripts/audit-ui-ux-perf.mjs), [AGENTS.md](../../../../AGENTS.md) e [GEMINI.md](../../../../GEMINI.md). As metas de toque e tipografia são critérios locais; os testes parciais não equivalem a uma certificação de acessibilidade.

---

## 1. Identidade Editorial Física ("Papel de Álbum & Verde Arena" — ArenaCards T2 v2)

A interface adota estética **Light Editorial física**: papel offset quente de álbum de figurinhas sobre bancada iluminada, encadernado pelo Verde Arena oficial (`#0F3527`), CTAs em Lima (`#CCE854`) e assinatura "Cromo Descolado" com canto dobrado em Ouro (`#B67C10`). `color-scheme: light` é obrigatório na vitrine ([style.css](../../../../src/escolher/style.css)) e no painel de preços ([admin.css](../../../../src/admin/admin.css)).

### 1.1 Mapa Canônico de Tokens (`--ac-*`) — Vitrine vs. Admin

A vitrine (`src/escolher/style.css`) expõe `--ac-*` com aliases curtos legados (`--bg`, `--paper`, `--forest`...), enquanto a SPA administrativa (`src/admin/admin.css`) declara seu próprio `:root` sem os aliases curtos da vitrine. Nunca use um alias curto da vitrine dentro de `src/admin/` nem crie hex soltos para papéis semânticos já cobertos abaixo:

| Papel Semântico | Token Vitrine (`style.css`) | Alias Vitrine | Token Admin (`admin.css`) | Hex | Regra Estrita de Aplicação |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Fundo editorial da página | `--ac-bg` | `--bg` | `--ac-bg` | `#F6F4EC` | Fundo base quente; nunca usar `#FFFFFF` puro no `body`. |
| Folha / cartão elevado | `--ac-surface` | `--paper` | `--ac-surface` | `#FDFCF8` | Cartões (`.tile-card`, `.album-card`, `.review-card`, `.admin-card`), modais e topbar clara. |
| Superfície de apoio / trilho | `--ac-surface-muted` | `--tint` | `--ac-surface-muted` | `#EAE7DC` | Pílulas neutras, `.view-toggle`, `.admin-tabs`, placeholders de foto e `thead` sticky. |
| Marca primária (Verde Arena) | `--ac-brand-primary` | `--forest` | `--ac-surface-brand` | `#0F3527` | Cabeçalhos fortes, estado selecionado padrão (`.tile-card`, `.rarity`, `.palette-chip`), `.toast` e `.admin-topbar`. |
| Hover sobre Verde Arena | `--ac-surface-brand-hover` | `--forest-2` | `--ac-surface-brand-hover` | `#164634` | Hover exclusivo de superfícies escuras da marca. |
| CTA primário (Lima) | `--ac-cta-bg` / `--ac-cta-hover` | `--lime` / `--lime-strong` | `--ac-cta-bg` / `--ac-cta-hover` | `#CCE854` / `#B8D936` | Reservado ao CTA principal da etapa (`.primary`, `.ac-cta`) e badges de contagem ativa sobre fundo escuro. |
| Tinta sobre CTA Lima | `--ac-cta-ink` | — (`var(--forest)`) | `--ac-cta-ink` | `#0F3527` | Obrigatório sobre `--ac-cta-bg` (`9.78:1`). **Proibido** texto branco sobre Lima (`1.38:1`). |
| Tinta principal e metadados | `--ac-ink` / `--ac-ink-muted` | `--ink` / `--muted` | `--ac-ink` / `--ac-ink-muted` | `#101A15` / `#55645C` | Corpo, títulos neutros e subtítulos. No admin há também `--ac-ink-secondary` (`#3B4A42`). |
| Divisor vs. borda interativa | `--ac-border` / `--ac-border-strong` | `--line` / `--line-strong` | `--ac-border` / `--ac-border-strong` | `#D5D1C3` / `#837F70` | `--line` para divisores/cards; `--line-strong` obrigatório em inputs, selects e botões outline (`>= 3.64:1`). |
| Anel de foco acessível | `--ac-focus-ring` | — | `--ac-focus-ring` | `#1F5C44` | `outline: 3px solid var(--ac-focus-ring); outline-offset: 2px` em fundos claros (`7.14:1`). |
| Ouro Cromo (gráfico vs. texto) | `--ac-brand-accent` / `-bg` / `-ink` | `--gold-bg` / `--gold-ink` | `--ac-gold-bg` / `--ac-gold-ink` | `#B67C10` / `#F8EED3` / `#6B4B0A` | Assinatura de canto dobrado, Foils/Especiais e conquista. **Jamais** usar Ouro para erro. |
| Legends (Violeta Editorial) | `--ac-legend-bg` / `--ac-legend-ink` | `--violet-bg` / `--violet-ink` | `--ac-legend-bg` / `--ac-legend-ink` | `#EFE9F7` / `#4A276B` | Badges `.code.legend`, progresso de Legends e status `Sob consulta` (`.item-price.is-quote`). |
| Erro / Ação destrutiva | `--ac-feedback-danger` / `-bg` / `-ink` | `--danger` | `--ac-danger` / `-bg` / `-ink` | `#B82B21` / `#FCE9E7` / `#8B1E17` | Único canal cromático para erro de formulário (`[aria-invalid="true"]`), margem baixa e `.clear-confirm`. |
| Sucesso e Aviso | `--ac-feedback-success-*` / `-warning-*` | `--ok-*` / `--warn-*` | `--ac-ok-*` / `--ac-warn-*` | `#E5F2E6`/`#164A29` · `#FBF1DA`/`#6E4606` | `.storage-badge.is-saved` vs. `.storage-badge.is-temp` e linhas `is-dirty`/`is-pending` no admin. |

### 1.2 Fronteira Intocável: Tokens de Marca vs. Cores de Conteúdo

Cores que representam objetos colecionáveis reais **não são tokens de marca** e jamais devem ser pasteurizadas para `--ac-*`:

1. **Identidade das 58 Seleções e Abertura FWC (`--team-*`)**: injetadas via `getCountryStyle()` ([country-themes.ts](../../../../src/escolher/country-themes.ts)) e consumidas em [country-themes.css](../../../../src/escolher/country-themes.css) (`--team-banner-bg`, `--team-banner-bg-2`, `--team-banner-accent`, `--team-surface`, `--team-border`, `--team-solid-bg`, `--team-solid-hover`, `--team-solid-ink`, `--team-solid-muted`, `--team-badge-bg`, `--team-badge-ink`, `--team-progress`, `--team-stripe-1..3`) junto aos 10 padrões geométricos de camisa (`data-pattern="diamond | stripes-vertical | stripes-hoops | checkers | chevron | zellige | origami | nordic-cross | sash | rays"`).
2. **Raridades Panini Legends ([legends.css](../../../../src/escolher/legends.css) e `style.css`)**: `.rarity-base` (Lilás `#b9a1dc` em 2026), `.rarity-bordo` (`#7b2335` em 2022), `.rarity-bronze` (`#b87333`), `.rarity-prata` (gradiente `#e6e8ec -> #9ea3ab`), `.rarity-ouro` (gradiente `#f3d36b -> #b8891d`) e superfície de galeria `#2a1846`.
3. **Atmosfera de Capa por Edição (`main[data-edition]` em `style.css`)**: `2026` (`#19382a -> #1d3d55`), `2022` Catar (`#441628 -> #76374f`, acento `#ffe4b6`) e `2018` Rússia (`#142943 -> #294f80`, acento `#ffe09e`), além dos acabamentos físicos `.is-dura`, `.is-ouro` e `.is-prata` em [albums.css](../../../../src/escolher/albums.css).

### 1.3 Governança de `ArenaCardsMark.tsx` & Lista Negra Anti-Slop

- **Marca vetorial imutável**: [ArenaCardsMark.tsx](../../../../src/escolher/ArenaCardsMark.tsx) contém a marca oficial (`variant="color" | "mono" | "inverted"`). Não edite os paths SVG localmente. Quando `title` é omitido, o componente aplica `aria-hidden="true"` automaticamente. No cabeçalho (`.wordmark` em `main.tsx` e `.ac-logo` em `WelcomeScreen.tsx`), envolva-o em `<button>` de navegação interna SPA — **nunca** em `<a href="...">` externo (invariante `?canal=ml`).
- **Anti-Slop absoluto**:
  - **Proibido** Dark Theme `#090d16` (exclusivo dos APKs internos de bancada do repositório pai).
  - **Proibido** Tailwind CSS, `tailwind.config.*`, shadcn/ui, Base UI, diretivas `'use client'`, imports `next/*` ou `@import` externo de Google Fonts.
  - **Proibido** glassmorphism (`backdrop-filter`, `filter: blur`), brilhos neon genéricos de IA, gradientes roxo-azulados fora do contexto oficial Legends ou sombras pesadas não ancoradas no tom botânico `#0f3527`/`#172821`.

---

## 2. Hierarquia Visual, Tipografia & Ritmo Espacial

### 2.1 Escala Tipográfica Self-Hosted (`public/fonts/`)

| Família (`@font-face` WOFF2) | Pesos | Onde Aplicar | Regras de Tracking e Line-Height |
| :--- | :--- | :--- | :--- |
| `'Space Grotesk'` (`--ac-font-display`) | `700` (único preload em `escolher/index.html`) | `h1`, `h2`, `.wordmark`, `.ac-logo`, códigos na grade (`.tile-number`, `.album-code`), placares (`.send-stats dd`, `.ac-progress-label > b`, `.admin-kpi strong`) e preços em destaque (`.price-subtotal-line strong`, `.item-price.is-album .item-price-now`). | Títulos display: `line-height: 1.0–1.12`, `letter-spacing: -0.015em` a `-0.045em`. Códigos curtos (`BRA1`, `FWC19`): `line-height: 1`, `letter-spacing: -0.005em` a `-0.01em` para leitura periférica imediata. |
| `'Plus Jakarta Sans'` (`--ac-font-sans`) | `400`, `500`, `600`, `700` (`400`, `600`, `700` no admin) | Corpo da UI, nomes de atletas (`.tile-name`, `.sticker-detail strong`), filtros, chips, badges, formulários e tabelas. | Corpo/notas: `13px–15px` com `line-height: 1.4–1.55`. Rótulos densos de cartão: `11px–12.5px` com `line-height: 1.15–1.25`. |

### 2.2 Invariante Zero-Jitter (`tabular-nums` e Eixo de Linha de Base)

- **`font-variant-numeric: tabular-nums` obrigatório** em qualquer superfície numérica ou mutável: `.code`, `.top-list b`, `.stepper-dot`, `.stepper-badge`, `.album-pick-count`, `.team-count`, `.album-code`, `.quantity > span`, `.rarity-group-qty`, `.legend-qty > span`, `.item-price`, `.price-subtotal-line`, `.bottom-summary strong`, `.send-stats dd`, `.protocol-badge`, `.ac-home`, `.admin-num`, `.admin-tabular` e `.admin-input.is-num`. Alterar quantidades (`1 -> 10`) ou subtotais jamais pode deslocar horizontalmente os botões `+` e `-` sob o dedo.
- **Alinhamento de topo nas fileiras de grade**: em `.tile` (`align-items: start` em `style.css`) e `.album-card.no-photo` (`align-content: start` em `country-themes.css`, Copa 2018), o código alfanumérico permanece cravado na mesma linha de base no topo da fileira, independentemente de o atleta ter nome em 1 ou 2 linhas ou pílula `.tile-role` / `.album-role` (`ESCUDO`, `BRILHANTE`, `EQUIPE`).

### 2.3 Ponto Focal Único por Tela

Cada etapa sustenta **apenas um CTA `.primary` Lima (`--ac-cta-bg`) dominante** na região ativa de decisão:

1. **Meu Álbum ([WelcomeScreen.tsx](../../../../src/escolher/WelcomeScreen.tsx))**: placar heroico `.ac-score` no topo + ação `.ac-cta` (*Ver faltantes*) na barra `.ac-tools`.
2. **Passo 1 ([CatalogStep.tsx](../../../../src/escolher/CatalogStep.tsx))**: o catálogo domina sem competir com botões Lima espalhados; o CTA `.primary` (*Revisar lista*) só entra em cena na `.bottom-bar.is-visible` (mobile, após o 1º item) ou fixo em `aside.summary` (desktop). Na seção `Álbuns`, apenas o produto `featured` recebe `.album-add-btn.is-primary`.
3. **Passo 2 ([ReviewStep.tsx](../../../../src/escolher/ReviewStep.tsx))**: `.step-footer-inner` usa `grid-template-columns: auto 1fr` (`auto minmax(0, 1fr)` e `min-height: 52px` no desktop), dando peso visual dominante ao `.primary` (*Ir para envio* / *Ir para cópia*) à direita de *Catálogo* (`.secondary`), preservando `ordem visual === ordem DOM/Tab`.
4. **Passo 3 ([SendStep.tsx](../../../../src/escolher/SendStep.tsx))**: dentro de `.checkout-flow`, apenas o painel visível (`:not([hidden])`) exibe seu `.primary` (culminando em `.send-cta` com `min-height: 54px; width: 100%`). Canais alternativos (`.send-alternatives`) usam `.secondary` abaixo de `.send-divider`.

### 2.4 Densidade de 1 Dobra Mobile (`390×844`) vs. Desktop (`1366×860`)

- **Mobile (`390×844`, `useCompactCatalog` `< 1024px`)**:
  - **Visão de Seleções**: `.toolbar` sticky (`--toolbar-h: 132px`) mantém `.search-trigger` (`min-height: 48px`) + `.paste` + 5 abas `.categories`. A grade `.teams` opera em 2 colunas com `container-type: inline-size` (ocultando `.team-nickname` em `@container (max-width: 210px)` para nunca esmagar o nome do país).
  - **Modo Página de Seleção (`compactAlbumPage` em `CatalogStep.tsx` e [AlbumPage.tsx](../../../../src/escolher/AlbumPage.tsx))**: remove `.toolbar` e `.country-hero-nav`, ativa o dock fixo `CountryDock` (*Todas* · trilho horizontal `.dock-rail` centralizado · lupa `.dock-search`), comprime `CountryHero` para `~150px` (metadados em `.country-meta-inline` e lema em 1 linha com reticências) e renderiza `.album-grid` em **3 colunas de `AlbumTile`** dentro de `.country-page` tingida com `--team-surface`. Os 20 cromos ficam escaneáveis e marcáveis com 1 toque sem modal de zoom.
- **Desktop (`1366×860`, `>= 1024px`)**:
  - `.shell` expande até `1200px` e `.layout` divide-se em `minmax(0, 1fr) 340px` (`gap: 32px`): grade `.tiles` fluida (`repeat(auto-fill, minmax(174px, 1fr))`) com `StickerTile` (ou `.sticker-list:not(.review-list)` em **2 colunas** com `column-gap: 28px`) à esquerda, e `aside.summary` (`340px`, `position: sticky; top: 12px; max-height: calc(100dvh - 32px)`) à direita. `.bottom-bar` é desligada (`display: none; --bar-h: 0px`).
  - No `ReviewStep` (`>= 1024px`), `.review-layout` usa `minmax(0, 1fr) 320px` com `.step-footer` sticky em Verde Arena escuro (`#1d3526`) exibindo `.review-total-groups`. No `SendStep`, `.send-stack` alinha formulário + `.send-support` sticky (`340px`, `top: 72px`).
  - No `admin/precos` ([admin.css](../../../../src/admin/admin.css)), `.admin-table.is-stack` mantém cabeçalhos duplos sticky no desktop (`thead th` em `top: 0` e `.admin-group-row th` em `top: 39px`) e converte-se abaixo de `900px` em cartões empilhados de 3 colunas rotulados por `td[data-label]::before`, eliminando rolagem horizontal em telas estreitas.

---

## 3. Psicologia Cognitiva, Ergonomia Mobile & Conversão (CRO do Funil)

### 3.1 Lei de Fitts & Engenharia da Thumb Zone

- **Pisos dimensionais auditáveis**:
  - **`>= 44×44px`** em todo controle interativo secundário ou repetitivo: `.top-list`, `.stepper-btn`, `.view-toggle button`, `.quantity button`, `.rarity`, `.rarity-group`, `.legends-filter button`, `.legend-qty button`, `.albums-filter button`, `.album-offer-qty button`, `.confed-pill`, `.group-jump-btn`, `.palette-clear`, `.palette-close`, `.palette-chip`, `.dock-search`, `.toast-action`, `.toast-close`, `.admin-btn` e `.admin-tab`.
  - **`>= 48px`** em gatilhos primários de fluxo e entrada: `.primary`, `.secondary`, `.search-trigger` (`48px` mobile / `52px` desktop em `shopping.css`), `.paste`, `.more`, `.dock-back`, `.dock-flag`, `.player-filter select`, `.checkout-field :is(input, select)` (`50px`) e `.send-cta` (`54px`).
- **Superfície total de toque (`StickerTile` / `AlbumTile`)**: o cartão inteiro é um único `<button>` para marcação rápida `0 <-> 1`. Ajustes finos de repetidas (`2×..99×`) ficam isolados na visão Lista (`StickerRow`), nos steppers condicionais de `LegendGallery` e no `ReviewStep`. Em `albumMode` (`AlbumPage.tsx`), quando `quantity > 1`, o clique direto no card da grade aplica `aria-disabled="true"` e orienta a ajustar repetidas na lista, impedindo zerar repetidas por esbarrão.
- **Safe Area e Scroll Padding**: barras ancoradas na base (`.bottom-bar`, `.step-footer`, `.palette-foot`, `.sheet-content`, `.toast-wrap`, `.admin-toast-region`) usam `max(..., env(safe-area-inset-bottom))`. `html:has(.bottom-bar.is-visible, .step-footer)` define `scroll-padding-bottom: var(--bar-h)` e `.toast-wrap.above-bar` sobe automaticamente acima de `--bar-h`.
- **Swipe horizontal protegido (`CatalogStep.tsx`)**: `onPageTouchStart`/`onPageTouchEnd` em `.country-page` ignoram toques nas faixas `clientX < 24` e `clientX > innerWidth - 24` (preservando o gesto nativo de voltar do iOS/Android) e exigem `|dx| >= 70px`, `|dx| >= |dy| * 1.8` e tempo `<= 700ms`.

### 3.2 Lei de Hick & Redução de Carga Decisória

- **Consolidação 4-em-1 em Legends ([CatalogCards.tsx](../../../../src/escolher/CatalogCards.tsx) e [LegendGallery.tsx](../../../../src/escolher/LegendGallery.tsx))**: nunca liste 4 linhas separadas para o mesmo jogador. `LegendRow` agrupa o atleta em 1 linha usando `displayName()` (sem o sufixo `(Extra Sticker Legend)`) com 4 pílulas `.rarity` (`Lilás` ou `Bordô`, `Bronze`, `Prata`, `Ouro`); ao marcar uma cor, apenas aquela pílula vira `.rarity-group` com stepper `- qty +`. Na aba `Legends`, *Todas* mostra matriz `2×2` por atleta e filtrar uma cor exibe arte grande única para os 20 craques.
- **Command Palette de 1 faixa de filtros ([SearchDialog.tsx](../../../../src/escolher/SearchDialog.tsx))**:
  - Sem busca ativa (`!resultsMode`): exibe descoberta guiada (buscas recentes, `.palette-jumps` visuais por categoria, sugestões populares da coleção ativa e botão `.palette-intake-btn` para colar lista pronta).
  - Com busca/filtro ativo (`resultsMode`): `.palette-filters` mantém todos os filtros em **1 linha horizontal rolável** (`Copa`, chip contextual `Só Seleção (COD)` quando aberto de dentro de uma página, `Brilhantes`, `Na minha lista` e facetas com contador `Todas (N)`), exibindo até `GROUP_PREVIEW_LIMIT = 5` linhas por grupo com expansão sob demanda (`Ver todas (N)`).
- **Revisão Agrupada e Checkout Progressivo**: `groupEntries()` agrupa a lista por `Copa | Seleção/Categoria` no `ReviewStep` e na `CatalogSummarySidebar`. No `SendStep` (canal direto), `.checkout-steps` fraciona o envio em `1. Contato -> 2. Entrega -> 3. Envio`, permitindo pular `Entrega` (*Pular esta etapa* -> `Prazo a combinar`) sem bloquear a conversão.

### 3.3 Efeito Zeigarnik (Progresso Incompleto Visível)

O colecionador avança mais quando enxerga exatamente quanto falta para fechar um conjunto:

- **Estante de Copas (`.album-shelf`)**: capas reais inclinadas (`rotate(-4deg)` -> `rotate(0deg) scale(1.06)` quando ativa) com contador `.album-pick-count` do que já foi escolhido em cada edição (`2026`, `2022`, `2018`).
- **Grade de Seleções e Grupos**: cartões `.team.has-picked` trocam metadados genéricos por `4/20 na lista`, badge `.team-count` e barra `.team-progress` (`transform: scaleX(...)`); `AlbumGroupJumpBar` sinaliza grupos com itens via `.group-jump-dot` e `ConfedFilterBar` injeta dinamicamente a pílula pessoal `Na lista` (`data-kind="picked"`).
- **Cabeçalhos de Página e Meu Álbum**: `CountryHero` alterna o CTA em lote entre *Marcar seleção*, *Completar (+N)* e *Desmarcar seleção*; `legends-hero` exibe `x/80` com `.legends-progress-track`; `WelcomeScreen` destaca `.collection-goal` com atalho direto de 1 clique para a seleção mais próxima de ser completada (`closest.page`).

### 3.4 Prevenção de Erro, Undo e Resiliência em WebViews

- **Confirmação em 2 etapas + Undo (`ClearListControl` e `ConfirmPanel`)**:
  - `ClearListControl` ([shared.tsx](../../../../src/escolher/shared.tsx)) nunca apaga a lista no primeiro toque: expande `.clear-confirm` descrevendo o volume exato `({contents})` com `autoFocus` no botão seguro *Cancelar*. Confirmar dispara `showToast('Lista limpa', 6000, 'Desfazer', ...)` capaz de restaurar `selection`, `extras` e `delivery`. Remoções unitárias (`1 -> 0`), desmarcação em lote de seleção e remoção de anexos também oferecem toast *Desfazer*.
  - Em `/admin/precos` ([PricesAdminApp.tsx](../../../../src/admin/PricesAdminApp.tsx)), nenhuma alteração de regra, item, visibilidade pública ou CSV grava direto: `ConfirmPanel` (`role="alertdialog"`) exige revisão explícita do diff `antes → depois` (`.admin-diff`) e fecha com `Escape`.
- **Blindagem contra auto-zoom no iOS Safari (`font-size: 16px`)**: todo `input`, `textarea` e `select` (`.palette-input`, `.sheet textarea`, `.manual-copy textarea`, `.player-filter select`, `.ac-search input`, `.ac-select select`, `.checkout-field :is(input, select)`, `.admin-input`, `.admin-select`, `.admin-textarea`) deve ter **`font-size: 16px` computado**. Reduzir para `13px–15px` faz o iOS Safari dar zoom intrusivo ao focar e deslocar barras fixas.
- **Colagem multilinha inteligente**: `.palette-input` intercepta `onPaste` convertendo quebras `\r\n` em `, `; quando `isCodeList()` detecta múltiplos códigos sem match único na busca rápida, exibe CTA direto para conferência estruturada no `IntakeDialog` (que preserva tokens não reconhecidos em `rawList` ou nota).
- **Fallback para WebViews restritas (Mercado Livre / Instagram)**: `localStorage` (`'arenacards:lista-do-cliente:v1'` e `'arenacards:meu-album:v1'`) roda sob `try/catch`; bloqueios exibem `.storage-badge.is-temp` (`Modo temporário: copie sua lista antes de sair desta página`). Se `navigator.clipboard.writeText` falhar, `copyStatus === 'manual'` renderiza `<textarea id="manual-list-copy" readOnly autoFocus>` com seleção automática no foco.

### 3.5 Compliance Absoluto `?canal=ml` (`onlyCopy`)

Quando `isMercadoLivreChannel(window.location.search)` retorna `true` (`onlyCopy === true` em [main.tsx](../../../../src/escolher/main.tsx)):

1. **Zero preços ou chamadas de preço**: [PricesContext.tsx](../../../../src/escolher/PricesContext.tsx) mantém `DISABLED_PRICES` incondicionalmente e não executa `fetch('/precos.snapshot.json')` nem `fetch('/api/precos')`. Nenhum `.item-price`, subtotal ou rodapé monetário aparece na tela ou no texto copiado.
2. **Zero canais ou links externos**: `SendStep.tsx` oculta os estágios `Contato` e `Entrega`, o POST `/api/solicitar-contato`, links `https://wa.me/`, menções a WhatsApp, telefone ou Pix, exibindo exclusivamente o painel *Cole no Mercado Livre* com *Copiar mensagem*.
3. **Contrato `formatRequest` intacto**: a mensagem exportada mantém o cabeçalho `Olá, ArenaCards! Gostaria de cotar estas figurinhas:`, agrupamento por `Copa 2026:` / `Copa 2022:` / `Copa 2018:` e o nome completo das Legends com `(Extra Sticker Legend) · <Cor>`.

---

## 4. Acessibilidade · meta WCAG 2.2 AA

### 4.1 Matriz Auditada de Contraste (`>= 4.5:1` Texto / `>= 3.0:1` UI)

Os valores abaixo são uma referência histórica para cores sólidas. Recalcule com [contraste](./ferramentas.md) usando os tokens do checkout; para estados sobre arte ou transparências, inspecione a composição final. Use também os [roteiros de teclado e leitor de tela](./interacoes-e-textos.md).

| Combinação Real no Projeto | Par Hex | Razão Verificada | Veredito e Armadilhas a Evitar |
| :--- | :--- | :--- | :--- |
| `--ac-ink` sobre `--ac-surface` / `--ac-bg` | `#101A15` / `#FDFCF8` (`#F6F4EC`) | **`17.33:1`** (`16.15:1`) | AAA. Leitura editorial primária. |
| `--ac-ink-muted` sobre `--ac-surface` / `--ac-bg` / `--tint` | `#55645C` / `#FDFCF8` (`#EAE7DC`) | **`6.08:1`** (`5.04:1`) | AA. Nunca aplicar `opacity < 1` em `--muted` nem usá-lo sobre fundos mais escuros que `--tint`. |
| `--ac-cta-ink` (`--forest`) sobre `--ac-cta-bg` (`--lime`) | `#0F3527` / `#CCE854` | **`9.78:1`** | AAA em `.primary`. **Armadilha fatal**: `#FFFFFF` sobre `#CCE854` cai para **`1.38:1`** (proibido). |
| `--ac-cta-bg` / `#FDFCF8` sobre `--ac-brand-primary` | `#CCE854` (`#FDFCF8`) / `#0F3527` | **`9.78:1`** (`13.12:1`) | AAA em cartões selecionados, `.toast`, `.send-hero` e `.admin-topbar`. |
| `--gold-ink` sobre `--gold-bg` vs. `--ac-brand-accent` puro | `#6B4B0A` / `#F8EED3` vs. `#B67C10` / `#FDFCF8` | **`6.89:1`** vs. **`3.48:1`** | Todo **texto** dourado exige `--gold-ink` (`6.89:1`). `--ac-brand-accent` (`3.48:1`) é restrito a bordas/abas gráficas (`>= 3:1`). |
| `--violet-ink` sobre `--violet-bg` | `#4A276B` / `#EFE9F7` | **`9.85:1`** | AAA em `.code.legend`, `.legends-progress` e `.item-price.is-quote`. |
| `--danger` com `#FFFFFF` ou sobre `--ac-surface` | `#B82B21` / `#FFFFFF` (`#FDFCF8`) | **`6.17:1`** (`6.01:1`) | AA em `.danger`, `.clear` e `.checkout-error`; `--ac-feedback-danger-ink` em `-bg` atinge **`7.82:1`**. |
| `--line-strong` sobre `--ac-surface` / `--ac-bg` | `#837F70` / `#FDFCF8` (`#F6F4EC`) | **`3.91:1`** (`3.64:1`) | Cumpre WCAG 1.4.11 (`>= 3:1`) para bordas de inputs, selects, `.secondary` e `.rarity`. |
| `--ac-focus-ring` sobre `--ac-bg` | `#1F5C44` / `#F6F4EC` | **`7.14:1`** | Em fundos escuros (`.toast`, `.admin-topbar`, `.country-hero`), trocar `outline-color` para `--lime`, `--team-banner-accent` ou `#fff`. |
| Paletas `--team-*` em cartões marcados | `--team-solid-ink` / `--team-solid-bg` | **`>= 4.5:1`** exigido | Seleções de camisa clara (amarelo/celeste/branco) nunca podem combinar `solidBg` claro com `solidInk: #fff`; validar também `.item-price-now` e `solidMuted`. |

### 4.2 `<dialog>` Top-Layer, Espelhamento de Live Region e Restauração de Foco

- **Armadilha de `showModal()` e `inert` implícito**: abrir `<dialog>` com `showModal()` (`SearchDialog` e `IntakeDialog`) torna todo o restante do `document` inerte. Qualquer `role="status"` ou `ToastView` apenas fora do `<dialog>` falha silenciosamente durante a busca modal.
- **Arquitetura obrigatória (`main.tsx` + `SearchDialog.tsx`)**:
  1. `SearchDialog` permanece montado de forma síncrona no Passo 1 (garante `dialog.showModal()` + `inputRef.current?.focus()` dentro do mesmo user gesture para abrir o teclado virtual no iOS Safari).
  2. Dentro do `<dialog>`, espelhe `<ToastView className="in-palette" />` e `<div className="sr-only" role="status" aria-live="polite">{announcement}</div>`, ocultando o `ToastView` externo enquanto `paletteOpen` for `true`.
  3. Mantenha `padding: 0` no elemento `<dialog>` para que cliques fora dos filhos atinjam `event.target === event.currentTarget` e fechem pelo backdrop sem interceptar cliques internos.
  4. Salve `openerRef.current` ao abrir e, em `onClose`, só restaure `opener.focus()` quando `navigatedRef.current === false` (não sobrescrevendo o foco movido para `#result-heading` ou `#step-heading` em saídas por navegação).

### 4.3 Roving Focus em `SearchDialog` sem `role="listbox"`

- **Nunca aplique `role="listbox"` / `role="option"` à lista de resultados da busca**: pela especificação ARIA, `role="option"` achata a semântica dos filhos (`children presentational`), quebrando a leitura e a operação independente dos botões `-`/`+` de `StickerRow` e das 4 pílulas de cor `.rarity` dentro de `LegendRow`.
- **Padrão real (`getPaletteItems` + `onBodyKeyDown` em `SearchDialog.tsx`)**: preserve `<ul>`/`<li>`/`<button>` nativos marcados com `[data-palette-item]` (ações diretas) e `[data-palette-row]` (delegando foco ao botão primário `.quantity button:last-of-type` ou primeira `.rarities button`). Suporte `ArrowDown`, `ArrowUp` (retornando ao `inputRef` a partir do primeiro item), `Home` e `End` com `scrollIntoView({ block: 'nearest' })`.

### 4.4 Semântica de Alternância, Skip Links e Foco Pós-Transição

- **Estados pressionados**: use `aria-pressed={boolean}` em toggles e filtros (`.tile`, `.album-hit`, `.categories button`, `.view-toggle button`, `.palette-chip`, `.confed-pill`, `.albums-filter button`, `.kit-toggle`, `.legends-filter button`, `.legend-variant`, `.legend-single`, `.rarity`, `.ac-filters button`). Reserve `aria-selected` exclusivamente para `role="tab"` dentro de `role="tablist"` (`admin/precos`), e `aria-current="page"` / `aria-current="step"` / `aria-current="true"` para navegação posicional (`Stepper`, `CountryDock`, `.checkout-steps`).
- **Atalhos globais seguros**: `/` e `Ctrl+K` / `Cmd+K` abrem `SearchDialog` no Passo 1 apenas quando não há `dialog[open]` e `/` não parte de `input, textarea, select, [contenteditable]`.
- **Skip links e âncoras de foco**:
  - Preserve `.skip` (`#album-title` em `WelcomeScreen`, `#catalogo` no Passo 1, `#step-heading` nos Passos 2 e 3) e `.admin-skip` (`admin/precos`).
  - Ao abrir/fechar seleção ou trocar categoria rolada, chame `alignResultHeading()` para descontar a altura real de `.country-dock` ou `.toolbar` e mova o foco para `#result-heading` (`tabIndex={-1}`, `scroll-margin-top: calc(var(--toolbar-h) + 16px)`).
  - Em erros de validação no Passo 3, mantenha `[aria-invalid="true"]` com borda `--danger` mesmo em `:focus` (regra explícita em `send.css`), associe a mensagem via `aria-describedby` e mova foco para `.send-error-banner` (`tabIndex={-1}`, `role="alert"`) em falhas de envio.

---

## 5. Tabela Diagnóstica Rápida

| Superfície | Sintoma Visual / UX Observado | Causa Raiz no Código | Intervenção Cirúrgica Recomendada |
| :--- | :--- | :--- | :--- |
| **`WelcomeScreen`** (`WelcomeScreen.tsx`, `welcome.css`, `collector.css`) | Em telas `< 375px`, cabeçalho quebra ou esmaga o botão `Minha lista` e contadores do placar `.ac-numbers` colidem. | Excesso de rótulos e ícones simultâneos na `.ac-head` ou ausência de Container Query no bloco de métricas. | Preservar `@container album-counts (max-width: 520px)` em `.ac-numbers`, manter `font-variant-numeric: tabular-nums` em `.ac-home` e recolher ícones/textos auxiliares na media `@media (max-width: 374px)` mantendo alvos `>= 44px`. |
| **`CatalogStep` / `AlbumPage`** (`CatalogStep.tsx`, `AlbumPage.tsx`, `CountryIdentity.tsx`, `country-themes.css`) | No mobile (`390×844`), abrir uma seleção empurra as figurinhas para baixo da dobra ou esconde o título atrás da barra fixa ao trocar de país. | `.country-hero-nav` visível abaixo de `1024px`, lema multilinhas sem truncamento ou scroll sem descontar `.country-dock`. | Garantir modo compacto `< 1024px`: `CountryDock` sticky, `.country-hero-nav { display: none }`, `.country-motto` em 1 linha com `text-overflow: ellipsis`, grade `.album-grid` de 3 colunas (`AlbumTile`) e `alignResultHeading()` focando `#result-heading`. |
| **`CatalogStep` / `CatalogCards`** (`CatalogCards.tsx`, `style.css`) | Botões `+`/`-` dançam ao mudar quantidade, códigos ficam desalinhados na fileira ou usuário zera repetidas sem querer no `Meu álbum`. | Falta de `tabular-nums` no contador, alinhamento vertical centralizado em `.tile` ou clique livre na grade com `quantity > 1`. | Aplicar `tabular-nums` em `.quantity > span` e `.tile-number`, manter `align-items: start` em `.tile` (código fixo no topo) e preservar `aria-disabled` quando `albumMode` tiver `quantity > 1`. |
| **`SearchDialog`** (`SearchDialog.tsx`, `search-dialog.css`) | No iOS Safari o teclado não abre ou dá zoom na tela; leitores de tela não anunciam adições nem botões de cor; toast some atrás do modal. | `SearchDialog` carregado via `lazy`, `.palette-input` com `font-size < 16px`, uso indevido de `role="listbox"` ou ausência de live region no top-layer. | Manter `SearchDialog` montado sincronamente em `main.tsx`, `.palette-input { font-size: 16px }`, listas nativas com roving focus `[data-palette-item]`/`[data-palette-row]` e espelhar `ToastView.in-palette` + `role="status"` dentro do `<dialog>`. |
| **`LegendGallery`** (`LegendGallery.tsx`, `CatalogCards.tsx`, `legends.css`) | Busca exibe 4 linhas quase idênticas por craque, texto fica ilegível ao selecionar variante Bordô/Ouro ou steppers quebram no mobile estreito. | Variantes não agrupadas por `buildRows()`, falta de override cromático em `.legend-variant[aria-pressed="true"]` ou linha horizontal rígida `< 680px`. | Usar `LegendRow` (1 linha por atleta + 4 pílulas `.rarity`), respeitar `.legend-variant.rarity-bordo[aria-pressed="true"] .legend-variant-label { color: #fff }` e empilhar `.legend-picked-row` em largura total no `@media (max-width: 679px)`. |
| **`AlbumsSection`** (`AlbumsSection.tsx`, `albums.css`) | Múltiplos botões Lima competem na grade de ofertas, ou cards de Kit/Capa Dura desalinhados verticalmente no desktop. | `.is-primary` aplicado a todos os cards em vez de apenas `product.featured`, ou ausência de `flex: 1` antes do `.album-offer-foot`. | Restringir `.album-add-btn.is-primary` ao produto `featured`, manter `.album-offer-card` como `flex-direction: column` com `.album-offer-foot { margin-top: auto }` e adaptar colunas via `.albums-grid[data-offers]`. |
| **`ReviewStep`** (`ReviewStep.tsx`, `CatalogSummary.tsx`, `review.css`) | Lista longa vira parede de códigos confusa, remover o último item perde o foco do teclado ou toque acidental apaga toda a cotação. | Itens renderizados planos sem `groupEntries()`, ausência de realocação de foco ao remover `quantity === 1` ou limpeza sem confirmação. | Agrupar por `Copa | Seleção` com `.review-ribbon`, mover foco em `requestAnimationFrame` para o botão vizinho (ou `headingRef`) ao remover item/anexo e exigir `ClearListControl` em 2 etapas (`autoFocus` em *Cancelar*) + toast *Desfazer*. |
| **`SendStep` & `?canal=ml`** (`SendStep.tsx`, `PricesContext.tsx`, `send.css`, `prices.css`) | Vazamento de preço/WhatsApp em `?canal=ml`, foco apaga a borda vermelha de campo inválido ou cópia trava em WebView in-app. | Elemento novo ignorando `onlyCopy`, seletor `:focus` sobrescrevendo `[aria-invalid="true"]` ou falta de fallback para `navigator.clipboard`. | Condicionar 100% de preços (`PricesProvider`), contato, API e `wa.me` a `!onlyCopy`; manter `.checkout-field :is(input, select)[aria-invalid="true"]:focus { border-color: var(--danger) }` e preservar bloco `.manual-copy` (`<textarea readOnly>`) quando `copyStatus === 'manual'`. |
| **`admin/precos`** (`PricesAdminApp.tsx`, `admin.css`) | Edição acidental altera preços em produção sem revisão, números desalinhados nas colunas ou tabela estoura largura no celular (`< 900px`). | Gravação direta sem prévia de impacto, falta de `.admin-num` (`tabular-nums`) ou `<table>` rígida sem modo responsivo `.is-stack`. | Exigir `ConfirmPanel` (`role="alertdialog"`) com diff `.admin-diff` (`antes → depois`) antes de salvar, usar `.admin-input.is-num` + `.is-dirty` (`--ac-warn-bg`) e preservar `.admin-table.is-stack` com `td[data-label]::before` abaixo de `900px`. |
