# ArenaCardsEscolher — engenharia

Trabalhe na raiz deste repositório independente. Antes de editar, leia o [guia de manutenção](docs/manutencao.md). Para sessão, autorização, importação ou endereço, confira o [contrato de contas](server/accounts/README.md) e a [operação](docs/plano-acesso-whatsapp-crm.md). Para frete e contato consulte [serviços](docs/servicos.md).

## 1. Escopo

SPA estática Vite 8, React 19, TypeScript strict, CSS puro e lucide-react. Use os tokens atuais e [GEMINI.md](GEMINI.md). Serviços Node 24 separados: preços 3202, contas 3203 e comércio 3204. Não imponha login, banco ou rede para escolher, revisar ou copiar após o carregamento. Mostre falhas de serviços opcionais explicitamente.
Use npm e os scripts locais. Preserve bancos, sessões, credenciais e arquivos não rastreados. Não versionar dados de clientes, fotos privadas, chaves ou configurações reais. Não execute importações, deploy, rollback ou mutações operacionais sem autorização.

## 2. Invariantes Inegociáveis de Negócio e Contratos

1. **Compliance Mercado Livre (`?canal=ml`):**
   - Em `src/escolher/main.tsx`, `onlyCopy` (`isMercadoLivreChannel(window.location.search)`) **deve ocultar 100% de links externos, WhatsApp (`https://wa.me/`), telefones, Pix ou preços promocionais fora do ML**. Testar também `?canal=%20ML%20`: normalizar caixa e espaços. Não montar a conta nem disparar chamadas de conta, preços ou venda direta nesse canal. Violar isso expõe as contas do Mercado Livre a moderação por evasão.
2. **Persistência Resiliente (`localStorage`):**
   - Manter a chave `'arenacards:lista-do-cliente:v1'` (`Record<string, number>`, quantidades inteiras `1..99`) e os IDs de catálogo (`2026-BRA1`, `2026-LM` para Legend `base`/Lilás, `2026-LM-ouro` para variações `bronze`/`prata`/`ouro`). Nunca quebrar listas já salvas no navegador de clientes.
   - Preservar `try/catch` em `readSelection`/`saveSelection` e o fallback manual de cópia (`copyStatus === 'manual'` com `<textarea readOnly>`) para WebViews que bloqueiam `localStorage` ou `navigator.clipboard`.
3. **Contrato Textual de Exportação (`formatRequest`):**
   - Manter o formato gerado em `src/escolher/selection.ts` (`Olá, ArenaCards! Gostaria de cotar estas figurinhas:` agrupado por `Copa 2026:` / `Copa 2022:`, mantendo o nome completo com `(Extra Sticker Legend) · <Cor>` na saída textual mesmo que `displayName()` oculte o sufixo na tela).
4. **Fonte pública:** [catálogo](catalog/README.md) e parser são locais. Preserve IDs, edições, ordenação, variantes e formato da lista. Nunca incorpore saldo ou custo.
5. **Operação:** siga [deploy](docs/deploy.md); validar separadamente site, preços, contas e comércio. O site não publica serviços ou dados.
6. **Invariantes de Movimento e Compositor (`tests/motion-invariants.test.ts`):**
   - Zero bibliotecas externas de animação. `@keyframes` restritos a `transform`/`opacity`; zero animações `infinite` ociosas (permitido apenas em `[aria-busy="true"]`); zero `transition` de layout ou `box-shadow`; zero `filter: blur(` ou `backdrop-filter`; orçamento `<= 200 ms` em ações repetitivas e `<= 600 ms` total; "Colar o Cromo"/`foil-sweep` restritos a `data-just-selected="true"` (zero reanimação no mount) e `@media (prefers-reduced-motion: reduce)` global.

