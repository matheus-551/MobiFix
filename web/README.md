# MobiFix Web

Frontend Next.js para clientes e prestadores, integrado à API Spring Boot. A produção na Vercel usa a branch `main`. Novas alterações partem da `develop` e seguem o fluxo de pull request antes de chegar à produção.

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

O Firebase Authentication cuida das credenciais, login e recuperação de senha. A confirmação de e-mail é feita com código de seis dígitos enviado pela API e registrado no Firebase após validação. A API valida o ID token e mantém usuários, perfis profissionais, veículos, agendas e agendamentos no PostgreSQL.

O navegador chama `/api/v1/*` no próprio site. O proxy Next.js encaminha o token e o corpo à API, preserva os erros e desativa cache das respostas. Ele não encaminha cookies nem o cabeçalho `Origin` do navegador. Assim, não é necessário liberar cada endereço da Vercel no CORS do backend.

O cadastro só informa sucesso após registrar o usuário na API. O prestador também envia o perfil profissional, endereço completo e IDs reais dos catálogos. A conta não é apagada automaticamente do Firebase quando a API falha: um erro de rede pode ocorrer depois de o banco já ter confirmado a gravação. Retome o cadastro com a mesma sessão e e-mail.

Avaliações são mantidas na API e no PostgreSQL: clientes avaliam atendimentos concluídos com uma nota geral e uma por serviço, podem editar/excluir, e prestadores consultam os resultados. Cards e perfis usam as médias completas calculadas pela API. Notificações continuam indisponíveis. Não há gravações de dados de negócio no Firestore. Arquivos antigos de regras e geradores do Firebase não participam da execução desta versão.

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

Use o diretório raiz `web`, framework Next.js, Node.js 22, instalação `npm ci` e build `npm run build`. Configure a branch de produção como `main` e cadastre as variáveis antes da publicação.

Consulte [o guia de publicação](docs/release-vercel.md) para configuração, limites verificados e testes manuais.

O Actions em `.github/workflows/deploy-web.yml` valida pull requests para `develop` e `main` e publica pushes da `main` na Vercel após os testes, usando os três secrets Vercel cadastrados no GitHub. Não há variável adicional para habilitar o deploy. O guia descreve a primeira configuração. O deploy da API permanece independente.


## Validar avaliações

Publique primeiro a API da mesma versão. Não há novas variáveis de ambiente no web. Com API e web locais, use contas reais de cliente e prestador:

1. Agende mais de um serviço, confirme e conclua pelo prestador.
2. Como cliente, abra **Meus agendamentos → Avaliar / editar avaliação**. Envie nota geral e uma nota para cada serviço; comentário é opcional.
3. Verifique as notas nos cards, no perfil da oficina e no painel **Avaliações** do prestador. A lista tem paginação e o resumo considera todas as avaliações.
4. Edite e exclua a avaliação. Confirme o recálculo e a mensagem de ausência de notas quando não restarem avaliações.
5. Teste uma falha temporária de API e tente novamente; ela deve ser informada, sem exibir uma média inventada. Outro cliente não deve ter acesso ao formulário do atendimento.

Os vínculos e as regras são revalidados pelo backend. O nome público do autor é “Cliente verificado”; comentários são públicos e o formulário orienta a não incluir contatos, placas ou outros dados pessoais. O [README da API](../api/README.md#avaliações-de-atendimentos) descreve os endpoints e o contrato para recomendações por serviço.


## Código de e-mail e expiração da sessão

A tela de verificação recebe um código numérico de seis dígitos. O envio/reenvio é feito por `/autenticacao/email/codigo`; a confirmação por `/autenticacao/email/confirmar`. O backend obtém o endereço pelo UID autenticado. Não é necessário configurar Gmail nem guardar credenciais SMTP no frontend: configure somente na API, seguindo o [README da API](../api/README.md#verificação-de-e-mail-por-código-e-sessão-de-cinco-horas).

O código vence em dez minutos. Cada novo envio substitui o anterior; o backend impõe intervalo de 60 segundos, cinco envios por hora, dez por dia UTC e cinco tentativas por código. A tela exibe o intervalo retornado pela API, inclusive após recarregamento e erros 429. Depois da confirmação, o web recarrega o usuário Firebase e renova o token antes de liberar o painel. Contas já confirmadas continuam válidas e recuperação de senha utiliza seu fluxo separado.

A sessão não possui limite fixo de duração. Manter conectado utiliza persistência local do Firebase; desmarcado, utiliza persistência da sessão do navegador. O SDK renova os tokens. Logout e credenciais revogadas continuam encerrando o acesso.

Para publicar, configure primeiro o SMTP e o segredo na EC2, depois publique a API e o web. Não há novas variáveis privadas na Vercel. O teste de recebimento real deve ser feito depois de configurar o Gmail; os testes automatizados não enviam mensagens.


A recuperação de senha é enviada pelo SMTP da API; configure `WEB_APP_URL` no servidor. A agenda do prestador utiliza calendário mensal com disponibilidade real e gerenciamento por dia. Criar e editar horários não bloqueia os demais dias. Pendências com horário ultrapassado são sinalizadas e podem ser resolvidas manualmente.
