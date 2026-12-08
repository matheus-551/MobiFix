/**
 * Cadastra prestadores de TESTE no MobiFix (contas Firebase + usuário + perfil profissional).
 *
 * Uso (Node 22+, API no ar):
 *   FIREBASE_WEB_API_KEY=... node scripts/cadastrar-prestadores-teste.mjs [quantidade]
 *
 * Variáveis opcionais:
 *   API_URL               (padrão http://localhost:8080)
 *   SENHA_PRESTADORES     (padrão Teste@12345)
 *   DOMINIO_EMAIL         (padrão teste.mobifix.com) -> prestador01@teste.mobifix.com ...
 *   INTERVALO_MS          (padrão 3000) pausa entre um prestador e o próximo
 *
 * Cada prestador é criado no Firebase (conta) E no banco (via API: usuário + perfil profissional), um de cada vez.
 * Se o Firebase for criado e a API falhar, rode o script de novo: a conta é reaproveitada e o cadastro no banco é concluído.
 *
 * Pode rodar mais de uma vez: contas e perfis que já existem são ignorados.
 * A chave web do Firebase (FIREBASE_WEB_API_KEY) é a "apiKey" pública do projeto, a mesma usada pelo web e pelo mobile.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:8080").replace(/\/$/, "");
const CHAVE = process.env.FIREBASE_WEB_API_KEY;
const SENHA = process.env.SENHA_PRESTADORES ?? "Teste@12345";
const DOMINIO = process.env.DOMINIO_EMAIL ?? "teste.mobifix.com";
const AUTH_URL = process.env.FIREBASE_AUTH_URL ?? "https://identitytoolkit.googleapis.com/v1";
const QUANTIDADE = Number(process.argv[2] ?? 30);
const INTERVALO_MS = Number(process.env.INTERVALO_MS ?? 3000);
const ESPERA_LIMITE_FIREBASE_MS = Number(process.env.ESPERA_LIMITE_FIREBASE_MS ?? 60000);
const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

if (!CHAVE) {
  console.error("Defina FIREBASE_WEB_API_KEY (apiKey do Firebase do projeto).");
  process.exit(1);
}

const normalizar = (texto) =>
  texto.normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase().trim();

// cidade, UF, DDD, CEP base
const LOCAIS = [
  ["Recife", "PE", "81", "50030"], ["Olinda", "PE", "81", "53020"], ["Jaboatão dos Guararapes", "PE", "81", "54100"],
  ["Caruaru", "PE", "81", "55010"], ["Petrolina", "PE", "87", "56300"], ["São Paulo", "SP", "11", "01310"],
  ["Campinas", "SP", "19", "13010"], ["Rio de Janeiro", "RJ", "21", "20040"], ["Salvador", "BA", "71", "40020"],
  ["Fortaleza", "CE", "85", "60110"], ["Belo Horizonte", "MG", "31", "30110"], ["Curitiba", "PR", "41", "80010"],
];

// Cada prestador recebe 1 a 3 especialidades; o rodízio garante várias oficinas por especialidade.
const ESPECIALIDADES = ["Freios", "Suspensão", "Elétrica", "Troca de óleo", "Motor", "Transmissão", "Pneus", "Ar-condicionado"];
const TIPOS = [["Carro"], ["Carro", "Moto"], ["Carro", "Van"], ["Moto"], ["Caminhão", "Ônibus"], ["Carro", "Caminhão"]];
const NOMES = ["Auto Center", "Mecânica", "Oficina", "Center Car", "Auto Peças e Serviços", "Garage"];
const SOBRENOMES = ["Silva", "Souza", "Oliveira", "Santos", "Lima", "Pereira", "Costa", "Almeida"];

function montarPrestador(i) {
  const [cidade, uf, ddd, cepBase] = LOCAIS[i % LOCAIS.length];
  const quantidade = 1 + (i % 3);
  const especialidades = Array.from({ length: quantidade }, (_, k) => ESPECIALIDADES[(i + k * 3) % ESPECIALIDADES.length]);
  const numero = String(i + 1).padStart(2, "0");
  return {
    email: `prestador${numero}@${DOMINIO}`,
    nome: "Responsável",
    sobrenome: `${SOBRENOMES[i % SOBRENOMES.length]} ${numero}`,
    telefone: `${ddd}9${String(88880000 + i).padStart(8, "0")}`,
    uf,
    especialidades: [...new Set(especialidades)],
    tipos: TIPOS[i % TIPOS.length],
    nomeFantasia: `${NOMES[i % NOMES.length]} ${cidade} ${numero}`,
    descricao: `Oficina de teste em ${cidade}/${uf}: ${[...new Set(especialidades)].join(", ")}.`,
    endereco: {
      logradouro: `Rua das Oficinas`, numero: String(100 + i), bairro: "Centro", cidade, uf,
      cep: `${cepBase}${String(100 + i).slice(-3)}`,
    },
  };
}

async function json(resposta) {
  const texto = await resposta.text();
  try { return texto ? JSON.parse(texto) : {}; } catch { return { raw: texto }; }
}

async function tokenFirebase(email, tentativa = 1) {
  const corpo = JSON.stringify({ email, password: SENHA, returnSecureToken: true });
  const cabecalho = { "Content-Type": "application/json" };
  let r = await fetch(`${AUTH_URL}/accounts:signUp?key=${CHAVE}`, { method: "POST", headers: cabecalho, body: corpo });
  let dados = await json(r);
  if (!r.ok && dados?.error?.message === "EMAIL_EXISTS") {
    r = await fetch(`${AUTH_URL}/accounts:signInWithPassword?key=${CHAVE}`, { method: "POST", headers: cabecalho, body: corpo });
    dados = await json(r);
  }
  if (!r.ok) {
    const motivo = dados?.error?.message ?? String(r.status);
    if (motivo.startsWith("TOO_MANY_ATTEMPTS") && tentativa === 1) {
      console.warn(`Firebase pediu para aguardar; esperando ${ESPERA_LIMITE_FIREBASE_MS / 1000}s e tentando de novo...`);
      await pausa(ESPERA_LIMITE_FIREBASE_MS);
      return tokenFirebase(email, 2);
    }
    throw new Error(`Firebase: ${motivo}`);
  }
  return dados.idToken;
}

async function api(caminho, token, corpo) {
  const r = await fetch(`${API_URL}/api/v1${caminho}`, {
    method: corpo ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  return { ok: r.ok, status: r.status, dados: await json(r) };
}

async function catalogo(caminho) {
  const r = await api(caminho);
  if (!r.ok) throw new Error(`Catálogo ${caminho}: HTTP ${r.status}. A API está no ar em ${API_URL}?`);
  const lista = Array.isArray(r.dados) ? r.dados : r.dados.content ?? Object.values(r.dados._embedded ?? {}).flat();
  return new Map(lista.map((item) => [normalizar(item.nome), item.id]));
}

const ids = (mapa, nomes, rotulo) =>
  nomes.map((nome) => {
    const id = mapa.get(normalizar(nome));
    if (id === undefined) throw new Error(`${rotulo} "${nome}" não existe no banco.`);
    return id;
  });

const [mapaEspecialidades, mapaTipos] = await Promise.all([catalogo("/especialidades"), catalogo("/tipos-veiculo")]);
let criados = 0, ignorados = 0, falhas = 0;

for (let i = 0; i < QUANTIDADE; i++) {
  const p = montarPrestador(i);
  try {
    const token = await tokenFirebase(p.email);
    const usuario = await api("/usuarios", token, {
      nome: p.nome, sobrenome: p.sobrenome, email: p.email, telefone: p.telefone, uf: p.uf, tipo: "PRESTADOR",
    });
    if (!usuario.ok && usuario.status !== 409) throw new Error(`usuário HTTP ${usuario.status} ${JSON.stringify(usuario.dados)}`);

    const perfil = await api("/prestadores/me/perfil", token, {
      nomeFantasia: p.nomeFantasia, descricao: p.descricao, endereco: p.endereco,
      tiposVeiculoIds: ids(mapaTipos, p.tipos, "Tipo de veículo"),
      especialidadeIds: ids(mapaEspecialidades, p.especialidades, "Especialidade"),
    });
    if (perfil.ok) { criados++; console.log(`OK     ${p.email}  ${p.nomeFantasia}  [${p.especialidades.join(", ")}]`); }
    else if (perfil.status === 409) { ignorados++; console.log(`JÁ EXISTE ${p.email}`); }
    else throw new Error(`perfil HTTP ${perfil.status} ${JSON.stringify(perfil.dados)}`);
  } catch (erro) {
    falhas++;
    console.error(`FALHOU ${p.email}: ${erro.message}`);
  }
  if (i < QUANTIDADE - 1) await pausa(INTERVALO_MS);
}

console.log(`\nIntervalo usado entre prestadores: ${INTERVALO_MS / 1000}s`);
console.log(`Resumo: ${criados} criados, ${ignorados} já existiam, ${falhas} falhas. Senha das contas: ${SENHA}`);
process.exit(falhas > 0 ? 1 : 0);
