# Assistente de triagem automotiva (IA)

O cliente descreve o problema do veículo, a IA indica a **especialidade** e o sistema mostra **prestadores reais do banco**.
A IA nunca inventa prestadores, preços, avaliações ou disponibilidade: tudo vem de `BuscarPrestadores` e dos endpoints existentes.

- **Modelo:** TF-IDF de n-gramas de caracteres + regressão logística, treinado offline em Python (scikit-learn).
- **Execução:** Java puro, lendo `api/src/main/resources/assistente/modelo.txt` (~1 MB). Sem API paga, sem GPU, sem LLM.
- **Custo medido:** cerca de 1 MB de heap e ~0,2 ms por classificação (a API na EC2 usa heap máximo de 640 MB).
- **Endpoint:** `POST /api/v1/assistente/triagem` (exige token Firebase; protegido por `anyRequest().authenticated()`).

```
ml/                      treino (Python)         dataset.csv, treinar.py, requirements.txt, modelo.txt (gerado)
api/.../assistente/      execução (Java)         classificador, regras de segurança, limite por usuário, controller
api/src/main/resources/assistente/               modelo.txt (cópia do ml/) e perguntas.txt
```

## Como a triagem decide

A triagem considera **veículo + problema + especialidade** (`TriarProblema`, `CompreensaoProblema`, `RankingPrestadores`):

1. **Interpretação do texto** (`CompreensaoProblema`): identifica o tipo de veículo (carro, moto, caminhão, van, ônibus; com sinônimos, modelos
   comuns e erros de digitação), corrige palavras-chave digitadas errado e aplica regras para expressões muito características
   ("furou o pneu", "não liga", "freio mole"). `NormalizadorTexto.normalizar` não muda: ele precisa casar com `treinar.py`.
2. **Especialidade**: o classificador TF-IDF continua sendo o modelo. Uma regra só reforça a confiança (mínimo 0,85) quando indica uma única
   especialidade; "não liga" aceita Elétrica **ou** Motor; dois problemas na mesma frase viram `CONFIRMAR`.
3. **Filtro**: só entram prestadores que atendem o veículo **e** a especialidade (filtrado no banco e conferido de novo).
4. **Ordenação**: média bayesiana `(n·média + 5·3,5)/(n + 5)`: uma única nota 5 não passa à frente de muitas notas altas; sem avaliações = neutro (3,5).

| Situação | `acao` | O que a API devolve |
| --- | --- | --- |
| Especialidade clara e veículo conhecido, com prestadores | `RECOMENDAR` | até 5 prestadores reais, com nota média, quantidade e comentários reais |
| Especialidade clara e veículo conhecido, sem prestadores | `SEM_PRESTADORES` | mensagem explicando que não há prestadores compatíveis |
| Especialidade clara, veículo não informado | `INFORMAR_VEICULO` | tipos de veículo para escolher |
| Confiança `0,30` a `0,60` ou dois problemas | `CONFIRMAR` | até 3 candidatas com perguntas de `perguntas.txt` |
| Confiança `< 0,30` | `ESCOLHER` | todas as especialidades do banco |

O pedido aceita `especialidadeId` e `tipoVeiculoId` opcionais (escolhas feitas nos botões do chat).

Situações de risco ("perdi o freio", "cheiro de gasolina", "pegou fogo"...) geram o campo `alerta` por **regra explícita**
(`RegrasSeguranca`), nunca pelo modelo. Os limiares ficam em `TriarProblema` (`CONFIANCA_ALTA` e `CONFIANCA_MINIMA`) e
o `treinar.py` imprime uma tabela de calibração para ajustá-los com dados.

Limite de uso: 10 triagens por minuto por usuário (em memória). Para mudar: variável `ASSISTENTE_LIMITE_POR_MINUTO`.
Acima disso a API responde `429` com o cabeçalho `Retry-After`.

## Pré-requisitos

| Item | Versão | Para quê |
| --- | --- | --- |
| Java (JDK) | 25 | API |
| Node.js | 22 (web) e 24 LTS, a partir da 24.12 (mobile) | web e mobile, conforme os READMEs de cada pasta |
| Python | 3.10+ | treinar a IA |
| Docker | Compose v2 | PostgreSQL (porta 5433) |

## 1. Treinar a IA

