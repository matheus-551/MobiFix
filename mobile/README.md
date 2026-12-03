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

| Área        | Recursos integrados                                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cliente     | Resumo real de atendimentos, veículos e últimas oficinas; busca com filtros e paginação; perfil da oficina com foto e notas; veículos com criação, edição e exclusão.                                               |
| Agendamento | Vários serviços, descrição única do problema, veículo compatível, escolha de vaga, solicitação pendente, detalhes, cancelamento e reagendamento conforme as regras da API.                                          |
| Prestador   | Solicitações com cliente e veículo; aprovação, recusa e conclusão manual; agenda mensal com disponibilidade por dia, criação e edição individual, seleção de horários e bloqueio; histórico e avaliações recebidas. |
| Avaliações  | Nota geral e notas obrigatórias por serviço realizado; criação, edição e exclusão pelo cliente; notas e distribuição agregadas pelo servidor.                                                                       |
| Perfil      | Nome, telefone, UF, endereço com ViaCEP, foto com compressão e remoção, redefinição de senha, saída e desativação da conta; edição dos dados profissionais da oficina.                                              |

Criar ou editar uma vaga não envia atualizações aos outros horários. Reduções de capacidade, movimentações de horários e ações em atendimentos continuam sujeitas às validações do servidor. A conclusão manual de um atendimento confirmado não exige aguardar o horário marcado.

Notificações e chat exibem indisponibilidade, pois não possuem endpoints na API. O contrato atual também não fornece valor cobrado: o histórico informa essa ausência e não inventa receita. Os documentos oficiais de termos e privacidade ainda não foram fornecidos, como ocorre no web.

## Verificações

```powershell
npm run typecheck
npm run lint
npm run format:check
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
10. Percorra as telas em Android e iOS, incluindo teclado, botão voltar, seleção de imagem, ausência de internet e estados vazios. Chat deve informar indisponibilidade sem simular sucesso. Notificações possuem histórico real; push está disponível no APK Android configurado.

## Organização do código

A formatação utiliza quatro espaços, linhas em branco entre declarações, funções e blocos e separação dos blocos JSX. As regras do ESLint preservam o espaçamento entre declarações e grupos de imports. O Prettier está configurado no próprio mobile.

```powershell
npm run format
npm run format:check
```

`npm test` executa os testes existentes de serviços e dois testes de integração com o roteador real do Expo. Esses testes cobrem a abertura e o retorno das telas secundárias de cliente e prestador, incluindo os parâmetros do registro. Os testes de navegação usam dados controlados e não acessam Firebase, SMTP ou a API publicada.

## Validar as correções de navegação e agenda

1. No cliente, abra uma oficina, inicie um pedido e confira os detalhes do agendamento. Abra **Avaliar prestador**, **Editar avaliação** e **Notificações**. O destino deve ser a tela solicitada; **Voltar** deve retornar à tela anterior.
2. No prestador, abra detalhes de uma solicitação, histórico, avaliações, perfil da oficina e notificações. Esses destinos ficam fora da barra de abas, mas continuam acessíveis pelos botões.
3. Na agenda mensal, navegue entre meses. Um dia com vaga futura livre fica laranja. Um dia sem vaga livre, bloqueado, lotado ou passado fica cinza. Dias cinza também podem ser selecionados para consulta ou para criar horários futuros.
4. Selecione um dia e edite a hora ou capacidade de um horário sem reservas. Selecione dois horários e bloqueie-os; confira que os demais não mudaram. Libere os selecionados e confirme a atualização das vagas.
5. Utilize **Remover vagas livres de todo o dia**. A capacidade de cada horário futuro será reduzida ao número de reservas ativas e o horário ficará bloqueado. As reservas não são excluídas nem canceladas. Para reabrir vagas, edite a capacidade e libere o horário.
6. Tente reduzir a capacidade abaixo das reservas existentes ou mudar data/hora de um horário com atendimentos vinculados. A API deve recusar a operação. Em ações com vários horários, o aplicativo informa quantos foram alterados e identifica as falhas, pois o backend atual não oferece alteração conjunta em uma única transação.

A disponibilidade é calculada com a capacidade da agenda e as reservas pendentes ou confirmadas retornadas pela API. Uma nova reserva concorrente continua protegida pela validação do backend. Horários passados ficam disponíveis apenas para consulta.

O teste de navegação utiliza `jest-expo` e React Native Testing Library. As correções transitivas de `glob` e `minimatch` são destinadas às ferramentas de desenvolvimento e foram incluídas para evitar vulnerabilidades conhecidas nas dependências dos testes.

## Usabilidade, localização e saída da conta

Os cards da busca e das últimas oficinas visitadas compartilham a capa escura com ferramenta, a foto de perfil e os dados da oficina. As capas seguem a composição do web; elas não representam fotografias adicionais cadastradas no banco.

**Usar minha localização** solicita acesso somente ao tocar no botão. No Android e iOS, o aplicativo identifica cidade/UF e aplica os filtros existentes da API. Não há rastreamento em segundo plano, envio de coordenadas ao backend ou ordenação por distância. No navegador, utilize cidade e UF manualmente. As opções **Buscar nesta região** e **Limpar região** permitem corrigir ou remover o filtro. Permissão recusada, GPS desativado e falhas de consulta mantêm os filtros anteriores.

O módulo `expo-location` está configurado apenas para localização durante o uso. Para testar em development builds próprios, reconstrua o aplicativo após a inclusão dessa dependência e da configuração de permissão. No Expo Go, utilize uma versão compatível com o SDK 58.

Na agenda, **Adicionar horário** é a ação principal. **Gerenciar horários** inicia a seleção múltipla; **Ações dos selecionados** aparece somente após uma seleção e abre as opções de bloqueio, liberação ou remoção de vagas. **Opções do dia** concentra a remoção de vagas livres de todo o dia. Todas essas operações preservam as reservas existentes e continuam sujeitas às validações da API.

A saída manual utiliza uma confirmação com **Permanecer** e **Sair da conta**. A expiração automática da sessão e a saída após desativar uma conta permanecem independentes dessa confirmação.

Para validar no aparelho:

1. Confira a capa, foto e abertura de uma oficina nas duas listagens do cliente.
2. Toque em **Usar minha localização**, conceda acesso e confira cidade/UF e os resultados. Recuse a permissão, desative o GPS e teste uma consulta sem conexão; os filtros anteriores devem ser preservados e o preenchimento manual deve continuar disponível.
3. Na agenda, confira que os comandos de seleção não aparecem inicialmente. Entre em **Gerenciar horários**, selecione um ou mais, abra as ações e cancele ou confirme. Use **Opções do dia** e verifique a preservação das reservas.
4. Nos dois perfis, toque em sair, escolha **Permanecer** e confira a sessão. Repita confirmando a saída. Verifique também os pontos de saída da verificação de e-mail e da conclusão de cadastro.
5. Confira os ícones de carro, moto, caminhão e ônibus nos tipos de veículo, veículos cadastrados e atendimentos. Percorra as telas com fonte ampliada e confirme que rótulos, filtros e ações continuam legíveis.

A paleta diferencia a ação principal, ações secundárias, aprovação/conclusão, reagendamento e ações destrutivas. Os botões conservam texto e ícone; o estado de um atendimento também é informado pelo nome, sem depender apenas de cores.


## Notificações Android e APK

Consulte o [guia de configuração e teste de push](docs/notificacoes-android.md). O perfil EAS `homologacao` gera APK conectado à API publicada. A criação do projeto Expo e o cadastro Android no Firebase são necessários antes do primeiro build.
