# Publicar a API na AWS

Esta etapa prepara a API para uma EC2 Amazon Linux 2023 x86_64 dedicada ao projeto (tambem aceita Ubuntu 24.04 LTS x86_64), com PostgreSQL local, Java 25 (Amazon Corretto), systemd e Nginx com HTTPS. Nao utiliza Docker na EC2. A Vercel hospeda somente o frontend. Os exemplos abaixo sao para o terminal Linux da EC2, salvo indicacao contraria.

## Arquitetura e custo

- Comece com `t3.small` (2 GiB) e 20 GB gp3. A JVM usa heap maximo de 640 MiB e o pool do banco aceita cinco conexoes. Valide memoria e latencia com os fluxos reais antes da apresentacao.
- API e banco ficam na mesma maquina; sua parada deixa ambos indisponiveis. Configure um IP elastico para manter o endereco ao parar/iniciar. Disco e IP reservado continuam consumindo creditos mesmo com a EC2 parada.
- Ligue/pare a maquina manualmente pelo console. Use **Parar instancia**, nao **Encerrar instancia**. Nao existe despertar por acesso nesta etapa.
- No Security Group dedicado: portas 80 e 443 publicas; 22 somente para seu IP administrativo. Nao publique 5432 nem 8080. O workflow abre 22 apenas para o IP do runner e remove essa regra ao terminar, usando uma permissao AWS temporaria (OIDC).
- Nao adicione balanceador, NAT Gateway ou RDS para este roteiro. Faça backup do banco fora da EC2. Nao ha alta disponibilidade nem restauracao automatica do banco.

## 1. Preparar a EC2

Utilize a instancia com a AMI **Amazon Linux 2023, x86_64**, disco EBS criptografado e chave SSH administrativa. Acesse como `ec2-user`. No Ubuntu 24.04, o usuario equivalente e `ubuntu`. Mantenha a chave administrativa fora do GitHub e do repositorio.

Transfira a **pasta inteira** `api/deploy/aws/` da revisao aprovada, pois `setup.sh` utiliza os outros arquivos dela. Nao e necessario copiar todo o projeto nem ter Git na EC2.

**No Git Bash do seu computador**, em uma janela fora da sessao SSH, execute o comando abaixo. Ajuste o caminho da chave caso necessario e substitua `IP_DA_EC2` pelo IP publico atual da instancia. O caminho do projeto corresponde ao diretorio de desenvolvimento deste monorepo:

```bash
scp -i /d/IFPE/Periodo-4/pp1/mobifix-certif.pem \
  -r /d/IFPE/Periodo-4/pp1/MobiFix/api/deploy/aws \
  ec2-user@IP_DA_EC2:~/mobifix-deploy
```

Se a pasta `~/mobifix-deploy` ja existir na EC2, atualize seu conteudo com o comando abaixo para evitar uma pasta `aws` aninhada. O `/.` e intencional:

```bash
scp -i /d/IFPE/Periodo-4/pp1/mobifix-certif.pem \
  -r /d/IFPE/Periodo-4/pp1/MobiFix/api/deploy/aws/. \
  ec2-user@IP_DA_EC2:~/mobifix-deploy/
```

**No terminal conectado a EC2**, confira os arquivos e execute o instalador:

```bash
ls ~/mobifix-deploy
sudo bash ~/mobifix-deploy/setup.sh
```

O comando `ls` deve mostrar `setup.sh`, `api.env.example`, `check-config.sh`, `deploy.sh`, `configure-https.sh` e os demais modelos. Se voce clonou o repositorio em vez de copiar a pasta, execute `sudo bash api/deploy/aws/setup.sh` a partir da raiz do clone.


O script instala pacotes, cria os usuarios `mobifix` (servico) e `mobifix-deploy` (publicacao), configura o servico e instala os auxiliares. Nao cria o banco, nao recebe segredos e nao inicia a API sem o primeiro JAR. Pode ser repetido sem substituir `/etc/mobifix/api.env`. Execute em uma EC2 dedicada, pois instala/configura servicos do sistema.

