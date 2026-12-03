# MobiFix Mobile

Aplicativo Expo/React Native com navegação pelo Expo Router e áreas separadas de cliente e prestador. Os dados de negócio são obtidos da API Spring Boot/PostgreSQL. O Firebase Authentication mantém a identidade; o aplicativo não lê nem grava dados de negócio no Firestore.

## Executar

Use Node.js **24 LTS, a partir de 24.12**, e execute na pasta `mobile`:

```powershell
npm ci
Copy-Item .env.example .env
```

Configure no `.env` o endereço da API, incluindo `/api/v1`:

```dotenv
EXPO_PUBLIC_API_URL=https://mobifix-api-4827.duckdns.org/api/v1
```

Para uma API local, use o IP do computador na rede, por exemplo `http://192.168.1.100:8080/api/v1`. Em aparelho físico, `localhost` aponta para o próprio aparelho. O túnel do Expo publica o servidor de desenvolvimento do aplicativo, mas não publica a API.

```powershell
npm start
```

Use um cliente Expo compatível com o SDK 58 ou um development build compatível. Para Android e iOS, siga a instalação do ambiente nativo descrita na [documentação do Expo](https://docs.expo.dev/get-started/set-up-your-environment/). Não crie manualmente as pastas `android` e `ios`. Após mudar variáveis públicas, reinicie com `npm start -- --clear`.

A configuração pública do Firebase está em `src/config/firebase.ts`, no projeto `mobifix-59380`. O backend deve utilizar o mesmo projeto e ter SMTP e `VERIFICATION_CODE_SECRET` configurados. Senhas de SMTP/banco, chaves de conta de serviço e o segredo de verificação ficam exclusivamente no servidor. Nunca os coloque em `EXPO_PUBLIC_*`.

Para executar no navegador (`npm run web`), autorize a origem do Expo no CORS da API e no Firebase Authentication quando necessário. CORS não se aplica às requisições do aplicativo nativo. Utilize HTTPS na distribuição.

## Autenticação

- Cadastro cria a identidade Firebase e a conta na API; prestadores também cadastram endereço, tipos de veículo e especialidades pelos IDs dos catálogos.
- A confirmação de e-mail utiliza código numérico de seis dígitos, enviado pelo backend. A tela respeita o prazo de reenvio e os limites retornados pela API. A confirmação atualiza a identidade e o token Firebase.
- Recuperação de senha utiliza o e-mail de redefinição do Firebase. Esse fluxo continua usando link.
- A sessão termina cinco horas após o login original (`auth_time`). Renovar o ID token não prolonga a sessão. O prazo é conferido nas requisições, por temporizador e ao retornar ao aplicativo.
- Requisições protegidas enviam ID token no cabeçalho. Um `401` permite uma única renovação; `SESSION_EXPIRED` encerra imediatamente a sessão.
- Cadastro interrompido pode ser concluído ao entrar novamente. A identidade Firebase não é apagada quando a API falha. Contas inativas ficam bloqueadas.
- Uma conta tem apenas um papel. As rotas de cliente e prestador são protegidas também na navegação; as permissões efetivas continuam sendo verificadas pela API.

A verificação de e-mail na interface e o campo `ativo` no PostgreSQL são estados diferentes. A política de autorização do backend permanece responsável por validar cada operação. Contas antigas do Firestore ou criadas com UUIDs de mock não são migradas nem vinculadas automaticamente.

## Funcionalidades

| Área        | Recursos integrados                                                                                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cliente     | Resumo real de atendimentos, veículos e últimas oficinas; busca com filtros e paginação; perfil da oficina com foto e notas; veículos com criação, edição e exclusão.              |
| Agendamento | Vários serviços, descrição única do problema, veículo compatível, escolha de vaga, solicitação pendente, detalhes, cancelamento e reagendamento conforme as regras da API.         |
| Prestador   | Solicitações com cliente e veículo; aprovação, recusa e conclusão manual; agenda semanal com criação e edição individual, capacidade e bloqueio; histórico e avaliações recebidas. |
| Avaliações  | Nota geral e notas obrigatórias por serviço realizado; criação, edição e exclusão pelo cliente; notas e distribuição agregadas pelo servidor.                                      |
| Perfil      | Nome, telefone, UF, endereço com ViaCEP, foto com compressão e remoção, redefinição de senha, saída e desativação da conta; edição dos dados profissionais da oficina.             |

Criar ou editar uma vaga não envia atualizações aos outros horários. Reduções de capacidade, movimentações de horários e ações em atendimentos continuam sujeitas às validações do servidor. A conclusão manual de um atendimento confirmado não exige aguardar o horário marcado.

Notificações e chat exibem indisponibilidade, pois não possuem endpoints na API. O contrato atual também não fornece valor cobrado: o histórico informa essa ausência e não inventa receita. Os documentos oficiais de termos e privacidade ainda não foram fornecidos, como ocorre no web.

## Verificações

```powershell
npm run typecheck
npm run lint
npm test
npx expo-doctor
npx expo export --platform android --platform ios
```

Tipos e lint abrangem todo o código e os testes. Os testes automatizados se concentram em autenticação, cadastro interrompido, isolamento entre contas, sessão, código numérico e contratos sensíveis de agendamento, agenda e upload.

O lock inclui correções transitivas para gRPC e `minimatch` usado pelo fingerprint do Expo. Não utilize `npm audit fix --force`: ele pode sugerir regressão para versões principais antigas de Expo/Firebase. Verifique novamente Expo Doctor e os bundles ao atualizar dependências.

A exportação confirma a compilação dos bundles, mas não substitui os testes de interação em aparelho ou emulador.

## Roteiro de teste manual

Utilize contas e dados de desenvolvimento. A API e o SMTP devem estar disponíveis.

1. Cadastre um cliente e um prestador. No prestador, consulte o CEP e selecione tipos de veículo e serviços. Confirme cada e-mail pelo código, incluindo um código incorreto e o bloqueio temporário de reenvio. Teste saída, novo login e recuperação de senha.
2. Interrompa uma criação de conta após a identidade Firebase existir. Entre novamente e conclua os dados sem criar outra identidade. Teste também conta inativa e API indisponível.
3. No prestador, crie dois horários futuros. Edite a capacidade e bloqueie somente um; confirme que o outro permanece disponível. Desbloqueie e teste editar data/hora. Uma alteração proibida por reserva deve mostrar a resposta da API sem alterar outros horários.
4. No cliente, cadastre e edite um veículo. Busque a oficina por tipo, serviço e localização; abra os detalhes. Solicite dois serviços para o mesmo veículo, informe a descrição uma única vez e confira a data e hora antes de enviar.
5. No prestador, confira nome do cliente, veículo, serviços e descrição. Aprove uma solicitação, recuse outra e conclua manualmente uma confirmada, inclusive antes do horário marcado. Confira o histórico.
6. No cliente, abra os detalhes, cancele uma solicitação futura e reagende outra pendente. Agendamentos passados ou em estados incompatíveis não devem oferecer ações proibidas.
7. Avalie um atendimento concluído com nota geral e por serviço. Verifique a mudança para **Editar avaliação**, altere e exclua. Confira as notas na oficina, no histórico do prestador e na listagem de avaliações recebidas. A média deve vir do resumo do servidor.
8. Nos dois perfis, altere dados e endereço, adicione uma foto e depois remova. O botão de remoção só aparece quando há foto. Confira a foto pública da oficina no cliente. Valide desativação com uma conta de teste.
9. Reinicie o aplicativo e retorne após deixá-lo em segundo plano. Ao completar cinco horas do login, deve exigir nova autenticação; renovar o token não reinicia o prazo. Faça a verificação em ambiente de desenvolvimento sem alterar o limite de produção.
10. Percorra as telas em Android e iOS, incluindo teclado, botão voltar, seleção de imagem, ausência de internet e estados vazios. Chat/notificações devem informar indisponibilidade sem simular sucesso.
