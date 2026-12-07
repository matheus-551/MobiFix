# Notificações no Android

O aplicativo recebe avisos de novas solicitações (prestador), mudanças de status e reagendamentos (cliente e prestador) e novas avaliações (prestador). A API registra o histórico no PostgreSQL mesmo quando o aparelho não autoriza push. Alterações feitas no web também geram os avisos. Editar uma avaliação não envia outro aviso.

Nesta etapa, iOS e push pelo navegador não estão incluídos. Para testar push Android é necessário um APK próprio; Expo Go continua útil para outras funcionalidades, mas não recebe esse push.

## 1. Criar a conta e o projeto Expo

Crie uma conta em https://expo.dev e, dentro da pasta `mobile`, execute:

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
```

Anote o ID do projeto criado. No painel do projeto Expo, em **Environment variables**, crie `EXPO_PUBLIC_EAS_PROJECT_ID` no ambiente **preview**, com visibilidade **Plain text**. Use o mesmo ID localmente em `.env`, quando necessário. Se o `eas init` informar que não pode editar a configuração dinâmica, copie o ID exibido para `EXPO_PUBLIC_EAS_PROJECT_ID` no `.env` e no ambiente preview; o `app.config.ts` já o publica em `extra.eas.projectId`. Não altere o identificador Android `br.com.edu.ifpe.mobifix.mobile`.

## 2. Cadastrar o Android no Firebase

No projeto Firebase **mobifix-59380**, abra **Configurações do projeto → Geral → Seus aplicativos → Adicionar aplicativo → Android**. Informe o pacote `br.com.edu.ifpe.mobifix.mobile` e baixe `google-services.json`.

Este é o arquivo de configuração do aplicativo Android. Ele é diferente do JSON privado de conta de serviço utilizado pela API. O JSON privado nunca deve entrar no código do aplicativo ou no APK.

No Expo, crie a variável **GOOGLE_SERVICES_JSON**, ambiente **preview**, tipo **File**, enviando o `google-services.json` Android. O EAS disponibiliza o caminho do arquivo durante o build. Para preparar o projeto localmente, uma cópia em `mobile/google-services.json` é aceita e está ignorada pelo Git; ela não é enviada no pacote de fontes do EAS, que usa a variável File.

## 3. Configurar a credencial FCM v1 no Expo

No Firebase/Google Cloud, confira que a API **Firebase Cloud Messaging API (v1)** está habilitada. Crie uma conta de serviço dedicada ao envio, com permissão **Firebase Cloud Messaging API Admin** no projeto. Baixe sua chave JSON privada fora do repositório.

Execute:

```powershell
npx eas-cli@latest credentials --platform android
```

Selecione o projeto/perfil `homologacao` e a opção de gerenciar a chave de conta de serviço para **FCM V1 / Push Notifications**. Envie essa chave ao armazenamento de credenciais do Expo. Não coloque esse JSON na variável GOOGLE_SERVICES_JSON e não reutilize a chave privada da API no aplicativo.

Os rótulos do menu podem variar conforme a versão do EAS. A conta Android, a credencial FCM e o aplicativo devem pertencer ao mesmo projeto Firebase.

## 4. Habilitar o envio na API

No painel Expo, habilite **Enhanced push security** para exigir autenticação no serviço de push. Gere um **access token** de acesso à conta Expo e guarde-o apenas no servidor.

Em `/etc/mobifix/api.env`, configure:

```ini
PUSH_ENABLED=true
EXPO_PUSH_ACCESS_TOKEN=TOKEN_PRIVADO_DO_EXPO
```

Reinicie a API somente após publicar a versão desta branch. O envio vem desabilitado por padrão. O token privado Expo, o SMTP e o JSON privado Firebase não são variáveis `EXPO_PUBLIC_*` e não devem ser adicionados ao APK.

As tabelas `notificacao`, `dispositivo_push` e `envio_push` são criadas pelo mecanismo JPA já existente (`ddl-auto=update`). Preserve o banco e faça o backup habitual antes de atualizar produção.

## 5. Gerar e instalar o APK

Dentro de `mobile`:

```powershell
npx eas-cli@latest build --platform android --profile homologacao
```

O perfil gera um APK independente, sem depender do computador ou Metro, com a API `https://mobifix-api-4827.duckdns.org/api/v1`. Abra o link de download do EAS no Android e autorize a instalação dessa origem. O aparelho deve ter acesso à internet e serviços Google Play. O EAS pode gerar a chave de assinatura Android; mantenha essa chave para futuras atualizações.

