# MobiFix API

API de serviços automotivos desenvolvida com Java 25, Spring Boot, Spring Data JPA e PostgreSQL. O Docker Compose executa o banco local; a aplicação é executada separadamente.

## Pré-requisitos

- JDK 25 e `JAVA_HOME` apontando para sua instalação.
- Docker com Docker Compose (no Windows, Docker Desktop iniciado).
- Maven pelo Wrapper incluído no projeto ou uma instalação local. Maven 3.9.11 foi utilizado na validação do projeto.
- Acesso à internet na primeira execução para baixar dependências e a imagem do PostgreSQL.

Os comandos abaixo usam PowerShell e devem ser executados na pasta `api` do repositório.

## Executar localmente

### 1. Conferir o Java

```powershell
java -version
.\mvnw.cmd -version
```

Ambos devem indicar Java 25. No IntelliJ, configure também o SDK do projeto, o nível de linguagem e o JDK do Maven como Java 25. Se utilizar Maven instalado, confira com `mvn -version`.

### 2. Iniciar o PostgreSQL

```powershell
docker compose up -d
docker compose ps
```

Configuração local definida em `docker-compose.yaml`:

| Campo | Valor |
| --- | --- |
| Host | `localhost` |
| Porta no computador | `5433` |
| Porta no container | `5432` |
| Banco | `mobifix` |
| Usuário | `mobifix` |
| Senha de desenvolvimento | `mobfix_dev` |
| URL JDBC | `jdbc:postgresql://localhost:5433/mobifix` |

O mapeamento `5433:5432` permite acessar o PostgreSQL pelo computador na porta 5433. As credenciais acima são apenas para desenvolvimento local.

### 3. Iniciar a API

```powershell
.\mvnw.cmd spring-boot:run
```

Como alternativa, utilizando Maven instalado:

```powershell
mvn spring-boot:run
```

No Linux/macOS, use `./mvnw spring-boot:run`. Pelo IntelliJ, execute a classe `br.com.edu.ifpe.mobifix.api.ApiApplication` com o JDK 25.

O Hibernate atualiza as tabelas na inicialização (`ddl-auto: update`); o projeto ainda não utiliza migrations. Os inicializadores cadastram os catálogos de tipos de veículo e especialidades, sem criar automaticamente contas de usuários.

### 4. Conferir a execução

- API: `http://localhost:8080/api/v1`
- Swagger UI: [http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html)
- OpenAPI: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)

A URL base não possui necessariamente uma página inicial. Para verificar uma rota existente:

```powershell
Invoke-RestMethod 'http://localhost:8080/api/v1/tipos-veiculo'
```

### 5. Encerrar

Use `Ctrl+C` no terminal da API. Para encerrar o banco preservando os dados:

```powershell
docker compose down
```

Os dados ficam no volume `postgres_data`. Alterar a senha no Compose não altera a senha de um banco já inicializado nesse volume.

## Configurações por ambiente

| Variável | Padrão | Finalidade |
| --- | --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5433/mobifix` | Conexão JDBC do banco |
| `DB_USERNAME` | `mobifix` | Usuário do banco |
| `DB_PASSWORD` | `mobfix_dev` | Senha do banco |
| `FIREBASE_PROJECT_ID` | Sem padrão | ID do projeto Firebase que emite os tokens |
| `GOOGLE_APPLICATION_CREDENTIALS` | Sem padrão | Caminho absoluto do JSON da conta de serviço, fora do repositório |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000,http://localhost:8081` | Origens web permitidas, separadas por vírgula |
| `SERVER_PORT` | `8080` | Porta HTTP da API |