Linux/macOS (bash) e Windows (Git Bash) — a partir da raiz do repositório:

```bash
cd ml
python -m venv .venv
source .venv/bin/activate          # Git Bash no Windows: source .venv/Scripts/activate
pip install -r requirements.txt
python treinar.py
cp modelo.txt ../api/src/main/resources/assistente/modelo.txt
```

PowerShell:

```powershell
cd ml
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python treinar.py
Copy-Item modelo.txt ..\api\src\main\resources\assistente\modelo.txt -Force
```

(No Linux, se `python` não existir, use `python3`. O ambiente virtual é opcional.)

O `treinar.py` mostra a acurácia por classe, a matriz de confusão e a calibração dos limiares (validação cruzada de 5 partes),
treina com todos os dados e grava `modelo.txt`. **Reinicie a API depois de copiar o arquivo**, pois o modelo é lido na subida.

Resultado atual (480 frases, 60 por especialidade, validação cruzada): acurácia **85%**; mais fracas: Motor (F1 0,72),
Suspensão (0,79) e Elétrica (0,81). Frases com confiança `>= 0,60` (63% do total) tiveram 97% de acerto; a resposta certa
está entre as 2 primeiras opções em 92% dos casos. O dataset atual é sintético: reavalie com mensagens reais de clientes.

## 2. Adicionar frases ou especialidades e retreinar

**Mais frases:** acrescente linhas em `ml/dataset.csv` (`texto,especialidade`; use aspas se a frase tiver vírgula). Escreva como
o cliente fala: gírias, erros de digitação, frases curtas e longas, moto/caminhão/van/ônibus. Mantenha as classes equilibradas
(40 a 60 frases cada) e rode o passo 1 de novo.

**Nova especialidade:**

1. Cadastre o nome em `EspecialidadeInitializer` (API). O nome do modelo precisa ser **idêntico** ao do banco (acentos inclusos).
2. Adicione 40 a 60 frases com esse nome em `ml/dataset.csv`.
3. Adicione a linha `Nome=pergunta 1|pergunta 2` em `api/src/main/resources/assistente/perguntas.txt`.
4. Treine e copie o `modelo.txt` (passo 1). Se uma classe do modelo não existir no banco, a API simplesmente a ignora.

**Se mudar a normalização do texto** (`normalizar()` no `treinar.py` ou `NormalizadorTexto` no Java), mude os dois e prove:

```bash
cd ml
python gerar_fixture_normalizacao.py
cd ../api
./mvnw test -Dtest=NormalizadorTextoTest        # Windows PowerShell: .\mvnw.cmd test -Dtest=NormalizadorTextoTest
```

Se a acurácia de alguma classe ficar baixa, tente antes: mais frases reais daquela classe, ajustar `NGRAM_MIN/NGRAM_MAX` ou
`C` em `novo_pipeline()` (valores maiores de `C` deixam o modelo mais confiante, o que exige recalibrar os limiares).

## 3. Subir o ambiente

**Banco (porta 5433):**

```bash
cd api
docker compose up -d
docker compose ps
```

**API** — configure pelo arquivo `api/.env` (não vai para o Git; o modelo é o `api/.env.example`):

```bash
cd api
cp .env.example .env              # PowerShell: Copy-Item .env.example .env
# edite o .env: FIREBASE_PROJECT_ID, GOOGLE_APPLICATION_CREDENTIALS, SMTP_*, VERIFICATION_CODE_SECRET, CORS_ALLOWED_ORIGINS
./mvnw spring-boot:run            # Windows: .\mvnw.cmd spring-boot:run (sempre de dentro da pasta api)
```

Regras do `.env`: `CHAVE=valor`, sem aspas e sem espaços ao redor do `=`; caminhos do Windows com **barra normal**
(`C:/credenciais/arquivo.json`), pois a barra invertida é caractere de escape. Variáveis definidas no terminal
(`$env:NOME`) têm prioridade sobre o `.env`. Se o `.env` não existir, a API sobe normalmente com os padrões (e reclama do
segredo/SMTP quando o envio de código for usado).

**Web:**

```bash
cd web
cp .env.example .env.local        # preencha NEXT_PUBLIC_FIREBASE_* e API_URL=http://localhost:8080
npm ci
npm run dev                       # http://localhost:3000  ->  menu "Assistente" na área do cliente
```

