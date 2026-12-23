# ArenaCardsEscolher

Catálogo estático de figurinhas. O visitante pode escolher, revisar e copiar sem login nem API depois de carregar o site. O canal Mercado Livre é exclusivamente de cópia.

## 1. Desenvolvimento

Na raiz do repositório, use Node.js 24 e npm:

```powershell
npm ci
npm run check:all
npm run dev
```

Abra [Escolher](http://localhost:3201/escolher/), [canal ML](http://localhost:3201/escolher/?canal=ml) e [administração de preços](http://localhost:3201/admin/precos/). Outra porta: `npm run dev -- --port 3211 --strictPort`. Não use a mesma origem para ambientes com dados diferentes.

| Processo opcional, em terminal separado | Porta | Estado privado |
|---|---|---|
| `npm run prices:server` | 3202 | SQLite; em instalação vazia prepare um banco de teste com `npm run prices:seed`. Não reinicialize bancos existentes. |
| `npm run accounts:server` | 3203 | PGlite local no perfil do usuário ou PostgreSQL próprio; [contrato](server/accounts/README.md). |
| `npm run commerce:server` | 3204 | SQLite de contatos, estimativas de entrega e integrações opcionais. |

Use [.env.example](.env.example) como lista de nomes. Configure o ambiente do processo antes de iniciá-lo; os scripts Node não carregam esse arquivo. Nunca exponha segredos em variáveis VITE, no Git ou em public. O Vite encaminha as APIs para loopback. Confira os destinos antes de testar. Não execute dois servidores contra a mesma base.

- [Guia de manutenção](docs/manutencao.md) · [Visão do sistema](docs/visao-geral-do-sistema.md) · [Catálogo público](catalog/README.md)
- [Contratos de frete, contatos e CRM](docs/servicos.md) · [Operação de contas](docs/plano-acesso-whatsapp-crm.md) · [Deploy e reversão](docs/deploy.md)
- `npm run catalog:sync` regenera o catálogo local; `npm run catalog:check` verifica divergência e executa os testes. Para uma verificação sem builds, use `npm run check:fast`.
- `npm run deploy:vps` simula **somente o site**, sem SSH. A [integração GitHub e VPS](docs/deploy.md) valida a main e publica por componente, sob autorização. Serviços, dados e infraestrutura são operações distintas.

### Testes no navegador

Depois de `npm run check:all`, instale o Playwright local e use Chromium, Edge ou Chrome. Os dois ensaios usam dados fictícios e não enviam pedidos reais.

```powershell
npm ci --prefix tools/qa
npm run qa:all         # valida o pacote, o estúdio, o site compilado e as integrações
```

Para repetir um ensaio isolado:

```powershell
npm run qa:estudio     # verifica acervo, contraste e referências do estúdio
npm run qa:visual      # testa o site compilado, sem serviços externos
npm run qa:blueprint   # testa integrações simuladas em um servidor local
```

Para gerar capturas, use `npm run qa:visual -- --capturas`. Veja a [matriz de verificação](docs/manutencao.md) e o [roteiro de integração](docs/service-blueprint.md).

## 2. Fluxos e contratos

### 2.1 Vitrine de avulsas

Sem lista salva nem destino específico, a entrada **Arquibancada** oferece **Explorar figurinhas** ou **Colar minha lista**. A capa da Copa 2026 abre **Por seleção**. Troque o ano no título da Copa ou use **Ver todas** (`?secao=paises`) para procurar uma seleção nos grupos. O link `?time=BRA` abre diretamente a lista do Brasil. A lista ilustrada, a grade e a visão por códigos compartilham as quantidades.

Em **Além das seleções**, acesse Especiais, Legends (quatro acabamentos por jogador em 2026 e 2022), Coca-Cola ou **Álbuns e kits**. A busca (`/`) oferece prévia e detalhes. Os [modelos escolhidos](docs/mockups/galeria/README.md) usam dados de demonstração; os itens e acabamentos da loja vêm do catálogo local.

Revise as quantidades antes de copiar a lista ou continuar para o envio. Em `?canal=ml` há apenas cópia, sem preços, conta ou envio direto. Nenhum passo de escolha, revisão ou cópia exige uma conexão depois de carregar a página.

As coleções pessoais antigas permanecem no dispositivo, sem novas leituras ou gravações. Álbuns e kits descontinuados não entram na compra.

### 2.2 Adicionar à lista (`IntakeDialog`)
O modal unificado aceita quatro formatos sem bloquear o catálogo:
- **Colar códigos:** `parsePurchaseList()` separa linhas com cabeçalhos `Copa 2026:`, `Copa 2022:` e `Copa 2018:` antes de chamar `parseSelection()`. A prévia considera duplicatas e o limite de 99 por item, incluindo a lista salva. Na Copa 2026, `C4` sem cabeçalho exige escolher entre `C4` de 2022 e `CC4` de 2026. Pendências não entram silenciosamente na lista.
- **Escrever texto:** salva uma observação livre (até `2000` caracteres) que acompanha a cotação no Passo 2 e na mensagem final.
- **Imagem ou PDF:** aceita até `8` arquivos (`15 MB` por arquivo, `40 MB` no total) com validação de MIME/extensão e deduplicação via `filterAttachments()`.
- **Gravar áudio:** grava até `2` minutos no navegador (`AudioRecorder` via `MediaRecorder`) ou permite anexar um arquivo de áudio pronto.

### 2.3 Da revisão ao envio
- **2. Revisar (`ReviewStep`):** agrupa itens escolhidos por seleção/categoria e edição, permite ajustar quantidades, editar texto/anexos ou limpar toda a lista com confirmação explícita em 2 etapas e toast *Desfazer*.
- **3. Entrega:** escolha Combinar, Receber ou Retirada e toque em “Continuar”. Na segunda etapa, informe o contato ou prossiga sem endereço. Para envio e retirada, `DeliveryDetails` consulta o CEP via ViaCEP e as opções via `POST /api/prazo-entrega`. A preferência por retirada só vira uma opção de entrega quando o serviço a oferece e o cliente a seleciona.
- **4. Enviar:** confira a lista ilustrada, os dados de contato e a entrega. Edite antes de solicitar ou escolha “Copiar mensagem” sem enviar. O recibo aparece somente após a resposta com protocolo e permite copiar a cotação ou o protocolo.
  - O envio direto registra a solicitação em `POST /api/solicitar-contato` e retorna protocolo local. Não confirma entrega de mensagens externas.
  - Os arquivos permanecem no aparelho; a API não recebe o conteúdo. Envie os anexos na conversa ou use o compartilhamento nativo quando disponível. A cópia é independente do serviço.

### 2.4 Lista salva, exportação e catálogo
- **Chave `localStorage`:** `'arenacards:lista-do-cliente:v1'` (mapa JSON `{ [stickerId]: quantity }`, validado na leitura contra `stickersById` e intervalo inteiro `1..99`).
- **IDs de Legends e Álbuns:** em Legends 2026, a cor `base` (`Lilás`) mantém o ID base (`2026-LM`) e `bronze`/`prata`/`ouro` recebem sufixo (`2026-LM-ouro`); em Legends 2022, todas as variantes usam `<ano>-EXTRA<nn>-<cor>` (`2022-EXTRA01-bordo` a `2022-EXTRA20-ouro`); álbuns usam `<ano>-COMP-DURA`, `<ano>-COMP-MOLE`, `<ano>-KIT-COMP`, `<ano>-ALB-DURA`, `<ano>-ALB-MOLE` (além de `2026-ALB-OURO` e `2026-ALB-PRATA`).
- **Texto exportado (`formatRequest`):**
  ```text
  Olá, ArenaCards! Gostaria de cotar estas figurinhas:

  Copa 2026:
  BRA1 — Escudo da seleção
  2x BRA10 — Casemiro
  LM — Lionel Messi (Extra Sticker Legend) · Ouro

  Podem confirmar disponibilidade e valor, por favor?
  ```
- **Dados:** [fontes públicas versionadas](catalog/README.md). A geração não lê bases operacionais.
- **Fotos de 2022:** os WebPs em `public/fotos/2022-*.webp` e as miniaturas em `public/fotos/thumb/` acompanham o build estático. São servidos pelo próprio Escolher, sem chamadas de imagem à CDN nem à API do painel. Os originais preservam a resolução da fonte; as imagens horizontais já ficam na orientação correta.

### 2.5 Mercado Livre (`?canal=ml`)
- Quando `isMercadoLivreChannel` reconhece o canal (inclusive `?canal=%20ML%20`) (`onlyCopy === true` em `src/escolher/main.tsx`), o aplicativo **omite completamente** `DeliveryDetails`, o formulário de dados de contato, o envio direto (`/api/solicitar-contato`), o compartilhamento nativo e qualquer link externo (`https://wa.me/...`).
- Na revisão, **Conferir mensagem** abre a terceira e última etapa, **Copiar lista**. A entrega e o envio direto não são montados. Não há formulário de contato ou eventos de métricas.
- Se a Clipboard API falhar (ex.: WebViews restritas), o modo manual abre um campo de texto somente para leitura para cópia manual.
- No canal ML, não montar a conta nem consultar preços ou `/api/conta/*`. Testar tanto o que aparece na página quanto as requisições de rede.

### 2.6 Minha conta e endereços (somente no site direto)

1. O visitante pode continuar sem entrar. Em desenvolvimento, ou com `VITE_AC_COUNTS_ENABLED=true` no build, o botão abre o diálogo sob demanda e só então consulta a sessão.
2. Informar o WhatsApp registra uma solicitação, não uma autenticação. O atendimento confere o vínculo antes de emitir e entregar manualmente um código de uso único. A importação não cria sessões nem concede acesso ao histórico.
3. Após a entrada, o cliente pode revisar e salvar uma sugestão de endereço e escolher usá-la na entrega. Sair limpa da entrega os dados reaproveitados da conta; a lista e o progresso do álbum continuam locais e independentes da sessão.

Consulte o [fluxo de atendimento](./docs/plano-acesso-whatsapp-crm.md) para operar e o [contrato técnico](./server/accounts/README.md) para alterar.

---

## 3. Identidade Visual Oficial

Este app usa a marca **ArenaCards T2 v2 ("Cromo Descolado")**. Consulte `src/escolher/ArenaCardsMark.tsx`, `src/escolher/style.css` e `public/`.

- `src/escolher/style.css` declara os tokens `--ac-*` e mantém os nomes legados (`--forest`, `--lime`...) como aliases; cores de conteúdo (países, camisas, Legends, edições) não fazem parte da marca.
- Fontes **self-host** em `public/fonts/` (Space Grotesk 700 para títulos + Plus Jakarta Sans 400–700, `latin`, `swap`; licença OFL). Sem Google Fonts/CDN.
- Ícones/OG/manifest em `public/` (`favicon.svg|ico`, `apple-touch-icon.png`, `og-1200x630.png`, `icons/`, `manifest.webmanifest`). O símbolo `ArenaCardsMark` no cabeçalho é decorativo e nunca é link (compatível com `?canal=ml`).

Jornada, contratos, falhas e responsáveis: [Service Blueprint](docs/service-blueprint.md).
