# Publicar e reverter por componente

O [orquestrador](../scripts/deploy/index.ts) valida o projeto, compila só o artefato escolhido, verifica os arquivos e calcula o SHA-256 do tar. **Sem --apply não conecta nem altera a VPS.** A simulação não valida permissões, TLS, credenciais ou disponibilidade remota.

| Comando | Diretório ativo na VPS | Sonda |
|---|---|---|
| `npm run deploy:site` ou `npm run deploy:vps` | /var/workspaces/arenacards-escolher/dist | HTTPS local com domínio real, compara HTML de /escolher/ e /admin/precos/ |
| `npm run deploy:prices` | /var/workspaces/arenacards-escolher/dist-server | :3202/api/precos/health |
| `npm run deploy:accounts` | /opt/arenacards-contas/current | :3203/api/conta/eu sem sessão |
| `npm run deploy:commerce` | /opt/arenacards-commerce/current | :3204/health |

## Pasta local, GitHub e VPS

O [repositório privado](https://github.com/alexmendes92/ArenaCardsEscolher) executa [validação](../.github/workflows/validar.yml) no GitHub Actions em pushes na main e em pull requests. O GitHub não recebe chaves da VPS e não publica automaticamente. Rode os comandos na raiz do clone independente, nunca a partir do painel.

Configure uma vez por clone: `git config --local arenacards.sshHost ALIAS`. Substitua ALIAS pelo nome já validado no OpenSSH pessoal com IdentityFile explícito. Nesse modo a conexão não usa o agente. AC_SSH_HOST tem precedência para configuração por processo. Confirme a chave do host por um canal confiável antes de usar o modo não interativo.

1. Valide, faça commit e envie a main ao origin. Aguarde a validação do GitHub. A publicação com --apply exige árvore limpa, origin oficial e HEAD igual à main remota antes e depois do build. Simulações, sondas e reversão não dependem da rede do GitHub.
2. Confira o destino com `npm run deploy:health -- site --apply`. Na origem com certificado sslip.io configurado no Nginx, a sonda usa o nome do certificado para TLS em loopback e mantém o domínio público no cabeçalho Host. Não desative a validação TLS.
3. Com publicação autorizada, use `npm run deploy:site -- --apply`. Compare o SHA em `npm run deploy:health -- site --apply` com `git rev-parse HEAD` e confira o HTTPS público. A referência Git fica fora do diretório servido. O site conserva uma geração anterior de arquivos estáticos com hash para abas abertas.
4. Se necessário, use `npm run deploy:rollback -- site --apply` e confira novamente. Versões anteriores à integração podem não ter SHA. Publicar o site não substitui o atendimento, os serviços, o Nginx nem bancos.

## Preparação manual

1. Em checkout limpo e revisado, use Node 24, npm ci, tar e OpenSSH. Configure AC_SSH_HOST como alias no arquivo pessoal do OpenSSH; chave fora do projeto, host key conferida, sem encaminhar agente. Não versione dados de acesso. O site de publicação habilita conta por padrão, salvo VITE_AC_COUNTS_ENABLED=false. Mantenha métricas desativadas até preparar o serviço.
2. Com autorização, confira backups restauráveis dos bancos, chaves e configurações. Verifique Node 24, bash, tar, flock, curl, sha256sum, realpath, cmp e coreutils na VPS. Permita ao usuário de deploy trocar os links de cada base e executar via sudo não interativo apenas restart/stop das unidades autorizadas. Guarde dados e ambiente **fora** das releases. Confira as unidades de [preços](../infra/systemd/arenacards-escolher-prices.service), [contas](../infra/systemd/arenacards-contas.service) e [comércio](../infra/systemd/arenacards-commerce.service), usuários, permissões e arquivos de ambiente privados. Não sobrescreva configurações de produção.
3. A rotina recusa substituir diretórios reais ou links fora do padrão. Prepare previamente cada versão em BASE/releases/COMPONENTE.inicial e um link simbólico no caminho ativo da tabela, preservando o conteúdo existente e as permissões. Para serviço novo sem versão anterior, prepare a base e a unidade antes da primeira publicação; rollback manual só estará disponível na segunda versão. Faça a transição em janela autorizada e mantenha a rota antiga até validar a nova.
4. Verifique separadamente o [Nginx](../infra/nginx/arenacards-escolher.conf), certificados e limites. Para a virada, valide a fila de atendimento e as sondas dos serviços antes de testar a configuração com nginx -t e recarregar. Não mantenha dois publicadores concorrentes. Não há alteração automática de infraestrutura, importação, seed ou troca de banco. Reveja compatibilidade de esquema antes de ativar bundles.

## Operação

- Simulação: `npm run deploy:commerce -- --dry-run`, `npm run deploy:health -- commerce`, `npm run deploy:rollback -- commerce`. Substitua commerce por site, accounts ou prices.
- Somente com autorização explícita, use `npm run deploy:commerce -- --apply` e confirme com `npm run deploy:health -- commerce --apply`. Repita para cada alvo autorizado. Teste rotas públicas e canal ML. Não transmita cadastros nem pedidos reais como teste.
- O [ativador](../scripts/deploy/release.sh) serializa trocas, confere o tar, troca link, reinicia somente a unidade correspondente e testa saúde. Em falha tenta restaurar a versão anterior e validar novamente. Verifique a versão ativa se perder conexão. Reversão explícita: `npm run deploy:rollback -- commerce --apply`. A troca preserva o último alvo para desfazer a reversão. Não reverte bancos, configurações ou importações. Retenha as releases ativas e anteriores; revise espaço em disco e versões órfãs manualmente.