Confirme `java -version` com Java 25 e `systemctl status postgresql`. O instalador usa PostgreSQL 16 nos dois sistemas. No Amazon Linux, usa os pacotes oficiais via `dnf --releasever=latest` e inicializa `/var/lib/pgsql/data` apenas se nao houver `PG_VERSION`. Para um banco novo, configura autenticacao `peer` no socket local e `scram-sha-256` em TCP loopback. Bancos existentes nao sao reinicializados nem tem sua autenticacao alterada. O CI utiliza PostgreSQL 17; ambas as versoes devem passar na suite.

## 2. Criar banco e senha

```bash
sudo -u postgres psql
```

Dentro do psql, uma unica vez:

```sql
CREATE ROLE mobifix LOGIN;
\password mobifix
CREATE DATABASE mobifix OWNER mobifix;
\q
```

O comando `\password` solicita a senha sem inclui-la no historico SQL ou na linha de comando. O usuario precisa ser proprietario das tabelas: a API ainda usa `ddl-auto: update` e ajusta restricoes existentes na inicializacao, sem migrations. Nao aponte testes para este banco.

Se voce ja havia inicializado PostgreSQL no Amazon Linux e a conexao TCP falhar por autenticacao `ident`, confira `/var/lib/pgsql/data/pg_hba.conf`: as regras locais para `127.0.0.1/32` e `::1/128` devem usar `scram-sha-256`. Preserve as demais regras existentes e recarregue com `sudo systemctl reload postgresql`.

Confira que PostgreSQL escuta apenas localmente e teste a senha com `psql -h 127.0.0.1 -U mobifix -d mobifix -W`. Nao altere a autenticacao para `trust` no servidor.

## 3. Variaveis e JSON privado Firebase

```bash
sudoedit /etc/mobifix/api.env
```

Preencha o modelo instalado, mantendo `SPRING_PROFILES_ACTIVE=prod`. A URL do banco na EC2 usa **5432**, enquanto o banco local de desenvolvimento pode usar 5433. Defina o mesmo `FIREBASE_PROJECT_ID` usado pelo web/mobile e `CORS_ALLOWED_ORIGINS` com a origem HTTPS exata da Vercel. Para varias origens, separe por virgula, sem espacos. Nao use `*`.

O arquivo e lido por `EnvironmentFile` do systemd; nao use `export`, substituicoes shell ou interpolacao de outras variaveis. Valores com espacos devem estar entre aspas. Use uma senha longa que possa ser representada literalmente nesse formato. O arquivo fica com proprietario root e permissao 600. O arquivo `.env` do seu computador nao e enviado nem carregado automaticamente.

Transfira por SCP/SFTP a chave JSON da conta de servico Firebase para um arquivo temporario privado na home de `ec2-user` (ou `ubuntu`, se esse for seu sistema). Nao cole o conteudo em comandos, logs ou no chat. Depois:

```bash
sudo install -o root -g mobifix -m 0640 "$HOME/firebase-upload.json" /etc/mobifix/firebase.json
rm -- "$HOME/firebase-upload.json"
```

Somente o administrador e o grupo do servico podem ler o JSON. O diretorio `/etc/mobifix` tem permissao 750. `GOOGLE_APPLICATION_CREDENTIALS` deve apontar para `/etc/mobifix/firebase.json`, sem incluir o conteudo do arquivo. A verificacao anterior ao inicio rejeita campos vazios, modelos nao preenchidos, emulador e JSON de outro projeto. O teste real de assinatura, permissao e revogacao continua sendo feito pelo Firebase nas rotas protegidas.

Os arquivos privados nao entram no Git, JAR, Vercel nem GitHub Actions. Os deploys preservam esses arquivos. Ao trocar uma credencial, substitua o arquivo e execute `sudo systemctl restart mobifix-api`; revogue chaves Firebase antigas quando concluir a troca.

## 4. Endereco gratuito e HTTPS

Reserve um subdominio, por exemplo no DuckDNS, e aponte seu registro A para o IP elastico. Nao configure um registro AAAA sem IPv6 funcional. Confirme a propagacao DNS e as portas publicas 80/443 antes de continuar. No comando abaixo substitua dominio e e-mail pelos seus valores:

