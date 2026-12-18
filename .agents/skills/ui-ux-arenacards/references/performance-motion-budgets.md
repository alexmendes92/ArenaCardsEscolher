# Manual de Performance Visual e Movimento Compositor-Only — `arenacards-escolher`

> Referência de movimento. Exemplos com `AlbumGroups`, `LegendGallery` ou `SendHero` descrevem versões anteriores, não pontos de entrada atuais. Consulte `CatalogCards.tsx`, `OrderConfirmation.tsx` e os [testes de movimento](../../../../tests/motion-invariants.test.ts) antes de alterar o CSS.

Use este manual para projetar movimento e carregamento no `arenacards-escolher`. Diferencie regras verificáveis no código de metas de experiência. A ausência de animações ociosas não mede o uso de GPU, e dimensões reservadas não provam CLS zero. Para informar FPS, uso de GPU ou CLS, registre a jornada, o aparelho, o navegador e a medição; sem perfil real, reporte apenas os testes executados. Veja também o [QA do estúdio](./ferramentas.md).

---

## 1. Tabela Executiva de Orçamentos Visuais e de Runtime

| Camada / Métrica | Limite Inegociável | Implementação Canônica no Projeto | Oráculo de Verificação |
| :--- | :--- | :--- | :--- |
| **Libs externas de animação** | `0 KB` (`0` pacotes) | `package.json` restrito a `react`, `react-dom` e `lucide-react` | `package.json` / `npm run build` |
| **Propriedades em `@keyframes`** | Somente `transform` e `opacity` | Shimmer e revelações via pseudo-elementos transladados (`translateX`, `scale`, `rotate`) | `tests/motion-invariants.test.ts` |
| **Blur / Glassmorphism** | `0` `filter: blur(` e `0` `backdrop-filter` | Superfícies editoriais opacas (`--ac-surface`, `--ac-bg`) e bordas de `1px` (`--ac-border`) | `tests/motion-invariants.test.ts` |
| **`transition` de layout ou sombra** | `0` (`width`, `height`, `top`, `left`, `margin`, `padding`, `inset`, `grid-*`, `box-shadow`, `all`) | Barras com `transform: scaleX(...)` (`transform-origin: left`); aba/sombra via `opacity` + `transform` em `::after` | `tests/motion-invariants.test.ts` |
| **Repouso** | Nenhuma animação infinita ociosa | `infinite` permitido exclusivamente em seletor qualificado por `[aria-busy="true"]` | `tests/motion-invariants.test.ts` |
| **Partículas / Confete DOM** | `0 nós` | `.send-confetti` banido em `send.css` e `SendHero.tsx`; brilhos são SVGs estáticos com entrada finita | `tests/motion-invariants.test.ts` |
| **Ações repetitivas** | `<= 200 ms` (`duration`) | `score-up`/`score-down` (`160 ms`), `pop` (`180 ms`), `sticker-paste` e `sticker-flap-seal` (`190 ms`) | `tests/motion-invariants.test.ts` |
| **Assentamento total** | `<= 600 ms` (`duration + delay` no pior stagger `i = 4`) | `foil-sweep` (`420–450 ms`), `protocol-stamp` (`440 ms`), `send-deal` (`540 ms`), `send-ring-turn` (`600 ms`) | `tests/motion-invariants.test.ts` |
| **Gating de entrada ("Colar Cromo")** | Somente transição `desmarcado -> marcado` | Hook `useJustSelected` emitindo `data-just-selected="true"` (zero reanimação no mount de itens salvos) | `tests/motion-invariants.test.ts` |
| **Tracking especular de cursor** | `0` `setState` / `0` re-renders React | Hook `useFoilPointer` mutando `--foil-x`/`--foil-y` dentro de `requestAnimationFrame` só para `pointerType === 'mouse'` | Revisão `shared.tsx` + DevTools |
| **Estilos inline das 58 seleções** | `O(1)` (`0` alocações após 1º acesso) | `WeakMap<TeamPaletteTokens, CSSProperties>` em `getCountryStyle()` (`src/escolher/country-themes.ts`) | `tests/country-themes.test.ts` |
| **Tipografia self-hosted** | `5` arquivos WOFF2 (`~59,9 KB` total), `0` CDNs | `public/fonts/`: preload único de `Space Grotesk 700` (`12,5 KB`) + `Plus Jakarta Sans 400..700` (`font-display: swap`) | `escolher/index.html` + `style.css` |
| **Estabilidade de layout de fotos** | Reservar espaço antes do decode | `width`/`height` intrínsecos via `photoDimensions()` + `.photo-frame { aspect-ratio: 3 / 4 }` (`.sideways { aspect-ratio: 1 }`) | `tests/selection-and-photos.test.ts` para dimensões; medir CLS no navegador |
| **Fetches bloqueantes no boot** | `0` requisições bloqueantes | Catálogo estático local; `PricesProvider` lê `/precos.snapshot.json` em background (`0` fetches em `?canal=ml`) | `tests/prices-ui-and-channel.test.ts` |