O build remoto verifica a presença do ID Expo e do arquivo Firebase correto. Sem essas configurações não há um APK válido de push para distribuir. Este repositório não contém credenciais reais nem APK pré-gerado.

## 6. Validar com contas de teste

1. Instale o APK em dois Androids: um cliente e um prestador. Se tiver somente um, mantenha o prestador no Android e crie solicitações pelo web; depois alterne os perfis.
2. Entre com uma conta verificada, abra **Notificações** e toque em **Ativar ou atualizar push**. Autorize a permissão. Confira o estado informado na tela.
3. Crie uma solicitação para esse prestador. Confira o histórico e o aviso com o app aberto, em segundo plano e fechado normalmente. Toque no aviso: deve abrir a solicitação da conta destinatária.
4. Aprove, cancele, reagende e conclua atendimentos válidos. Confira os avisos dos dois perfis. Teste uma avaliação nova e confira o aviso do prestador; editar a avaliação não deve duplicá-lo.
5. Negue a permissão: o histórico deve continuar disponível, inclusive marcar como lida e paginação. Reative a permissão nas configurações Android e atualize o registro na tela.
6. Saia da conta e entre com outra no mesmo aparelho. Um aviso antigo não pode abrir dados da conta anterior. Repita saindo sem internet e depois reconectando. A revogação pendente é retomada no próximo registro.
7. Confira que o login e o push continuam válidos após cinco horas. O prazo do aparelho é calculado pela API: 30 dias desde o último registro, renovados na abertura, no retorno ao app e diariamente enquanto ele permanece em primeiro plano. Logout continua desvinculando o aparelho; esse prazo não encerra a sessão Firebase.
8. Mantenha a API temporariamente indisponível: o app deve informar a falha. Envios já gravados são retomados quando a API volta, desde que a conta e vínculo do dispositivo ainda sejam válidos e o evento não tenha mais de 24 horas.

Não use **Forçar parada** do Android como equivalente a fechar o aplicativo: o sistema pode bloquear notificações até a próxima abertura. Economia de bateria, falta de conexão ou configurações do aparelho também podem atrasar o aviso.

## Limites e operação

O transporte usa Expo Push e FCM sem contratação de outro servidor. Consulte as cotas vigentes do plano EAS para builds; o serviço de build tem limites próprios. A instância e o banco AWS continuam com seus custos habituais.

O worker consulta a fila a cada 30 segundos, processa até dez itens por rodada e faz até oito tentativas por fase com espera crescente. Após o ticket Expo, consulta o recibo a partir de 15 minutos. O estado `ACEITO_PROVEDOR` significa aceitação pelo provedor, não comprovação de leitura no aparelho. Em falha após aceitação externa pode ocorrer aviso repetido; o histórico é o registro persistente da operação.

O corpo do push é genérico e contém somente os IDs do aviso e do destinatário. O detalhe é consultado com autenticação. Logout e troca de conta revogam o vínculo; avisos já entregues ao sistema operacional não podem ser recolhidos com garantia. Se o logout ocorrer offline, a revogação pode aguardar reconexão ou o vencimento do vínculo do aparelho, e um aviso genérico ainda pode aparecer nesse intervalo.

Referências: [configuração Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/), [envio e recibos](https://docs.expo.dev/push-notifications/sending-notifications/), [APK interno](https://docs.expo.dev/build-reference/apk/).

O prazo de 30 dias vale para o vínculo do aparelho, sem limitar a sessão. Uma reinstalação autenticada na mesma conta pode substituir o registro anterior do mesmo token. Outra conta não pode tomar um token ainda vinculado a uma instalação ativa sem a identificação dessa instalação. A API ignora o campo legado `expiraEm`, caso um cliente antigo ainda o envie.