```bash
sudo /usr/local/sbin/mobifix-https mobifix-api-exemplo.duckdns.org seu-email@example.com
```

A configuracao e instalada em `/etc/nginx/conf.d/mobifix.conf`, caminho incluido pelo Nginx dos dois sistemas. O auxiliar emite um certificado Let's Encrypt por HTTP-01, instala Nginx com HTTPS e redirecionamento HTTP, e habilita renovacao (`certbot-renew.timer` no Amazon Linux, `certbot.timer` no Ubuntu). A API escuta apenas em `127.0.0.1:8080`; Nginx encaminha a origem HTTPS e substitui headers de proxy recebidos do cliente. Isso permite que os links HAL/Location usem o endereco publico.

O certificado exige disponibilidade periodica da maquina na renovacao. Confira `sudo certbot renew --dry-run` e mantenha DNS/porta 80 funcionando. Em uma maquina desligada por longos periodos, ligue-a com antecedencia e confira a validade antes de um ensaio/apresentacao.

Se o primeiro certificado falhar, somente a rota de validacao ACME sera servida; a API nao sera publicada em HTTP. Corrija DNS/portas e repita o comando.

## 5. Acesso dedicado para o deploy

No seu computador, gere uma chave exclusiva com `ssh-keygen -t ed25519 -f mobifix-deploy` (sem senha interativa, para o CI). Guarde a privada com seguranca. Instale **somente a chave publica** em `/home/mobifix-deploy/.ssh/authorized_keys`, pertencente a `mobifix-deploy`, com permissao 600. Prefixe a linha da chave com `restrict` para desabilitar encaminhamentos e terminal interativo:

```text
restrict ssh-ed25519 CHAVE_PUBLICA_GERADA comentario
```

O usuario escreve somente na sua home e em `/var/lib/mobifix-deploy`. O sudo permite apenas `/usr/local/sbin/mobifix-deploy SHA`, cujo script valida o argumento e usa caminhos fixos. O servico roda como `mobifix`, nao como root. A chave de deploy permite publicar codigo executado pela API: trate-a como credencial sensivel.

Obtenha a chave publica SSH do servidor pela sessao administrativa confiavel (`sudo cat /etc/ssh/ssh_host_ed25519_key.pub`) e confira sua impressao digital (`sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`). Monte o known_hosts com o host real, por exemplo:

```text
HOST_REAL ssh-ed25519 CHAVE_PUBLICA_DO_SERVIDOR
```

Nao gere essa confianca com um `ssh-keyscan` nao verificado durante o workflow. Se recriar a EC2 ou trocar a chave do host, valide e atualize o secret.

## 6. Permissao temporaria AWS e configuracao do GitHub

Na AWS IAM, configure o provedor OIDC `https://token.actions.githubusercontent.com` com audience `sts.amazonaws.com`. Crie uma role com os modelos `github-trust-policy.json.example` e `github-permissions-policy.json.example`. Substitua ACCOUNT_ID, REGION e SECURITY_GROUP_ID. Confira tambem o repositorio: o modelo autoriza somente `matheus-551/MobiFix`, branch `main`. Como este repositorio foi criado apos 15/07/2026, o subject padrao inclui os IDs imutaveis do proprietario e do repositorio: `repo:matheus-551@71947546/MobiFix@1372214930:ref:refs/heads/main`. Se utilizar outro repositorio ou personalizar o subject OIDC no GitHub, ajuste essa condicao; nao substitua a restricao da branch por um curinga.

A role somente abre/remove regras no Security Group dedicado; nao inicia EC2, nao acessa banco, nao le o JSON e nao permite deploy de outras branches. Nao salve access keys AWS de longa duracao no GitHub. Esse fluxo nao usa GitHub Environment, pois isso mudaria o subject OIDC da trust policy.

No repositorio GitHub, em **Settings > Secrets and variables > Actions**, configure:

