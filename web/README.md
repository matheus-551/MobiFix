# MobiFix Web

Frontend Next.js para clientes e prestadores. Esta release temporária reúne as branches `unificando_api_front` e `unificando_branch_prestador_cliente_api` sobre a `develop` atualizada. A primeira já estava contida na segunda.

Branch de trabalho: `release/web-vercel-temporaria`. Os ajustes ficam exclusivamente nela; API e mobile não foram alterados.

## Executar localmente

Requisitos: Node.js 22 e API MobiFix disponível.

```powershell
cd web
Copy-Item .env.example .env.local
npm.cmd ci
npm.cmd run dev
```

Preencha `.env.local` com a configuração pública do aplicativo web no Firebase. Habilite o provedor E-mail/senha no Firebase Authentication. `API_URL` deve apontar para a API local ou para `https://mobifix-api-4827.duckdns.org`, sem `/api/v1` no final.

Abra `http://localhost:3000`. Reinicie o servidor ao mudar as variáveis; variáveis `NEXT_PUBLIC_*` exigem novo build em produção.

## Integração

O Firebase Authentication cuida de cadastro, login, verificação de e-mail e recuperação de senha. A API valida o ID token e mantém usuários, perfis profissionais, veículos, agendas e agendamentos no PostgreSQL.

O navegador chama `/api/v1/*` no próprio site. O proxy Next.js encaminha o token e o corpo à API, preserva os erros e desativa cache das respostas. Ele não encaminha cookies nem o cabeçalho `Origin` do navegador. Assim, não é necessário liberar cada endereço da Vercel no CORS do backend.

O cadastro só informa sucesso após registrar o usuário na API. O prestador também envia o perfil profissional, endereço completo e IDs reais dos catálogos. A conta não é apagada automaticamente do Firebase quando a API falha: um erro de rede pode ocorrer depois de o banco já ter confirmado a gravação. Retome o cadastro com a mesma sessão e e-mail.

Avaliações e notificações aparecem como indisponíveis, pois a API publicada ainda não oferece esses recursos. Não há gravações de dados de negócio no Firestore. Arquivos antigos de regras e geradores do Firebase não participam da execução desta release.

Não coloque a chave privada do Firebase Admin, o JSON de conta de serviço, senha do banco ou chave SSH no frontend. A configuração `NEXT_PUBLIC_FIREBASE_*` é a configuração pública do SDK web, não a conta de serviço usada na EC2.

## Verificar

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:auth
npm.cmd run test:api
npm.cmd run build
npm.cmd start
```

Os testes cobrem regras sensíveis de acesso/sincronização do usuário e o encaminhamento de token, corpo e erros do proxy. O roteiro de testes com contas reais está em [docs/release-vercel.md](docs/release-vercel.md).

## Publicar na Vercel

Use o diretório raiz `web`, framework Next.js, Node.js 22, instalação `npm ci` e build `npm run build`. Configure a branch de produção como `release/web-vercel-temporaria` e cadastre as variáveis antes da publicação.

Consulte [o guia da release](docs/release-vercel.md) para configuração, limites verificados e testes manuais.

O Actions em `.github/workflows/deploy-web.yml` valida esta release e publica na Vercel após os testes, quando `VERCEL_DEPLOY_ENABLED=true` e os três secrets Vercel estiverem cadastrados. O guia descreve a primeira configuração. O deploy da API permanece independente.