Exemplo no PowerShell, antes de iniciar a aplicação:

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5433/mobifix'
$env:DB_USERNAME = 'mobifix'
$env:DB_PASSWORD = 'mobfix_dev'
$env:FIREBASE_PROJECT_ID = 'seu-projeto-firebase'
$env:GOOGLE_APPLICATION_CREDENTIALS = 'C:\credenciais\mobifix-service-account.json'
.\mvnw.cmd spring-boot:run
```

As variáveis valem para esse terminal e seus processos. No IntelliJ, configure-as na configuração de execução. Reinicie a aplicação após alterá-las.

## Assistente de triagem (IA)

`POST /api/v1/assistente/triagem` recebe `{ "mensagem", "cidade"?, "uf"? }` e devolve a especialidade provável e prestadores reais do cadastro
(`acao` = `RECOMENDAR`, `CONFIRMAR` ou `ESCOLHER`). A rota exige token Firebase e tem limite de 10 chamadas por minuto por usuário
(`ASSISTENTE_LIMITE_POR_MINUTO`). O modelo (`src/main/resources/assistente/modelo.txt`) é treinado offline com `ml/treinar.py`:

```bash
cd ../ml
py -m pip install -r requirements.txt
py treinar.py
cp modelo.txt ../api/src/main/resources/assistente/modelo.txt
```

Configuração local: copie `api/.env.example` para `api/.env` e preencha (Firebase, SMTP, segredo de verificação, CORS); o arquivo é lido
automaticamente ao subir a API pela pasta `api` e está no `.gitignore`.

Guia completo (treino, novas frases e especialidades, curl com token Firebase e testes): [`../ml/README.md`](../ml/README.md).

## Prestadores de teste (script)

Para experimentar o assistente e a busca, o script `scripts/cadastrar-prestadores-teste.mjs` cadastra prestadores de teste
**no Firebase e no banco ao mesmo tempo**, um de cada vez, com **3 segundos** de intervalo entre eles. Para cada prestador ele:

1. cria a conta no Firebase (`prestador01@teste.mobifix.com`, `prestador02@...`), ou entra nela se já existir;
2. cadastra o usuário pela API (`POST /api/v1/usuarios`, tipo `PRESTADOR`);
3. cadastra o perfil profissional (`POST /api/v1/prestadores/me/perfil`): nome fantasia, endereço, especialidades e tipos de veículo.

**Pré-requisitos:** Node 22 ou mais novo; API no ar em `http://localhost:8080` (suba antes, pois ela cria as tabelas e o catálogo);
e o mesmo projeto Firebase na API e na chave usada pelo script. A `apiKey` pública do Firebase está em
`mobile/src/config/firebase.ts` (ou no console do Firebase, em Configurações do projeto → Geral → Seus apps).

**PowerShell (Windows):**

```powershell
cd C:\caminho\para\MobiFix            # raiz do repositório
$env:FIREBASE_WEB_API_KEY = '<apiKey do Firebase>'
node scripts/cadastrar-prestadores-teste.mjs 30
```

**Git Bash / Linux:**

```bash
cd /caminho/para/MobiFix               # raiz do repositório
FIREBASE_WEB_API_KEY='<apiKey do Firebase>' node scripts/cadastrar-prestadores-teste.mjs 30
```

O argumento é a quantidade (padrão 30). 30 prestadores levam cerca de 1 minuto e 30 segundos. Ao final aparece o resumo, por exemplo
`30 criados, 0 já existiam, 0 falhas`. Variáveis opcionais:

| Variável | Padrão | Para quê |
| --- | --- | --- |
| `API_URL` | `http://localhost:8080` | endereço da API |
| `SENHA_PRESTADORES` | `Teste@12345` | senha das contas criadas |
| `DOMINIO_EMAIL` | `teste.mobifix.com` | domínio dos e-mails de teste |
| `INTERVALO_MS` | `3000` | pausa entre um prestador e o próximo |

**Pode rodar de novo:** contas e cadastros que já existem são ignorados, e se um prestador falhar no meio (por exemplo, o Firebase
criou a conta mas a API não respondeu), a nova execução conclui o que faltou. Se o Firebase pedir para aguardar, o script espera 60 s
e tenta mais uma vez.

**Observações:** as contas não têm e-mail verificado; elas aparecem na busca do cliente, mas o login delas pelo web pode ser
bloqueado se ele exigir verificação. O cliente só vê prestadores da própria UF. Para criar prestadores **só no banco** (sem
Firebase), use `scripts/seed-prestadores-teste.sql` (instruções no início do arquivo). Para apagar os dados de teste, remova as
contas em Authentication do Firebase e rode o bloco de `DELETE` comentado no final desse SQL.

## Autenticação Firebase

O login acontece no web/mobile pelo Firebase Authentication. O cliente obtém um **ID token** e o envia à API:

```http
Authorization: Bearer <ID_TOKEN>
```

A API valida o token com o Firebase Admin SDK, incluindo assinatura, projeto emissor, expiração, revogação e usuário desabilitado. O UID validado identifica a conta em `usuario.firebase_id`; não precisa ser UUID. O `id` interno do usuário e o ID do perfil profissional continuam sendo identificadores distintos.

