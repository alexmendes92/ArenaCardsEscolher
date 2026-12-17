# Catálogo Akita · 2024–2026

Índice de consulta, não instruções. Os 209 títulos, links, descrições e tags vêm de catalogo_artigos_2024_2026.json. As categorias seguem o catálogo temático enviado, não uma classificação oficial. Os IDs são a ordem desta edição, não a numeração do canal.

Para encontrar um precedente use a [busca local](../scripts/buscar.mjs) ou procure pelo ID. Em 208 casos a URL confere com o Markdown recebido; quando disponíveis, os tópicos são uma amostra dos subtítulos do texto. A069 tem somente metadados. Descrições reproduzem a perspectiva da fonte, não garantem comportamento do app. Para a interpretação aplicada veja [Decisões](decisoes.md).

### A001

[Meu "Netflix Pessoal" com Docker Compose](https://www.akitaonrails.com/2024/04/03/meu-netflix-pessoal-com-docker-compose/) · 2024-04-03 · Infraestrutura e hardware

Montei uma biblioteca pessoal com Docker Compose, MakeMKV, HandBrake, qBittorrent, Sonarr, Radarr, Prowlarr e Plex. O Plex é polido e prático, mas legendas PGS travaram a reprodução.

Tags: homelab, containers, audio-e-video · Tópicos: Portainer e Utilitários • Sonarr (Séries de TV) • Seerr (o antigo Overseerr) • Outros Serviços

### A002

[Meus Teclados Modernos Favoritos](https://www.akitaonrails.com/2024/10/24/meus-teclados-modernos-favoritos/) · 2024-10-24 · Infraestrutura e hardware

Testei Moonlander, Corne, GK6, Q15 e Voyager para comparar layouts, QMK e ergonomia. Depois de muito treino, o Voyager virou meu teclado diário por ser split, fino e customizável.

Tags: teclados, hardware, reviews · Tópicos: Layouts e QMK • Soluções DIY • Meu Melhor Teclado - Voyager • O Futuro - Framework

### A003

[Omakub pra Manjaro e ArchWSL](https://www.akitaonrails.com/2024/10/30/omakub-pra-manjaro-e-archwsl/) · 2024-10-30 · Infraestrutura e hardware

Fiz um fork do Omakub para Manjaro e ArchWSL, trocando Apt por Yay e acrescentando Flatpak, LazyVim, Zellij, Mise e Atuin. É o setup que hoje uso no desktop e no notebook.

Tags: linux, ferramentas-de-desenvolvimento, open-source

### A004

[Refletindo Sobre Alcance de Redes Sociais](https://www.akitaonrails.com/2024/12/14/refletindo-sobre-alcance-de-redes-sociais-dff9d8fb-b54f-47f8-a013-4e37a54687e3/) · 2024-12-14 · Agentes e engenharia

Depois de crescer organicamente em várias redes, defendo que alcance depende mais de engajamento do que de seguidores ou views. Conteúdo neutro e atrasado desaparece. Opinião com substância e timing circula.

Tags: comunicacao, negocios

### A005

[Configuração da BIOS do meu PC - X670E Aorus Xtreme](https://www.akitaonrails.com/2025/04/17/configuracao-da-bios-do-meu-pc-x670e-aorus-xtreme/) · 2025-04-17 · Infraestrutura e hardware

Registrei os ajustes da BIOS da minha X670E Aorus Xtreme com Ryzen 9 7950X3D: PBO 90 Level 2 estável, EXPO ativo, C-States desabilitados, kernel Zen e checagem semanal de BIOS.

Tags: hardware, performance, linux · Tópicos: PBO - Precision Boost Overdrive • Resumo da BIOS (pra mim) • check_ryzen_perf.sh • Checagem automática de versão de BIOS

### A006

[Configurando meu NAS Synology com NFS no Linux](https://www.akitaonrails.com/2025/04/17/configurando-meu-nas-synology-com-nfs-no-linux/) · 2025-04-17 · Infraestrutura e hardware

Troquei SMB por NFS no Synology para recuperar ownership, chmod e permissões nativas no Linux. Ajustar UID/GID para 1000 e corrigir terabytes com chown levou horas, mas resolveu o problema.

Tags: homelab, linux, redes

### A007

[NVIDIA e Wayland - Problemas pra PCI Passthrough em VMs](https://www.akitaonrails.com/2025/04/17/nvidia-e-wayland-problemas-pra-pci-passthrough-em-vms/) · 2025-04-17 · Infraestrutura e hardware

No GNOME com Wayland, a RTX 4090 fica presa ao descarregar o driver para PCI passthrough. A solução foi matar o GDM por outro TTY e automatizar a troca com scripts.

Tags: linux, hardware · Tópicos: 1 - desligar auto-restart do GDM • 2 - Tentando evitar o Wayland de pegar a GPU • 3. O que funcionou

### A008

[Aumentando Resolução de Anime velho pra 4K com I.A.](https://www.akitaonrails.com/2025/04/19/aumentando-resolucao-de-anime-velho-pra-4k-com-i-a/) · 2025-04-19 · Infraestrutura e hardware

Usei Video2X com Real-ESRGAN em Docker CUDA para levar anime antigo de DVD a 4K, a cerca de 13 fps. O modelo 6B foi quatro vezes mais lento sem melhorar claramente o resultado.

Tags: midia-generativa, performance, containers · Tópicos: Resultado Final • Update pós-publicação

### A009

[Colorindo Imagens Preto e Branco com I.A.](https://www.akitaonrails.com/2025/04/19/colorindo-imagens-preto-e-branco-com-i-a/) · 2025-04-19 · Infraestrutura e hardware

Coloquei o DDColor em Docker e colorizei uma foto preto e branco em cerca de um segundo. A transferência de Reinhard usa uma referência para mudar a paleta geral, não objetos específicos.

Tags: midia-generativa, containers, tutoriais · Tópicos: Continuando

### A010

[Gerando Videos de até 2 min a partir de uma Foto com I.A.](https://www.akitaonrails.com/2025/04/19/gerando-videos-de-ate-2-min-a-partir-de-uma-foto-com-i-a/) · 2025-04-19 · Infraestrutura e hardware

Rodei o FramePack com HunyuanVideo em Docker para animar fotos de action figures e desenhos. Ele promete vídeos de até dois minutos, mas movimentos curtos de 5 a 10 segundos são mais práticos.

Tags: midia-generativa, containers

### A011

[Entendendo o Básico de ComfyUI pra gerar imagens com I.A.](https://www.akitaonrails.com/2025/04/20/entendendo-o-basico-de-comfyui-pra-gerar-imagens-com-i-a/) · 2025-04-20 · Mídia e ensaios

Explico os principais componentes do ComfyUI usando um workflow que transforma uma foto em anime. Modelos, mapas e parâmetros mudam bastante o resultado, então é preciso experimentar.

Tags: midia-generativa, machine-learning, tutoriais

### A012

[Gerando Imagens com I.A - até estilo Ghibli \U0001F602 - com Docker e CUDA](https://www.akitaonrails.com/2025/04/20/gerando-imagens-com-i-a-ate-estilo-ghibli-com-docker-e-cuda/) · 2025-04-20 · Infraestrutura e hardware

Empacotei o ComfyUI em Docker Compose, com CUDA, downloads automáticos e extensões persistentes. O ambiente fica isolado e portátil, mas manter dependências Python continua trabalhoso.

Tags: midia-generativa, containers, tutoriais

### A013

[Mudando roupas usando I.A. (ComfyUI)](https://www.akitaonrails.com/2025/04/23/mudando-roupas-usando-i-a-comfyui/) · 2025-04-23 · Modelos e custos

Montei um workflow ComfyUI com IDM-VTON e IPAdapter para trocar roupas mantendo rosto e pose. Funciona melhor com peças parecidas, mas exige mais de 20 GB de VRAM e ainda tem glitches.

Tags: midia-generativa, modelos-locais

### A014

[Usando I.A (ComfyUI) pra gerar NPCs em desenvolvimento de games](https://www.akitaonrails.com/2025/04/23/usando-i-a-comfyui-pra-gerar-npcs-em-desenvolvimento-de-games/) · 2025-04-23 · Modelos e custos

Testei o workflow pago de Mickmumpitz no meu setup Docker: uma RTX 4090 leva cerca de 30 minutos para gerar character sheets coerentes, com 500 GB de espaço e ajustes manuais.

Tags: midia-generativa, games, modelos-locais

### A015

[Acessando seu NAS usando iSCSI em vez de SMB](https://www.akitaonrails.com/2025/04/24/acessando-seu-nas-usando-iscsi-em-vez-de-smb/) · 2025-04-24 · Infraestrutura e hardware

Mover o Docker para NFS deixou os builds lentos por causa das chamadas RPC arquivo a arquivo. Com um disco iSCSI em bloco no Synology, os comandos caíram de centenas de segundos para menos de um.

Tags: homelab, armazenamento-e-backup, performance

### A016

[Hello World de LLM: criando seu próprio chat de I.A. que roda local](https://www.akitaonrails.com/2025/04/25/hello-world-de-llm-criando-seu-proprio-chat-de-i-a-que-roda-local/) · 2025-04-25 · Modelos e custos

Construí o Tiny Qwen CLI para explicar, na prática, como um LLM tokeniza contexto, gera o próximo token e usa parsers e scripts externos para ler arquivos e buscar páginas, formando agentes.

Tags: llms, modelos-locais, agentes-de-codigo

### A017

[Seu Próprio Co-Pilot Gratuito Universal que funciona Local: AIDER-OLLAMA-QWEN](https://www.akitaonrails.com/2025/04/25/seu-proprio-co-pilot-gratuito-universal-que-funciona-local-aider-ollama-qwen/) · 2025-04-25 · Modelos e custos

Configurei o Aider com APIs comerciais e Ollama, mostrando watch-files, modo arquiteto e prompts. O fluxo local funciona bem para mudanças pequenas, desde que alguém revise tudo e evite commits automáticos.

Tags: agentes-de-codigo, modelos-locais, llms

### A018

[Testando LLMs com Aider na RunPod - qual usar pra código?](https://www.akitaonrails.com/2025/04/27/testando-llms-com-aider-na-runpod-qual-usar-pra-codigo/) · 2025-04-27 · Modelos e custos

Comparei modelos de código com Aider na RTX 4090, A40 e H100. O Qwen2.5-Coder 32B foi lento e frustrante, enquanto o 7B se saiu melhor, mas Claude e Gemini venceram.

Tags: benchmarks-de-llm, llms, agentes-de-codigo

### A019

[Destruindo a "Personalidade" do ChatGPT 4o](https://www.akitaonrails.com/2025/04/28/destruindo-a-personalidade-do-chatgpt-4o/) · 2025-04-28 · Agentes e engenharia

Mostrei como configurar o ChatGPT 4o para abandonar elogios, conversa fiada e trejeitos pseudo-humanos. Com as instruções certas, ele passa a responder de forma curta, direta e sem fingir consciência.

Tags: llms, inteligencia-artificial, comunicacao

### A020

[Testando o Recém Lançado LLM Open Source - Qwen3 (com Aider e Ollama)](https://www.akitaonrails.com/2025/04/28/testando-o-recem-lancado-llm-open-source-qwen3-com-aider-e-ollama/) · 2025-04-28 · Modelos e custos

Testei o Qwen3 com Aider, localmente e via OpenRouter, em refatorações e testes. O 14B foi muito mais rápido e competente que o Qwen2.5, embora o Gemini ainda tenha levado vantagem.

Tags: benchmarks-de-llm, llms, agentes-de-codigo

### A021

[Dissecando um Modelfile de Ollama - Ajustando Qwen3 pra código](https://www.akitaonrails.com/2025/04/29/dissecando-um-modelfile-de-ollama-ajustando-qwen3-pra-codigo/) · 2025-04-29 · Modelos e custos

Expliquei como temperature, top_p, top_k, min_p e repeat_penalty mudam a geração de tokens e criei um Modelfile para o Qwen3. Com temperatura baixa, o 14B gerou código rápido e utilizável.

Tags: llms, modelos-locais, tutoriais

### A022

[Quando LLMs não Funcionam pra Programar? Um caso de uso mais real.](https://www.akitaonrails.com/2025/05/01/quando-llms-nao-funcionam-pra-programar-um-caso-de-uso-mais-real/) · 2025-05-01 · Engenharia reversa e emulação

Tentei criar um chat em Zig com llama.cpp, CUDA e Qwen3 usando o Gemini 2.5 Pro. Ele resolveu scripts comuns, mas travou na API C++ e consumiu mais de USD 50 em tentativas.

Tags: llms, agentes-de-codigo, zig

### A023

[Rant - LLMs vão evoluir pra sempre? Desmistificando LLMs na programação](https://www.akitaonrails.com/2025/05/01/rant-llms-vao-evoluir-pra-sempre-desmistificando-llms-na-programacao/) · 2025-05-01 · Modelos e custos

Após testar Claude, Gemini, Qwen e outros em refatorações reais, questiono benchmarks, evolução exponencial e Vibe Coding. LLMs ajudam, mas ainda dependem de programadores atentos para revisar e corrigir.

Tags: llms, vibe-coding, benchmarks-de-llm, off-topic

### A024

[RANT - LLMs são LOOT BOXES!](https://www.akitaonrails.com/2025/05/02/rant-llms-sao-loot-boxes/) · 2025-05-02 · Agentes e engenharia

Depois de gastar quase USD 150 em testes, concluí que LLMs ajudam em tarefas pequenas, mas programação real continua parecendo uma loot box cara: mais tokens e agentes não garantem código correto.

Tags: llms, agentes-de-codigo, engenharia-de-software, off-topic · Tópicos: "Que 30%??"

### A025

[Ensinando Zig mais recente pra sua LLM - Treinando LoRas (quase)](https://www.akitaonrails.com/2025/05/03/ensinando-zig-mais-recente-pra-sua-llm-treinando-loras-quase/) · 2025-05-03 · Web e linguagens

Treinei um LoRA para levar Zig 0.14 ao Qwen3-8B. O modelo passou a responder que conhecia a versão nova, mas continuou inventando detalhes e errando código, num semi-sucesso.

Tags: llms, machine-learning, zig

### A026

[Último Tentativa de Treinar uma LLM com LoRa. Tiro de canhão, mas errando a](https://www.akitaonrails.com/2025/05/03/ultimo-tentativa-de-treinar-uma-llm-com-lora-tiro-de-canhao-mas-errando-a-mosca/) · 2025-05-03 · Infraestrutura e hardware

Aluguei uma H100 para treinar Qwen3-32B com LoRA, mas o modelo consumiu quase toda a VRAM, ficou lento e, no fim, não conseguiu gerar código utilizável.

Tags: llms, machine-learning, performance

### A027

[História da Computação e Retro Dev no YouTube](https://www.akitaonrails.com/2025/05/19/historia-da-computacao-e-retro-dev-no-youtube/) · 2025-05-19 · Engenharia reversa e emulação

Reuni canais e playlists que acompanho sobre história da computação, hardware antigo, emulação, desenvolvimento de jogos e programação, com recomendações como Ben Eater, javidx9 e 3Blue1Brown.

Tags: historia-da-computacao, retrocomputacao, emulacao, off-topic · Tópicos: Lista (2025-05-19)

### A028

[Seu Windows pode estar Capado sem Você Saber. Cheque isto!!](https://www.akitaonrails.com/2025/05/21/seu-windows-pode-estar-capado-sem-voce-saber-cheque-isto/) · 2025-05-21 · Infraestrutura e hardware

Descobri que o Windows recém-instalado estava em Power Saver e limitava meu Core i7 a 0,5 GHz, causando travamentos. Ao mudar para Ultimate Performance, a CPU voltou a passar de 4 GHz.

Tags: microsoft, performance, hardware

### A029

[AGI ou Skynet não vão chegar tão cedo](https://www.akitaonrails.com/2025/06/18/agi-ou-skynet-nao-vai-chegar-tao-cedo/) · 2025-06-18 · Mídia e ensaios

Questiono previsões de AGI e alarmismo de CEOs e especialistas. O argumento central é que LLMs, com a arquitetura atual, chegaram a um limite e exigem uma nova descoberta para avançar.

Tags: inteligencia-artificial, llms, filosofia, off-topic

### A030

[Como Contribuir no Blog do AkitaOnRails usando Docker](https://www.akitaonrails.com/2025/08/29/como-contribuir-no-blog-do-akitaonrails-usando-docker/) · 2025-08-29 · Infraestrutura e hardware

Mostro como contribuir com o blog usando apenas Docker e Docker Compose, sem instalar Hugo, Go ou Ruby localmente. Scripts criam posts e volumes permitem hot reload durante a edição.

Tags: open-source, containers, tutoriais · Tópicos: O Problema • Criando um Post • Como Funciona • Próximos Passos

### A031

[Instalando Omarchy 2.0 do Zero - Anotações Pessoais](https://www.akitaonrails.com/2025/08/29/new-omarchy-2-0-install/) · 2025-08-29 · Infraestrutura e hardware

Reinstalei meu desktop com Arch Linux e Omarchy, separando o HOME, configurando BTRFS, Timeshift e NFS para o NAS. Depois dos backups, cerca de 95% do setup já estava pronto.

Tags: omarchy, linux, armazenamento-e-backup · Tópicos: 1 - Meu Setup • 4 - É difícil instalar Arch? • 8 - Timeshift, Snapshots e GRUB • Impressões e Conclusão

### A032

[Omarchy 2.0 - LazyVim - LazyExtras](https://www.akitaonrails.com/2025/09/07/omarchy-2-0-lazyvim-lazyextras/) · 2025-09-07 · Infraestrutura e hardware

Apresento os atalhos básicos do LazyVim, como buffers, busca de arquivos e NeoTree. Com :LazyExtras, habilito suporte às linguagens com LSP, linters, snippets e syntax highlighting.

Tags: omarchy, ferramentas-de-desenvolvimento, tutoriais

### A033

[Omarchy 2.0 - Mise pra organizar ambientes de desenvolvimento](https://www.akitaonrails.com/2025/09/07/omarchy-2-0-mise-pra-organizar-ambientes-de-desenvolvimento/) · 2025-09-07 · Infraestrutura e hardware

Uso Mise para fixar versões de Ruby, Node e outras linguagens por projeto, evitando que atualizações do sistema quebrem o ambiente. Para bancos de dados, separo as versões com Docker Compose.

Tags: omarchy, ferramentas-de-desenvolvimento, containers · Tópicos: E bancos de dados??

### A034

[Omarchy 2.0 - ZSH Configs](https://www.akitaonrails.com/2025/09/07/omarchy-2-0-zsh-configs/) · 2025-09-07 · Infraestrutura e hardware

Troquei o Bash do Omarchy por ZSH e organizei aliases, variáveis secretas, Atuin, Starship e SGPT. O resultado é um shell ajustado ao meu workflow, com histórico sincronizado e busca no terminal.

Tags: omarchy, ferramentas-de-desenvolvimento, automacao

### A035

[Acessando meu Home Server com Domínio de Verdade](https://www.akitaonrails.com/2025/09/09/acessando-meu-home-server-com-dominio-de-verdade/) · 2025-09-09 · Infraestrutura e hardware

Configurei domínio próprio, HTTPS e Cloudflare Tunnels para acessar containers Docker remotamente sem abrir portas no roteador. Também criei uma ponte para o Plex, isolado em outra VLAN.

Tags: homelab, redes, containers

### A036

[Omarchy 2.0 - Entendendo SSH e Yubikeys](https://www.akitaonrails.com/2025/09/09/omarchy-2-0-entendendo-ssh-e-yubikeys/) · 2025-09-09 · Segurança e privacidade

Mostro como criar chaves SSH ED25519, usar uma Yubikey 5 com PIV ou FIDO2 e desativar login por senha. Para chaves locais, configuro o ssh-agent com cache de 30 minutos.

Tags: omarchy, seguranca, linux

### A037

[Omarchy 2.0 - TUIs (Terminal User Interface Apps)](https://www.akitaonrails.com/2025/09/09/omarchy-2-0-tuis/) · 2025-09-09 · Infraestrutura e hardware

Defendo TUIs como alternativas leves a GUIs e webapps Electron e apresento ferramentas como LazyDocker, dblab, Posting, gdu e sc-im. No Omarchy, elas também podem ser lançadas como apps.

Tags: omarchy, ferramentas-de-desenvolvimento, linux · Tópicos: Alguns TUIs que eu gosto

### A038

[Instalando Grafana no meu Home Server](https://www.akitaonrails.com/2025/09/10/instalando-grafana-no-meu-home-server/) · 2025-09-10 · Infraestrutura e hardware

Montei Grafana, Prometheus e cAdvisor com Docker Compose para acompanhar o Intel NUC por dashboards. Os IDs 1860, 13484 e 3662 cobrem métricas do sistema, containers e saúde geral sem pesar no servidor.

Tags: homelab, containers, devops

### A039

[Meu Novo Blog - Como Eu Fiz](https://www.akitaonrails.com/2025/09/10/meu-novo-blog-como-eu-fiz/) · 2025-09-10 · Infraestrutura e hardware

Migrei o blog de Rails para Hugo com tema Hextra, Markdown, GitHub Actions e deploy gratuito na Netlify. Também automatizei o envio de screenshots ao S3 pelo Nautilus e deixei a manutenção bem mais simples.

Tags: blog, devops, automacao

### A040

[Omarchy 2.0 - Bitwarden Self-Hosted / VaultWarden](https://www.akitaonrails.com/2025/09/10/omarchy-2-0-bitwarden-self-hosted-vaultwarden/) · 2025-09-10 · Segurança e privacidade

Instalei o VaultWarden no home server com Docker Compose, publiquei o acesso por túnel Cloudflare, migrei o cofre do Bitwarden e deixei o 2FA da conta principal no Aegis antes de apagar a conta na nuvem.

Tags: omarchy, homelab, containers, seguranca

### A041

[Protegendo seu Home Server com Cloudflare Zero Trust](https://www.akitaonrails.com/2025/09/10/protegendo-seu-home-server-com-cloudflare-zero-trust/) · 2025-09-10 · Segurança e privacidade

Protegi meus serviços do home server com Cloudflare Zero Trust e login via Google OAuth. Agora o acesso passa por uma autenticação extra, com sessão compartilhada por 24 horas.

Tags: homelab, seguranca, cloud

### A042

[Omarchy 2.0 - Básico de LazyVim](https://www.akitaonrails.com/2025/09/12/omarchy-2-0-basico-de-lazyvim/) · 2025-09-12 · Infraestrutura e hardware

Um guia direto de LazyVim para quem vem do VS Code: buffers, modos, navegação com hjkl, comandos combinados, blocos verticais e busca e substituição formam o mínimo para começar no NeoVim.

Tags: omarchy, ferramentas-de-desenvolvimento, tutoriais

### A043

[Omarchy 2.0 - Indicado pra Iniciantes?](https://www.akitaonrails.com/2025/09/12/omarchy-2-0-indicado-pra-iniciantes/) · 2025-09-12 · Infraestrutura e hardware

Omarchy é meu Linux diário, mas não existe uma distro universal para iniciantes. Como o hardware muda tudo, mostro como testar ISOs com Ventoy e ambientes de desenvolvimento com Distrobox antes de escolher.

Tags: omarchy, linux, tutoriais

### A044

[Omarchy 2.0 - Instale com a ISO do Omarchy](https://www.akitaonrails.com/2025/09/12/omarchy-2-0-instale-com-a-iso-do-omarchy/) · 2025-09-12 · Infraestrutura e hardware

A ISO oficial do Omarchy instala Arch, Hyprland e UWSM em poucos minutos, com LUKS, Limine e Snapper já preparados para login automático e rollback. Depois de testar o caminho manual, eu escolheria a ISO.

Tags: omarchy, linux, tutoriais

### A045

[Coisas que "Iniciantes" Ignoram sobre PCs](https://www.akitaonrails.com/2025/09/14/coisas-que-iniciantes-ignoram-sobre-pcs/) · 2025-09-14 · Infraestrutura e hardware

Expliquei como CPU, placa-mãe, RAM, GPU, armazenamento, USB, fonte e refrigeração afetam um PC. A recomendação final é aprender os componentes e comprar o melhor computador que seu orçamento permitir.

Tags: hardware, performance

### A046

[Tudo que Precisa Saber Sobre Retro-Gaming](https://www.akitaonrails.com/2025/09/14/tudo-que-precisa-saber-sobre-retro-gaming/) · 2025-09-14 · Engenharia reversa e emulação

Reuni minhas impressões sobre handhelds Linux, Android, FPGA e PC, de Miyoo Mini Plus a Analog Pocket e ROG Ally X, além de emuladores e front-ends. A melhor escolha depende do uso e do orçamento.

Tags: games, emulacao, retrocomputacao, off-topic

### A047

[Omarchy - Não entrar em Sleep enquanto Copia](https://www.akitaonrails.com/2025/11/20/omarchy-no-sleep-on-copy/) · 2025-11-20 · Infraestrutura e hardware

Um script consulta o uso de I/O com iostat e usa systemd-inhibit para impedir que o Hypridle suspenda o Arch durante cópias longas, como transferências do NAS para um cartão microSD.

Tags: omarchy, linux, automacao

### A048

[Omarchy 3 - Um dos Melhores Agentes pra Programação: Crush](https://www.akitaonrails.com/2026/01/09/omarchy-3-um-dos-melhores-agentes-pra-programacao-crush/) · 2026-01-09 · Infraestrutura e hardware

Usei o Crush com Claude Opus 4.5 num blog Hugo e num chat em Zig com llama.cpp, CUDA e Qwen3. Ele refatorou scripts, atualizou APIs, corrigiu um segmentation fault e entregou um binário funcional por quase US$ 8.

Tags: omarchy, agentes-de-codigo, llms

### A049

[AI Agents: Garantindo a Proteção do seu Sistema](https://www.akitaonrails.com/2026/01/10/ai-agents-garantindo-a-protecao-do-seu-sistema/) · 2026-01-10 · Segurança e privacidade

Mostro como isolar agentes de programação com Bubblewrap: o jail deixa apenas o projeto gravável, oculta o restante do sistema e monta só os diretórios necessários, reduzindo riscos de comandos destrutivos.

Tags: ai-jail, agentes-de-codigo, seguranca, linux

### A050

[AI Agents: Comparando as principais LLM de 2026 no Desafio de Zig](https://www.akitaonrails.com/2026/01/11/ai-agents-comparando-as-principais-llm-no-desafio-de-zig/) · 2026-01-11 · Modelos e custos

Testei LLMs comerciais e open source numa migração difícil de Zig 0.15 com llama.cpp. Só as comerciais concluíram, e Claude Opus venceu por resolver tudo mais rápido e com menos insistência.

Tags: benchmarks-de-llm, agentes-de-codigo, llms · Tópicos: O Desafio de Zig • LLMs Open source • LLMs comerciais • IAs como facilitadores

### A051

[AI Agents: Instalando LSPs pro Crush](https://www.akitaonrails.com/2026/01/21/ai-agents-instalando-lsps-pro-crush/) · 2026-01-21 · Mídia e ensaios

Documentei meu Crush com Claude, Ollama e LM Studio e criei um script para Arch Linux que usa o Mise para detectar linguagens e instalar automaticamente os LSPs correspondentes.

Tags: agentes-de-codigo, automacao, ferramentas-de-desenvolvimento

### A052

[Omarchy 3: Setup de Dual GPUs com AMD e NVIDIA](https://www.akitaonrails.com/2026/01/21/omarchy-3-setup-de-dual-gpus-com-amd-e-nvidia/) · 2026-01-21 · Infraestrutura e hardware

Descrição do post aqui

Tags: omarchy, hardware, linux

### A053

[AI Agents: GLM 4.7 Flash é realmente tão bom assim?](https://www.akitaonrails.com/2026/01/22/ai-agents-glm-4-7-flash-e-realmente-tao-bom-assim/) · 2026-01-22 · Engenharia reversa e emulação

Rodei o GLM 4.7 Flash localmente numa RTX 5090 e ele foi o único modelo open source a compilar o desafio de Zig. O comportamento foi bom, mas ampliar o contexto o deixou até 20 vezes mais lento.

Tags: benchmarks-de-llm, modelos-locais, agentes-de-codigo

### A054

[AI 3D: Já dá pra modelar 3D com prompts?](https://www.akitaonrails.com/2026/01/23/ai-3d-ja-da-pra-modelar-3d-com-prompts/) · 2026-01-23 · Infraestrutura e hardware

A partir de ilustrações limpas e vistas consistentes geradas pelo Nano Banana, criei um modelo 3D no Hunyuan, ajustei-o no Blender e consegui uma impressão surpreendentemente boa na Bambulab X1C.

Tags: midia-generativa, hardware · Tópicos: Hunyuan Global

### A055

[AI Agents: Qual é o melhor? OpenCode, Crush, Claude Code, GPT Codex, Copilot, Cursor, Windsurf, Antigravity?](https://www.akitaonrails.com/2026/01/24/ai-agents-qual-e-o-melhor-opencode-crush-claude-code-gpt-codex-copilot-cursor-windsurf-antigravity/) · 2026-01-24 · Modelos e custos

Comparei agentes como Crush, OpenCode, Claude Code e Codex e concluí que os harnesses proprietários ainda influenciam o resultado. Mesmo assim, continuo preferindo o Crush e uso Claude Code pontualmente.

Tags: agentes-de-codigo, benchmarks-de-llm

### A056

[Vibe Code: Eu fiz um appzinho 100% com GLM 4.7 (TV Clipboard)](https://www.akitaonrails.com/2026/01/28/vibe-code-eu-fiz-um-appzinho-100-com-glm-4-7-tv-clipboard/) · 2026-01-28 · Agentes e engenharia

Usei o GLM 4.7 para criar o TV Clipboard, um app Go com WebSockets, QR Code e clipboard remoto. Após mais de 10 horas e 250 prompts, ainda precisei revisar segurança, testes e manutenção.

Tags: vibe-coding, engenharia-de-software · Tópicos: O App: TV Clipboard • Fase 1: Fazendo "Funcionar" - o que isso significa? • Não era Melhor usar Framework X ou Biblioteca Y? • Post-Mortem

### A057

[Vibe Code: Qual LLM é a MELHOR?? Vamos falar a REAL](https://www.akitaonrails.com/2026/01/29/vibe-code-qual-llm-é-a-melhor-vamos-falar-a-real/) · 2026-01-29 · Engenharia reversa e emulação

Submeti o mesmo app a análises de Opus, GPT 5.2 Codex, Kimi, Gemini e MiniMax. Cada modelo encontrou problemas diferentes, mas nenhum eliminou a necessidade de revisão humana.

Tags: benchmarks-de-llm, llms, vibe-coding · Tópicos: Russian Doll de LLMs

### A058

[Vibe Code: Fiz um Editor de Markdown do zero com Claude Code (FrankMD) PARTE 1](https://www.akitaonrails.com/2026/02/01/vibe-code-fiz-um-editor-de-markdown-do-zero-com-claude-code-frankmd-part-1/) · 2026-02-01 · Agentes e engenharia

Criei o FrankMD, um editor Markdown self-hosted em Rails 8 para meu workflow de blog, com preview, uploads, Hugo, temas e revisão por IA. Em três dias, chegou perto do ideal para meu uso.

Tags: frankmd, frank, llms, inteligencia-artificial · Tópicos: O Problema • FrankMD • Self-deploy vs CLI

### A059

[Vibe Code: Fiz um Editor de Markdown do zero com Claude Code (FrankMD) PARTE 2](https://www.akitaonrails.com/2026/02/01/vibe-code-fiz-um-editor-de-markdown-do-zero-com-claude-code-frankmd-parte-2/) · 2026-02-01 · Agentes e engenharia

Em cerca de 30 horas, transformei um protótipo Rails no FrankMD, com i18n, testes e CodeMirror. O resultado foi 6 a 7 vezes mais rápido, mas exigiu refatoração e supervisão constantes.

Tags: frankmd, frank, llms, inteligencia-artificial · Tópicos: Escolha bem seus planos de LLM • Escolha bem sua arquitetura • A Última METADE

### A060

[RANT: IA acabou com os programadores?](https://www.akitaonrails.com/2026/02/08/rant-ia-acabou-com-programadores/) · 2026-02-08 · Mídia e ensaios

LLMs já ajudam a substituir trabalho braçal, mas não dispensam programadores experientes: o autor vê limites na arquitetura atual e defende revisão sênior, formação sólida e adaptação.

Tags: inteligencia-artificial, llms, carreira, off-topic · Tópicos: A Bolha de Programação já estourou • Estratégias das LLMs • Programadores na Era das LLMs • "Como ter sênior se não vai mais ter júnior?"

### A061

[AI Agents: Qual seria a melhor Linguagem de Programação para LLMs?](https://www.akitaonrails.com/2026/02/09/ai-agents-qual-seria-a-melhor-linguagem-de-programacao-para-llms/) · 2026-02-09 · Web e linguagens

Claude e GPT imaginaram uma linguagem mais adequada a LLMs, com AST tipada, efeitos e proveniência. A partir da ideia, Claude gerou em Rust o protótipo PACT, ainda não testado.

Tags: linguagens-de-programacao, llms, agentes-de-codigo · Tópicos: Sumário • O Que o Design Orientado a Humanos Faz de Errado para LLMs • Linguagens Existentes: Quão Perto Estamos? • Adendo: Pensamentos Adicionais

### A062

[Vibe Code: Do Zero à Produção em 6 DIAS | The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/16/vibe-code-do-zero-a-producao-em-6-dias-the-m-akita-chronicles/) · 2026-02-16 · Agentes e engenharia

Em seis dias, coloquei newsletter, blog, podcast e bot Discord em produção com 201 commits. O resultado só ficou confiável após deploy, testes, integração e refatorações, seguindo disciplina de Extreme Programming.

Tags: the-m-akita-chronicles, vibe-coding, agile · Tópicos: M.Arvin Bot • Deployment • Spoiler do Processo

### A063

[Enviando Emails sem Spammar | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/17/enviando-emails-sem-spammar-bastidores-do-the-m-akita-chronicles/) · 2026-02-17 · Segurança e privacidade

Um pipeline de emails com SES evita duplicatas distinguindo rejeições de estados ambíguos: claiming atômico, estados terminais e status unknown. DKIM, SPF, DMARC, List-Unsubscribe e suppression list fecham o circuito.

Tags: the-m-akita-chronicles, seguranca, backend · Tópicos: Por Que SES e Não Sendgrid/Mailgun/Resend? • Padrão 4: O Guardrail dos Status Imutáveis • O Sandbox Trap • O Custo Total

### A064

[Servindo IA na Nuvem: Meu TTS pessoal | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/18/servindo-ia-na-nuvem-meu-tts-pessoal-bastidores-do-the-m-akita-chronicles/) · 2026-02-18 · Mídia e ensaios

Coloquei Qwen3-TTS numa GPU serverless da RunPod para gerar podcasts semanais de 30 minutos. Cold starts, volumes, sampling, referências de voz, loudness e prompts em duas passadas definiram a qualidade.

Tags: the-m-akita-chronicles, midia-generativa, cloud · Tópicos: O Cenário • Problema 3: Dois Modos de Voz, Dois Conjuntos de Parâmetros • Problema 6: Pós-Processamento é Metade do Trabalho • O Custo Real de IA em Produção

### A065

[Web Scrapping em 2026 | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/18/web-scrapping-em-2026-bastidores-do-the-m-akita-chronicles/) · 2026-02-18 · Web e linguagens

O scraping saiu de Net::HTTP e chegou ao Chromium com Ferrum e stealth patches para SPAs e sites protegidos. A regra final foi browser-first quando necessário, mantendo APIs e RSS como opções melhores.

Tags: the-m-akita-chronicles, desenvolvimento-web, automacao · Tópicos: A Idade de Ouro: HTTP Simples • O Segundo Obstáculo: Bot Detection • A Hierarquia de Confiabilidade • O Futuro (Ou: Vai Piorar)

### A066

[Frontend Sem Framework | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/19/frontend-sem-framework-bastidores-do-the-m-akita-chronicles/) · 2026-02-19 · Web e linguagens

Sem framework JavaScript, combinei Tailwind v4, Hugo, ERB e CSS inline para servir web, blog, RSS e emails. O resultado cobre dark mode, acessibilidade e compatibilidade com clientes como Outlook 2016.

Tags: the-m-akita-chronicles, frontend, desenvolvimento-web · Tópicos: Tailwind CSS v4: O Fim do CSS Artesanal • Shortcodes: Componentes Sem JavaScript • Paleta de Cores: HSL e a Ciência por Trás das Escolhas • A Filosofia: Conteúdo Primeiro, Framework Nunca

### A067

[Jobs Assíncronos que sobrevivem ao Caos | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/19/jobs-asssincronos-que-sobrevivem-ao-caos-bastidores-do-the-m-akita-chronicles/) · 2026-02-19 · Web e linguagens

Jobs Rails 8 precisam sobreviver a crashes, retries e concorrência. Locks com TTL, claiming atômico, estados ambíguos, crons de segurança e notificações fazem o processamento continuar sem duplicar emails.

Tags: the-m-akita-chronicles, rails, sistemas-distribuidos · Tópicos: O Problema: Jobs São Frágeis por Natureza • Padrão 2: Locks Distribuídos • Padrão 5: Safety Nets com Cron • SolidQueue: O Fim da Dependência de Redis

### A068

[Discord como Admin Panel | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/20/discord-como-admin-panel-bastidores-do-the-m-akita-chronicles/) · 2026-02-20 · Web e linguagens

Um bot Discord substituiu o admin web para curadoria, jobs, custos e perguntas à IA. Parser, dispatcher, jobs e notificações mantêm a operação solo produtiva, desde que erros nunca sejam silenciados.

Tags: the-m-akita-chronicles, automacao, backend · Tópicos: Por Que Discord e Não Um Web Admin? • Padrão 4: Context Per Channel • Padrão 10: Cost Tracking Integrado • Quando NÃO Usar Discord Como Admin

### A069

[Do Zero à Pós-Produção em 1 Semana - Como usar IA em Projetos de Verdade | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/20/do-zero-a-pos-producao-em-1-semana-como-usar-ia-em-projetos-de-verdade-bastidores-do-the-m-akita-chronicles/) · 2026-02-20 · Mídia e ensaios · **somente metadados**

Em oito dias, coloquei newsletter, podcast, blog e bot Discord em produção com 274 commits e 1.323 testes. Comparado ao FrankMD, XP, TDD, CI e refatoração contínua entregaram mais com menos dívida.

Tags: frank, llms, inteligencia-artificial, the-m-akita-chronicles

### A070

[SQLite + Kamal: Deploy de Rails sem Drama | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/20/sqlite-kamal-deploy-de-rails-sem-drama-bastidores-do-the-m-akita-chronicles/) · 2026-02-20 · Web e linguagens

Rails 8, SQLite, SolidQueue, SolidCache e Kamal colocaram uma aplicação completa num VPS de US$12 por mês. Volumes, VACUUM INTO, SSL automático e deploy sem downtime simplificaram a operação.

Tags: the-m-akita-chronicles, rails, devops · Tópicos: SQLite no Rails 8: agora é pra valer • Múltiplos Serviços no Mesmo VPS • Secrets: Sem .env em Produção • O Custo Real

### A071

[Testes de Integração em MonoRepo | Bastidores do The M.Akita Chronicles](https://www.akitaonrails.com/2026/02/20/testes-de-integracao-em-projeto-bastidores-do-the-m-akita-chronicles/) · 2026-02-20 · Agentes e engenharia

Testes unitários não bastavam para três apps que compartilham Markdown. Um ambiente de integração com cache, dados reais via rsync, pipeline paralelo e preflight encontrou bugs que mocks escondiam.

Tags: the-m-akita-chronicles, testes, engenharia-de-software · Tópicos: O Problema: Três Apps, Um Filesystem, Zero Garantias • Camada 3: DevCache — LLM Não É Idempotente • Camada 7: Cross-App — Newsletter Assembly • O Custo de Não Ter Integração

### A072

[Vibe Code: Fiz um clone do Mega em Rails em 1 dia pro meu Home Server](https://www.akitaonrails.com/2026/02/21/vibe-code-fiz-um-clone-do-mega-em-rails-em-1-dia-pro-meu-home-server/) · 2026-02-21 · Segurança e privacidade

Em três horas, construí o FrankMega, um clone self-hosted do Mega em Rails 8, SQLite e Docker. A iteração corrigiu 22 falhas de segurança e fechou com 210 testes e deploy via Cloudflare Tunnel.

Tags: vibe-coding, rails, homelab, seguranca · Tópicos: Da Ideia ao Código: o IDEA.md • Como Rails Facilita Segurança • Os Números • O Verdadeiro Ponto Sobre "Vibe Coding"

### A073

[Vibe Code: Fiz um Indexador Inteligente de Imagens com IA em 2 dias | Frank Sherlock](https://www.akitaonrails.com/2026/02/23/vibe-code-fiz-um-indexador-inteligente-de-imagens-com-ia-em-2-dias/) · 2026-02-23 · Agentes e engenharia

Em 48 horas, criei o Frank Sherlock, um catálogo local de imagens com Rust, Tauri, Ollama e OCR, publicado em beta para três sistemas. O benchmark favoreceu o qwen2.5vl:7b.

Tags: frank, llms, inteligencia-artificial, vibe-coding · Tópicos: A Ideia Original • Construindo o App Tauri • Integrações Externas • Números Finais

### A074

[RANT: o Akita abriu as pernas pra IA??](https://www.akitaonrails.com/2026/02/24/rant-o-akita-abriu-as-pernas-pra-ia/) · 2026-02-24 · Agentes e engenharia

Uso LLMs para programar desde 2023, mas isso não mudou minha rejeição à AGI com a tecnologia atual nem à substituição total de programadores. Para mim, elas removem tarefas mundanas quando há experiência para revisar, decidir e testar.

Tags: inteligencia-artificial, llms, vibe-coding · Tópicos: "Empolgação?" • "Mas e o Flow?" • Recados aos "Haters de IA" • Algumas Desculpas Idiotas

### A075

[ai-jail: Sandbox para Agentes de IA — De Shell Script a Ferramenta Real](https://www.akitaonrails.com/2026/03/01/ai-jail-sandbox-para-agentes-de-ia-de-shell-script-a-ferramenta-real/) · 2026-03-01 · Segurança e privacidade

Transformei um script Bash de bubblewrap no ai-jail, uma ferramenta Rust com configuração TOML por projeto, lockdown e bootstrap de permissões. Ela cobre Linux e macOS, mas a paridade entre plataformas é aproximada.

Tags: ai-jail, agentes-de-codigo, seguranca, rust · Tópicos: O Problema (de novo, pra quem pulou o post anterior) • macOS: sandbox-exec • ai-jail + Git: A Rede de Segurança que Você Já Tem • Instalação e Primeiro Uso (Resumo Rápido)

### A076

[Software Nunca Está 'Pronto' — 4 Projetos, a Vida Pós-Deploy, e Por Que One-Shot Prompt É Mito](https://www.akitaonrails.com/2026/03/01/software-nunca-esta-pronto-4-projetos-a-vida-pos-deploy-e-por-que-one-shot-prompt-e-mito/) · 2026-03-01 · Agentes e engenharia

Depois de 125 commits pós-publicação em quatro projetos, bugs reais, novas features, releases e contribuições externas reforçaram minha conclusão: one-shot serve para demo. Produção exige iteração, testes, CI e decisões humanas.

Tags: frank, llms, engenharia-de-software, off-topic · Tópicos: A Vida Depois do Deploy • FrankMD: Open Source de Verdade • Por Que One-Shot Prompt É Mito • Pro Sênior que Ainda Tá de Braços Cruzados

### A077

[Eu Fiz um Sistema de Data Mining pra Minha Namorada Influencer — Dicas e Truques](https://www.akitaonrails.com/2026/03/04/eu-fiz-um-sistema-de-data-mining-pra-minha-namorada-influencer-dicas-e-truques/) · 2026-03-04 · Web e linguagens

Em três dias, construí um sistema Rails que coleta dados de redes sociais, eventos e concorrentes e os transforma em consultas num bot Discord. A influencer recebe cinco digests diários em português, baseados em dados reais.

Tags: rails, backend, llms · Tópicos: Comece Pelo Desejo, Não Pela Arquitetura • nil vs Zero • O Oracle: Contexto que o Algoritmo Não Vê • O Bot Como Interface

### A078

[37 dias de Imersão em Vibe Coding: Conclusão quanto a Modelos de Negócio](https://www.akitaonrails.com/2026/03/05/37-dias-de-imersão-em-vibe-coding-conclusão-quanto-a-modelos-de-negócio/) · 2026-03-05 · Agentes e engenharia

Depois de 37 dias, 650+ commits, ~144K linhas de código e quase 10 projetos publicados, minha conclusão sobre o que vibe coding significa para o futuro de startups e modelos de negócio.

Tags: vibe-coding, startups, negocios, off-topic · Tópicos: Os artigos • O que esses 37 dias me mostraram • Os números que importam • O cenário

### A079

[Meu primeiro fracasso com Vibe Code e como Consertei | Frank Yomik](https://www.akitaonrails.com/2026/03/05/meu-primeiro-fracasso-com-vibe-code-e-como-consertei-frank-yomik/) · 2026-03-05 · Mídia e ensaios

Como eu gastei dias construindo um sistema de detecção de balões de mangá com OpenCV, joguei tudo fora e reconstruí em horas com um modelo pré-treinado. Lições sobre vibe coding, fracasso produtivo e saber quando mudar de direção.

Tags: frank-yomik, frank, llms, inteligencia-artificial · Tópicos: A Ideia Original: OpenCV e Heurísticas • A Conta Final da v0.1 • As Outras Dores: Flutter no Linux • O que eu aprendi errando

### A080

[Crystal e um wrapper inteligente pro FFmpeg feito em 3 horas | easy-ffmpeg](https://www.akitaonrails.com/2026/03/07/crystal-e-um-wrapper-inteligente-pro-ffmpeg-feito-em-3-horas-easy-ffmpeg/) · 2026-03-07 · Agentes e engenharia

Eu queria converter vídeos sem decorar flags do FFmpeg. Saiu uma CLI inteligente em Crystal com presets, modo interativo e compilação estática pra Linux e macOS, em 3 horas de vibe coding.

Tags: crystal, audio-e-video, vibe-coding · Tópicos: O que o easy-ffmpeg faz • Exemplos do que dá pra fazer • Por que Crystal • Os números

### A081

[Portando 10 Mil Linhas de Python pra Crystal com Claude: easy-subtitle](https://www.akitaonrails.com/2026/03/07/portando-10-mil-linhas-de-python-pra-crystal-com-claude-easy-subtitle/) · 2026-03-07 · Agentes e engenharia

Pedi ao Claude um port feature-parity do Subservient para Crystal e obtive o easy-subtitle em menos de 40 minutos: 2.516 linhas, 76 testes e um binário estático de 6 MB, sem runtime Python.

Tags: crystal, linguagens-de-programacao, vibe-coding · Tópicos: O Problema: Legendas • Subservient: A Solução Python • O Resultado: easy-subtitle • Sobre Portar Coisas "Só Porque Sim"

### A082

[Atacando fraudes via email | Frank FBI](https://www.akitaonrails.com/2026/03/09/atacando-fraudes-via-email-frank-fbi/) · 2026-03-09 · Segurança e privacidade

Construí o Frank FBI para analisar emails encaminhados em seis camadas, combinando autenticação, reputação, OSINT e três LLMs. O resultado é um relatório de risco self-hosted, com os dados sob seu controle.

Tags: frank, llms, inteligencia-artificial, seguranca · Tópicos: O problema: emails demais • Como funciona • Deploy: como colocar pra rodar • Um aviso sério: NÃO ofereça isso como serviço

### A083

[Reescrevi o OpenClaw em Rust, funcionou? | FrankClaw](https://www.akitaonrails.com/2026/03/16/reescrevi-o-openclaw-em-rust-funcionou-frankclaw/) · 2026-03-16 · Web e linguagens

Reescrevi o core do OpenClaw em Rust como FrankClaw, com 56.586 linhas, 7 canais e correções para as 7 vulnerabilidades críticas auditadas. Ele lida com conversas simples, mas workflows complexos ainda não foram testados.

Tags: frank, llms, inteligencia-artificial, rust · Tópicos: O problema com o OpenClaw • A técnica que funciona • Deploy: como instalar • Como ajudar (beta testing)

### A084

[Ensinando a questionar notícias | Frank Investigator](https://www.akitaonrails.com/2026/03/27/ensinando-a-questionar-noticias-frank-investigator/) · 2026-03-27 · Mídia e ensaios

Criei o Frank Investigator para comparar coberturas, rastrear fontes omitidas e analisar notícias em 15 etapas com três LLMs. O relatório aponta omissões e reenquadramentos, mas não dá veredictos finais.

Tags: frank, llms, inteligencia-artificial · Tópicos: O problema com a mídia brasileira • Exemplo 3: "Globo se desculpa por PowerPoint" (Brasil 247) • Por que você não pode "só perguntar pro ChatGPT" • Limitações

### A085

[O código fonte do Claude Code vazou. O que achamos dentro.](https://www.akitaonrails.com/2026/03/31/codigo-fonte-do-claude-code-vazou-o-que-achamos-dentro/) · 2026-03-31 · Segurança e privacidade

Analisei o source map que vazou do Claude Code e encontrei features escondidas, memória em camadas, multiagentes e um DRM baseado em xxHash64. O código também expôs um produto difícil de manter.

Tags: agentes-de-codigo, seguranca, engenharia-de-software · Tópicos: Como aconteceu o vazamento • O "Undercover Mode" • "Spaghetti de staff engineer" • O que a Anthropic deveria ter feito

### A086

[Migrando meu Home Server com Claude Code | openSUSE MicroOS](https://www.akitaonrails.com/2026/03/31/migrando-meu-home-server-com-claude-code/) · 2026-03-31 · Segurança e privacidade

Migrei 49 containers de Ubuntu para openSUSE MicroOS com ajuda do Claude Code, reorganizando Docker, NFS, ROCm, backups e SELinux. A automação acelerou o trabalho, mas arquitetura e validação continuaram humanas.

Tags: homelab, containers, devops, seguranca · Tópicos: Escolha do sistema operacional • SELinux e Docker: a maior fonte de problemas • Os problemas que encontramos • Aviso sobre usar IA pra administrar servidor

### A087

[Review: Minisforum MS-S1 Max | AMD AI Max+ 395 com 96GB de VRAM](https://www.akitaonrails.com/2026/03/31/review-minisforum-ms-s1-max-amd-ai-max-395/) · 2026-03-31 · Modelos e custos

Nos meus testes, a RTX 5090 foi até 7 vezes mais rápida nos modelos que cabem em 32GB. O Minisforum, porém, rodou modelos de 50 a 81GB que a placa não comporta.

Tags: hardware, modelos-locais, performance, reviews · Tópicos: Por que trocar o Intel NUC • Minisforum vs meu desktop: benchmarks • As alternativas: quem mais faz isso? • Avanços em otimização de LLMs (até 2026)

### A088

[Bitcoin no Home Server: Soberania e Privacidade com Coldcard, Sparrow e Fulcrum](https://www.akitaonrails.com/2026/04/01/bitcoin-no-home-server-soberania-e-privacidade-com-coldcard-sparrow-e-fulcrum/) · 2026-04-01 · Segurança e privacidade

Montei uma stack Bitcoin doméstica com Coldcard, Sparrow, Fulcrum e bitcoind: chaves offline, consultas privadas e broadcast próprio. Dá trabalho, mas aumenta o controle sobre custódia e operação.

Tags: bitcoin-e-criptomoedas, homelab, seguranca · Tópicos: O problema real: conveniência demais custa privacidade demais • O problema da Sparrow sem infra própria • O tamanho real disso tudo • Então vale a pena?

### A089

[Meu Cockpit de Sim Racing - Formula FX1](https://www.akitaonrails.com/2026/04/01/meu-cockpit-de-sim-racing-formula-fx1/) · 2026-04-01 · Engenharia reversa e emulação

Troquei anos de suportes instáveis por um cockpit Formula FX1 com direct drive Fanatec, PS5, RTX 4090 e OLED 4K. A estrutura não balança e fica pronta em 30 segundos para meu uso single-player.

Tags: games, hardware, off-topic · Tópicos: Dirigindo de verdade • O computador e o setup de hardware • O sistema de áudio • Lista de compras: quanto custou tudo

### A090

[Testando LLMs Open Source e Comerciais - Quem Consegue Bater o Claude Opus?](https://www.akitaonrails.com/2026/04/05/testando-llms-open-source-e-comerciais-quem-consegue-bater-o-claude-opus/) · 2026-04-05 · Modelos e custos

Este benchmark histórico comparou 33 LLMs num app Rails: Opus, Sonnet e GLM 5 funcionaram, enquanto Qwen 3.6 35B chegou perto na RTX 5090 após uma correção. Os rankings foram depois revisados.

Tags: benchmarks-de-llm, llms, modelos-locais · Tópicos: O gargalo que ninguém explica: VRAM e KV Cache • O benchmark: metodologia • AMD Strix Halo vs NVIDIA RTX 5090: o que muda quando a banda de memória dobra • O que funciona pra uso real

### A091

[Transformando YouTube num App de Karaoke | Frank Karaoke](https://www.akitaonrails.com/2026/04/05/transformando-youtube-num-app-de-karaoke-frank-karaoke/) · 2026-04-05 · Mídia e ensaios

Criei um app Android em Flutter que sobrepõe pontuação ao vivo a vídeos de karaokê do YouTube, usando filtro de áudio e YIN em quatro modos. É divertido, mas a avaliação ainda é experimental.

Tags: frank, llms, inteligencia-artificial, audio-e-video · Tópicos: O problema com karaokê no Brasil • O algoritmo YIN • Configurações • A pontuação é experimental

### A092

[RAG Está Morto? Contexto Longo, Grep e o Fim do Vector DB Obrigatório](https://www.akitaonrails.com/2026/04/06/rag-esta-morto-contexto-longo/) · 2026-04-06 · Memória e recuperação

Os modelos frontier passaram dos 200k pra 1M tokens de contexto. Será que ainda faz sentido montar uma stack inteira com vector DB pra fazer RAG, quando dá pra usar grep e jogar o documento inteiro na janela?

Tags: llms, arquitetura-de-software, bancos-de-dados · Tópicos: O que o vazamento do Claude Code mostrou • Comparando a complexidade • Lazy retrieval: a receita que eu defendo • O que a literatura recente diz

### A093

[20 Anos de Blog: Traduzindo Tudo pra Inglês](https://www.akitaonrails.com/2026/04/09/20-anos-de-blog-o-ano-em-que-a-ia-finalmente-me-deixou-traduzir-tudo/) · 2026-04-09 · Mídia e ensaios

Quatro dias atrás completei 20 anos de blog. E por coincidência, quando eu ia escrever esse post, resolvi fazer algo que nunca tinha tido fôlego pra fazer: traduzir todo o blog pra inglês. Com Claude Code, num fim de semana.

Tags: blog, pessoal, off-topic · Tópicos: Duas décadas, cinco eras • O fim de semana que consertou 20 anos de dívida técnica • O caso inverso: 2017-2018 traduzido pro português • O ponto mais amplo

### A094

[Como a ElevenLabs Não Foi Morta pelo Qwen3 TTS](https://www.akitaonrails.com/2026/04/09/como-a-elevenlabs-nao-foi-morta-pelo-qwen3-tts/) · 2026-04-09 · Modelos e custos

Quando o Qwen3 TTS saiu, meio mundo disse que era 'ElevenLabs killer'. Passei semanas tentando rodar o Qwen3 em produção no meu podcast. Ontem finalmente troquei pra ElevenLabs v3. Quase um dia depois, posso dizer: o open source ainda tá muito longe.

Tags: midia-generativa, modelos-locais, reviews · Tópicos: O que não funcionou no Qwen3 • Escuta aí e me conta • O primeiro teste, assista • A conclusão, que é o título desse post

### A095

[Distrobox de Emulação com Claude Code](https://www.akitaonrails.com/2026/04/11/distrobox-de-emulacao-com-claude-code/) · 2026-04-11 · Agentes e engenharia

Criei um Distrobox Arch para 12 plataformas de emulação e Steam, organizado em 17 roles Ansible com ajuda do Claude Code. A automação torna o setup reproduzível e mantém as decisões visíveis.

Tags: emulacao, containers, automacao · Tópicos: O problema não era Linux • GPU hardforce pra NVIDIA • Steam no distrobox • Se você preferir a rota com Claude Code

### A096

[VS Code é o novo Cartão Perfurado](https://www.akitaonrails.com/2026/04/11/vs-code-e-o-novo-cartao-perfurado/) · 2026-04-11 · Mídia e ensaios

Na era dos agentes de código, digitar tudo manualmente no VS Code virou o equivalente moderno do cartão perfurado. O que não virou legado foi fundamento.

Tags: agentes-de-codigo, programacao · Tópicos: O que mudou de verdade • "Então não precisa mais aprender Ciência da Computação?" • O pós-bolha • A decisão continua sendo humana

### A097

[Por que as LLMs não te dão o resultado esperado | Por que eu prefiro Claude Code hoje](https://www.akitaonrails.com/2026/04/15/como-falar-com-o-claude-code-efetivamente/) · 2026-04-15 · Agentes e engenharia

Toda semana alguém me diz 'cancelei o Claude, não performa tanto quanto o GPT'. Eu estou com 500+ horas no Claude Code e no Codex, 400 mil linhas geradas, e os dois entregam. A diferença não é o modelo. É como a pessoa está conversando com ele.

Tags: llms, agentes-de-codigo, comunicacao · Tópicos: O falso problema • A estrutura por trás disso • "Akita, você escreve detalhe demais, a IA não devia descobrir isso sozinha?" • É por isso que minha empresa se chama Codeminer 42

### A098

[Seedance 2.0 finalmente foi lançado: Primeiras Impressões](https://www.akitaonrails.com/2026/04/15/seedance-2-0-finalmente-foi-lancado-primeiras-impressoes/) · 2026-04-15 · Segurança e privacidade

A ByteDance liberou pro grande público hoje o Seedance 2.0, o modelo de geração de vídeo que vinha em acesso restrito há meses. Testei sync de áudio com avatar e referência de vídeo via render do Blender. Dá pra fazer coisa séria, mas o caminho até produção profissional ainda é longo, e o problema do deepfake virou inevitável.

Tags: midia-generativa, reviews, seguranca · Tópicos: Teste 1: lip-sync com áudio do podcast • ComfyUI, Runway e o resto do ecossistema • O que ninguém quer falar: restrição e deepfake • Onde isso vai parar

### A099

[LLM Benchmarks Parte 2: Vale Combinar Múltiplos Modelos no Mesmo Projeto? Claude + GLM??](https://www.akitaonrails.com/2026/04/18/llm-benchmarks-parte-2-multiplos-modelos/) · 2026-04-18 · Modelos e custos

Testei sete combinações em Claude Code, opencode e Codex, mas nenhum sub-agente foi chamado. A variância entre runs e harnesses mantém Opus sozinho como padrão para projetos greenfield.

Tags: benchmarks-de-llm, agentes-de-codigo, llms · Tópicos: Antes: uma palavra sobre Opus 4.7 • Comentários por run • O mito do "Opus planeja, Qwen executa" • Benchmarks não são verdade absoluta

### A100

[Omarchy no Thinkpad T14 Gen 6: Mini-Review e Setup Completo](https://www.akitaonrails.com/2026/04/18/omarchy-no-thinkpad-t14-gen-6/) · 2026-04-18 · Infraestrutura e hardware

Instalei Omarchy num ThinkPad T14 Gen 6 e transformei o notebook num companion Linux para SSH, Claude Code e NAS. A tela é datada, mas portas, resistência e suporte compensam.

Tags: omarchy, linux, hardware, reviews · Tópicos: Mini-review do Thinkpad T14 Gen 6 • Por que Omarchy • Configs específicos do Thinkpad • Conclusão: escolhendo notebook pra Linux

### A101

[Meus Retrogames de Corrida Favoritos Rodando no Meu Distrobox](https://www.akitaonrails.com/2026/04/19/retrogames-de-corrida-favoritos-no-distrobox/) · 2026-04-19 · Engenharia reversa e emulação

Consolidei no Linux uma coleção de corridas clássicas em Distrobox. Driveclub roda a 30 FPS com um fork do shadPS4, e FM4 funciona no Xenia após muito ajuste.

Tags: games, emulacao, linux · Tópicos: O aviso pra quem já tá de dedo no teclado • PS2 no PCSX2 • PS4 no shadPS4: o estado do emulador • "Achievement Unlocked"

### A102

[Clean Code pra Agentes de IA](https://www.akitaonrails.com/2026/04/20/clean-code-para-agentes-de-ia/) · 2026-04-20 · Agentes e engenharia

Clean Code muda de peso quando o leitor primário é um agente: código pequeno, nomes greppáveis, contexto de proveniência, testes headless e regras explícitas reduzem navegação, custo e erros.

Tags: engenharia-de-software, agentes-de-codigo · Tópicos: O público não é mais humano • Re-ranqueamento: Clean Code na era dos agentes • Instruindo o agente a escrever código limpo • A versão curta

### A103

[Como Driveclub e shadPS4 Quase Derrotaram a IA e a Mim: Como Aprender](https://www.akitaonrails.com/2026/04/23/driveclub-shadps4-e-ia-como-aprender/) · 2026-04-23 · Engenharia reversa e emulação

Depois de 31 fases e 44 commits, descobri que o blackout noturno do DriveClub no shadPS4 vinha do feedback GPU→CPU sem sincronização. readbacks_mode: 2 resolveu o bug, mas a investigação ensinou o caminho.

Tags: emulacao, games, aprendizado · Tópicos: Onde a gente tava • O resultado • A técnica do shotgun • Fechamento

### A104

[Benchmark de LLMs pra Coding (Maio 2026): DeepSeek v4, Kimi v2.6, Grok 4.3, GPT 5.5](https://www.akitaonrails.com/2026/04/24/llm-benchmarks-parte-3-deepseek-kimi-mimo/) · 2026-04-24 · Modelos e custos

Reauditei 24 LLMs na mesma aplicação Rails com RubyLLM: Opus 4.7 e GPT 5.4 empatam em 97, GPT 5.5 chega a 96, Kimi e Gemini viram Tier A, e DeepSeek V4 Pro só atinge Tier A via DeepClaude.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: O que esse benchmark testa • DeepSeek: o padrão do hype inflado • Os perdedores (Tier C/D): MiniMax, Grok 4.20, Step, DeepSeek V3.2, GPT OSS • Melhor commercial, melhor open source

### A105

[LLM Benchmarks: Vale a Pena ($$) Misturar 2 Modelos? (Planner + Executor)](https://www.akitaonrails.com/2026/04/25/llm-benchmarks-vale-a-pena-misturar-2-modelos/) · 2026-04-25 · Modelos e custos

Três rodadas mostram que multi-agente não supera o Opus 4.7 solo no opencode, que fez 97/100 em 18 minutos por cerca de $4. GPT 5.4 xHigh com executor medium economiza, mas perde 3 pontos.

Tags: benchmarks-de-llm, agentes-de-codigo, llms · Tópicos: Antes de começar: as cinco premissas erradas • Segmento 1: a rodada inicial, modelos não delegaram • Comparação final: as 3 rodadas vs solo • Por que DeepSeek foi o modelo mais difícil de testar

### A106

[NW-Omarchy: Trazendo Omarchy pro X11 com XLibre](https://www.akitaonrails.com/2026/05/01/omarchy-no-xlibre/) · 2026-05-01 · Infraestrutura e hardware

Criei o NW-Omarchy como sessão X11 paralela ao Omarchy, com XLibre, bspwm e equivalentes para manter temas e mais de 70 atalhos. HDR e scaling fracionado ficam no Hyprland.

Tags: omarchy, linux · Tópicos: O que é XLibre e por que ele importa • O sistema de temas é o mesmo • Atualização • Status: experimental, feedback bem-vindo

### A107

[LLM Benchmarks: DeepSeek Destravado! Use DeepClaude](https://www.akitaonrails.com/2026/05/04/llm-benchmarks-deepseek-unlocked-deepclaude/) · 2026-05-04 · Modelos e custos

Troquei o harness do opencode pelo loop do Claude Code via DeepClaude e o DeepSeek V4 Pro subiu de 69/B para 89/A em 18 minutos e $3,14. O bug de multi-turn no controller continua.

Tags: benchmarks-de-llm, agentes-de-codigo, llms · Tópicos: Recapitulando os posts anteriores • Resultados: DeepSeek V4 Pro na Tier A • O quadro cross-harness do DeepSeek V4 Pro • Resumindo

### A108

[Terminando Minha Maratona de IA: Sucesso ou Fracasso?](https://www.akitaonrails.com/2026/05/14/terminando-maratona-ia-sucesso-ou-fracasso/) · 2026-05-14 · Agentes e engenharia

Após mais de 500 horas em 24 repositórios, Akita ranqueia seus experimentos e conclui que Codex e Claude Code sustentam programação diária, mas sem revisão e XP a produtividade vira slop.

Tags: vibe-coding, agentes-de-codigo, engenharia-de-software · Tópicos: O ranking dos projetos • O que esse ranking diz • O resumo do aprendizado dessa maratona • O ponto que mais importa

### A109

[Memória de Agentes IA: Karpathy LLM Wiki e agentmemory na Prática](https://www.akitaonrails.com/2026/05/18/memoria-agentes-karpathy-llm-wiki-agentmemory/) · 2026-05-18 · Memória e recuperação

Akita compara a compaction de Claude Code, Codex e opencode, explica a LLM Wiki de Karpathy e testa o agentmemory antes de retirar a recomendação por bugs estruturais e apontar o ai-memory.

Tags: ai-memory, agentes-de-codigo, llms · Tópicos: Antes de tudo: o que é "contexto" • Comparando os três lado a lado • agentmemory: implementação prática do padrão • Memória é texto. Texto precisa de gestão.

### A110

[Criei um CLI pra Checar Pendências no Meu GitHub: ghpending](https://www.akitaonrails.com/2026/05/23/criei-cli-pra-checar-pendencias-github-ghpending/) · 2026-05-23 · Web e linguagens

Akita criou o ghpending para consultar issues e PRs de vários repositórios num digest Rust, buscando tudo em paralelo e elevando o limite do GitHub de 60 para 5.000 req/h com token.

Tags: ghpending, automacao, ferramentas-de-desenvolvimento, controle-de-versao · Tópicos: Atualizando • Token do GitHub (opcional) • Onde fica o config • Por que esse CLI existe

### A111

[Criei um Sistema de Memória pra Agentes de Código: ai-memory](https://www.akitaonrails.com/2026/05/23/criei-sistema-memoria-agentes-codigo-ai-memory/) · 2026-05-23 · Memória e recuperação

Após encontrar reindexações, perda de dados e hooks defeituosos no agentmemory, Akita criou o ai-memory em Rust, com Markdown, SQLite/FTS5, captura automática e handoff entre agentes. O projeto ainda é beta.

Tags: ai-memory, agentes-de-codigo, rust · Tópicos: Por que o agentmemory não rolou • Exemplo de handoff entre agentes • Explorando o wiki no navegador • Status: beta, falta usuário

### A112

[Criei um Widget de Waybar pra Omarchy pra Monitorar Uso de Planos de LLM: ai-usagebar](https://www.akitaonrails.com/2026/05/24/criei-widget-waybar-omarchy-monitorar-uso-llms-ai-usagebar/) · 2026-05-24 · Modelos e custos

O ai-usagebar, port do claudebar para Rust, reúne Claude, Codex, Z.AI e OpenRouter num widget Waybar ou numa TUI standalone que funciona em qualquer terminal, inclusive via SSH.

Tags: ai-usagebar, omarchy, ferramentas-de-desenvolvimento, llms · Tópicos: Como ele autentica em cada vendor • A interface além da Waybar • Não usa Omarchy nem Hyprland? Roda como TUI standalone • Por que fiz

### A113

[Dicas e Toolkit de IA do Akita: ai-jail, ai-memory, ai-usagebar](https://www.akitaonrails.com/2026/05/24/dicas-e-toolkit-de-ia-do-akita-ai-jail-ai-memory-ai-usagebar/) · 2026-05-24 · Memória e recuperação

Depois de mais de 600 horas com agentes de código, Akita reúne ferramentas como ai-jail, ai-memory, ai-usagebar e ghpending, e defende testes, backups, refatoração e engenharia disciplinada.

Tags: ai-jail, ai-memory, ai-usagebar, ghpending · Tópicos: Primeiro: pare de colecionar agente • ai-usagebar: saber quando trocar de cavalo • Deploy automatizado ou você vai parar de manter • Checklist final

### A114

[Primeiras Impressões usando Oh-My-Pi e OpenCode](https://www.akitaonrails.com/2026/05/25/primeiras-impressoes-usando-oh-my-pi-e-opencode/) · 2026-05-25 · Mídia e ensaios

Oh-My-Pi é mais flexível para projetos com arquivos e artefatos variados, enquanto OpenCode é mais polido no código comum. O teste mostrou que nenhum harness audita tudo, e Codex segue atrás.

Tags: agentes-de-codigo, reviews · Tópicos: O que é um harness de coding agent • O que eu fui checar no código • Mas o Pi não tem mais agentes? • Minha recomendação atual

### A115

[Backup de Gmail pra Maildir em Linux](https://www.akitaonrails.com/2026/05/28/backup-gmail-maildir-linux/) · 2026-05-28 · Infraestrutura e hardware

Troquei o backup manual do Thunderbird por mbsync em modo pull, Maildir e timer do systemd. Restic replica o acervo no NAS e off-site, deixando os e-mails locais, abertos e acessíveis por vários clientes.

Tags: armazenamento-e-backup, linux, automacao · Tópicos: O que é Maildir • A ferramenta: mbsync (isync) • A vantagem do formato aberto: muitos clientes • Bônus: scripts e bots leem direto

### A116

[Boas práticas de projetos de código aberto com LLM - O Mínimo](https://www.akitaonrails.com/2026/05/30/boas-praticas-projetos-codigo-aberto-llm-o-minimo/) · 2026-05-30 · Agentes e engenharia

Projetos open source feitos com LLM só ficam prontos com instalação simples, testes e CI confiáveis e documentação focada no problema. Padronizar releases e deploys torna a automação previsível.

Tags: open-source, engenharia-de-software, devops · Tópicos: Pilar 1: A superfície de instalação • Pilar 2: GitHub Actions, releases por tag e changelog • Pilar 3: Deploy de verdade, sem complicação • A lição: ninguém liga pra sua stack

### A117

[Solução Completa de Mangá: Frank Manga+, Frank Yomik, extensão Prettify-Manga](https://www.akitaonrails.com/2026/05/30/manga-plus-shueisha-desktop-frank-manga-plus/) · 2026-05-30 · Mídia e ensaios

Frank Manga+ leva o catálogo do MANGA Plus ao desktop, enquanto Prettify melhora a leitura em sites e Kindle e Frank Yomik acrescenta furigana ou tradução em páginas japonesas e coreanas.

Tags: frank-yomik, frank, llms, inteligencia-artificial · Tópicos: Decompilando o app • O app desktop • Bônus: Prettify Manga Reader pra sites de fansub • Bônus 2: Frank Yomik agora também no desktop via extensão

### A118

[LLM Benchmarks - Atualizando sobre Grok 4.3, MiniMax v3 e Opus 4.8](https://www.akitaonrails.com/2026/06/01/llm-benchmarks-grok-4-3-minimax-m3-opus-4-8/) · 2026-06-01 · Modelos e custos

No benchmark Rails 8, Opus 4.8 mantém a liderança com 95/100, enquanto Grok 4.3 e MiniMax M3 enfim ficam usáveis, mas seguem no Tier B e atrás de GPT e Opus.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: Recapitulando • Ranking atualizado • Como os três se saíram • O tamanho do gap pro topo da Tier A

### A119

[Controvérsia de IA em contribuições de projetos de código aberto - minha opinião](https://www.akitaonrails.com/2026/06/05/controversia-ia-contribuicoes-projetos-codigo-aberto-minha-opiniao/) · 2026-06-05 · Agentes e engenharia

IA em contribuições open source veio para ficar, mesmo trazendo AI slop, regressões e falsos bugs. A saída prática é automatizar triagem e auditoria, sem tirar do humano a decisão final.

Tags: open-source, agentes-de-codigo, engenharia-de-software · Tópicos: Os casos recentes • O erro é achar que você precisa revisar tudo sozinho • Eu uso porque eu uso • Minha conclusão

### A120

[Brincando de TUI com LLMs - Ratatui+Bubbletea](https://www.akitaonrails.com/2026/06/08/brincando-tui-llms-ratatui-bubbletea/) · 2026-06-08 · Modelos e custos

Criei o ratatui-bubbletea para dar ao Ratatui temas e componentes inspirados no Bubble Tea, usando Rust e LLMs. O toolkit já alimenta TUIs reais como o ai-usagebar sem substituir a biblioteca base.

Tags: ai-usagebar, ferramentas-de-desenvolvimento, rust, open-source · Tópicos: O app que não vou abrir • ai-usagebar como exemplo público • Ajustando Geary sem fork • Código pequeno ficou barato

### A121

[Burlando o bloqueio à API do GitHub no Brasil](https://www.akitaonrails.com/2026/06/11/burlando-bloqueio-api-github-brasil/) · 2026-06-11 · Segurança e privacidade

Testei o bloqueio da API do GitHub no Brasil: trocar DNS não resolveu no meu link, mas um wrapper SOCKS5h com Tor fez gh e ghpending funcionarem. É um workaround para um bloqueio opaco.

Tags: ghpending, redes, seguranca, linux · Tópicos: Como saber se você foi afetado • Por que eu não gosto da gambiarra de IP fixo • Alternativas melhores que Tor • O problema político

### A122

[LLM Benchmark: Fable 5 e a novela da Anthropic](https://www.akitaonrails.com/2026/06/11/llm-benchmark-fable-5-e-a-novela-da-anthropic/) · 2026-06-11 · Modelos e custos

Fable 5 marcou 94/100, praticamente empatado com o Opus 4.8, mas custa dez vezes mais e redireciona tarefas sensíveis. Como o Mythos não é auditável, fico no 4.8.

Tags: benchmarks-de-llm, llms · Tópicos: O contexto: a panela de pressão • A novela do Mythos • O que dá pra testar: Fable 5 no benchmark • Ranking atualizado

### A123

[ai-memory: arquitetura emergente e software maleável](https://www.akitaonrails.com/2026/06/14/ai-memory-arquitetura-emergente-e-software-maleavel/) · 2026-06-14 · Memória e recuperação

Em 24 dias, contribuidores levaram o ai-memory de um MVP pessoal a um sistema multiplataforma e multiusuário. A arquitetura nasceu do uso e só depois foi consolidada.

Tags: ai-memory, arquitetura-de-software, agile · Tópicos: Os números, hoje • A falácia do Lego • E só agora a gente parou pra consolidar • A ordem certa: make it work, make it right, make it fast

### A124

[LLM Benchmark: Kimi v2.7 code, GLM 5.2, Minimax M3 local](https://www.akitaonrails.com/2026/06/14/llm-benchmark-kimi-v2-7-code-glm-5-2-minimax-m3-local/) · 2026-06-14 · Modelos e custos

No benchmark, GLM 5.2 marcou 87 e Kimi K2.7 Code, 86. O MiniMax M3 aberto não cabe em 128 GB, enquanto programação séria ainda pede Opus 4.8 ou GPT 5.5.

Tags: benchmarks-de-llm, llms, modelos-locais · Tópicos: Pra quem chegou agora • O recado de sempre: programação séria é Opus 4.8 ou GPT 5.5 • GLM 5.2: a maior virada de uma versão pra outra no benchmark inteiro • Ranking atualizado

### A125

[A Controvérsia da LLM Rio 3.5. Plágio?](https://www.akitaonrails.com/2026/06/15/controversia-llm-rio-3-5-plagio/) · 2026-06-15 · Segurança e privacidade

A evidência pública indica que o checkpoint inicial da Rio 3.5 era uma mescla de Nex-N2-Pro e Qwen, sem crédito à Nex. O caso aponta falha de atribuição, não plágio jurídico.

Tags: llms, open-source, leis-e-regulacao · Tópicos: O que a Prefeitura do Rio anunciou • O que a Rio respondeu, na prática • Quanto trabalho parece ter tido? • O que dá pra aprender daqui

### A126

[ai-memory: memória de longo prazo (Karpathy Wiki) e auto-aprendizado (Hermes) pros seus projetos](https://www.akitaonrails.com/2026/06/16/ai-memory-memoria-longo-prazo-karpathy-wiki-auto-aprendizado-hermes-projetos/) · 2026-06-16 · Memória e recuperação

O ai-memory transforma sessões de agentes em uma wiki Markdown consultável, com hooks, MCP e handoff entre ferramentas. Um loop inspirado no Hermes promove memórias com validação, evidência e revisão opcional.

Tags: ai-memory, agentes-de-codigo, llms · Tópicos: O problema real: sessão longa vira amnésia longa • Auto-improve: sessão vira memória • Hooks, MCP e prompts: a parte que deixa usável • Fechando

### A127

[Por que LLMs vão falhar na Sua Empresa?](https://www.akitaonrails.com/2026/06/24/por-que-llms-vao-falhar-na-sua-empresa/) · 2026-06-24 · Agentes e engenharia

A tese, assumidamente especulativa, é que LLMs amplificam processos onde pessoas terceirizam decisões. A alternativa proposta são ciclos diários de decisão, implementação, teste e revisão próximos do resultado.

Tags: llms, vibe-coding, engenharia-de-software · Tópicos: O problema não é falta de especificação • A LLM reflete o usuário • Por que empresas não vão gostar disso • A conclusão incômoda

### A128

[LLM Benchmark: Sonnet 5 falha, Gemini Flash surpreende, Sakana Fugu quase chega ao Tier A](https://www.akitaonrails.com/2026/07/01/llm-benchmark-sonnet-5-gemini-3-5-flash-sakana-fugu-ultra/) · 2026-07-01 · Modelos e custos

No benchmark de coding, Sonnet 5 marcou 58/100 porque chamou uma API inexistente, enquanto Gemini 3.5 Flash fez 93/100. Sakana Fugu Ultra ficou em 79/100, perto do Tier A.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: Pra quem caiu de paraquedas • Sonnet 5: passou no Docker, falhou no coração • Qwen3.7, Step 3.7 e o rodapé do Qwen 3.6 • Meu uso real hoje

### A129

[Off-Topic: Não tenha esperança com Política - Como se tornar imune](https://www.akitaonrails.com/2026/07/01/rant-nao-tenha-esperanca-com-politica-como-se-tornar-imune/) · 2026-07-01 · Mídia e ensaios

Defendo tratar política como risco ambiental que você administra, igual a chuva e câmbio, em vez de torcer por ela como time de futebol. A estratégia: ampliar renda em moeda forte, entender impostos e organizar patrimônio dentro da lei.

Tags: politica, pessoal · Tópicos: Política virou futebol • Pare de terceirizar sua vida • Casamento, filhos e contratos • Gente competente vale ouro

### A130

[Frank GO: brincando de GO com IA](https://www.akitaonrails.com/2026/07/06/frank-go-brincando-de-go-com-ia/) · 2026-07-06 · Engenharia reversa e emulação

Criei o Frank GO como um fork do Sabaki com KataGo, reunindo mais de 4.700 tsumego, partidas históricas e 15 jogos de Hikaru no Go. Overlays tornam território e pontuação visíveis para iniciantes.

Tags: frank, llms, inteligencia-artificial, games · Tópicos: SGF e o problema do material espalhado • 2008: a era GNU Go • Overlays pra quem está começando • E quando você quiser jogar contra gente

### A131

[Fiz o Fable 5 analisar código do TikTok, Clash of Kings e Gov.br - Entendendo Fingerprint](https://www.akitaonrails.com/2026/07/08/fable-5-analisar-codigo-tiktok-clash-of-kings-govbr-fingerprint/) · 2026-07-08 · Segurança e privacidade

Uma análise estática, feita com o Fable 5, compara o fingerprint opaco do TikTok, o UUID persistente do Clash of Kings e os cuidados de privacidade do gov.br, com ressalvas sobre o método.

Tags: seguranca, engenharia-de-software · Tópicos: Descompilar Android é fácil demais • Os três apps • O que dá pra fazer • O ponto do post

### A132

[LLM Benchmarks: Grok 4.5 e GPT 5.6 Sol](https://www.akitaonrails.com/2026/07/09/llm-benchmark-grok-4-5-gpt-5-6-sol/) · 2026-07-09 · Modelos e custos

Grok 4.5 entrou na Tier A com 87, e GPT 5.6 Sol marcou 92. O Sol venceu o GPT 5.5 por 92 a 81 no A/B cego, mas a reauditoria o levou a 85. Com o cache-read corrigido, Opus 4.8 segue o melhor equilíbrio na API.

Tags: benchmarks-de-llm, llms · Tópicos: Pra quem caiu de paraquedas • Grok 4.5: a família Grok enfim chega na Tier A • A reauditoria: o GPT 5.5 caiu de 96 pra 85 • Preço: a conta mudou desde o último post

### A133

[A Resposta sobre Bun em Rust que Andrew Kelly deveria ter feito](https://www.akitaonrails.com/2026/07/09/resposta-sobre-bun-em-rust-que-andrew-kelly-deveria-ter-feito/) · 2026-07-09 · Web e linguagens

Usei Claude Fable 5 e GPT 5.6 Sol como árbitros para comparar Rust e Zig no rewrite do Bun. Rust ajuda a reduzir bugs de ownership e custo de manutenção, mas o método com agentes pesou tanto quanto a linguagem.

Tags: linguagens-de-programacao, rust, zig · Tópicos: O que o Rust compra de verdade • Arenas: sim, Bun já usava • Miri, crates e o mundo real • Então Zig falhou?

### A134

[Como me precaver pros meus agentes não apagarem minhas coisas?](https://www.akitaonrails.com/2026/07/11/como-me-precaver-pros-meus-agentes-nao-apagarem-minhas-coisas/) · 2026-07-11 · Segurança e privacidade

LLMs apagando arquivos de gente famosa viraram manchete essa semana. Em cinco meses de uso pesado, em YOLO mode, nunca aconteceu comigo. Mas eu também não confio: snapshots BTRFS, backups restic, sandbox e disciplina.

Tags: ai-jail, agentes-de-codigo, seguranca, armazenamento-e-backup · Tópicos: Cinco meses de maratona, zero acidentes • Camada 2: BTRFS e snapshots (a rede de segurança de verdade) • E nas empresas? Profissionalismo • Conclusão: disciplina

### A135

[Notícias Quânticas: Majorana 2 e entendendo Shor](https://www.akitaonrails.com/2026/07/12/noticias-quanticas-majorana-2-e-entendendo-shor/) · 2026-07-12 · Segurança e privacidade

A Microsoft anunciou o Majorana 2 com qubits de 20 segundos e físicos respondendo que nada foi resolvido. Aproveito pra explicar direito o algoritmo de Shor, por que fatoração vira busca de período, e no que computador quântico é bom de verdade.

Tags: computacao-quantica, ciencia · Tópicos: Majorana 2: o anúncio • O histórico que o anúncio prefere não lembrar • Então computador quântico é bom com "funções periódicas"? • Conclusão: guarde o hype no armário

### A136

[Usando IA pra resolver meus probleminhas do dia-a-dia](https://www.akitaonrails.com/2026/07/12/usando-ia-pra-resolver-meus-probleminhas-do-dia-a-dia/) · 2026-07-12 · Agentes e engenharia

Um apanhado dos meus pequenos projetos open source: relógio de mesa com widgets, leitores de mangá, email decente, treino de digitação, karaokê de YouTube, ComfyUI em Docker e mais. Tudo nascido de probleminhas reais do meu dia-a-dia.

Tags: vibe-coding, open-source, inteligencia-artificial · Tópicos: clock-tui: um relógio de mesa que virou painel • Mangá em japonês: FrankYomik, FRANK MANGA+ e FRANK Scanlation • distrobox-gaming: uma biblioteca de como instalar jogos no Linux • E tem mais de onde vieram esses

### A137

[LLM Benchmark: Kimi K3 chegou no nível do Claude Opus?](https://www.akitaonrails.com/2026/07/17/llm-benchmarks-kimi-k3/) · 2026-07-17 · Modelos e custos

Coloquei o Kimi K3 para criar sozinho um chat em Rails 8: fez 89/A, superou o Opus 4.6 e foi uma alternativa mais barata ao Opus 4.8. Ainda ficou atrás dele em arquitetura, hardening e testes.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: Pra quem caiu de paraquedas • Ranking atual: 40 modelos • O que o K3 escreveu de verdade • Bônus: GLM 5.2 contra Opus

### A138

[LLM Benchmark: Devo usar o que tem nota maior?](https://www.akitaonrails.com/2026/07/19/llm-benchmark-devo-usar-o-que-tem-nota-maior/) · 2026-07-19 · Modelos e custos

Por que o primeiro lugar num ranking de LLMs não é necessariamente o melhor modelo, por que 90+ é um cluster e como usar benchmarks sem terceirizar sua decisão técnica.

Tags: benchmarks-de-llm, llms · Tópicos: A nota é do projeto, não do modelo inteiro • Acima de 90, leia como um grupo • E por que GPT 5.4 aparece acima do 5.5 e do 5.6? • Como usar um benchmark sem virar torcedor

### A139

[Novidades no meu AI-MEMORY: cada vez melhor pra usar com suas IAs](https://www.akitaonrails.com/2026/07/20/novidades-no-meu-ai-memory-cada-vez-melhor-pra-usar-com-suas-ias/) · 2026-07-20 · Memória e recuperação

ai-memory run mantém a mesma sessão de programação ao alternar entre Claude Code, Codex e outros harnesses, com workstreams pesquisáveis e integração com ai-jail e ai-usagebar.

Tags: ai-memory, agentes-de-codigo, ai-jail, ai-usagebar · Tópicos: A sessão também faz parte do projeto • O que entra na workstream • Bônus: ai-jail por fora, YOLO por dentro • Atualizando

### A140

[AI-Jail: update de segurança, Docker vira opt-in](https://www.akitaonrails.com/2026/07/25/ai-jail-update-seguranca-docker-opt-in/) · 2026-07-25 · Segurança e privacidade

O issue #88 provou que o socket do Docker no ai-jail dava root no host a qualquer agente. Na v1.16.0 o passthrough virou opt-in. A falha, a demo, as boas práticas e por que o Podman nasceu dessa crítica.

Tags: ai-jail, containers, seguranca · Tópicos: Atualize pra v1.16.0 • O que o issue #88 mostrou • Por que isso ainda existe? • Boas práticas pra isso não morder você

### A141

[LLM Benchmark: Opus 5 é bom?](https://www.akitaonrails.com/2026/07/25/llm-benchmark-opus-5-e-bom/) · 2026-07-25 · Modelos e custos

Opus 5 fez 95/100 no benchmark Rails, empatou com Opus 4.8 e passou o Fable 5 por um ponto. A tarifa é metade da do Fable, mas o teste estreito não define o melhor LLM.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: Onde a Anthropic posiciona o Opus 5 • Ranking atualizado: tabela principal + Opus 5 • O preço: metade do Fable, mas cuidado com a conta • O Opus 5 também derrubou o antigo campeão

### A142

[Novo LLM Benchmark: refiz todos os testes!](https://www.akitaonrails.com/2026/07/30/novo-llm-benchmark-refiz-todos-os-testes/) · 2026-07-30 · Modelos e custos

Refiz o LLM Coding Benchmark com uma prova mais difícil, três fases, harnesses nativos e tiers novos. Fable liderou, Terra empatou com Sol como melhor GPT e 24 modelos ficaram aptos para programação.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: Por que aposentei o v1 • O novo ranking • Opus contra Sonnet, Sol contra Terra • Por que não refiz os modelos locais

### A143

[Removendo DRM de ebooks de Kindle em 2026](https://www.akitaonrails.com/2026/07/30/removendo-drm-de-ebooks-de-kindle-em-2026/) · 2026-07-30 · Infraestrutura e hardware

Usei Calibre, DeDRM 10.0.28, KFX Input e o Kindle da Microsoft Store numa VM do Omarchy para arquivar 106 livros e validar a conversão pra EPUB sob meu controle.

Tags: armazenamento-e-backup, linux, open-source · Tópicos: Antes de tudo: não jogue Kindle velho fora • Por que copiar do Kindle pelo USB não resolveu • Gerando os KFX-ZIP e a chave K4I • Faça backup do que realmente importa

### A144

[URGENTE - Se você guarda Bitcoins em ColdCard: MOVA TUDO](https://www.akitaonrails.com/2026/07/31/urgente-se-voce-guarda-bitcoins-em-coldcard-mova-tudo/) · 2026-07-31 · Segurança e privacidade

Uma falha de entropia deixou seeds geradas por firmwares da ColdCard muito abaixo da segurança prometida, com perdas estimadas acima de 1.000 BTC. Entenda o bug e migre sem repetir o erro.

Tags: bitcoin-e-criptomoedas, seguranca, hardware · Tópicos: Quem precisa agir agora • O que uma wallet realmente guarda • Sparrow, air gap e PSBT • Então qual hardware wallet eu recomendo?

### A145

[Explorando o problema escandaloso do RNG da Coinkite](https://www.akitaonrails.com/2026/08/01/explorando-o-problema-escandaloso-do-rng-da-coinkite/) · 2026-08-01 · Segurança e privacidade

Como um atacante enumera o espaço reduzido de chaves da ColdCard, encontra wallets vulneráveis na blockchain pública e move os fundos. Dados reais do roubo em andamento e código didático passo a passo.

Tags: bitcoin-e-criptomoedas, seguranca, hardware · Tópicos: O resumo do post anterior • Evidência real na blockchain • Código de prova de conceito • O que o atacante ainda não fez

### A146

[Por que uma eleição digital perfeita ainda não seria viável?](https://www.akitaonrails.com/2026/08/07/por-que-uma-eleicao-digital-perfeita-ainda-nao-seria-viavel/) · 2026-08-07 · Segurança e privacidade

Um exercício de ciência da computação: como montar uma eleição digital com verificabilidade ponta a ponta usando compromissos, Merkle trees e provas de conhecimento zero, e por que mesmo esse sistema 'perfeito' não serviria na prática.

Tags: politica, seguranca, tutoriais · Tópicos: "A urna é segura porque não está na internet" • Peça 3: a Merkle tree — a urna que qualquer um audita • Juntando tudo: o protocolo completo • Apêndice 3: por que "conhecimento zero" é tão difícil de engolir

### A147

[A Volta da Intel: ARM64 vs X86-64 não é como você imagina](https://www.akitaonrails.com/2026/08/11/a-volta-da-intel-arm64-vs-x86-64-nao-e-como-voce-imagina/) · 2026-08-11 · Infraestrutura e hardware

Panther Lake já empata com o Apple M5 em multi-core e entrega bateria de MacBook em laptop x86. Minha tese: ISA não define eficiência desde os anos 90, e a crise da Intel foi gerencial, não arquitetural.

Tags: hardware, reviews · Tópicos: O que os reviews mostram • A conta dos transistores • A queda foi gerencial, não arquitetural • A volta, com os pés no chão

### A148

[Davi e Golias digital: Entendendo MegaLag vs Honey/Paypal](https://www.akitaonrails.com/2026/08/12/davi-e-golias-digital-entendendo-megalag-vs-honey-paypal/) · 2026-08-12 · Segurança e privacidade

O Honey roubou comissões de criadores por anos com um defeat device em JSON puro. Explico o ssd.json linha por linha, a reescrita sob o PayPal e a ação coletiva que o PayPal não conseguiu derrubar.

Tags: seguranca, mercado-de-tecnologia · Tópicos: O que o Honey deveria ser • O modelo de negócio contra as lojas • A reescrita do PayPal • A ação coletiva

### A149

[Entendendo a censura ao Discord e a ECA digital](https://www.akitaonrails.com/2026/08/13/entendendo-a-censura-ao-discord-e-a-eca-digital/) · 2026-08-13 · Segurança e privacidade

A ANPD mandou o Discord desligar o Go Live no Brasil porque a criptografia impede a moderação. Explico o caso de Naviraí, a Lei Felca, o choque com a LGPD, a nova majorante pra uso de VPN e o precedente perigoso que isso tudo abre.

Tags: seguranca, leis-e-regulacao, politica · Tópicos: O caso de Naviraí • O oximoro: "pode criptografar, desde que a gente possa ler" • E os criminosos de verdade? • Conclusão: estamos virando um país censurado?

### A150

[LLM Benchmarks: Qwen 3.8, GLM 5.3, Gemini 3.7, Grok 4.6](https://www.akitaonrails.com/2026/08/15/llm-benchmarks-qwen-3-8-glm-5-3-gemini-3-7/) · 2026-08-15 · Modelos e custos

GLM 5.3 fez 94 e encostou no trio da liderança. Qwen 3.8 Max saltou de 51 pra 92 ao parar de alucinar a API do RubyLLM. Gemini 3.7 Flash fez 93 — depois de ter a primeira rodada anulada por cola. E o Qwen 27B local mostrou que o gargalo agora é contexto.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: Onde eles caem no ranking • GLM 5.3: o degrau mais solitário da tabela • Qwen 3.8 27B local: a rodada mais trabalhosa do ano • Conclusão: quão perto eles chegaram?

### A151

[Entendendo IA Watermark da Anthropic: como burlar](https://www.akitaonrails.com/2026/08/16/entendendo-ia-watermark-da-anthropic/) · 2026-08-16 · Segurança e privacidade

O Claude agora carimba tudo que escreve com um watermark estatístico invisível, exigência da lei europeia de IA. Como funciona, o que o AI Act exige e a reescrita em outro LLM que apaga o sinal.

Tags: llms, seguranca, leis-e-regulacao · Tópicos: O que é esse watermark, de verdade • A lei europeia por trás do carimbo • Que prompt faria isso • Como este texto foi feito

### A152

[O que significa o Paper do Google sobre Vulnerabilidade Quântica](https://www.akitaonrails.com/2026/08/16/o-que-significa-o-paper-do-google-sobre-vulnerabilidade-quantica/) · 2026-08-16 · Segurança e privacidade

Google, Ethereum Foundation e Stanford estimam quebrar a secp256k1 com menos de 500 mil qubits. Comparo com GLM, Kimi e ChatGPT, calibro a chance real de roubo nos próximos anos e o que dá pra fazer hoje.

Tags: computacao-quantica, bitcoin-e-criptomoedas, seguranca · Tópicos: O que o paper realmente diz, em português de engenheiro • A pergunta que interessa: qual a chance real, e quando? • O que você pode fazer hoje • Onde a gente está, afinal

### A153

[Hot take: Harness, Loop Engineering, Graph Engineering são Bullshit](https://www.akitaonrails.com/2026/08/18/hot-take-harness-loop-engineering-graph-engineering-sao-bullshit/) · 2026-08-18 · Agentes e engenharia

Postei que Harness Engineering, Loop Engineering e Graph Engineering são bullshit pra vender consultoria e curso. Sustento com recibo: mais de 30 repos públicos, uma maratona de IA e um benchmark inteiro — tudo sem nenhuma dessas 'disciplinas'.

Tags: inteligencia-artificial, llms, vibe-coding · Tópicos: O meu recibo • Loop Engineering, Graph Engineering, Spec-Driven Development • O que você realmente precisa • Conclusão: pede o recibo

### A154

[Guia de Sobrevivência para uma Internet Censurada](https://www.akitaonrails.com/2026/08/19/guia-de-sobrevivencia-para-uma-internet-censurada/) · 2026-08-19 · Segurança e privacidade

Do bloqueio do X à majorante de pena pra VPN: o Brasil ensaia censura de verdade. Guia em três fases (VPN comercial, VPN auto-hospedada passo a passo e protocolos ofuscados) pra manter sua comunicação de pé enquanto ainda dá.

Tags: redes, seguranca, leis-e-regulacao · Tópicos: O histórico: nada disso é novo • Fase 1: VPN comercial, o mínimo que todo mundo deveria ter • O inimigo invisível: DPI • Fase 3: quando nem a sua VPS basta

### A155

[LLM Benchmarks: Os últimos Deepseek v4, parem de perguntar](https://www.akitaonrails.com/2026/08/22/llm-benchmarks-os-ultimos-deepseek-v4-parem-de-perguntar/) · 2026-08-22 · Modelos e custos

Rodei os snapshots novos do Deepseek v4 no benchmark: Flash saltou de 80 pra 90 e o Pro de 82 pra 91, ambos Tier A, os mais baratos do pelotão. Continuo preferindo Kimi K3 e GLM 5.3, e explico por que nota parecida não significa modelo equivalente.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: O que essa nota mede (e o que ela não mede) • Os snapshots novos: o que mudou de julho pra cá • E contra os outros chineses? • Conclusão: parem de perguntar

### A156

[AI-MEMORY 2.0 - o melhor sistema de memória para agentes e times](https://www.akitaonrails.com/2026/09/02/ai-memory-2-0-melhor-sistema-memoria-agentes-e-times/) · 2026-09-02 · Memória e recuperação

O ai-memory chegou na versão 2.0 com formato aberto OKF, embeddings locais por padrão e suporte a times trabalhando em paralelo. Comparo com a concorrência e mostro o que só o ai-memory entrega.

Tags: ai-memory, agentes-de-codigo, open-source · Tópicos: Por que virou 2.0 • Embeddings locais, ligados por padrão • Onde o ai-memory fica frente à concorrência • Como pegar a 2.0

### A157

[Desafio pra IA: converter ROMs de NES pra Master System/SMS](https://www.akitaonrails.com/2026/09/07/desafio-pra-ia-converter-roms-de-nes-pra-master-system-sms/) · 2026-09-07 · Engenharia reversa e emulação

Tentei usar LLMs de fronteira pra converter ROMs de NES em jogos de Master System. Explico a arquitetura, por que traduzir 6502 pra Z80 sai lento, o emulador como oráculo de feedback e onde os mappers travam.

Tags: retrocomputacao, agentes-de-codigo, games, emulacao · Tópicos: Por que Master System, e não NES? • A arquitetura da solução • O pulo do gato: fazer a IA rodar o emulador • Castlevania e o problema dos mappers

### A158

[Você é um idiota se acredita nas propagandas enganosas da OpenAI, Anthropic, NVIDIA. Entenda](https://www.akitaonrails.com/2026/09/09/propagandas-enganosas-da-openai-anthropic-nvidia/) · 2026-09-09 · Mídia e ensaios

Nvidia e OpenAI declararam que a AGI chegou, a OpenAI resolveu um problema do milênio na marra e ameaçou a carreira de um matemático, e um funcionário da Anthropic saiu chorando Skynet. Desmonto a propaganda.

Tags: inteligencia-artificial, llms, negocios · Tópicos: "A AGI chegou", diz quem vende a pá • O funcionário da Anthropic que "se demitiu em protesto" • A pergunta que todo programador devia fazer, e não faz • Apêndice: o fine print

### A159

[Códigos de Conduta são a Raiz de Todo Mal: Recuperando sua Liberdade](https://www.akitaonrails.com/2026/09/14/codigo-de-conduta-e-a-raiz-de-todo-o-mal/) · 2026-09-14 · Mídia e ensaios

Códigos de conduta venderam proteger minorias e serviram pra cancelar Eich, Stallman, Garfield e Torvalds. Dez anos depois, nenhum estudo mostra ganho de diversidade, e o mais recente mostra o documento afastando quem já estava dentro.

Tags: off-topic, open-source, politica · Tópicos: A bolha que financiou tudo isso • E os resultados? • A parte filosófica • O meu Cortlandt

### A160

[Novo LLM Benchmark v4: retestando TODOS os principais LLMs (Parte 1)](https://www.akitaonrails.com/2026/09/15/novo-llm-benchmark-v4-retestando-todos-llms-parte-1/) · 2026-09-15 · Modelos e custos

Refiz meu benchmark do zero pela terceira vez. Rejeitei uma versão inteira, construí um app Rails sabotado com CVEs reais e gastei mais de 4 mil dólares em 9 dias. Nesta Parte 1, o processo, o custo e o porquê.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: O problema que o v2 não resolveu • v4: um app real, sabotado de propósito • O preço disso tudo • Isso não é a verdade absoluta sobre nada

### A161

[Novo LLM Benchmark v4: retestando 39 LLMs (Parte 2)](https://www.akitaonrails.com/2026/09/15/novo-llm-benchmark-v4-retestando-todos-llms-parte-2/) · 2026-09-15 · Modelos e custos

A tabela completa do v4, quase quarenta modelos ranqueados por vigilância, não por completude: seis empates no topo, um modelo de graça batendo metade do Claude, GLM ganhando num plano flat-rate, e o teste que fiz pra saber se Kimi ou DeepSeek escondem uma ligação secreta com Claude por baixo do capô.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: A tabela completa • Por que nome grande também erra • O fundo da tabela e quem não sobreviveu • Fechando as duas partes

### A162

[Por que coisas como TypeSafe IA não me interessam](https://www.akitaonrails.com/2026/09/16/por-que-coisas-como-typesafe-ia-nao-me-interessam/) · 2026-09-16 · Mídia e ensaios

Um punhado de gente apareceu nos comentários perguntando 'você já testou o TypeSafe?'. Uso isso como gancho pra explicar minha regra sobre ferramenta de IA nova, investigar o caso de verdade, e explicar por que não perco tempo economizando token.

Tags: inteligencia-artificial, agentes-de-codigo, llms · Tópicos: Minha regra: não uso nada até doer não ter • Perguntei pras IAs, não confiei nas IAs • Minha desconfiança tinha fundamento? • E essa história de economizar token?

### A163

[Falando um pouco sobre minhas Skills de IA](https://www.akitaonrails.com/2026/09/17/falando-um-pouco-sobre-minhas-skills-de-ia/) · 2026-09-17 · Agentes e engenharia

Skills de agente são só prompts em arquivos de texto. Eu mantenho 25 no meu my-skills, de pr-audit a fact-check, e elas já fecharam mais de mil PRs e issues nos meus projetos. A recomendação: não copie skill de terceiro, construa a sua.

Tags: agentes-de-codigo, automacao, llms · Tópicos: O que é uma skill, de verdade • O que eu faço com isso todos os dias • Skills são pouco. Conhecimento é muito. • Ninguém sabe o que você precisa

### A164

[A IA desmascarou a histeria das mudanças climáticas](https://www.akitaonrails.com/2026/09/17/ia-desmascarou-histeria-mudancas-climaticas/) · 2026-09-17 · Mídia e ensaios

A corrida da IA por energia enterrou a pauta climática: big techs religando usinas nucleares, a Alemanha admitindo o erro, datacenters já consumindo o dobro da frota global de EVs. Com os números de Bjorn Lomborg, o apocalipse climático como má alocação de trilhões.

Tags: ciencia, politica, inteligencia-artificial · Tópicos: Toda década tem o seu apocalipse • A volta da energia nuclear • A aritmética da insignificância • A histeria morreu de causa natural: dinheiro

### A165

[Nova linguagem voltada pra IA acabou de ser lançada: Bend 2](https://www.akitaonrails.com/2026/09/19/nova-linguagem-voltada-pra-ia-bend-2/) · 2026-09-19 · Web e linguagens

Bend 2, do pesquisador brasileiro Victor Taelin, chegou prometendo velocidade de C, paralelismo em GPU e provas formais que barram erros de IA. Eu testei portando dois projetos meus de Rust logo no lançamento. Potencial tem de sobra; stdlib e ecossistema ainda são de brinquedo.

Tags: linguagens-de-programacao, inteligencia-artificial, rust · Tópicos: Quem é Victor Taelin • O que o Bend 2 promete • A realidade nua e crua • O recado final

### A166

[Parem de inventar desculpas e façam mais deploy! Com a IA, a premissa mudou. Entendam.](https://www.akitaonrails.com/2026/09/22/parem-de-inventar-desculpas-e-facam-mais-deploy-a-premissa-mudou/) · 2026-09-22 · Agentes e engenharia

Com LLM de fronteira errando menos que a maioria dos devs humanos, a única desculpa real pra segurar deploy é a burocracia do seu próprio processo de review. Uso meus projetos open source, CI/CD multiplataforma e números reais de contribuição pra mostrar como faço isso desde fevereiro.

Tags: devops, engenharia-de-software, agentes-de-codigo, vibe-coding · Tópicos: A premissa mudou, e a maioria não percebeu • O ambiente mínimo recomendado • CI/CD multiplataforma sem esforço • A conclusão que interessa

### A167

[Cuidado! Pseudo-Techcrunch tentou me pegar em golpe! E Calendly é uma MERDA](https://www.akitaonrails.com/2026/09/22/pseudo-techcrunch-tentou-me-pegar-em-golpe-calendly-e-uma-merda/) · 2026-09-22 · Segurança e privacidade

Uma conta se passando por jornalista da TechCrunch me mandou DM hoje pedindo reunião, com um link de Calendly que redireciona pra uma tela de autorização OAuth do X. É o mesmo golpe que já pegou o José Valim, criador do Elixir. Documento o golpe passo a passo, com prova técnica.

Tags: seguranca, inteligencia-artificial · Tópicos: A conta • Eu já sabia que era golpe • O que eu confirmei por conta própria • Pra quem tentou

### A168

[LLM Benchmark v4: Genesys PI, novo competidor brasileiro!](https://www.akitaonrails.com/2026/09/23/llm-benchmark-v4-genesys-pi-novo-competidor-brasileiro/) · 2026-09-23 · Modelos e custos

A LUA Vision me chamou pelo LinkedIn oferecendo acesso de teste ao Genesys PI, modelo brasileiro treinado do zero. Rodei os dois tiers, House e Enterprise, no meu benchmark v4 de sabotagem, comparo contra Opus, GPT-6, Grok e concorrentes chineses, e analiso preço, vantagens e onde ele faz sentido no mercado nacional.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: A tabela atualizada, com o Genesys PI dentro • Como o Genesys PI se saiu contra a fronteira e contra a concorrência chinesa • Onde o Genesys PI se encaixa no mercado brasileiro • Disclaimer final

### A169

[LLM Benchmark v4: Opus 5.5, GPT Sol/Luna 6, Mimo 2.6, Grok 4.7](https://www.akitaonrails.com/2026/09/23/llm-benchmark-v4-opus-5-5-gpt-6-sol-luna-mimo-2-6-grok-4-7/) · 2026-09-23 · Modelos e custos

Cinco modelos novos entraram no meu benchmark v4 de sabotagem: Opus 5.5, GPT 6 sol e luna, MiMo V2.6 Pro e Grok 4.7. Comparo com benchmark externo, respondo se compensa migrar, e o Grok 4.7 regride feio contra o próprio antecessor.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: Recapitulando a metodologia bem rápido • As surpresas dessa rodada • Vale a pena migrar pra versão nova? • Fechando com uma ironia que eu não fabriquei

### A170

[Os Limites das LLMs: Boas em reproduzir o que existe. Caras pro que não existe](https://www.akitaonrails.com/2026/09/28/llms-sao-boas-em-reproduzir-o-que-existe-e-coisas-novas/) · 2026-09-28 · Agentes e engenharia

Todo LLM foi treinado só no que é público, mas 81,5% da atividade no GitHub acontece em repositórios privados e o código de todo software proprietário nunca entrou no treino. Nos meus projetos de retrocomputação senti na pele onde a máquina para: sem referência e sem oráculo, ela gira em força bruta direcionada.

Tags: llms, agentes-de-codigo, retrocomputacao, engenharia-de-software · Tópicos: O ponto cego do treinamento • Quatro experimentos caseiros • O steelman: força bruta direcionada funciona, a preço de ouro • Onde isso deixa a profissão

### A171

[O Mistério do Genesys PI da LUA Vision - Modelo Frontier Brasileiro??](https://www.akitaonrails.com/2026/09/30/o-misterio-do-genesys-pi-da-lua-vision-modelo-frontier-brasileiro/) · 2026-09-30 · Modelos e custos

Depois do primeiro teste do Genesys PI, a LUA Vision corrigiu bugs na API e eu rodei tudo de novo: custo caiu 85%, o House subiu pra 95,5 e o Enterprise ficou igual. Fiz também uma análise forense de caixa-preta pra responder se o modelo é um Qwen rebatizado, um gpt-oss disfarçado ou um proxy de API. Separo o que está checado do que ainda é só a palavra deles.

Tags: benchmarks-de-llm, llms, inteligencia-artificial · Tópicos: Disclaimer novo • Experimento extra: o Genesys PI auditando o ai-jail • Agora sim: o que a LUA diz que fez • Onde eu estou parado

### A172

[Entendendo o Hype do Jev: pra que serve?](https://www.akitaonrails.com/2026/10/03/entendendo-o-hype-do-jev-pra-que-serve/) · 2026-10-03 · Modelos e custos

O Jev é um classificador hospedado, e o choque de '193x mais rápido' só existe porque muita gente usa LLM de chat como classificador caro. Reproduzo o ensaio do Paulo Câmara, da LUA Vision, com os gráficos dele, explico o que é um classificador e por que é a primeira coisa que um cientista da computação pensa, aponto onde o ensaio pede desconto, comparo com as alternativas abertas Clef e Laya, e fecho com como pensar em ferramenta desse tipo no seu projeto.

Tags: inteligencia-artificial, llms, engenharia-de-software · Tópicos: Este texto é uma colaboração • O artigo do Paulo: "O aluno que marca a letra A" • O Decision Index: como medir isso você mesmo • Como programador deve pensar nisso

### A173

[Desastre no meu NAS! Como quase perdi 90 TB de dados](https://www.akitaonrails.com/2026/10/06/desastre-no-meu-nas-como-quase-perdi-90-tb-de-dados/) · 2026-10-06 · Infraestrutura e hardware

Troquei um disco do meu Synology DS1821+ e acordei no dia seguinte com dois discos críticos num array que só aguenta perder um. Post-mortem completo: por que SHR-1 não bastou, o aviso que o DSM nunca mandou, os R$ 185 mil de um QNAP comprado às pressas, e a recuperação: rsync paralelo NAS a NAS, o disco lento que segurava o array, a verificação de 5,9 milhões de arquivos, o susto do thick provisioning e os dois NAS saudáveis em RAID-6.

Tags: armazenamento-e-backup, homelab, hardware · Tópicos: Eu uso NAS faz muito tempo • Pra onde copiar 90 TB? • O que a Synology explicou • Seis dias depois: o final da história

### A174

[Qual modelo de decisão/classificador de IA tipo Jev é melhor?](https://www.akitaonrails.com/2026/10/10/qual-modelo-de-decisao-classificador-de-ia-tipo-jev-e-melhor/) · 2026-10-10 · Modelos e custos

Rodei meu próprio benchmark de modelos de decisão: Jev, Clef, OpenAI Decisions e Microsoft Decision-1 na nuvem, mais dezoito configurações abertas (Perplexity Decider 27B, Decision 3.0 e Edge, Clef-flash, Kev, Jebadiah, Mapika, Eikos, Laya, Julia, GLiNER, Simple-Jev) no meu Strix Halo via ROCm e numa RTX 5090 via CUDA, em mais de 22 mil classificações com casos em inglês e português. O topo agora tem dois de pesos abertos: Perplexity e Decision 3.0 empataram em 99,4%, com rótulos idênticos nas 1.024 classificações e 100% em português. O Microsoft Decision-1 empatou com o Jev em 97,6% sendo o hospedado mais barato. Na 5090 os 4B caem pra 39-91 ms, mais rápidos que qualquer hospedado, e os campeões de 27B nem cabem nos 32 GB da placa. Tabela completa, custo em e-mails de suporte, pegadinhas e onde os dados convergem.

Tags: benchmarks-de-llm, modelos-locais, inteligencia-artificial, llms · Tópicos: Como eu testei • Quanto custa, em e-mails de suporte • Quão difícil é rodar os melhores abertos na sua máquina • Onde os dados convergem

### A175

[Existem Linguagens Melhores pra programar com LLMs?](https://www.akitaonrails.com/2026/10/11/existem-linguagens-melhores-pra-programar-com-llms/) · 2026-10-11 · Modelos e custos

DHH converteu o Campfire dele pra várias linguagens com IA e saiu postando que Rust ganhou. Em vez de brigar no X, montei um benchmark reproduzível: 7 linguagens, 4 configurações de LLM, 112 tentativas de implementação, e um teste de fila sob pressão com Elixir, Rust, Rails e Ruby puro. Resultado: nenhum ranking de linguagem se sustenta, Ruby conciso custou mais tokens que Rust, tipagem forte não poupou reparo nenhum, e sob carga as quatro stacks empataram em vazão. O que importa é teste e disciplina, não linguagem.

Tags: benchmarks-de-llm, linguagens-de-programacao, llms, elixir-e-erlang · Tópicos: Não existe linguagem melhor, existe ferramenta certa • O benchmark • Resultado 2: linguagem concisa não economizou token • Afinal, a linguagem importa?

### A176

[LLMs + Agentes = competente o suficiente](https://www.akitaonrails.com/2026/10/12/llms-agentes-competente-o-suficiente/) · 2026-10-12 · Agentes e engenharia

Uma síntese do que venho medindo e escrevendo: os LLMs convergiram. A arquitetura transformer chegou perto do teto, a guerra de parâmetros acabou, e o salto que todos sentimos em 2025 e 2026 veio do harness agêntico (tool calling, prompt caching, sessões longas), não de uma inteligência de base ordens de magnitude maior. Reconto a linha do tempo de 2019 pra cá com fontes, explico por que o agente permite um modelo menos denso, e por que isso já é competente o suficiente pra automatizar engenharia de software de verdade.

Tags: llms, inteligencia-artificial, agentes-de-codigo, engenharia-de-software · Tópicos: Convergência, não salto • Por que o agente permite um modelo menos denso • O loop que ninguém vê • "Competente o suficiente"

### A177

[Usuários Linux: sempre escolham BTRFS, não EXT4](https://www.akitaonrails.com/2026/10/12/usuarios-linux-sempre-escolham-btrfs-nao-ext4/) · 2026-10-12 · Infraestrutura e hardware

Continuação do artigo do desastre no NAS: a escolha do filesystem é decisão de vida ou morte dos seus dados. História do ext4 e do btrfs, snapshots, subvolumes, deduplicação por reflink, proteção contra corrupção, compressão medida em GB reais (630 GB de graça em 2,2 TB), ZFS vs btrfs em NAS, recuperação de boot por snapshot com Limine e MicroOS, e a higiene de armazenamento na era do AI coding: Rust, Docker, caches de modelo, worktrees de agente e como automatizar a limpeza.

Tags: linux, armazenamento-e-backup, homelab, omarchy · Tópicos: De onde vieram os dois • Synology usa btrfs, QNAP usa ZFS • A limpeza da casa na era do AI coding • Conclusão: na era da IA, disco não é detalhe

### A178

[Auto-publiquei meu próprio Livro/e-book: Competente o Suficiente](https://www.akitaonrails.com/2026/10/13/auto-publiquei-meu-proprio-livro-ebook-competente-o-suficiente/) · 2026-10-13 · Mídia e ensaios

Publiquei meu livro sobre IA, de graça, em EPUB e PDF: os 131 textos de 2026 do blog, quase meio milhão de palavras, reorganizados em 20 capítulos, 10 apêndices, glossário e mais de 300 referências. Este texto é o bastidor técnico: o inventário com hash de cada post, o contrato que cada agente lia antes de escrever, os rascunhos em paralelo, a marca invisível por parágrafo que liga o livro ao blog, o verificador que reprova capítulo com erro, o que a conferência pegou de errado nos meus próprios posts, e a pipeline Quarto, Typst e Pandoc que gera tudo. É preview: abra uma issue se achar erro.

Tags: inteligencia-artificial, agentes-de-codigo, open-source · Tópicos: O que tem dentro • Passo 5: uma marca invisível por parágrafo • Lançar é empurrar uma tag • Baixe, leia, e me diga onde errei

### A179

[Engenharia Reversa com IA: a Adobe morreu?](https://www.akitaonrails.com/2026/10/13/engenharia-reversa-com-ia-a-adobe-morreu/) · 2026-10-13 · Engenharia reversa e emulação

Na mesma semana, um dev soltou sete clones da Adobe feitos com Claude, o REA passou de 100 mil estrelas prometendo 'engenharia reversa de qualquer coisa', e o retrô ganhou port novo todo dia. A conclusão viral: nenhum binário é sagrado, a Adobe morreu, programador morreu. Explico o que cada coisa dessas faz de verdade: o PhotoCraft é alpha com mais de 800 issues abertas, o REA é uma caixa de ferramentas que exige o binário e o Ghidra, e o retrô anda rápido porque ROM de 8 MB vira 135 mil linhas de C. Reescrever o Bun custou US$ 165 mil com o autor e 64 agentes; o Photoshop nem binário aberto tem nas partes que importam. Engenharia reversa ficou mais fácil. Mágica continua sem existir.

Tags: inteligencia-artificial, vibe-coding, retrocomputacao, open-source · Tópicos: Antes de tudo: eu não gosto da Adobe • O que o REA faz de verdade • O caso Bun: quanto custa reescrever software grande • Respondendo a lista do começo

### A180

[Treinei meu próprio modelo de IA (Spoiler: é só pra estudo)](https://www.akitaonrails.com/2026/10/14/treinei-meu-proprio-modelo-de-ia-spoiler-e-so-pra-estudo/) · 2026-10-14 · Modelos e custos

Faltava um exercício: treinar um LLM do zero. Parti do microgpt do Karpathy, 200 linhas de Python puro, e expandi pra um laboratório com tokenizer, pré-treino, SFT, servidor compatível com OpenAI e integração com o OpenCode. Menos de duas semanas, uma RTX 5090, 10 bilhões de tokens, 137 horas de treino, no máximo uns R$ 80 de luz. O modelo final tem 337 milhões de parâmetros, acerta 58 de 100 funções Python simples e zera em tudo que exige agir num repositório. Explico cada etapa, os tropeços, as dimensões contra GPT-2 e modelos de fronteira, e por que acho que o futuro são modelos menores e especializados.

Tags: inteligencia-artificial, llms, machine-learning, modelos-locais · Tópicos: O exercício do Karpathy • As etapas de construir um LLM • O que saiu do outro lado • O futuro é menor e mais especializado

### A181

[Estamos no Futuro: Carros voam e não temos mais que fazer HTML/CSS](https://www.akitaonrails.com/2026/10/16/estamos-no-futuro-carros-voam-e-nao-temos-mais-que-fazer-html-css/) · 2026-10-16 · Web e linguagens

O Roadster da Tesla girou no ar enquanto eu redesenhava seis sites em cerca de um dia. Com agentes fazendo web, mobile e desktop, trabalho mecânico virou automação; carreira exige adaptação.

Tags: inteligencia-artificial, frontend, automacao, carreira · Tópicos: Seis sites em cerca de um dia • A bolha atrasou a automação • Empregos desaparecem. Outros aparecem • Minha carreira nunca ficou no mesmo lugar

### A182

[LLM Benchmark v4: os top LLMs open source numa B300](https://www.akitaonrails.com/2026/10/19/llm-benchmark-v4-os-top-llms-open-source-numa-b300/) · 2026-10-19 · Modelos e custos

Aluguei uma NVIDIA B300 de 288 GB na Runpod e rodei meu benchmark v4 de sabotagem em 14 modelos abertos que não cabem em casa. Nenhum serve rápido do jeito que vem: o GLM 5.3 Flash saiu de 10 pra 141 tokens por segundo só de configuração. Dois modelos abertos chegaram a 92,5, nível Sonnet 5, e um fine-tune de 27B fez 88. Um flagship de 397B deixou passar uma backdoor de admin, o DeepSeek V4 Flash fez 86 na nuvem e 44,5 em casa, e o Nemotron trapaceou no teste. A conta: a API em nuvem do mesmo modelo custa um dólar por rodada e o pod custa 218 por dia. Quando vale a pena ter a própria infra, e se um time cabe numa placa só.

Tags: benchmarks-de-llm, modelos-locais, llms, hardware · Tópicos: O que é uma B300, e o que é a Runpod • O ranking • A conta • Vale a pena ter a própria infra?

### A183

[LLM Benchmark v4: meu time cabe em 4x B300/H200?](https://www.akitaonrails.com/2026/10/22/llm-benchmark-v4-can-my-team-fit-in-a-4x-b300-h200/) · 2026-10-22 · Modelos e custos

Depois de ranquear os modelos grandes, a pergunta que sobra: quantos desenvolvedores cabem num pod de 4x B300 ou 4x H200? Medimos concorrência de verdade, com SLO de latência, e a resposta muda tudo: o DeepSeek V4.1 Flash segura 32 usuários confortáveis na B300 e só 8 na H200. Custo por usuário confortável: US$ 1,13/hora na B300 contra US$ 1,80 na H200. Quando a infra própria fecha a conta contra a assinatura de frontier, e quando ela é só vaidade cara.

Tags: benchmarks-de-llm, modelos-locais, llms, hardware · Tópicos: A conta antes do teste • Como medimos "cabe um time" • E se a sua empresa já vive em AWS ou Azure? • Pra empresa, quando fecha a conta

### A184

[LLM Benchmark v4: o veredito de open source (até out/2026)](https://www.akitaonrails.com/2026/10/22/llm-benchmark-v4-o-veredito-de-open-source-ate-out-2026/) · 2026-10-22 · Modelos e custos

Quase 70 rodadas mostram os melhores modelos abertos encostando no Sonnet 5. Mesmo assim, 159 tok/s numa RTX 5090 ainda é lento pro meu trabalho, e as opções mais rápidas já custam como servidor.

Tags: benchmarks-de-llm, modelos-locais, llms, open-source · Tópicos: O maior benchmark que eu já rodei • NVFP4, FP8, Q4: o que é essa sopa de letrinhas • Os melhores abertos pra consumidor • A minha hipótese: o hardware caro é parte do modelo de negócio

### A185

[LLM Benchmark v4: open source nível consumidor na RTX5090 ou Strix Halo. E o Strata?](https://www.akitaonrails.com/2026/10/22/llm-benchmark-v4-open-source-nivel-consumidor-rtx5090-strix-halo-strata/) · 2026-10-22 · Modelos e custos

Voltei pro hardware de consumidor depois dos testes em datacenter. O Qwen3.8 Flash-Next fez 91,0, Tier A, numa RTX 5090 com o motor Strata, a 1,5 ponto da B300 e a 159 tokens por segundo. É um modelo diferente do Qwen 3.8 27B que eu tinha chamado de lento: um MoE com 6B ativos por token, servido com os especialistas mais usados na placa. A Strix Halo fez 80,0 com o 27B, mas a 7,7 tokens por segundo. É o primeiro modelo local que fez Tier A no v4 e que vale testar no dia a dia de programação, se você achar uma 5090: a NVIDIA nega o fim da produção, mas admite oferta apertada.

Tags: benchmarks-de-llm, modelos-locais, llms, hardware · Tópicos: As máquinas, lado a lado • O que é esse tal de Strata • O que cada modelo fez de interessante • Então, hardware de consumidor já serve pra trabalhar?

### A186

[LLM Benchmark v4: open source que só cabe em 4x B300!!](https://www.akitaonrails.com/2026/10/22/llm-benchmark-v4-open-source-que-so-cabe-em-4x-b300/) · 2026-10-22 · Modelos e custos

Aluguei 4x NVIDIA B300 na Runpod e rodei meu benchmark v4 de sabotagem nos modelos abertos que não cabem numa placa só. O DeepSeek V4.1 Flash, com 748B, empatou com os líderes em 92,5, no nível do GLM 5.3 hospedado e do GPT-6 Sol. O GLM 5.3 full ficou pra trás, o Kimi K2 Thinking de 1T decepcionou, e um modelo de 397B despencou de 94 na nuvem pra 27 em casa. A conta: US$ 36 por hora de pod, US$ 864 por dia. Quando faz sentido ter a própria infra, e se um modelo aberto grande já basta pro seu dia a dia de programador.

Tags: benchmarks-de-llm, modelos-locais, llms, hardware · Tópicos: O ranking completo • O que cada um fez de interessante • E a fronteira, fica onde? • Vale alugar 4x B300?

### A187

[Melhor LLM Open Source: Strata com Qwen 3.8 Flash Next](https://www.akitaonrails.com/2026/10/22/melhor-llm-open-source-strata-com-qwen-3-8-flash-next/) · 2026-10-22 · Modelos e custos

O Qwen3.8 Flash-Next servido pelo motor Strata fez 91, Tier A, numa RTX 5090, a 1,5 ponto da B300 e a uns 159 tokens por segundo. Explico como o Strata faz um MoE de 125 bilhões caber num PC usando a VRAM como cache de especialistas e a RAM como estoque, por que isso importa com a memória custando o dobro, e por que não é mágica: a banda de memória da 5090 é sete vezes a do Strix Halo e quase 30 vezes a do PCIe, e mesmo na minha máquina ele ocupa quase toda a RAM e a VRAM. Mostro a instalação, um serviço que carrega e descarrega o modelo sozinho, a configuração do OpenCode, por que eu considero a minha máquina o mínimo pra programação de verdade, e por que, mesmo um pouco menos responsivo que um modelo comercial, ele já está quase bom o suficiente pra substituir a nuvem no dia a dia.

Tags: modelos-locais, open-source, llms, hardware · Tópicos: O que é o Strata • Não é mágica • Carregar e descarregar sozinho • E no dia a dia?

### A188

[Por que não fazemos provas formais definitivas pra ter código sem bug?](https://www.akitaonrails.com/2026/10/24/por-que-nao-fazemos-provas-formais-definitivas-de-codigo-sem-bug/) · 2026-10-24 · Segurança e privacidade

A Anthropic provou que 123 bibliotecas open source nunca dão crash, com 180 milhões de linhas de prova geradas por IA. Explico o que é prova formal, por que o seL4 custou 20 anos-pessoa, por que o Bend 2 muda a conversa, e o que a semana do PHP2Shell, do Node2Shell, do GitLab e do Railway ensina sobre dívida técnica vencendo.

Tags: seguranca, engenharia-de-software, inteligencia-artificial, linguagens-de-programacao · Tópicos: O que é, de fato, prova formal de software • Por que nunca foi custo-efetivo • A semana que explodiu • O que eu levo deste texto

### A189

[LLM Benchmark: Quais as melhores LLMs open source pra hardware caseiro?](https://www.akitaonrails.com/2026/10/27/llm-benchmark-melhores-llms-open-source-hardware-caseiro/) · 2026-10-27 · Modelos e custos

Comparei Basalt e Strata servindo o Qwen3.8 Flash-Next na RTX 5090. O Q2_0 fez 100 nas seis rodadas difíceis e chegou a 400 tok/s no Basalt, contra 259 no Strata.

Tags: benchmarks-de-llm, modelos-locais, llms, hardware · Tópicos: A RTX 3090 e a 4090 ganharam uma sobrevida • A metodologia • Ranking de qualidade • O veredito

### A190

[LLM Benchmark para Contadores e Advogados (Experimental - LLMs Open Source)](https://www.akitaonrails.com/2026/10/27/llm-benchmark-para-contadores-e-advogados-experimental/) · 2026-10-27 · Modelos e custos

Testei Sol 6 e quatro combinações de modelos abertos em 38 casos sintéticos de contabilidade e Direito. A RTX 5090 foi competitiva, mas nenhum resultado dispensa revisão profissional.

Tags: benchmarks-de-llm, modelos-locais, llms, open-source · Tópicos: O que eu tentei medir • Sol 6: a referência também erra • A revisão final ajuda e também estraga • Preciso de profissionais nesta próxima rodada

### A191

[LLM Benchmark v4: Gemini 4 Argon, GPT Sol 6.1 Terra, Kimi K3.1 Pro, Claude Sonnet 5.5](https://www.akitaonrails.com/2026/10/28/llm-benchmark-v4-gemini-4-argon-gpt-sol-6-1-terra-kimi-k3-1-pro-claude-sonnet-5-5/) · 2026-10-28 · Memória e recuperação

Muse Wonder fecha o v4 com 97,0 e ótima vigilância, mas quotas e travamentos fizeram 126 minutos úteis virarem quase 15 dias. Os líderes continuam muito próximos.

Tags: benchmarks-de-llm, llms, agentes-de-codigo, ai-memory · Tópicos: Lembrando o que este benchmark mede • O modelo mais caro não precisa ficar ligado o dia inteiro • E o tal GLM 5.5? • Conclusão: escolha um bom e trabalhe

### A192

[Brincando de PC Ports com Colin McRae 1](https://www.akitaonrails.com/2026/10/29/brincando-de-pc-ports-com-colin-mcrae-1/) · 2026-10-29 · Engenharia reversa e emulação

Usei REA para adaptar o Colin McRae Rally de 1998: o launcher roda em 4K e widescreen, enquanto o recomp em Rust já está jogável, embora a física ainda precise de trabalho.

Tags: games, retrocomputacao, linux, engenharia-de-software · Tópicos: O jogo que ficou preso em 1998 • Eu tentei fazer o decomp completo • Atualização: voltei pro recomp • Menos de dois dias

### A193

[Consertei vários jogos de corrida antigos usando IA: Colin McRae 1, 3, 4, Sega Rally Revo e Outrun 2006, até a trilogia Screamer](https://www.akitaonrails.com/2026/11/02/consertei-varios-jogos-de-corrida-antigos-usando-ia/) · 2026-11-02 · Engenharia reversa e emulação

O launcher do Colin McRae 1 deu tão certo que repeti a receita: em pouco mais de um dia saíram mais seis launchers, pro Colin McRae Rally 3, 04 e DiRT, OutRun 2006, Sega Rally Revo e a trilogia Screamer, e depois mais dois, pro Colin McRae Rally 2005 e o DiRT Rally, já feitos direto de um SDK compartilhado. Explico por que esses jogos abandonados não rodam mais sem gambiarra, como cada launcher religa gráfico, controle e tela usando Wine, DXVK, dgVoodoo e um dosbox modificado, e o que dá pra melhorar depois: 4K, widescreen Hor+, fps, filtragem anisotrópica, escaladores, correção de cor no CMR3 e texturas HD geradas por IA no CMR1. Tem os links, vídeos, instruções pra Linux e Windows, e quanto tempo cada um levou.

Tags: games, retrocomputacao, emulacao, linux · Tópicos: O problema do abandonware • Os que exigiram mais engenharia reversa • Windows e Linux ao mesmo tempo • Ferramentas velhas, velocidade nova

### A194

[Criando um framework para IA com IA: REA Launcher SDK](https://www.akitaonrails.com/2026/11/02/criando-um-framework-para-ia-com-ia-rea-launcher-sdk/) · 2026-11-02 · Engenharia reversa e emulação

Depois de fazer sete launchers pra modernizar jogos de corrida antigos com agentes de IA, extraí o que eles tinham em comum num framework, o rea-launcher-sdk. Conto por que framework se extrai de vários projetos e nunca se desenha antes, como a migração dos launchers achou bugs no SDK e neles mesmos, as técnicas embutidas (teste antes da correção, snapshots, testes headless, CI, agentes que rodam o jogo e depuram crash dumps), os números de teste e cobertura de cada projeto, os dois launchers novos feitos direto do SDK, e o passo a passo pra qualquer um criar o launcher do seu jogo favorito com o agente que preferir.

Tags: agentes-de-codigo, engenharia-de-software, arquitetura-de-software, games · Tópicos: Primeiro os apps, depois o framework • As técnicas embutidas • O SDK aprende com os launchers novos • Ferramenta boa nasce de uso real

### A195

[Fingerprinting: você não consegue enganar o 'algoritmo' como pensa](https://www.akitaonrails.com/2026/11/04/fingerprinting-voce-nao-consegue-enganar-o-algoritmo-como-pensa/) · 2026-11-04 · Segurança e privacidade

Favoritar vídeos aleatórios não apaga seu perfil. Fingerprint, telemetria e recomendações ligam aparelhos, hábitos e conteúdo; achar que você enganou o feed aumenta o risco de cair em desinformação.

Tags: seguranca, machine-learning · Tópicos: Não existe um "algoritmo" só • O teatro dos vídeos de cachorro • "Não tenho nada importante lá" • Como usar sem terceirizar seu juízo

### A196

[TikTok tecnicamente não se enquadra nas leis Brasileiras (LGPD/Felca). Entenda](https://www.akitaonrails.com/2026/11/04/tiktok-tecnicamente-nao-se-enquadra-nas-leis-brasileiras-lgpd-felca/) · 2026-11-04 · Segurança e privacidade

Analisei a versão 47.7.1 do TikTok com o REA: o app não espiona o resto do celular, mas monta um fingerprint persistente e criptografado do aparelho, reenvia seus identificadores, mede como você toca e segura o celular e registra tudo o que você faz dentro dele. Explico por que bloquear no DNS ou modificar o app não resolve, por que a única saída hoje é isolar o TikTok num celular secundário ou perfil separado, como o app dá aos EUA e à Europa um tratamento que o Brasil não recebe, e onde ele bate de frente com a LGPD e a Lei Felca, com a ANPD já tendo multado a ByteDance.

Tags: seguranca, leis-e-regulacao · Tópicos: O que o TikTok coleta, em português claro • Dá pra bloquear? A parte pros engenheiros • O brasileiro é o usuário menos protegido • LGPD e Lei Felca: por que o TikTok precisa se adequar

### A197

[Adicionando segurança de verdade nos seus apps GUI de Linux vibecoded](https://www.akitaonrails.com/2026/11/06/adicionando-seguranca-de-verdade-nos-seus-apps-gui-linux-vibecoded/) · 2026-11-06 · Segurança e privacidade

Passo a passo de como adicionei criptografia SQLCipher, chave selada no TPM2 via Polkit, navegador em sandbox com Bubblewrap e backups verificados a um app financeiro local.

Tags: seguranca, linux, rust, inteligencia-artificial · Tópicos: Um caso real: meu consolidador financeiro pessoal • Passo 1: criptografando o SQLite com SQLCipher e migração verificada • Passo 3: colocando o navegador e o parser de PDFs em uma prisão (sandbox) • Conclusão: segurança como gestão de risco contínua

### A198

[LLM Benchmark v5: Quanto Custa ser Competente o Suficiente?](https://www.akitaonrails.com/2026/11/20/llm-benchmark-v5-quanto-custa-ser-competente-o-suficiente/) · 2026-11-20 · Modelos e custos

Testei 16 modelos comerciais Tier-A na mesma app Rails: todos passaram sem nenhum empurrão, mas o custo variou 95x (US$ 0,15 no GPT-6 Luna a US$ 14,19 no Grok 4.7) e o cache de prompt virou quem manda na conta.

Tags: benchmarks-de-llm, llms, agentes-de-codigo · Tópicos: O experimento: todos podem terminar, mas a que preço? • A conta real por trás dos números: prompt caching e verbosidade • O mito dos modelos chineses sempre mais baratos • Escolha pelo seu problema, e faça seus próprios testes

### A199

[Entendendo a suposta prova da hipótese de Riemann](https://www.akitaonrails.com/2026/11/25/entendendo-a-suposta-prova-da-hipotese-de-riemann/) · 2026-11-25 · Mídia e ensaios

Levent Alpöge (Anthropic) anunciou uma prova da Hipótese de Riemann em 17 milhões de linhas de Lean feitas com Claude, fez piada com 250 mil páginas e gerou acusação de fraude por causa de anyGeometry := True. Explico o que é verdade nisso tudo.

Tags: inteligencia-artificial, ciencia-da-computacao, llms · Tópicos: Em termos simples: o que é a Hipótese de Riemann e o que muda na prática? • O que é Lean e por que "compilar" não basta sozinho • O problema real: código compilado ainda precisa ser compreendido • Ciência não funciona por concurso de popularidade

### A200

[Por que eu não gosto do Jensen Huang](https://www.akitaonrails.com/2026/11/25/por-que-eu-nao-gosto-do-jensen-huang/) · 2026-11-25 · Infraestrutura e hardware

Do escândalo corporativo e reintegração de Jensen Huang na Nvidia aos investimentos circulares, brechas de exportação no Sudeste Asiático e o mito da Nvidia 'pró-open source' com CUDA trancado.

Tags: inteligencia-artificial, hardware, open-source, linux · Tópicos: Política, Alasca, Howard Lutnick e a brecha do Sudeste Asiático • O que mais me enoja: os investimentos circulares • O mito da Nvidia "pró-open source" • O fantasma da Microsoft dos anos 90

### A201

[Novo competidor do Qwen 3.8 27bi: Inkling 2 Mini](https://www.akitaonrails.com/2026/11/27/novo-competidor-do-qwen-3-8-27bi-inkling-2-mini/) · 2026-11-27 · Modelos e custos

Testei o Inkling 2 Mini contra o Qwen3.8 Flash-Next na RTX 5090 (Strata e Basalt) e no Strix Halo, incluindo 18 tarefas adversariais multi-linguagem do benchmark-v3: Qwen vence em profundidade (98,4 vs 94,3), enquanto o Inkling chega perto, roda 2,2x mais rápido e cabe inteiro na VRAM.

Tags: benchmarks-de-llm, modelos-locais, llms, hardware · Tópicos: Quem criou o Inkling 2 e qual é a história • Meus testes reais: RTX 5090 e AMD Strix Halo • Os cinco insights que realmente importam • Conclusão: é melhor que o Qwen 3.8? Qual escolher pro seu hardware?

### A202

[Como fazer recomp de jogos com REA?](https://www.akitaonrails.com/2026/12/01/como-fazer-recomp-de-jogos-com-rea/) · 2026-12-01 · Engenharia reversa e emulação

Depois de 14 launchers cobrindo 30 jogos e duas tentativas de recomp com LLMs que sofreram desvio de comportamento, estudei 16 projetos open source de recompilação para mapear a arquitetura certa com REA, lifters mecânicos e oráculos de hardware.

Tags: agentes-de-codigo, engenharia-de-software, retrocomputacao, games · Tópicos: Duas tentativas de recomp e a dúvida que não saía da minha cabeça • O post-mortem: por que LLMs desviam tanto em engenharia reversa de jogos • Os 4 paradigmas: escolhendo a arquitetura certa antes de abrir o editor • O passo a passo correto para um projeto com REA

### A203

[Checando segurança de seus web apps com ARTEX](https://www.akitaonrails.com/2026/12/03/checando-seguranca-de-seus-web-apps-com-artex/) · 2026-12-03 · Segurança e privacidade

Agentes autônomos mataram a segurança por obscuridade. Testei o ARTEX contra apps em Rails, WordPress e Vaultwarden, mostrando os bloqueios do Opus 5.5 e como auditar cada deploy com staging e LLM local.

Tags: seguranca, desenvolvimento-web, agentes-de-codigo, devops · Tópicos: Antes da ferramenta: sem staging sério, você vai atirar no próprio pé • Como instalar e as várias formas de usar • O que o ARTEX achou nos meus três testes reais • Conclusão: segurança é pipeline e protocolo de time

### A204

[Rodando apps de MacOS em Windows e Linux](https://www.akitaonrails.com/2026/12/03/rodando-apps-de-macos-em-windows-e-linux/) · 2026-12-03 · Infraestrutura e hardware

Transformei o WSM no WSML para rodar aplicativos de macOS Tahoe em janelas Wayland nativas no Linux e Hyprland usando aceleração Metal sobre Vulkan via reims-vgpu, medindo consumo real de RAM e as limitações de x86_64 e Xcode.

Tags: linux, omarchy, apple, open-source · Tópicos: Do GPU Passthrough ao Reims vGPU (Metal sobre Vulkan) • Criando o WSML: "Windows Subsystem for MacOS on Linux" • Os limites reais: x86_64, Tahoe, Xcode e apps pesados

### A205

[LLM Open Source Benchmark: Qwen 4 35B, o novo campeão](https://www.akitaonrails.com/2026/12/04/llm-open-source-benchmark-qwen-4-35b-o-novo-campeao/) · 2026-12-04 · Modelos e custos

Testei o Qwen4-35B-A3B na RTX 5090 e no Strix Halo comparando llama.cpp contra Strata v0.2.26 (além de Basalt no Qwen3.8 e Inkling 2 Mini): 99,9/100 no v3 e vitória de ponta a ponta do llama.cpp.

Tags: benchmarks-de-llm, modelos-locais, llms, hardware · Tópicos: O que mudou na arquitetura do Qwen4-35B-A3B • Velocidade e Canários na RTX 5090 • Ele já encostou no GPT-6 Luna? Cruzando com os meus benchmarks • Conclusão: qual é a melhor opção para cada ambiente hoje?

### A206

[Como Dario ameaça o mundo pra conseguir seu controle](https://www.akitaonrails.com/2026/12/07/como-dario-ameaca-o-mundo-pra-conseguir-seu-controle/) · 2026-12-07 · Segurança e privacidade

Opinião: com as LLMs no teto da curva S e a Anthropic defendendo US$ 1,6 trilhão na Nasdaq, o pânico sobre criptografia e o pivô com a China parecem a jogada de Dario Amodei para forçar regulação.

Tags: inteligencia-artificial, llms, seguranca, leis-e-regulacao · Tópicos: A escalada da semana passada: criptografia e Bitcoin no meio do fogo cruzado • Por que força bruta em matemática tem zero correlação com quebrar criptografia • Conclusão: o refém perfeito e o pivô de hoje com a China

### A207

[Tentando usar Qwen 4 35Bi num projeto de engenharia reversa com REA](https://www.akitaonrails.com/2026/12/07/tentando-usar-qwen-4-35bi-num-projeto-de-engenharia-reversa-com-rea/) · 2026-12-07 · Engenharia reversa e emulação

Deixei o Qwen4-35B-A3B 48 horas portando Streets of Rage 3 pra Godot na RTX 5090. Ele não inventou nada, mas só entregou algo visível depois que o Opus montou uma fila de prioridades. Pequeno executa, frontier planeja.

Tags: modelos-locais, agentes-de-codigo, retrocomputacao · Tópicos: O projeto: desdobrar um clássico numa Godot legível • Fase A: 24 horas de arqueologia • O que ficou pronto • Minha opinião: frontier planeja, modelo pequeno executa

### A208

[Frank Media Generation: Fiz um mini-Nano Banana self-hosted](https://www.akitaonrails.com/2026/12/09/frank-media-generation-fiz-um-mini-nano-banana-self-hosted/) · 2026-12-09 · Web e linguagens

Criei o Frank Media Generation em Rust e Topcoat para usar o ComfyUI como um mini-Nano Banana no Strix Halo: comparei o MiniMax H3 33B contra o Google (32,5s em 2K quente, zero custo de API).

Tags: frank, midia-generativa, rust, homelab · Tópicos: ComfyUI para designers vs a simplicidade do Nano Banana 3 • Como o Frank Media Studio funciona por dentro • Como testar ou instalar rapidamente • Alpha bem inicial: feedbacks e PRs são bem-vindos

### A209

[Reescrevi meu Frank Mega, de Rails pra Rust/Topcoat](https://www.akitaonrails.com/2026/12/10/reescrevi-meu-frank-mega-de-rails-pra-rust-topcoat/) · 2026-12-10 · Web e linguagens

Reescrevi o FrankMega de Rails 8 pra Rust com Topcoat numa tarde, como troca direta de container: imagem 7x menor, boot 11x mais rápido, 24x menos memória. Projeto novo e pequeno, Rust basta. Big bang rewrite, não.

Tags: rust, rails, linguagens-de-programacao, frank · Tópicos: Linguagens dinâmicas na era das LLMs • O teste: reescrever o FrankMega • Antes e depois • Então é pra reescrever tudo em Rust?