**Mobile** (em aparelho físico, use o IP do PC, não `localhost`):

```bash
cd mobile
cp .env.example .env              # EXPO_PUBLIC_API_URL=http://192.168.x.x:8080/api/v1
npm ci
npx expo start                    # aba "Buscar" -> botão "Não sabe o problema? Fale com o assistente"
```

(PowerShell: troque `cp` por `Copy-Item` e `export` por `$env:`.)

## 4. Testar o endpoint com curl

Obtenha um ID token Firebase de um usuário existente (chave web do projeto em *Configurações do projeto → Geral*):

```bash
TOKEN=$(curl -s "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=SUA_WEB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"cliente@exemplo.com","password":"SENHA","returnSecureToken":true}' \
  | python -c "import sys,json; print(json.load(sys.stdin)['idToken'])")

curl -s -X POST http://localhost:8080/api/v1/assistente/triagem \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"mensagem":"meu carro faz barulho quando passo em buracos","uf":"PE"}'
```

Exemplo de resposta (`RECOMENDAR`; `alerta` só aparece em situação de risco):

```json
{
  "acao": "RECOMENDAR",
  "alerta": null,
  "candidatas": [{ "especialidadeId": 2, "nome": "Suspensão", "confianca": 0.87, "perguntas": [] }],
  "prestadores": [{ "id": "…", "nome": "…", "cidade": "Recife", "uf": "PE", "tiposVeiculo": [], "especialidades": [] }]
}
```

Casos úteis: sem token → `401`; `"uf":"XX"` → `400`; mensagem vazia ou com mais de 500 caracteres → `400`;
mais de 10 chamadas em 1 minuto → `429` com `Retry-After`.

## 5. Rodar os testes

```bash
# API (os testes *PostgresTest precisam do Docker em execução)
cd api && ./mvnw test
cd api && ./mvnw test -Dtest='TriarProblemaTest,ClassificadorTfIdfTest,NormalizadorTextoTest,LimitadorTriagemTest,AssistenteControllerTest'

# Web
cd web && npm run lint && npm run typecheck && npm run test:auth && npm run test:api

# Mobile
cd mobile && npm run typecheck && npm run lint && npm test
```

No Windows (PowerShell) use `.\mvnw.cmd` e `npm.cmd`.

## 6. Prestadores de teste (para experimentar o assistente)

Dois jeitos de cadastrar 30 prestadores. Em ambos, a API precisa já ter subido uma vez (cria as tabelas e o catálogo).

**Firebase + banco ao mesmo tempo** (as contas fazem login; 3 segundos entre cada prestador):

```bash
cd MobiFix                      # raiz do repositório
export FIREBASE_WEB_API_KEY=<apiKey do Firebase do projeto>   # PowerShell: $env:FIREBASE_WEB_API_KEY = '...'
node scripts/cadastrar-prestadores-teste.mjs 30
```

Cria a conta no Firebase e, em seguida, o usuário e o perfil profissional pela API (`POST /usuarios` e `POST /prestadores/me/perfil`).
Se algum falhar no meio, rode de novo: contas e cadastros existentes são reaproveitados. Variáveis opcionais: `API_URL`,
`SENHA_PRESTADORES` (padrão `Teste@12345`), `DOMINIO_EMAIL` e `INTERVALO_MS` (padrão 3000).

**Só no banco** (sem conta Firebase; aparecem na busca, mas ninguém faz login com eles):

```bash
cd api
docker compose cp ../scripts/seed-prestadores-teste.sql postgres:/tmp/seed.sql
docker compose exec postgres psql -U mobifix -d mobifix -v ON_ERROR_STOP=1 -f /tmp/seed.sql
```

## Retreino

```bash
cd ml
pip install -r requirements.txt
python treinar.py                                  # gera ml/modelo.txt e imprime validação cruzada
cp modelo.txt ../api/src/main/resources/assistente/modelo.txt
```

O `dataset.csv` ganhou ~590 frases (moto, caminhão, van, ônibus, linguagem informal e erros de digitação). A validação cruzada de 5 partes passou de
~85% para ~95%, mas esse segundo número é otimista, pois as frases novas são variações parecidas entre si. Medindo só nas 480 frases originais
(com as novas apenas no treino), a acurácia foi de **84,8% para 90,6%**.