### Configurar o projeto

1. Utilize o mesmo projeto Firebase do web/mobile e habilite o provedor de login necessário em Authentication.
2. Nas configurações do projeto, em **Contas de serviço**, gere a chave privada do Firebase Admin SDK.
3. Armazene o JSON fora do repositório. Defina `GOOGLE_APPLICATION_CREDENTIALS` com o caminho absoluto e `FIREBASE_PROJECT_ID` com o ID do projeto.
4. Inicie a API conforme as instruções acima. Em ambientes Google com identidade de serviço configurada, podem ser utilizadas Application Default Credentials sem arquivo local.

Não use a configuração pública do SDK web como credencial do Admin SDK. Não envie a chave privada pelo chat, não a coloque no frontend e não a versione. O arquivo `.gitignore` inclui padrões comuns de credenciais, mas o armazenamento fora do repositório é preferível.

O Admin SDK é inicializado ao validar o primeiro token. A API pode iniciar e atender rotas públicas sem as credenciais; tentativas de validar tokens sem configuração válida retornam `503`. Não existe fallback para mock. A configuração atual rejeita `FIREBASE_AUTH_EMULATOR_HOST`; os testes automatizados substituem apenas o verificador no contexto de teste.

### Rotas públicas e protegidas

Sem token, podem ser consultados por `GET`:

- `/api/v1/tipos-veiculo` e `/api/v1/especialidades`;
- `/api/v1/prestadores` e `/api/v1/prestadores/{id}`;
- `/api/v1/prestadores/{prestadorId}/horarios`;
- Swagger UI e OpenAPI.

Cadastro de usuário, `/usuarios/me`, gerenciamento de veículos, perfil profissional e agenda exigem token válido. Se um header de autenticação inválido for enviado mesmo em uma rota pública, a resposta será `401`; para uma consulta anônima, omita o header.

As regras de negócio continuam sendo aplicadas depois da autenticação: conta ativa, tipo cliente/prestador e propriedade dos recursos. A autenticação não cria automaticamente o cadastro local. Um token válido sem conta cadastrada permite realizar `POST /api/v1/usuarios`; a consulta `/usuarios/me` retorna `404` até existir esse cadastro.

### Cadastrar e consultar uma conta

1. Faça login com o Firebase pelo web/mobile.
2. Obtenha o ID token pelo SDK cliente (`await usuario.getIdToken()`). Use o ID token, não um custom token ou refresh token.
3. Abra o Swagger, clique em **Authorize** e cole apenas o token, sem o prefixo `Bearer`.
4. Execute `POST /api/v1/usuarios`, por exemplo:

```json
{
  "nome": "Ana",
  "sobrenome": "Silva",
  "email": "ana.cliente@example.com",
  "telefone": "81999990001",
  "uf": "PE",
  "tipo": "CLIENTE"
}
```

O identificador Firebase é obtido exclusivamente do token. Não envie `firebaseId` no corpo ou um header com o UID para escolher uma conta. Uma conta possui apenas um tipo nesta versão, `CLIENTE` ou `PRESTADOR`; identidade e e-mail duplicados não são aceitos.

Consulte `GET /api/v1/usuarios/me` pelo Swagger ou pelo PowerShell:

```powershell
$token = Read-Host 'ID token Firebase'
Invoke-RestMethod 'http://localhost:8080/api/v1/usuarios/me' `
  -Headers @{ Authorization = "Bearer $token" }