7. **Identidade, privacidade e entrega:**
   - Sem provedor de autenticação ou envio automático. O WhatsApp identifica a solicitação, não o titular. Emissão e revogação somente pelo operador. Não fundir candidatos nem liberar histórico por telefone, documento, endereço ou nome coincidente.
   - Preservar verificação de origem, sessão e proprietário, código de uso único, invalidação de sessão, separação de chaves, sigilo dos registros e distinção entre sugestão importada e endereço confirmado. Não expor credenciais ou dados do CRM em `VITE_*`, logs, URLs, Web Storage, fixtures ou arquivos públicos.
   - Testar apenas com dados fictícios e base isolada. `accounts:operator:prod` opera a base real. Não enviar mensagens, emitir códigos reais ou republicar a carga para validar a interface.

8. **Meu álbum é o espelho do exemplar físico.** Manter `arenacards:meu-album:v1` (`edition` e `counts` por ID) separado da lista de compra. Apenas marcação explícita altera as coladas. Repetidas, extras e pedidos não contam para a conquista. A edição da loja não troca a do álbum. Validar a última figurinha, desfazer e recarregar conforme [manutenção](docs/manutencao.md).

---

## 3. Identidade Visual Oficial (ArenaCards T2 v2)

- **Fonte da verdade:** `src/escolher/ArenaCardsMark.tsx`, `src/escolher/style.css` e `public/`. Marca = Cromo Descolado (Verde Arena `#0F3527` + canto Ouro). O canto dourado **nunca** representa erro: erro/destrutivo usa `--ac-feedback-danger` (vermelho).
- **Tokens:** `src/escolher/style.css` declara `--ac-*` no `:root` e mantém os nomes curtos legados (`--ink`, `--forest`, `--lime`...) como **aliases**. Cores de conteúdo (`--team-*`, bandeiras, camisas, raridades de `legends.css`, `main[data-edition]`) **não são marca: não tocar**.
- **Marca no header:** `src/escolher/ArenaCardsMark.tsx` (preservar o SVG oficial). É decorativa e **nunca** link (invariante `?canal=ml`).
- **Fontes self-host (sem CDN):** `public/fonts/` — Space Grotesk 700 (só títulos; único `preload` em `escolher/index.html`) e Plus Jakarta Sans 400/500/600/700, `latin`, `font-display: swap`, licença OFL em `public/fonts/OFL-*.txt`. Proibido voltar a `@import` de Google Fonts.
- **Assets públicos:** `public/favicon.svg|ico`, `apple-touch-icon.png`, `og-1200x630.png` (`og:image` absoluto em `https://arenacards.com.br/`), `icons/*` e `manifest.webmanifest`; todos servidos na raiz (`location / { try_files $uri =404; }` no Nginx). Não adicionar assets de marca sem necessidade (orçamento de peso).

## 4. Verificações

- `npm run check:fast`: tipos, docs, catálogo e suíte. `npm run check:all`: inclui os builds de site, serviços e captura. Cadastre novos testes no pacote.
- Em localhost, valide teclado, foco, rolagem, console, fotos e cópia sem rede (390×844 e 1440×900). Cubra /escolher/, ?canal=ml, ?canal=%20ML%20 e /admin/precos/. No canal ML confira também ausência de chamadas proibidas.
- Use fixtures isoladas. Não exiba dados pessoais em logs, capturas, exemplos ou memória. Contexto de memória: workspace default, projeto ArenaCardsEscolher.

## 5. Manter os contratos nas próximas alterações

- Aplicativo: inclua novas suítes no comando `test` do [pacote](package.json). Quando alterar conta ou preços no servidor, valide também `npm run build:accounts` ou `npm run build:server`, respectivamente. O build Vite não compila as APIs.
- Interface: teste visitante e cliente, indisponibilidade da API e canal ML nas duas larguras. Com conta, confira também a entrega após sair ou trocar de sessão. Intercepte integrações de escrita no ensaio local.
- Rotas, banco, flags, importação ou publicação: atualize o documento dono do contrato e os exemplos no mesmo trabalho. Diferencie o que já foi publicado de estudos e planos. Antes de uma mudança no banco, planeje compatibilidade, migração e restauração testada em cópia isolada.
- Para documentos deste pacote, execute `npm run docs:check` nesta pasta e confira as orientações contra os arquivos alterados. A checagem automática não verifica o servidor ativo, o conteúdo de links externos nem o sentido das instruções.