---

## 2. Orçamento Inegociável do Compositor e Oráculo `tests/motion-invariants.test.ts`

A suíte `tests/motion-invariants.test.ts` faz parsing estático de todos os arquivos `src/escolher/*.css` (removendo comentários e inspecionando seletores, declarações e `@keyframes`). Qualquer violação quebra `npm run catalog:check`.

### 2.1. `@keyframes` Exclusivamente Compositor-Only (`transform` e `opacity`)

O parser `extractKeyframes()` valida cada frame contra `allowed = new Set(['transform', 'opacity'])`. Nunca anime `background-position`, `border-color`, `box-shadow`, `clip-path`, `filter` ou dimensões dentro de `@keyframes`.

**Padrão Canônico — Reflexo Holográfico (`foil-sweep`) sem `background-position`:**
Crie um pseudo-elemento `::before` ou `::after` dentro de um contêiner com `overflow: hidden` e translade o gradiente estático na GPU:

```css
/* src/escolher/style.css — contêiner .sticker-photo já possui overflow: hidden */
.tile-card.special[data-just-selected="true"] .sticker-photo::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(115deg, transparent 25%, #ffffffa6 48%, transparent 72%);
  transform: translateX(-130%);
  animation: foil-sweep .42s ease-out both;
}

@keyframes foil-sweep {
  0% { opacity: 1; transform: translateX(-130%); }
  100% { opacity: 0; transform: translateX(130%); }
}
```

### 2.2. Zero `filter: blur(` e Zero `backdrop-filter` (Proteção de Fill-Rate Mobile)

WebViews in-app (Mercado Livre, Instagram, WhatsApp) em celulares Android intermediários sofrem quedas severas de framerate com Gaussian blur multi-pass (`backdrop-filter` força cópia e re-rasterização do framebuffer a cada pixel rolado sob barras `sticky`).

- **Proibido:** `filter: blur(...)`, `backdrop-filter: ...` e `-webkit-backdrop-filter: ...` em qualquer seletor CSS.
- **Substituto Editorial:** superfícies sólidas ou translúcidas leves sem blur (`background: var(--ac-surface)` em `.toolbar`/`.topbar`, `background: #ffffffb3` em `.swipe-cue`), separadas por filetes nítidos (`border-bottom: 1px solid var(--ac-border)` ou `box-shadow: inset 0 0 0 1px var(--team-border)`).

### 2.3. Zero `transition` de Geometria/Layout ou `box-shadow`

O teste bloqueia `transition` e `transition-property` contendo qualquer uma das propriedades:
`all`, `width`, `inline-size`, `height`, `block-size`, `top`, `left`, `right`, `bottom`, `inset`, `margin*`, `padding*`, `box-shadow` (além de `grid-template*` no auditor da skill).