```

Para testar como prestador, faça login com uma segunda conta Firebase e cadastre-a como `PRESTADOR`, utilizando outro e-mail. Depois cadastre o perfil profissional e utilize o gerenciamento de agenda. Trocar de conta exige somente trocar o token enviado; não é necessário reiniciar a API.

### Mocks antigos e erros de autenticação

`app.mock.firebase-id` e `APP_MOCK_FIREBASE_ID` não são mais utilizados. Contas criadas com UUIDs simulados permanecem no banco, mas não são vinculadas automaticamente ao UID de uma conta Firebase real. Cadastre contas reais com e-mails ainda disponíveis ou planeje separadamente a vinculação dos dados de teste; não altere identificadores de contas de outras pessoas.

- `401`: token ausente, malformado, inválido, expirado ou revogado, ou conta Firebase desabilitada/excluída. Obtenha um novo ID token quando necessário.
- `503`: falha de configuração, permissões da conta de serviço ou comunicação com o Firebase. Confira as variáveis e o acesso ao serviço; um token novo não corrige credenciais do servidor.
- `404` após autenticação em `/usuarios/me`: o UID ainda não possui cadastro local.

A API é stateless: não cria sessão HTTP nem endpoint próprio de login/logout. Não impõe prazo absoluto ao login; valida a assinatura, validade e revogação do ID token renovado pelo Firebase. O logout no cliente interrompe o envio do token; tokens revogados são rejeitados na verificação. A versão atual não exige `email_verified` como condição de acesso.

### Verificação manual

1. Consulte um catálogo sem token: espere `200`.
2. Consulte `/usuarios/me` sem token ou com um valor inválido: espere `401`.
3. Faça login, cadastre o usuário com seu token e consulte `/usuarios/me`.
4. Faça login com outra conta e confira que `/me` retorna essa segunda conta.
5. Tente consultar/alterar um veículo da primeira conta com o token da segunda: o recurso não deve ser disponibilizado.
6. Confira JSON e HAL enviando, respectivamente, `Accept: application/json` e `Accept: application/hal+json`, sempre junto ao token nas rotas protegidas.

## Testes automatizados

```powershell
.\mvnw.cmd test
```

Por padrão, os testes que dependem de PostgreSQL, incluindo o carregamento completo da aplicação, ficam desabilitados.

Os testes de segurança usam um verificador substituto somente no ambiente de teste, sem acesso a chaves ou contas Firebase. Os testes do adaptador conferem o uso de `verifyIdToken(token, true)` e o tratamento dos erros do SDK. Isso não substitui a verificação manual com um token do projeto real.

Para incluir os testes de integração, utilize um PostgreSQL **exclusivo para testes** e informe a conexão; não utilize seu banco de desenvolvimento, pois os testes podem manipular os dados:

```powershell
.\mvnw.cmd test '-Dmobifix.test.postgres=true' `
  '-Dspring.datasource.url=jdbc:postgresql://localhost:5434/mobifix_test' `
  '-Dspring.datasource.username=mobifix_test' `
  '-Dspring.datasource.password=mobifix_test'
```

O banco do exemplo precisa estar disponível nessa porta antes do comando.

## JSON e HATEOAS

Sem preferência de formato, ou com `Accept: application/json`, a API retorna o JSON convencional. Para receber links HATEOAS e coleções HAL, envie `Accept: application/hal+json`:

```powershell
Invoke-RestMethod `
  'http://localhost:8080/api/v1/tipos-veiculo' `
  -Headers @{ Accept = 'application/hal+json' } |
  ConvertTo-Json -Depth 10
```

Consulte [Swagger e HATEOAS](docs/swagger-hateoas.md) para detalhes sobre links, paginação e testes manuais.

## Agendamentos

Clientes podem reservar vagas em horários compatíveis e futuros por `POST /api/v1/agendamentos`. As reservas nascem `PENDENTE` e já ocupam uma vaga. Cliente e prestador envolvidos consultam os registros por `/api/v1/agendamentos/me` e `/api/v1/agendamentos/{id}`. Confirmação, cancelamento, conclusão e remarcação utilizam PATCH nas rotas de ação do agendamento. O cliente pode remarcar um pendente antes do início enviando `horarioId` para `/{id}/remarcar`: a transferência de vaga ocorre em uma única transação, no mesmo prestador, preservando ID e vínculos e registrando a última remarcação. Pendentes e confirmados ocupam vagas; cancelamentos liberam a vaga preservando histórico e auditoria. A disponibilidade pública desconta as reservas ativas, e o prestador não pode reduzir capacidade abaixo da ocupação. A conclusão é manual pelo prestador responsável e exige status CONFIRMADO, sem restrição de data ou horário. Ao concluir, o atendimento deixa de ocupar uma vaga e fica disponível para avaliação do cliente.

Consulte o [guia de agendamentos](docs/agendamentos.md) para o contrato, regras, concorrência, paginação, HATEOAS e roteiro de testes.

## Problemas frequentes

