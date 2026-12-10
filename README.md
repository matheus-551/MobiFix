# MobiFix

Plataforma que conecta clientes a prestadores de serviços automotivos (oficinas de carros, motos, vans, caminhões e ônibus).
O cliente descreve o problema para um **assistente** (chat flutuante), que identifica o veículo e a especialidade necessária e
recomenda os prestadores cadastrados **compatíveis e mais bem avaliados**. Também é possível buscar oficinas, agendar,
acompanhar atendimentos e avaliar.

O repositório tem três aplicações que compartilham **o mesmo projeto Firebase**:

| Pasta | O que é | Tecnologias |
| --- | --- | --- |
| [`api/`](api) | Backend REST | Java 25, Spring Boot 4, PostgreSQL, Firebase Admin |
| [`web/`](web) | Site (cliente e prestador) | Next.js, React, TypeScript, Tailwind |
| [`mobile/`](mobile) | Aplicativo (cliente e prestador) | React Native, Expo, TypeScript |

---

## Sumário

1. [Requisitos](#1-requisitos)
2. [Firebase](#2-firebase)
3. [Backend (API)](#3-backend-api)
4. [Frontend web](#4-frontend-web)
5. [Aplicativo mobile](#5-aplicativo-mobile)
6. [Prestadores e avaliações de teste](#6-prestadores-e-avaliações-de-teste)
7. [Assistente de IA](#7-assistente-de-ia)
8. [Testes, verificações e build de produção](#8-testes-verificações-e-build-de-produção)
9. [Estrutura do projeto](#9-estrutura-do-projeto)
10. [Solução de problemas](#10-solução-de-problemas)

---

## 1. Requisitos

| Ferramenta | Versão | Usada em |
| --- | --- | --- |
| JDK | **25** (`JAVA_HOME` configurado) | API |
| Docker + Docker Compose | recente | PostgreSQL local |
| PostgreSQL | 17 (o `docker-compose.yaml` já sobe) | API |
| Node.js | **22.x** para o `web`; **24.12+ (< 25)** para o `mobile` (campo `engines` dos `package.json`) | web, mobile, scripts |
| npm | o que acompanha o Node | web, mobile |
| Projeto Firebase | com **Authentication (e-mail/senha)** habilitado | tudo |
| Expo Go ou emulador Android | opcional | mobile |
| Python 3.10+ | só para **retreinar** a IA (`ml/`) | opcional |

> Se você usa dois Node diferentes (22 e 24), uma ferramenta como `nvm`, `fnm` ou `volta` ajuda a alternar entre `web` e `mobile`.

---

## 2. Firebase

O mesmo projeto Firebase precisa estar na API, no web e no mobile.

1. No [console do Firebase](https://console.firebase.google.com), abra (ou crie) o projeto e ative **Authentication → Método de login → E-mail/senha**.
2. **Configuração do app web** (Configurações do projeto → Geral → Seus apps → app Web): copie `apiKey`, `authDomain`, `projectId` e `appId`.
   Eles vão para o `web/.env` (item 4). O app mobile já usa a configuração pública de `mobile/src/config/firebase.ts`; se trocar de projeto, atualize esse arquivo.
3. **Chave da API (conta de serviço)**: Configurações do projeto → **Contas de serviço** → *Gerar nova chave privada*. Salve o JSON **fora do repositório**
   (por exemplo `C:/credenciais/mobifix-service-account.json`). O caminho dele vai em `GOOGLE_APPLICATION_CREDENTIALS` (item 3).
   **Nunca** coloque esse arquivo no Git, no `web` ou no `mobile`.
4. Para o script de teste (item 6) você usará a `apiKey` pública do app Web em `FIREBASE_WEB_API_KEY`.

---

## 3. Backend (API)

Detalhes adicionais: [`api/README.md`](api/README.md).

### 3.1 Banco de dados

```bash
cd api
docker compose up -d
docker compose ps        # postgres deve ficar "healthy"
```

Configuração padrão do banco (já é o que a API espera, sem precisar de variáveis):

| Campo | Valor |
| --- | --- |
| Host / porta | `localhost` / `5433` (mapeada para a 5432 do container) |
| Banco / usuário / senha | `mobifix` / `mobifix` / `mobfix_dev` (apenas desenvolvimento) |
| URL JDBC | `jdbc:postgresql://localhost:5433/mobifix` |

Para usar outro PostgreSQL, defina `DB_URL`, `DB_USERNAME` e `DB_PASSWORD`. O Hibernate cria/atualiza as tabelas na inicialização
(`ddl-auto: update`) e os inicializadores cadastram os catálogos de **tipos de veículo** e **especialidades**.

### 3.2 Variáveis de ambiente

```bash
cd api
cp .env.example .env     # no Windows (PowerShell): Copy-Item .env.example .env
```

Edite o `.env` (ele não vai para o Git). Variáveis de `api/.env.example`:

| Variável | Para que serve |
| --- | --- |
| `FIREBASE_PROJECT_ID` | ID do projeto Firebase (o mesmo do web e do mobile) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Caminho do JSON da conta de serviço. Use barra normal `/`, mesmo no Windows |
| `CORS_ALLOWED_ORIGINS` | Origens permitidas, separadas por vírgula (padrão: `http://localhost:3000,http://localhost:8081`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` | E-mail do código de verificação (Gmail com senha de aplicativo, sem espaços) |
| `VERIFICATION_CODE_SECRET` | Segredo aleatório de **no mínimo 32 caracteres**; gere uma vez e mantenha |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Opcionais: só para trocar o banco padrão |
| `ASSISTENTE_LIMITE_POR_MINUTO` | Opcional: limite de mensagens do assistente por usuário (padrão 10) |

### 3.3 Instalar dependências e executar

O Maven Wrapper baixa tudo na primeira execução (precisa de internet).

```bash
cd api
./mvnw spring-boot:run          # Windows: .\mvnw.cmd spring-boot:run
```

Alternativa: rodar a classe `br.com.edu.ifpe.mobifix.api.ApiApplication` na IDE com JDK 25.

### 3.4 Conferir se a API está funcionando

- Abra `http://localhost:8080/swagger-ui.html` (documentação interativa; rota pública).
- Teste o catálogo (público): `curl http://localhost:8080/api/v1/especialidades` deve listar Freios, Suspensão, Elétrica, Troca de óleo, Motor, Transmissão, Pneus e Ar-condicionado.
- `curl http://localhost:8080/api/v1/tipos-veiculo` deve listar Carro, Moto, Caminhão, Van e Ônibus.
- As demais rotas exigem token Firebase; sem token a API responde `401`.

---

## 4. Frontend web

```bash
cd web
npm install
cp .env.example .env     # no Windows (PowerShell): Copy-Item .env.example .env
```

Preencha o `web/.env`:

| Variável | Valor |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | Configuração do app Web do Firebase (item 2) |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Opcionais nesta versão |
| `API_URL` | Origem da API, usada só no servidor Next.js. Local: `http://localhost:8080` |
| `NEXT_PUBLIC_EMAIL_VERIFICATION_ENABLED` | `true` exige verificação de e-mail por código |
| `NEXT_PUBLIC_ROUTE_PROTECTION_ENABLED` | `true` protege as áreas logadas (só desative em desenvolvimento local) |

Executar:

```bash
npm run dev
```

Acesse **http://localhost:3000**. Com a API no ar, crie uma conta de cliente em *Criar conta*; o **assistente** aparece como um botão
flutuante no canto inferior direito da área do cliente.

---

## 5. Aplicativo mobile

```bash
cd mobile
npm install
cp .env.example .env     # no Windows (PowerShell): Copy-Item .env.example .env
```

No `mobile/.env`, configure a API:

| Variável | Valor |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | URL completa até `/api/v1`. Em emulador Android: `http://10.0.2.2:8080/api/v1`. Em aparelho físico: o IP do computador na rede local, por exemplo `http://192.168.1.100:8080/api/v1` |

Use somente endereços públicos nessas variáveis; nunca credenciais do Firebase Admin.

Iniciar o Expo:

```bash
npm start            # abre o Expo; escaneie o QR code com o Expo Go
npm run android      # abre no emulador/aparelho Android
npm run web          # abre no navegador (react-native-web)
```

Para o aparelho físico acessar a API, o computador e o aparelho devem estar na mesma rede e a porta 8080 liberada no firewall.
Inclua a origem do navegador (por exemplo `http://localhost:8081`) em `CORS_ALLOWED_ORIGINS` da API para usar `npm run web`.

---

## 6. Prestadores e avaliações de teste

O script [`scripts/cadastrar-prestadores-teste.mjs`](scripts/cadastrar-prestadores-teste.mjs) cria prestadores de teste no Firebase **e** no banco
(usuário + perfil profissional) e, se pedido, **avaliações de demonstração**. Ele pode rodar várias vezes: o que já existe é ignorado.

**Passo a passo**

1. Configure a chave: use a `apiKey` do app Web do Firebase (a mesma do item 2).
2. Suba o PostgreSQL e a API (item 3), para que as tabelas e os catálogos existam.
3. Na **raiz** do repositório (Node 22+):

```bash
# Linux / macOS / Git Bash
FIREBASE_WEB_API_KEY='<apiKey do Firebase>' node scripts/cadastrar-prestadores-teste.mjs

# Windows (PowerShell)
$env:FIREBASE_WEB_API_KEY = '<apiKey do Firebase>'
node scripts/cadastrar-prestadores-teste.mjs
```

**Quantidade de prestadores**: o primeiro argumento numérico (padrão **60**).

```bash
node scripts/cadastrar-prestadores-teste.mjs 100     # 100 prestadores
```

Os primeiros prestadores são **oficinas fixas** (`oficina01@teste.mobifix.com`, ...) com combinações garantidas de veículo e especialidade
(por exemplo, várias oficinas de **Moto + Pneus** e de **Carro + Elétrica/Motor** no Recife, além de oficinas de Van, Caminhão e Ônibus). O
restante é gerado em rodízio (`prestador01@teste.mobifix.com`, ...) em 18 cidades, com 1 a 4 especialidades e diferentes tipos de veículo.
Senha padrão das contas: `Teste@12345`.

**Avaliações de demonstração**: por padrão o script **já cadastra os prestadores com avaliações e comentários**
(para testar a ordenação do assistente). Opções:

```bash
node scripts/cadastrar-prestadores-teste.mjs 60                       # prestadores + avaliações com comentários (padrão)
node scripts/cadastrar-prestadores-teste.mjs 60 --sem-avaliacoes      # só os prestadores
node scripts/cadastrar-prestadores-teste.mjs --somente-avaliacoes 60  # só cria as avaliações que faltam
```

As avaliações usam o **sistema de avaliações real**: para cada uma, um cliente de demonstração agenda um horário livre do prestador, o prestador
confirma e conclui o atendimento, e o cliente avalia. Cada prestador recebe um perfil de notas diferente (uma única nota 5,
muitas notas altas, notas médias e notas baixas; todos com comentário), o que permite conferir que **uma única avaliação 5 estrelas não ultrapassa um prestador com muitas
avaliações altas**.

Como identificar o que é dado de teste (e não mistura com avaliações reais):

- clientes avaliadores: `avaliador-demo-NN@teste.mobifix.com`, sobrenome `Demo Teste NN`;
- agendamentos com a descrição `[DADOS DE TESTE] ...`;
- prestadores de teste sempre no domínio de e-mail `teste.mobifix.com` (configurável).

Cada avaliação de demonstração consome uma vaga da agenda do prestador de teste. Cada cliente avalia cada prestador no máximo uma vez.

**Variáveis opcionais do script**: `API_URL` (padrão `http://localhost:8080`), `SENHA_PRESTADORES`, `DOMINIO_EMAIL`, `INTERVALO_MS` (pausa entre prestadores, padrão 3000),
`CLIENTES_DEMO` (padrão 12), `AVALIACOES_DEMO=0` (equivale a `--sem-avaliacoes`).

Há também uma alternativa só em SQL, sem Firebase: `scripts/seed-prestadores-teste.sql` (veja o [`api/README.md`](api/README.md)).

---

## 7. Assistente de IA

O assistente considera **três informações**: tipo de veículo, problema relatado e especialidade necessária.

- Entende frases naturais, gírias e erros de digitação ("minha mtoo furou o pnue" → Moto + Pneus).
- Só recomenda prestadores **reais do banco** que atendam o **veículo** e tenham a **especialidade**. Se não houver, avisa claramente em vez de sugerir oficinas incompatíveis.
- Ordena por **nota média ponderada pela quantidade de avaliações** (média bayesiana), mostrando nota, quantidade, especialidades, veículos atendidos e comentários reais dos clientes.
- Se o veículo não for citado, pergunta o tipo. Se a especialidade não for clara, pede confirmação.
- O modelo continua sendo o **TF-IDF + regressão logística** em Java puro (sem API externa). Detalhes e como retreinar: [`ml/README.md`](ml/README.md).

---

## 8. Testes, verificações e build de produção

**API** (na pasta `api`):

```bash
./mvnw test                  # testes do backend
./mvnw -DskipTests package   # gera o .jar de produção em target/
```

**Web** (na pasta `web`):

```bash
npm run typecheck            # TypeScript
npm run lint                 # ESLint
npm run test:auth            # testes unitários de autenticação
npm run test:api             # testes do proxy da API
npm run build                # build de produção do Next.js
npm start                    # serve o build de produção
```

**Mobile** (na pasta `mobile`):

```bash
npm run typecheck
npm run lint
npm test                     # testes unitários + testes de navegação (jest)
npm run format:check
```

---

## 9. Estrutura do projeto

| Pasta | Finalidade |
| --- | --- |
| `api/` | Backend Spring Boot (arquitetura em camadas por módulo: usuário, prestador, agenda, agendamento, avaliação, catálogo, assistente...). Inclui `docker-compose.yaml` do PostgreSQL |
| `web/` | Site Next.js. `src/features/` separa autenticação, cliente, prestador e home; `src/shared/` tem componentes e utilitários comuns |
| `mobile/` | App Expo/React Native. `app/` (rotas, expo-router), `src/` (telas, componentes, serviços) |
| `scripts/` | Utilitários: cadastro de prestadores/avaliações de teste (`.mjs`) e seed em SQL |
| `docs/` | Documentação complementar do projeto |
| `ml/` | Treino do classificador de especialidades do assistente (Python): `dataset.csv`, `treinar.py`, `modelo.txt` |
| `.github/workflows/` | Pipelines de deploy da API e do web |

---

## 10. Solução de problemas

- **A API não sobe por causa do banco**: confirme `docker compose ps` e a porta `5433`.
- **`401` em todas as rotas**: confira se `FIREBASE_PROJECT_ID` da API é o mesmo projeto do web/mobile e se o JSON da conta de serviço existe no caminho informado.
- **Erro de CORS no navegador**: acrescente a origem em `CORS_ALLOWED_ORIGINS` e reinicie a API.
- **Login correto, mas "perfil não encontrado"**: o cadastro na API não foi concluído; o site leva automaticamente ao cadastro com o mesmo e-mail (use a mesma senha) e o app mobile abre a tela de concluir cadastro.
- **Script de teste com `TOO_MANY_ATTEMPTS`**: o Firebase limitou as tentativas; o script espera e tenta de novo. Aumente `INTERVALO_MS` se persistir.