#### Padrão A — Barras de Progresso via `transform: scaleX(...)`
Nunca anime `width: 0% -> 100%`. Renderize a trilha com `100%` de largura e escale o preenchimento no compositor a partir da borda esquerda:

```tsx
// src/escolher/CatalogStep.tsx (.legends-progress-track) e AlbumGroups.tsx (.team-progress)
<span className="legends-progress-track" aria-hidden="true">
  <span style={{ transform: 'scaleX(' + Math.min(1, pickedInResults / results.length).toFixed(4) + ')' }} />
</span>
```

```css
/* src/escolher/legends.css e src/escolher/send.css (.checkout-steps::after) */
.legends-progress-track {
  display: block;
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: #ded5e7;
  overflow: hidden;
}
.legends-progress-track > span {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: var(--violet-ink);
  transform-origin: left center;
  transition: transform .2s cubic-bezier(.2, .8, .2, 1);
}
```

#### Padrão B — Elevação e Canto Descolado sem `transition: box-shadow`
- Em estados `:hover` / `[aria-pressed="true"]`, troque `box-shadow` de forma instantânea e declare `transition` apenas nas propriedades baratas (`background-color .15s, border-color .15s, color .15s, transform .15s`).
- Quando um elemento decorativo com sombra precisar surgir suavemente (como o canto dourado de cromo em `.tile-card::after` e `.album-card::after`), mantenha o `box-shadow` estático no pseudo-elemento e faça transição apenas de `transform` e `opacity`:

```css
/* src/escolher/style.css */
.tile-card::after {
  box-shadow: -2px -2px 4px -2px #0f352740; /* estático: zero repaint por frame */
  transform-origin: 100% 100%;
  opacity: 0;
  transform: scale(.35);
  transition: transform .16s cubic-bezier(.2, .85, .25, 1), opacity .16s ease-out;
}
```

### 2.4. Repouso sem animação ociosa (`infinite` restrito a `[aria-busy="true"]`)

Nenhuma tela parada pode manter timelines ativas no compositor. O oráculo exige que toda declaração `animation` ou `animation-iteration-count` contendo `infinite` possua `[aria-busy="true"]` no seletor:

```css
/* src/escolher/send.css — único loop permitido: envio de rede realmente em voo */
.send-card .send-cta[aria-busy="true"] svg {
  animation: send-fly .9s ease-in-out infinite;
}
```

Assim que a Promise do envio resolve ou falha, `aria-busy` sai de `"true"` e a GPU retorna imediatamente a `0%`.

### 2.5. Tabela de Orçamentos Temporais (`<= 200 ms` Repetitivas, `<= 600 ms` Assentamento)

`parseAnimationTotalMs()` em `tests/motion-invariants.test.ts` soma `durationMs + delayMs`, avaliando expressões `calc(base + var(--i, 0) * step)` no pior índice `i = 4` (`FAN_LIMIT = 5` em `SendHero.tsx`).

| Categoria | Animação (`@keyframes`) | Onde Atua | `duration` | `delay` (pior caso) | Total | Teto |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Repetitiva** | `score-up` / `score-down` | `.top-list b .score-digit` (`style.css`) | `160 ms` | `0 ms` | `160 ms` | `<= 200 ms` |
| **Repetitiva** | `pop` | `.tile-mark`, `.album-mark`, `.legend-mark` | `180 ms` | `0 ms` | `180 ms` | `<= 200 ms` |
| **Repetitiva** | `sticker-paste` | `.tile-card`, `.album-card.is-selected` | `190 ms` | `0 ms` | `190 ms` | `<= 200 ms` |
| **Repetitiva** | `sticker-flap-seal` | `.tile-card::after`, `.album-card::after` | `190 ms` | `0 ms` | `190 ms` | `<= 200 ms` |
| **Transição** | `pageOpen` / `pageNext` / `pagePrev` | `.country-page[data-dir]` (`country-themes.css`) | `240–260 ms` | `0 ms` | `260 ms` | `<= 600 ms` |
| **Destaque** | `foil-sweep` | `.tile-card.special`, `.album-card.special`, Legends | `420–450 ms` | `0 ms` | `450 ms` | `<= 600 ms` |
| **Conquista** | `protocol-stamp` | `.protocol-badge` (`send.css`) | `260 ms` | `180 ms` | `440 ms` | `<= 600 ms` |
| **Conquista** | `send-deal` (leque `FAN_LIMIT = 5`) | `.fan-card` (`calc(.04s + var(--i, 0) * 35ms)`) | `360 ms` | `180 ms` (`i = 4`) | `540 ms` | `<= 600 ms` |
| **Conquista** | `send-ring-turn` | `.send-art-pitch .pitch-ring` (`send.css`) | `560 ms` | `40 ms` | `600 ms` | `<= 600 ms` |