- **Classe compilada com versão mais recente / source 8:** confira o JDK usado pelo terminal, Maven e IntelliJ. O projeto requer Java 25.
- **Erro de injector do Maven no IntelliJ:** configure a instalação local do Maven 3.9.11 e o JDK 25 nas opções de Maven da IDE; essa combinação foi utilizada na validação.
- **Conexão recusada no banco:** confira `docker compose ps` e a porta 5433 na URL JDBC.
- **Falha de senha no PostgreSQL:** confira a senha configurada e lembre que um volume existente mantém as credenciais com que foi inicializado. Não remova o volume se precisar preservar os dados.
- **Usuário não encontrado em `/me`:** confira a conta Firebase do token e cadastre o usuário correspondente na API.
- **Cadastro duplicado:** utilize a conta existente ou outra conta Firebase e outro e-mail para um novo cadastro.


## Publicar na AWS

O [guia de deploy na AWS](docs/deploy-aws.md) descreve a EC2 Amazon Linux 2023 (ou Ubuntu 24.04) com Java 25, PostgreSQL local, HTTPS, variaveis privadas e JSON Firebase fora do repositorio. Os arquivos de instalacao ficam em `deploy/aws/`. O perfil `prod` utiliza a API apenas em loopback, pool de cinco conexoes e logs SQL reduzidos; o servico systemd exige as credenciais antes de iniciar.