| Tipo | Nome | Valor |
| --- | --- | --- |
| Variable | `AWS_REGION` | Regiao da instancia, ex.: `us-east-1` |
| Variable | `AWS_DEPLOY_ROLE_ARN` | ARN da role OIDC criada |
| Variable | `EC2_SECURITY_GROUP_ID` | ID do Security Group dedicado |
| Variable | `EC2_HOST` | Host/IP fixo da EC2, sem protocolo ou usuario |
| Variable | `API_BASE_URL` | `https://dominio-da-api`, sem caminho nem barra final |
| Secret | `EC2_SSH_PRIVATE_KEY` | Conteudo da chave privada exclusiva do deploy |
| Secret | `EC2_SSH_KNOWN_HOSTS` | Linha verificada com o host e a chave publica SSH do servidor |

A regra administrativa da porta 22 deve usar seu IP, nao o IP do runner. O workflow libera temporariamente somente o IP do runner e tenta remover a regra no final, inclusive em falha. Se houver encerramento forcado/indisponibilidade do runner, confira e remova manualmente uma regra residual. Nao abra 22 para `0.0.0.0/0`.

## 7. Primeiro deploy e publicacoes seguintes

O workflow `.github/workflows/deploy-api.yml` inicia **exclusivamente em push na main com alteracoes dentro de api/**, inclusive merge de PR. Alteracoes somente em web/mobile, outras branches ou somente no proprio workflow nao disparam publicacao. A preparacao desta etapa parte da develop; a publicacao so acontecera quando a alteracao aprovada chegar a main.

Antes do primeiro merge na main, configure a EC2, DNS, HTTPS, arquivos privados e GitHub. A maquina deve estar ligada. Os testes usam PostgreSQL temporario do runner, sem credenciais Firebase reais. O Docker utilizado pelo servico de testes do GitHub nao e instalado na EC2 nem e requisito para executar a API.

Fluxo: checkout da revisao -> Java 25 -> verificacao dos scripts -> testes PostgreSQL e build -> autorizacao SSH temporaria -> envio do JAR -> restart e verificacao local -> verificacao HTTPS -> remocao da regra SSH. A falha dos testes/build impede o envio.

O publicador mantém os JARs por SHA em `/opt/mobifix/releases` e altera o link `current.jar`. Se a nova versao nao responder localmente, tenta restaurar o JAR anterior e retorna falha ao GitHub. A verificacao HTTPS final detecta falhas de DNS/certificado/proxy, mas nao desfaz um deploy que passou localmente. O rollback do JAR **nao reverte alteracoes do banco** feitas pelo Hibernate; faça backup antes de mudancas de schema. Nao ha rollback na primeira publicacao se nao existir outra versao.

Se publicar manualmente o primeiro JAR antes do merge, use o mesmo mecanismo com um SHA real de 40 caracteres:

```bash
# No computador com Java 25, dentro de api/: ./mvnw -B verify
# Envie o JAR como /var/lib/mobifix-deploy/api-SHA_COMPLETO.jar via SCP.
sudo /usr/local/sbin/mobifix-deploy SHA_COMPLETO
```

## 8. Validacao e operacao

1. Acesse `https://DOMINIO/api/v1/tipos-veiculo` e Swagger. Confira certificado e os links HAL/Location por HTTPS.
2. Pelo frontend na Vercel, teste login Firebase, cadastro de usuario, veiculo e um agendamento. Confirme CORS e o envio do ID token. Configure o frontend para usar a URL publica da API; nao inclua o JSON administrativo nele.
3. Publique uma revisao com alteracoes em api/ na main. Confira sucesso e preservacao dos dados/credenciais. Um push somente web/mobile ou em develop nao deve publicar.
4. Em ambiente de ensaio, teste falha do novo JAR e retorno ao anterior. Confira os dados antes/depois, sem contar com rollback de schema.
5. Pare/inicie a EC2 pelo console. Verifique PostgreSQL, API e Nginx iniciando automaticamente e os dados persistidos. A geracao de agendas na inicializacao permanece como esta; sua alteracao sera uma etapa separada.
6. Nos dias do ensaio e da apresentacao, mantenha a instancia ligada e confira validade do Free Plan, saldo de creditos, DNS, certificado e login com antecedencia.

Diagnostico (nao compartilhe saidas que contenham dados pessoais ou credenciais):

```bash
sudo systemctl status mobifix-api postgresql nginx
sudo journalctl -u mobifix-api -n 100 --no-pager
curl --fail http://127.0.0.1:8080/api/v1/tipos-veiculo
sudo nginx -t
free -h
df -h
```

Para backup, exporte com `pg_dump` antes de mudancas de schema e transfira a copia para fora da EC2 com acesso restrito. Teste a restauracao em outro banco. Monitore o espaco dos JARs antigos e dos logs; mantenha ao menos a versao atual e uma anterior recuperavel. Nunca remova arquivos privados para atualizar o JAR.

## Referencias

- [Amazon Corretto 25 no Amazon Linux](https://docs.aws.amazon.com/corretto/latest/corretto-25-ug/amazon-linux-install.html)
- [Certbot no Amazon Linux 2023](https://repost.aws/articles/ARnkXnIN5GQ-G5GySZTH9P_w/install-certbot-on-amazon-linux-2023-al2023)
- [Amazon Corretto 25 no Linux](https://docs.aws.amazon.com/corretto/latest/corretto-25-ug/generic-linux-install.html)
- [Firebase Admin e credenciais](https://firebase.google.com/docs/admin/setup)
- [GitHub Actions: filtros de branches e caminhos](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
- [OIDC do GitHub com AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)


## Atualização para código de verificação por e-mail

Antes de publicar esta versão do web, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` e `VERIFICATION_CODE_SECRET` em `/etc/mobifix/api.env`. O modelo `deploy/aws/api.env.example` contém os nomes. Para Gmail, use `smtp.gmail.com`, porta 587, o mesmo endereço em usuário/remetente e uma senha de aplicativo da conta com verificação em duas etapas. O segredo deve ser aleatório, ter pelo menos 32 caracteres e continuar o mesmo nos reinícios. Gere-o com `openssl rand -hex 32` e transfira o valor diretamente para o arquivo privado; não o envie pelo chat ou pelo GitHub.

Se a instância já estava instalada, atualize o verificador de configuração. No Git Bash do computador, a partir da raiz do monorepo, com o IP atual e sua chave administrativa:

```bash
scp -i /d/IFPE/Periodo-4/pp1/mobifix-certif.pem api/deploy/aws/check-config.sh ec2-user@IP_ATUAL_DA_EC2:~/mobifix-check-config.sh
```

Na sessão SSH da EC2:

```bash
sudo install -o root -g root -m 0755 ~/mobifix-check-config.sh /usr/local/lib/mobifix/check-config.sh
sudo chmod 600 /etc/mobifix/api.env
sudo systemctl restart mobifix-api
sudo systemctl status mobifix-api --no-pager
```

Configure as variáveis antes de reiniciar, pois o novo script exige SMTP e segredo válidos. Não substitua o arquivo privado inteiro pelo modelo: preserve banco, Firebase e CORS existentes. Não há credenciais de SMTP na Vercel nem no workflow. O JSON Firebase continua no local atual. O SMTP é uma conexão de saída; não abra portas públicas adicionais.

Publique a API antes do web. Após a publicação, cadastre uma conta de teste e confirme o código recebido. Sessões válidas permanecem ativas, sem limite absoluto de cinco horas. A estrutura da nova tabela é criada pelo Hibernate; não são inseridos códigos fictícios ou enviados e-mails durante a inicialização.


### Recuperação de senha com identidade MobiFix

Na atualização desta etapa, adicione `WEB_APP_URL=https://mobi-fix.vercel.app` em `/etc/mobifix/api.env`. Use somente a origem do web. Reinicie a API após instalar a versão aprovada; depois publique o web/mobile. O PostgreSQL recebe automaticamente a tabela de limites de recuperação pelo `ddl-auto=update` já adotado. As demais variáveis SMTP e o JSON Firebase continuam no servidor.

Solicite recuperação para uma conta de teste, confira caixa de entrada/spam, logo e botão e conclua a troca de senha. O link abre `/auth/acao` no web. Confirme que a senha nova funciona e que reutilizar o link é recusado. Os testes automatizados utilizam substitutos de Firebase/SMTP e não comprovam entrega real.