### 2.6. Gating Estrito de Entrada (`useJustSelected`) e Placar Mascarado (`useScoreDirection`)

Ao abrir uma seleção ou `LegendGallery` com dezenas de figurinhas já salvas em `localStorage`, **nenhum cartão pode reanimar no mount**.

1. **`useJustSelected(selected, itemKey)` (`src/escolher/shared.tsx`)**: deriva `fresh` durante o próprio render (sem `useEffect` extra). Se o componente monta já selecionado ou troca de `itemKey`, retorna `false`. Somente quando o mesmo `itemKey` transita de `false -> true` retorna `true`, ativando `data-just-selected="true"`.
   - O oráculo em `tests/motion-invariants.test.ts` exige que **toda** regra CSS que referencie `sticker-paste`, `sticker-flap-seal` ou `foil-sweep` contenha `[data-just-selected="true"]` no seletor.
2. **Placar Mascarado (`.top-list b > .score-digit`)**: a pílula externa `.top-list b` permanece estacionária com `overflow: hidden` e `font-variant-numeric: tabular-nums` (auditado por teste), enquanto apenas o `<span key={listBadge} className="score-digit" data-dir={badgeDir}>` desliza verticalmente (`±55%`) por `160 ms`.

### 2.7. Isolamento Touch (`@media (hover)`) e Acessibilidade Vestibular (`prefers-reduced-motion`)

