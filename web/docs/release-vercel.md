# Release web temporária na Vercel

## Origem e escopo

- Base: `origin/develop` em `36d0f74`, atualizada antes da criação da branch.
- Branch: `release/web-vercel-temporaria`.
- Integração: `unificando_branch_prestador_cliente_api` em `9935c85`, que já contém `unificando_api_front` em `5704d13`.
- Os ajustes adicionais são exclusivos desta release. Não há alterações nos projetos API ou mobile, nem merge desta release na `develop` ou `main`.

## Configurar o projeto

1. Importe o monorepo na Vercel e selecione **Root Directory: web**.
2. Use Next.js, Node.js 22, Install Command `npm ci`, Build Command `npm run build` e diretório de saída padrão do framework. Não configure exportação estática: o proxy da API precisa executar no servidor.
3. Configure **Production Branch: release/web-vercel-temporaria**. Não publique uma branch diferente que ainda contenha as integrações antigas.
4. Cadastre as variáveis abaixo em Production e, se usar previews, também em Preview. Publicações já existentes precisam ser reconstruídas após mudanças.
5. No Firebase Authentication, habilite E-mail/senha e adicione o domínio real fornecido pela Vercel em **Settings > Authorized domains**. Inclua separadamente os previews que serão usados para testar links de e-mail. Mantenha o `authDomain` original indicado pela configuração do aplicativo Firebase.
6. Publique e execute o roteiro abaixo. A API e a EC2 precisam estar ligadas.

| Variável | Valor |
| --- | --- |
| `API_URL` | `https://mobifix-api-4827.duckdns.org` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Configuração pública do mesmo projeto Firebase usado pela API |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Domínio de autenticação da configuração Firebase |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | ID do projeto Firebase usado pela API |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | ID do aplicativo web cadastrado nesse projeto |
| `NEXT_PUBLIC_EMAIL_VERIFICATION_ENABLED` | `true` |
| `NEXT_PUBLIC_ROUTE_PROTECTION_ENABLED` | `true` |

Storage bucket e messaging sender ID são opcionais nesta release. Não defina `NEXT_PUBLIC_API_BASE_URL`: as chamadas devem usar o proxy na mesma origem. Não adicione JSON de serviço Firebase, credenciais AWS ou senha PostgreSQL à Vercel.

A publicação automática desta release é controlada pelo GitHub Actions. O arquivo `web/vercel.json` desativa os deploys disparados diretamente pela integração Git da Vercel, evitando publicação duplicada ou anterior aos testes. Essa configuração se aplica aos commits que contêm esse arquivo. Após importar o projeto, desconecte a integração Git em Settings > Git se quiser impedir também previews originados de outras branches antigas do monorepo; o Actions publica pelo ID do projeto e continua funcionando.