O workflow do GitHub publica somente pushes na **main** que alterem **api/**, apos testes e compilacao. Deploys preservam `/etc/mobifix/api.env` e `/etc/mobifix/firebase.json`. A EC2 deve estar ligada e previamente configurada. O controle das agendas na inicializacao permanece inalterado nesta etapa.


## Avaliações de atendimentos

Clientes ativos podem avaliar seus próprios agendamentos concluídos. Cada atendimento admite uma avaliação com nota geral inteira de 1 a 5, uma nota inteira de 1 a 5 para **cada serviço realizado** e comentário opcional de até 1000 caracteres. Serviços repetidos, ausentes ou estranhos ao atendimento são rejeitados. O prestador consulta avaliações recebidas; não pode editar nem excluir as notas dos clientes.

| Método | Rota em `/api/v1` | Acesso e finalidade |
| --- | --- | --- |
| POST | `/avaliacoes` | Cliente: criar |
| PUT | `/avaliacoes/{id}` | Cliente autor: editar notas e comentário |
| DELETE | `/avaliacoes/{id}` | Cliente autor: excluir avaliação e notas |
| GET | `/avaliacoes/agendamento/{id}` | Cliente autor: consultar; 404 se ausente ou de outro cliente |
| GET | `/avaliacoes/me` | Cliente: suas avaliações paginadas |
| GET | `/prestadores/me/avaliacoes` | Prestador: recebidas, com vínculo ao agendamento |
| GET | `/prestadores/me/avaliacoes/resumo` | Prestador: indicadores completos |
| GET | `/prestadores/{id}/avaliacoes` | Público: avaliações paginadas de perfil ativo |
| GET | `/prestadores/{id}/avaliacoes/resumo` | Público: médias e distribuição, com filtros opcionais |
| GET | `/avaliacoes/resumos?prestadorIds=uuid,uuid` | Público: médias gerais de até 100 perfis ativos, para cards |

Listagens aceitam `page` a partir de zero e `size` de 1 a 100 (padrão 20), ordenadas por criação e ID decrescentes. Retornam `content`, `totalElements`, `number` e `size`. A consulta pública não divulga IDs de cliente/agendamento, nomes, e-mails, telefones ou placas. O campo `agendamentoId` é nulo na resposta pública.

Exemplo de corpo de criação (use IDs reais do atendimento):

```json
{
  "agendamentoId": "UUID_DO_AGENDAMENTO_CONCLUIDO",
  "notaGeral": 4,
  "comentario": "Bom atendimento e explicações claras.",
  "servicos": [
    { "especialidadeId": 1, "nota": 5 },
    { "especialidadeId": 2, "nota": 3 }
  ]
}
```

A edição usa o mesmo corpo, mas mantém o agendamento original. Cliente, prestador, data, tipo de veículo e nomes dos serviços são definidos pelo servidor, não por campos enviados pelo navegador. Notas e comentário podem ser alterados; esses vínculos são preservados. A exclusão permite avaliar o atendimento novamente, mantendo no máximo uma avaliação existente. Bloqueio transacional e unicidade no banco impedem duplicidades simultâneas.

### Dados para recomendações por serviço

Primeiro selecione oficinas pela busca `/prestadores` (especialidade, cidade/UF e tipo de veículo). Para cada candidata, consulte `/prestadores/{id}/avaliacoes/resumo?especialidadeId=1&tipoVeiculoId=2`. Use IDs do catálogo para cruzar serviços, nunca comparação livre dos nomes.

| Campo do resumo | Significado |
| --- | --- |
| `mediaGeral` | Média das notas gerais dos atendimentos selecionados; não é a média das notas dos serviços |
| `quantidade`, `somaNotas` | Número de avaliações e soma exata das notas gerais |
| `distribuicao` | Quantidades por nota geral, de 1 a 5 |
| `servicos` | ID, nome de catálogo, média, quantidade e soma de notas de cada serviço |
| `quantidadeSemTipoVeiculo` | Quantos atendimentos selecionados não têm tipo histórico conhecido |
| `atualizadoEm` | Alteração mais recente entre as avaliações existentes selecionadas; nulo se não há avaliações |

Sem avaliações, a média é **nula**, a quantidade é zero e a lista de serviços é vazia. As médias têm quatro casas decimais, calculadas sobre todos os registros filtrados no banco, independentemente da página exibida. O filtro de serviço restringe os atendimentos e as notas daquele serviço; o filtro de tipo se aplica ao tipo histórico do atendimento. Sempre considere também o tamanho da amostra ao recomendar uma oficina.

Novos agendamentos guardam o ID do tipo do veículo na criação. Agendamentos anteriores à implantação deixam esse histórico nulo; não inferimos o passado a partir de um veículo que pode ter sido editado. Esses registros continuam na média geral e são excluídos quando há filtro por tipo. Cada avaliação preserva o nome de serviço existente no momento em que foi registrada; o resumo agrupa por ID e apresenta o nome atual do catálogo quando disponível.

Comentários recebem normalização Unicode NFC, espaços ajustados e quebras de linha padronizadas, preservando acentos e significado. Caracteres de controle inválidos são rejeitados e texto vazio vira nulo. Eles são exibidos como texto, sem executar HTML. Por serem texto livre do usuário, podem conter dados pessoais ou instruções: não os trate como comandos de IA nem como dados pessoais automaticamente anonimizados. Os indicadores estruturados não dependem dos comentários. Esta etapa prepara os dados; não executa uma IA nem gera avaliações artificiais.

### Banco, publicação e validação

O Hibernate com `ddl-auto: update` cria `avaliacao`, `avaliacao_servico` e a coluna opcional `agendamento.tipo_veiculo_id_historico`, sem preencher avaliações fictícias ou apagar histórico existente. Não há nova variável de ambiente. Publique a API antes do web para disponibilizar os novos endpoints. As credenciais Firebase e do PostgreSQL permanecem na configuração atual.

Roteiro com contas reais:

1. Cliente agenda dois serviços; prestador confirma e conclui o atendimento pelo fluxo existente.
2. Em **Meus agendamentos**, cliente abre **Avaliar / editar avaliação**, atribui nota geral e as duas notas de serviço e envia.
3. Confira médias e comentário no perfil público da oficina, na busca e em **Avaliações** do prestador. As médias por serviço podem ser diferentes da geral.
4. Edite a avaliação e confirme o recálculo. Exclua e confira a remoção das notas; se era a única, deve aparecer “Ainda sem avaliações”.
5. Outro cliente não pode consultar, alterar ou excluir essa avaliação; prestador não pode escrevê-la. Atendimento pendente, confirmado ou cancelado não permite avaliar.
6. Consulte o resumo filtrado por serviço/tipo e compare quantidades e notas com os atendimentos avaliados. Registros históricos sem tipo não devem aparecer em filtros por tipo.

Os testes PostgreSQL de agendamento incluem acesso, status concluído, notas e serviços válidos, médias após criação/edição/exclusão, privacidade pública, histórico desconhecido e duas criações simultâneas. Use o banco exclusivo de testes, conforme a configuração dos testes de integração, nunca o banco de produção.


## Verificação de e-mail por código e sessão persistente

A confirmação do endereço usa código numérico enviado pela API por SMTP. O Firebase continua responsável pelas credenciais e pelo estado `emailVerified`; após validar o código, a API atualiza esse estado pelo Admin SDK. O destinatário sempre vem da conta Firebase autenticada, nunca de um e-mail arbitrário no corpo da requisição.

| Método | Rota em `/api/v1` | Finalidade |
| --- | --- | --- |
| POST | `/autenticacao/email/codigo` | Gerar/enviar ou reenviar o código |
| GET | `/autenticacao/email/codigo` | Consultar confirmação, validade e próximo reenvio |
| POST | `/autenticacao/email/confirmar` | Confirmar com `{"codigo":"012345"}` |

As três rotas exigem um ID token Firebase válido, inclusive quando o cadastro na API ainda não foi concluído. Solicitação e consulta retornam `verificado`, `expiraEm` e `reenviarEm`; não retornam código nem hash. O código tem seis dígitos, validade de dez minutos e até cinco tentativas. O reenvio exige intervalo mínimo de 60 segundos, limitado a cinco envios por hora e dez por dia UTC, por conta Firebase. Um novo código é diferente do anterior e o substitui. Código incorreto/expirado retorna 422; limite retorna 429 com `Retry-After`; conta indisponível retorna 403; falha no SMTP/Firebase retorna 503 sem divulgar configuração privada.

A tabela `codigo_verificacao_email` guarda uma linha por UID com HMAC-SHA256 do código, nonce aleatório, prazos e contadores. Não armazena o código em texto puro. Tentativas incorretas são confirmadas no banco mesmo quando a API retorna erro; reiniciar a aplicação não zera limites. Bloqueio transacional impede dois reenvios simultâneos da mesma conta. Em falha de envio a operação não informa sucesso; depois de erro de rede com resultado incerto, consulte o estado antes de reenviar. Contas já verificadas podem retomar a confirmação sem reutilizar um código ou repetir a atualização no Firebase.

### Configurar Gmail SMTP

Use uma conta dedicada ao projeto. Ative a verificação em duas etapas do Google e gere uma **senha de aplicativo** para o MobiFix, se a opção estiver disponível na conta. Use essa senha de aplicativo; não a senha normal do Gmail. As instruções do Google estão em https://support.google.com/accounts/answer/185833?hl=pt-BR.

Defina estas variáveis no processo da API ou, na EC2, em `/etc/mobifix/api.env`:

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=seu-email@gmail.com
SMTP_PASSWORD=SENHA_DE_APLICATIVO_SEM_ESPACOS
SMTP_FROM=seu-email@gmail.com
VERIFICATION_CODE_SECRET=SEGREDO_ALEATORIO_DE_PELO_MENOS_32_CARACTERES
```

O remetente deve ser a própria conta Gmail autenticada. Gere o segredo uma vez, por exemplo com `openssl rand -hex 32` na EC2, e copie-o para a variável. Preserve esse segredo entre reinícios; trocá-lo invalida códigos pendentes. O SMTP usa autenticação e STARTTLS obrigatório na porta 587, com timeout de cinco segundos nas operações de rede. A instância precisa ter saída para esse serviço. Não é necessário abrir uma porta de entrada para e-mail.

Não versione valores preenchidos, não os coloque na Vercel/GitHub Actions e não imprima códigos, senhas ou segredo nos logs. O arquivo da EC2 deve continuar privado. Não há fallback que imprima código ou marque um endereço como verificado sem validação. Sem configuração de envio, os endpoints de código não funcionarão; as demais configurações Firebase continuam necessárias.

### Prazo da sessão

Não existe mais limite de cinco horas. O backend continua validando o ID token pelo Firebase Admin, incluindo expiração do token, revogação e conta desabilitada. O SDK renova o token sem encerrar um login válido. O encerramento local do web não revoga sessões de outros dispositivos.

No web, marcar Manter conectado utiliza persistência local do Firebase; desmarcar utiliza persistência da sessão do navegador. No mobile, o login continua persistido pelo Firebase até logout ou invalidação da credencial. Ambos renovam o token e tentam novamente uma única vez após 401 antes de pedir novo login.

### Publicação e testes

1. Configure o Gmail e as variáveis privadas na EC2 antes de publicar o web. Atualize também o script `check-config.sh` instalado, conforme o guia AWS.
2. Publique a API; o Hibernate cria a tabela de controle automaticamente, sem migrations ou envio de e-mail na inicialização.
3. Publique o web. Cadastre uma conta de teste, receba o código e confirme na própria tela.
4. Confira o `emailVerified` no Firebase, o acesso ao painel e o login posterior. Conta já verificada não precisa de nova verificação por código a cada login.
5. Confira código errado, vencido, reenvio e uso de código anterior. Simule falhas do envio apenas em ambiente de teste. A recuperação gera o link no Firebase e envia pelo SMTP do MobiFix.
6. Confira o login persistido ao reabrir o navegador. Confira também a persistência desmarcada, logout e token revogado.

Os testes de integração usam SMTP/Firebase substitutos, sem enviar mensagens reais ou exigir credenciais. Cobrem consumo e proteção do código, limites persistidos, outro usuário, troca de endereço, envio concorrente e falhas de serviços. O teste de entrega na caixa de entrada depende da configuração Gmail e deve ser feito com conta real após essa configuração.


## Recuperação de senha e e-mails

Configure `WEB_APP_URL` no servidor, por exemplo `https://mobi-fix.vercel.app` (somente a origem, sem barra de caminho). Em desenvolvimento, use a origem local do web. Mantenha as variáveis SMTP e Firebase já existentes. O frontend solicita `POST /api/v1/autenticacao/senha/recuperar` com `{ "email": "conta@example.com" }`, sem autenticação.

O Firebase gera o código de redefinição; a API envia um link para `/auth/acao` pelo Gmail SMTP. A nova senha é enviada diretamente ao Firebase pelo web, sem armazenamento no PostgreSQL. Endereço inexistente recebe a mesma resposta 204. Limites: cinco solicitações por hora por e-mail, intervalo de 60 segundos e até 60 solicitações por hora por origem de rede, inclusive tentativas para contas inexistentes. Proxies podem agrupar a origem; não confiamos em um cabeçalho arbitrário enviado pelo cliente.

O JPA cria a tabela `limite_recuperacao_senha`, contendo apenas hashes das chaves e contadores, com bloqueio para concorrência. Os limites persistem entre reinicializações. O envio SMTP fica fora da transação do limite; uma falha não permite bombardear o serviço com reenvios imediatos. O histórico de limites é operacional e pode ser limpo após a janela de uso, sem afetar usuários ou senhas.

Os e-mails de código e recuperação têm HTML com laranja MobiFix, logo incorporada e nome centralizados, além da versão em texto simples. Valide entrega, spam e uso do link em uma conta de teste após configurar o ambiente; os testes automatizados não enviam e-mails reais.

## Agendamentos após o horário

PENDENTE continua pendente até uma ação explícita. O prestador pode aprovar ou recusar mesmo após o início; o cliente pode cancelar enquanto pendente. Em CONFIRMADO, o prestador pode cancelar ou concluir em qualquer horário; o cliente só pode cancelar antes do início. Estados finais não reabrem. Não há cancelamento automático por atraso. Reservas e auditoria continuam protegidas pelas mesmas transações.


## Notificações Android

A API mantém histórico por usuário e uma fila PostgreSQL para Expo Push. Novas solicitações avisam o prestador; mudanças de status e reagendamentos avisam cliente e prestador; avaliações novas avisam o prestador. O aviso é registrado na mesma transação da operação, inclusive quando feita pelo web. A entrega externa ocorre depois, por um worker. Não utiliza Firestore.

`PUSH_ENABLED` é `false` por padrão. Para habilitar em produção, configure `PUSH_ENABLED=true` e `EXPO_PUSH_ACCESS_TOKEN` no servidor, após configurar FCM v1 e Enhanced push security no Expo. `PUSH_INTERVAL_MS` ajusta o intervalo padrão de 30000 ms. Não coloque a credencial Expo no aplicativo.

O histórico está em `GET /api/v1/notificacoes/me`, com página e tamanho (máximo 50), consulta individual e marcação de leitura. O registro de dispositivo exige autenticação e segredo de instalação. A API define a validade do vínculo em 30 dias desde a última atualização, independentemente da idade do login; o cliente não define esse prazo. A revogação pública exige o segredo e a versão atual do vínculo, permitindo logout mesmo após expirar o token. Um vínculo antigo não revoga o vínculo de outra conta.

As três tabelas novas são criadas pelo JPA com a atualização de esquema já adotada. O envio tem novas tentativas, consulta de recibos e desativação de tokens inválidos. Aceitação pelo provedor não comprova entrega ou leitura; interrupções após envio podem causar duplicação do aviso externo. O histórico e os detalhes permanecem protegidos por conta.

O [guia Android](../mobile/docs/notificacoes-android.md) explica variáveis, credenciais, geração do APK e validação no dispositivo. A API deve estar ligada para despachar avisos; pendências são retomadas ao reiniciar, respeitando validade do vínculo e do evento.