- **Prevenção de Hover Preso no Touch:** envolva efeitos de hover visual em `@media (hover: hover)` (e efeitos dependentes de cursor fino em `@media (hover: hover) and (pointer: fine)`). Em controles persistentes (`.search-trigger`, `.team`, `.stepper-btn`), mantenha neutralização explícita em `@media (hover: none)` (`src/escolher/style.css`).
- **Desligamento Global Obrigatório (`src/escolher/style.css`):**
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
  ```
  Complemente sempre no JavaScript consultando `window.matchMedia('(prefers-reduced-motion: reduce)').matches` antes de iniciar `requestAnimationFrame` especular (`useFoilPointer`), `document.startViewTransition` (`openAlbumPage`) ou `scrollTo({ behavior: 'smooth' })` (`jumpToAlbumGroup`).

---

## 3. Padrões React 19, DOM e Memória em Catálogos de 1.000+ Cromos

### 3.1. Brilho Especular Físico Zero-Render (`useFoilPointer` + `requestAnimationFrame`)

Em `LegendGallery.tsx` (80 variantes por Copa) e `SendHero.tsx` (`.fan-card`), rastrear `onPointerMove` com `useState` causaria 60–120 reconciliações React por segundo. O hook `useFoilPointer` (`src/escolher/shared.tsx`) opera 100% fora da árvore React:

```tsx
// Padrão real em src/escolher/shared.tsx
export function useFoilPointer<T extends HTMLElement>(selector: string) {
  const rafRef = useRef(0);
  const activeRef = useRef<HTMLElement | null>(null);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  function onPointerMove(event: PointerEvent<T>) {
    if (event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = (event.target as HTMLElement | null)?.closest<HTMLElement>(selector) ?? null;
    if (activeRef.current) {
      if (activeRef.current !== card) delete activeRef.current.dataset.foil;
    }
    activeRef.current = card;
    if (!card) return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect();
      if (!rect.width) return;
      if (!rect.height) return;
      const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      card.style.setProperty('--foil-x', x.toFixed(3));
      card.style.setProperty('--foil-y', y.toFixed(3));
      card.dataset.foil = '1';
    });
  }
  // onPointerLeave cancela o rAF e limpa delete activeRef.current.dataset.foil
}
```

- **Delegação única:** 1 listener no `<ul className="legends-grid">` ou `<div className="send-fan">`, zero listeners individuais por cartão.
- **Coalescência por frame:** `cancelAnimationFrame` descarta eventos intermediários de mouses `250–1000 Hz`, medindo `getBoundingClientRect()` no máximo 1 vez por quadro.
- **Composição GPU:** o brilho `radial-gradient` no `::after` / `::before` move-se via `transform: translate3d(calc((var(--foil-x, .5) - .5) * 65%), calc((var(--foil-y, .5) - .5) * 65%), 0)` apenas sob `@media (hover: hover) and (pointer: fine)`.

### 3.2. Cache `WeakMap` das 58 Seleções (`country-themes.ts`) e Memoização Cirúrgica

- **`WeakMap` de Custom Properties (`src/escolher/country-themes.ts`):** `getCountryStyle(theme)` memoriza em `styleCache = new WeakMap<TeamPaletteTokens, CSSProperties>()` o objeto de 15 variáveis `--team-*` para cada uma das 58 seleções (e `SPECIALS_THEME`). Isso garante **identidade referencial estável (`===`)** entre renders e zero pressão no Garbage Collector ao rolar listas com bandeiras e cartões temáticos.
- **`WeakMap` de Resolução de Fotos (`src/escolher/photos.ts`):** `photoSourceCache = new WeakMap<StickerItem, StickerPhotoSources | null>()` evita recomputar URLs, versões e `srcSet` a cada render de `StickerPhoto`/`StickerThumb`.
- **Comparadores `React.memo` por Fatia de Estado:** em `LegendRow` (`CatalogCards.tsx`) e `LegendAllCard` (`LegendGallery.tsx`), nunca invalide todos os 20 craques quando o cliente marca 1 figurinha. Os comparadores `legendRowPropsEqual` e `legendAllCardPropsEqual` iteram apenas as 4 `variants` daquele atleta (`(prev.selection[variant.id] ?? 0) !== (next.selection[variant.id] ?? 0)`), combinados com callbacks estabilizados por `useRef` (`selectionRef` em `main.tsx`, `toggleRef` e `onUpdateRef` em `LegendGallery.tsx`).

### 3.3. Carregamento Híbrido: `SearchDialog` Síncrono vs `React.lazy` Secundário

| Superfície | Estratégia de Montagem | Motivo Técnico (iOS Safari / TTI / Memória) |
| :--- | :--- | :--- |
| **`SearchDialog`** (`main.tsx`) | **Import síncrono e `<dialog>` montado no Passo 1** | No iOS Safari, o teclado virtual só abre se `dialog.showModal()` + `inputRef.current.focus()` executarem na **mesma pilha síncrona do gesto de toque**. Um `import()` assíncrono perde o user-activation token e bloqueia o foco/teclado. |
| **Corpo interno do `SearchDialog`** | Gating `{isOpen ? ... : null}` + `useDeferredValue(text)` | Enquanto fechado (`isOpen === false`), renderiza apenas o `<header>` enxuto e **não executa** `searchPalette()` nem monta listas DOM. Quando aberto, `useDeferredValue(text)` mantém a digitação livre de engasgos. |
| **`LegendGallery`** (`CatalogStep.tsx`) | `React.lazy` + `<Suspense>` | Isola os 482 LOC de grade 2×2/single e seletores de raridade até o usuário abrir a aba `Legends`. |
| **`ReviewStep`, `SendStep`, `IntakeDialog`** (`main.tsx`) | `React.lazy` + `<Suspense>` | Retira todo o código dos Passos 2 e 3 (incluindo `send.css`, `SendHero`, `OrderConfirmation` e parser de lote) do bundle crítico inicial do Passo 1. |
| **Listas longas (`StickerRow` / `LegendRow`)** | Paginação `PAGE_SIZE = 36` (`GROUP_PREVIEW_LIMIT = 5` na busca geral) | Limita o número de nós DOM simultâneos sem precisar de virtualização com alturas fixas frágeis para leitores de tela. |

### 3.4. View Transitions Seguras sem Layout Thrashing (`startViewTransition` + `flushSync`)

Em `openAlbumPage` (`src/escolher/CatalogStep.tsx`), o morph da bandeira entre a grade de seleções e o `CountryHero` (`view-transition-name: country-flag-morph` em `country-themes.css`) segue 4 regras estritas:

1. **Unicidade de `view-transition-name`:** antes de chamar `document.startViewTransition`, limpe qualquer `[data-vt-morph]` residual em `workspaceRef.current` e marque exclusivamente `.team[data-team-code="<codigo>"]` com `data-vt-morph="true"`. Dois elementos visíveis com o mesmo `view-transition-name` abortam a transição no navegador.
2. **`flushSync` + Alinhamento Síncrono de Scroll:** dentro do callback de `startViewTransition`, chame `flushSync(commit)` seguido imediatamente de `alignResultHeading(resultHeadingRef, true)` (`window.scrollBy({ ..., behavior: 'auto' })` + `heading.focus({ preventScroll: true })`). Assim o snapshot `::view-transition-new` já é capturado na posição final de rolagem, sem salto visual pós-animação.
3. **Orçamento Curto no CSS (`country-themes.css`):** `::view-transition-old(root)` / `new(root)` em `180 ms` e `::view-transition-group(country-flag-morph)` em `220 ms`, encapsulados em `@media (prefers-reduced-motion: no-preference)`.
4. **Fallback Limpo:** verifique suporte da API, `prefers-reduced-motion` e proteja a chamada com `try/catch`, limpando `setMorphTeam(null)` em `vt.finished.catch(() => {}).finally(...)`.

```tsx
function canRunViewTransition(isTeamMorph: boolean): boolean {
  if (!isTeamMorph) return false;
  const doc = document as Document & { startViewTransition?: unknown };
  if (typeof doc.startViewTransition !== 'function') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
```

---

## 4. Orçamento de Assets, Fontes, Imagens e Bundle Estático (Vite 8 / Rolldown)

### 4.1. Fontes Self-Hosted WOFF2 (`public/fonts/`, Zero Google Fonts CDN)

É proibido adicionar `@import` externo de fontes ou tags `<link>` para `fonts.googleapis.com` / `fonts.gstatic.com` (elimina DNS/TLS extra, FOUT tardio e falhas offline).

| Arquivo em `public/fonts/` | Família & Peso | Tamanho | Estratégia de Carregamento |
| :--- | :--- | :--- | :--- |
| `space-grotesk-latin-700.woff2` | `'Space Grotesk'` `700` (`--ac-font-display`) | `12,5 KB` | **Único `<link rel="preload" as="font" type="font/woff2" crossorigin />`** em `escolher/index.html` e `admin/precos/index.html` |
| `plus-jakarta-sans-latin-400.woff2` | `'Plus Jakarta Sans'` `400` (`--ac-font-sans`) | `11,5 KB` | `@font-face` sob demanda (`font-display: swap`) |
| `plus-jakarta-sans-latin-500.woff2` | `'Plus Jakarta Sans'` `500` (`--ac-font-sans`) | `12,0 KB` | `@font-face` sob demanda (`font-display: swap`) |
| `plus-jakarta-sans-latin-600.woff2` | `'Plus Jakarta Sans'` `600` (`--ac-font-sans`) | `11,9 KB` | `@font-face` sob demanda (`font-display: swap`) |
| `plus-jakarta-sans-latin-700.woff2` | `'Plus Jakarta Sans'` `700` (`--ac-font-sans`) | `12,0 KB` | `@font-face` sob demanda (`font-display: swap`) |

- Mantenha `font-synthesis: none` no `:root` (`src/escolher/style.css`) para impedir itálicos/negritos falsos sintetizados pelo navegador, e `font-variant-numeric: tabular-nums` em `.code`, `.album-code`, `.top-list b`, `.send-stats dd` e contadores para **zero jitter horizontal**.
- Não adicione novos `<link rel="preload">` de fontes: pré-carregar 5 arquivos WOFF2 simultaneamente compete por banda com o chunk inicial de JS/CSS no slow-start de redes móveis 4G.

### 4.2. Imagens responsivas, reserva de espaço e prefetch (`photos.ts` + `StickerPhoto.tsx`)

1. **Tiers de Resolução por Coleção (`src/escolher/photos.ts`):**
   - **Legends HD (Copas 2026 e 2022):** geradas via `npm run legends:import` (`scripts/import-legends-hd.mjs`) em `public/fotos/thumb/<id>.webp` (`240w`), `public/fotos/md/<id>.webp` (`480w`) e `public/fotos/<id>.webp` (`1080px`).
     - Na grade 2×2 (`LegendVariantButton`), use `sizes="(max-width: 679px) 19vw, 112px"`: em `390px`, `19vw` equivale a `~74px` (`222px` em `3x DPR <= 240w`), impedindo que celulares Retina baixem `md` (`480w`) sem ganho perceptível.
     - Na visão de cor única (`LegendSingleButton`), use `sizes="(max-width: 679px) 41vw, 230px"`, promovendo automaticamente para `480w` onde a arte aparece grande.
   - **Copa 2022:** miniatura local `/fotos/thumb/<id>.webp` (`128×169`, `~5,2 KB`) com fallback `/fotos/<id>.webp`.
   - **Copa 2026:** CDN Cloudflare `https://imagens.arenacards.com.br` (aquecida por `dns-prefetch` + `preconnect` em `escolher/index.html`) unificada em `/cdn-cgi/image/width=112,quality=72,format=auto` (AVIF `~3–6 KB`), evitando fragmentar o cache de borda em múltiplas larguras.
   - **Copa 2018:** sem foto individual (`resolveStickerPhoto` retorna `null`; `StickerPhoto` não renderiza caixa vazia e `AlbumTile` aplica `.no-photo`).
2. **Reserva Geométrica (`CLS = 0.00`):**
   - Toda `<img>` em `PhotoImage` (`src/escolher/StickerPhoto.tsx`) recebe `width={dims.width}` e `height={dims.height}` de `photoDimensions(sticker)` (`288×334` álbuns, `240×320` Legends, `128×169` 2022, `112×149` 2026), contida em `.photo-frame { aspect-ratio: 3 / 4 }` (ou `.photo-frame.sideways { aspect-ratio: 1 }` quando `Math.abs(photoRotation(sticker)) === 90`).
3. **Orçamento de Dobra (`eager` vs `lazy`) e Cache Anti-Flicker:**
   - Apenas os itens da 1ª dobra recebem `eager={true}` (`index < 12` em `CatalogStep.tsx`; `index < 4` na grade 2×2 ou `index < 6` no modo single em `LegendGallery.tsx`, com `priority="high"` restrito a `index < 2`).
   - Todos os demais cromos usam `loading="lazy"` e `decoding="async"`.
   - `loadedPhotoUrls` (`MAX_CACHED_URLS = 1500`) registra URLs já decodificadas para que, ao alternar entre grade/lista ou revisitar uma seleção, `PhotoImage` comute para `loading="eager"` sem piscar. `failedPhotoUrls` (`FAILED_URL_TTL_MS = 60_000`, limpo no evento `'online'`) evita cascatas de 404.
4. **Prefetch em Idle Consciente de Rede (`prefetchStickerPhotos`):**
   - Agendado via `requestIdleCallback` (fallback `setTimeout`), aborta imediatamente se `navigator.connection.saveData === true` ou `effectiveType` for `'slow-2g'` / `'2g'`.
   - Limita fila (`MAX_PREFETCH_QUEUE = 48`), concorrência (`1..6`) e usa `fetchPriority = 'low'` exatamente sobre `preferredPhotoUrl(sticker)` para nunca baixar uma variante diferente da consumida pelo `<img>`.
5. **Cache-Busting Determinístico:**
   - Ao regerar artes mantendo o mesmo nome de arquivo em `public/fotos/` ou no R2, incremente o sufixo `?v=` em `src/escolher/photos.ts` (ex.: `.webp?v=hd1` nas Legends e `?v=2` em `VERSIONED_2026_CODE`).

### 4.3. Code-Splitting Determinístico (Vite 8 / Rolldown) e Resiliência Offline-First

`vite.config.ts` compila as duas entradas (`escolher/index.html` e `admin/precos/index.html`) com `target: 'es2022'` e separa 3 chunks estáveis de cache longo em `rolldownOptions.output.codeSplitting.groups`:
- **`vendor`**: `react`, `react-dom` e `lucide-react`.
- **`catalog-data`**: `catalog.generated.json`, `cloudflare-2026.json`, `photo-captions.json` e `src/data/*`.
- **`flags`**: SVGs/módulos de bandeiras em `src/escolher/flags/*`.

**Invariantes Offline-First e Degradação Graciosa:**
- **Boot instantâneo sem rede:** `createRoot(root).render(...)` monta o catálogo inteiro a partir de `catalog-data` local e `localStorage` (`arenacards:lista-do-cliente:v1` protegido por `try/catch`, `StorageBadge` e fallback `<textarea readOnly>` quando `navigator.clipboard.writeText` falha).
- **Preços não-bloqueantes (`PricesContext.tsx`):** em `?canal=ml` (`onlyCopy === true`), `PricesProvider` retorna imediatamente no `useEffect` (**zero** requisições HTTP). No canal direto, carrega primeiro o snapshot estático `/precos.snapshot.json` e só depois revalida `/api/precos` com `AbortController` (`LIVE_PRICES_TIMEOUT_MS = 3500`), mantendo o snapshot se offline.
- **APIs de entrega e pedido sempre opcionais/progressivas:** `/api/prazo-entrega` e `/api/solicitar-contato` (`DIRECT_REQUEST_TIMEOUT_MS = 15_000`, idempotência via `buildIdempotencyKey` em `src/escolher/delivery.ts`) nunca bloqueiam a jornada; se indisponíveis, o cliente conclui normalmente copiando ou enviando a lista formatada.

### 4.4. Protocolo de Verificação Determinística (PowerShell 5.1)

Execute sempre os gates próprios de `ArenaCardsEscolher` (o `check:fast` da raiz do projeto não cobre `apps/`):

```powershell
# 1. Auditoria instantânea (< 1s) de UI, UX, Acessibilidade e Orçamento Compositor-Only

> Referência de movimento. Exemplos com `AlbumGroups`, `LegendGallery` ou `SendHero` descrevem versões anteriores, não pontos de entrada atuais. Consulte `CatalogCards.tsx`, `OrderConfirmation.tsx` e os [testes de movimento](../../../../tests/motion-invariants.test.ts) antes de alterar o CSS.
node .agents/skills/ui-ux-arenacards/scripts/audit-ui-ux-perf.mjs
npm run check:all
```