Referências oficiais: [configuração do build](https://vercel.com/docs/builds/configure-a-build), [variáveis de ambiente](https://vercel.com/docs/environment-variables) e [ambientes de publicação](https://vercel.com/docs/deployments/environments).

## Integrações das telas

| Fluxo | Fonte |
| --- | --- |
| Cadastro, login, sair, recuperar senha e verificar e-mail | Firebase Authentication |
| Conta, papel cliente/prestador e perfil do cliente | `/usuarios`, `/usuarios/me` |
| Tipos de veículo e especialidades | `/tipos-veiculo`, `/especialidades` |
| Veículos do cliente | `/veiculos`, `/veiculos/me`, `/veiculos/{id}` |
| Destaques da página inicial, busca e detalhes do prestador | `/prestadores`, `/prestadores/{id}` |
| Perfil profissional | `/prestadores/me/perfil` |
| Consulta pública da agenda | `/prestadores/{id}/horarios` |
| Vagas e bloqueios do prestador | `/prestadores/me/horarios`, `/prestadores/me/horarios/{id}` |
| Agendar, listar, confirmar, cancelar, concluir e remarcar | `/agendamentos`, `/agendamentos/me`, ações por ID |
| Avaliações e notificações | Mensagem de recurso indisponível, sem gravação no Firestore |

## Roteiro de teste com contas reais

Use e-mails diferentes para cliente e prestador. A mesma conta não pode assumir os dois papéis.

1. Cadastre um prestador com endereço completo, um tipo de veículo e uma especialidade. Confirme o e-mail, entre e confira o perfil. Edite e recarregue a página para verificar a persistência.
2. Abra a agenda, escolha uma semana futura, libere vagas e bloqueie um horário. Altere a capacidade e confira os dados após atualizar a página. Sábados e domingos podem ser liberados manualmente.
3. Saia e cadastre um cliente com outro e-mail. Confirme o e-mail e faça login. Edite seus dados e cadastre um veículo do tipo atendido pelo prestador.
4. Busque o prestador pelos filtros existentes, abra o perfil e agende um horário disponível com uma especialidade oferecida. Confira o agendamento na lista do cliente.
5. Entre como prestador, confirme a solicitação e confira a mudança na conta do cliente. Teste cancelamento e remarcação em agendamentos separados. A conclusão precisa respeitar o horário e as regras validadas pela API.
6. Em duas sessões de cliente, tente reservar a última vaga do mesmo horário. A API deve aceitar somente a quantidade disponível; a outra tela deve informar o conflito e permitir atualizar os horários.
7. Faça logout, tente acessar uma área privada e verifique o redirecionamento. Entre novamente e atualize uma página privada para validar a recuperação da sessão.
8. Solicite recuperação de senha, abra o e-mail, troque a senha e teste o login. Confirme que os links usam um domínio autorizado no Firebase.
9. Visite avaliações e notificações: ambas devem informar indisponibilidade sem simular envio ou salvar no Firestore.
10. Com a API temporariamente indisponível, confira a mensagem de erro e a opção de tentar novamente. Não deve haver confirmação falsa de cadastro ou agendamento.

## Limites da validação automatizada

O build, os tipos, o lint e os testes não substituem o roteiro acima. As consultas públicas e a rejeição de chamadas protegidas foram testadas contra a API publicada. Cadastros, login com credenciais reais, envio de e-mails, alterações de agenda e agendamentos reais precisam ser validados com a configuração pública Firebase e contas de teste da equipe.

As páginas privadas são renderizadas inicialmente com a proteção de sessão; resposta HTTP 200 da página não comprova autenticação no navegador. A autorização dos dados permanece na API.

## Dependências

A release atualiza Next.js e eslint-config-next para 16.4.6 e fixa a dependência transitiva `@grpc/grpc-js` em 1.14.7 por meio de `overrides`, removendo os avisos de segurança encontrados na árvore anterior. O SDK Firebase permanece na mesma versão principal.

## Verificações executadas nesta release

- Lint e TypeScript: sem erros.
- Testes de autenticação e sincronização de usuário: 30 aprovados.
- Testes do proxy: 4 aprovados, cobrindo token/corpo sem Origin/cookies, erros e resposta 204, bloqueio de caminhos inválidos e indisponibilidade.
- Build de produção: concluído com Next.js 16.4.6, incluindo os estilos Tailwind e a rota do proxy.
- Auditoria npm das dependências de produção: nenhuma vulnerabilidade reportada na verificação.
- Produção local conectada à API publicada: páginas principais e consultas públicas retornaram 200; consulta protegida sem token e POST com token inválido retornaram 401. Nenhum cadastro ou agendamento real foi criado durante essas verificações.

## GitHub Actions

O workflow `.github/workflows/deploy-web.yml` valida alterações em `web/**` ou no próprio workflow, feitas na branch `release/web-vercel-temporaria`. Pull requests direcionados a essa branch executam somente as verificações. A publicação exige um push nessa branch, testes aprovados e a variável `VERCEL_DEPLOY_ENABLED=true`.

O deploy da API permanece separado e continua restrito à branch `main` e a alterações em `api/**`. Não é necessário alterar permissões AWS, banco ou serviço na EC2.

### Primeira configuração

1. Entre na Vercel com sua conta e importe o repositório `matheus-551/MobiFix`. Para selecionar a release desde o início, use `https://github.com/matheus-551/MobiFix/tree/release/web-vercel-temporaria` na importação por URL. Confirme a branch no formulário antes de publicar.
2. Nome sugerido: `mobifix-web` (pode ser ajustado se estiver ocupado). Root Directory: `web`. Framework: Next.js. Node.js: 22. Install Command: `npm ci`. Build Command: `npm run build`. Output Directory: padrão do framework.
3. Antes da primeira publicação, adicione as variáveis da tabela deste guia no ambiente Production, usando a configuração pública do aplicativo Firebase do mesmo projeto da API. O build na Vercel recusa configurações sem os quatro campos Firebase obrigatórios ou sem uma API HTTPS pública. Não use valores fictícios nem o JSON de conta de serviço.
4. Faça a primeira publicação pelo painel e confirme o endereço `.vercel.app`. Adicione esse domínio aos domínios autorizados do Firebase Authentication e teste o login.
5. Na Vercel, copie o **Project ID** em Settings > General. Copie também o ID da equipe/conta correspondente, usado como **Org ID**. Se preferir obter os dois pela CLI, execute os comandos abaixo na raiz do monorepo; `.vercel/project.json` contém `projectId` e `orgId` após vincular o projeto existente.

```powershell
cd D:\IFPE\Periodo-4\pp1\MobiFix
npx.cmd --yes vercel@68.0.0 login
npx.cmd --yes vercel@68.0.0 link
```

Escolha o projeto existente, sem criar outro. Não execute a CLI de dentro de `web`: a configuração Root Directory já seleciona essa pasta a partir da raiz do monorepo.

6. Crie um token na página de tokens da Vercel, com o escopo da conta/equipe do projeto e prazo adequado ao período de apresentação. Cadastre-o diretamente no GitHub, sem enviar pelo chat ou versionar.
7. Em **GitHub > Settings > Secrets and variables > Actions > Secrets**, cadastre:

| Repository secret | Conteúdo |
| --- | --- |
| `VERCEL_TOKEN` | Token de acesso criado na Vercel |
| `VERCEL_ORG_ID` | `orgId` da conta/equipe do projeto |
| `VERCEL_PROJECT_ID` | `projectId` do frontend |

8. Somente após concluir os passos acima, em **Variables**, cadastre `VERCEL_DEPLOY_ENABLED` com valor `true`. Sem essa variável, o Actions valida o frontend e pula a publicação.
9. Em **Actions > Validar e publicar Web na Vercel**, abra a execução da branch release e use **Re-run all jobs**, ou envie uma nova alteração no frontend nessa mesma branch. Confirme os dois jobs verdes e a URL no resumo do job de publicação.

As variáveis Firebase e `API_URL` ficam na Vercel. O workflow baixa a configuração de Production com `vercel pull`, compila com essas variáveis e envia o artefato com `--prebuilt`. Não há uma segunda compilação remota. Os comandos Vercel executam na raiz do monorepo e usam Root Directory `web` do projeto.

Para pausar novas publicações, altere `VERCEL_DEPLOY_ENABLED` para `false`; isso não retira a versão já publicada do ar. Quando a release temporária for encerrada, revise a branch do workflow antes de migrar o deploy para outra branch.
