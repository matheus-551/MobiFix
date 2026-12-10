/**
 * Cadastra prestadores de TESTE no MobiFix (contas Firebase + usuário + perfil profissional) e,
 * opcionalmente, avaliações de DEMONSTRAÇÃO para testar a ordenação por avaliações do assistente.
 *
 * Uso (Node 22+, API no ar):
 *   FIREBASE_WEB_API_KEY=... node scripts/cadastrar-prestadores-teste.mjs [quantidade] [--sem-avaliacoes | --somente-avaliacoes]
 *
 *   quantidade            total de prestadores (padrão 60). Os primeiros são "oficinas fixas" (abaixo), com
 *                         combinações garantidas de veículo/especialidade; o restante é gerado em rodízio.
 *   (padrão)              depois de cadastrar, cria avaliações de demonstração com comentários (veja abaixo)
 *   --sem-avaliacoes      cadastra só os prestadores, sem avaliações
 *   --somente-avaliacoes  não cadastra prestadores; só cria as avaliações de demonstração que faltam
 *
 * Variáveis opcionais:
 *   API_URL               (padrão http://localhost:8080)
 *   SENHA_PRESTADORES     (padrão Teste@12345)
 *   DOMINIO_EMAIL         (padrão teste.mobifix.com)
 *                         -> oficinas fixas: oficina01@teste.mobifix.com ...; geradas: prestador01@teste.mobifix.com ...
 *   INTERVALO_MS          (padrão 3000) pausa entre um prestador e o próximo
 *   AVALIACOES_DEMO=0     o mesmo que --sem-avaliacoes
 *   CLIENTES_DEMO         (padrão 12) quantidade de clientes de demonstração que avaliam
 *
 * Pode rodar mais de uma vez: contas, perfis e avaliações que já existem são ignorados.
 *
 * AVALIAÇÕES DE DEMONSTRAÇÃO usam o sistema de avaliações real da API. Uma avaliação só existe para um atendimento
 * concluído, então para cada avaliação o script faz o caminho verdadeiro: um cliente de demonstração agenda num horário
 * livre do prestador, o prestador confirma e conclui, e o cliente avalia. Como identificar o que é teste:
 *   - os clientes avaliadores têm e-mail  avaliador-demo-NN@<DOMINIO_EMAIL>  e sobrenome "Demo Teste NN";
 *   - o agendamento tem a descrição "[DADOS DE TESTE] ...";
 *   - os prestadores de teste usam o domínio de e-mail de teste (nunca o de prestadores reais).
 * Cada cliente avalia cada prestador no máximo uma vez, então rodar de novo não duplica nada.
 * Cada prestador recebe um perfil de notas diferente (sem avaliações, 1 avaliação nota 5, muitas notas altas,
 * notas baixas...) para você conferir que uma única avaliação 5 estrelas não passa à frente de muitas notas altas.
 * ATENÇÃO: cada avaliação de demonstração ocupa uma vaga na agenda do prestador de teste.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:8080").replace(/\/$/, "");
const CHAVE = process.env.FIREBASE_WEB_API_KEY;
const SENHA = process.env.SENHA_PRESTADORES ?? "Teste@12345";
const DOMINIO = process.env.DOMINIO_EMAIL ?? "teste.mobifix.com";
const AUTH_URL = process.env.FIREBASE_AUTH_URL ?? "https://identitytoolkit.googleapis.com/v1";
const ARGUMENTOS = process.argv.slice(2);
const SOMENTE_AVALIACOES = ARGUMENTOS.includes("--somente-avaliacoes");
// As avaliações de demonstração são o padrão: os prestadores já nascem com feedback e comentários.
const COM_AVALIACOES = SOMENTE_AVALIACOES || !(ARGUMENTOS.includes("--sem-avaliacoes") || process.env.AVALIACOES_DEMO === "0");
const QUANTIDADE = Number(ARGUMENTOS.find((argumento) => /^\d+$/.test(argumento)) ?? 60);
const INTERVALO_MS = Number(process.env.INTERVALO_MS ?? 3000);
const CLIENTES_DEMO = Number(process.env.CLIENTES_DEMO ?? 12);
const ESPERA_LIMITE_FIREBASE_MS = Number(process.env.ESPERA_LIMITE_FIREBASE_MS ?? 60000);
const MARCA_TESTE = "[DADOS DE TESTE]";
const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

if (!CHAVE) {
  console.error("Defina FIREBASE_WEB_API_KEY (apiKey do Firebase do projeto).");
  process.exit(1);
}

if (!Number.isInteger(QUANTIDADE) || QUANTIDADE < 1) {
  console.error("A quantidade de prestadores deve ser um número inteiro positivo.");
  process.exit(1);
}

const normalizar = (texto) => texto.normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase().trim();

// cidade, UF, DDD, CEP base
const LOCAIS = [
  ["Recife", "PE", "81", "50030"], ["Olinda", "PE", "81", "53020"], ["Jaboatão dos Guararapes", "PE", "81", "54100"],
  ["Caruaru", "PE", "81", "55010"], ["Petrolina", "PE", "87", "56300"], ["São Paulo", "SP", "11", "01310"],
  ["Campinas", "SP", "19", "13010"], ["Rio de Janeiro", "RJ", "21", "20040"], ["Salvador", "BA", "71", "40020"],
  ["Fortaleza", "CE", "85", "60110"], ["Belo Horizonte", "MG", "31", "30110"], ["Curitiba", "PR", "41", "80010"],
  ["Maceió", "AL", "82", "57010"], ["Natal", "RN", "84", "59010"], ["João Pessoa", "PB", "83", "58010"],
  ["Brasília", "DF", "61", "70040"], ["Porto Alegre", "RS", "51", "90010"], ["Goiânia", "GO", "62", "74010"],
];
const DDD_POR_CIDADE = new Map(LOCAIS.map(([cidade, uf, ddd, cep]) => [cidade, { uf, ddd, cep }]));

const ESPECIALIDADES = ["Freios", "Suspensão", "Elétrica", "Troca de óleo", "Motor", "Transmissão", "Pneus", "Ar-condicionado"];
const TIPOS = [
  ["Carro"], ["Carro", "Moto"], ["Carro", "Van"], ["Moto"], ["Caminhão", "Ônibus"], ["Carro", "Caminhão"],
  ["Van"], ["Ônibus"], ["Moto", "Carro", "Van"], ["Caminhão"], ["Carro", "Moto", "Caminhão", "Van", "Ônibus"],
];
const NOMES = ["Auto Center", "Mecânica", "Oficina", "Center Car", "Auto Peças e Serviços", "Garage"];
const SOBRENOMES = ["Silva", "Souza", "Oliveira", "Santos", "Lima", "Pereira", "Costa", "Almeida"];

/**
 * Oficinas fixas: garantem prestadores compatíveis com os exemplos do assistente (moto com pneu furado, carro que não liga,
 * caminhão, van, ônibus...) e VÁRIAS oficinas para a mesma combinação (Moto + Pneus em Recife) para testar a ordenação.
 * [nome fantasia, cidade, tipos de veículo, especialidades]
 */
const OFICINAS_FIXAS = [
  ["Borracharia Moto Express", "Recife", ["Moto"], ["Pneus"]],
  ["Pneus e Rodas Recife", "Recife", ["Carro", "Moto"], ["Pneus", "Suspensão"]],
  ["Pneu Fácil 24h", "Recife", ["Carro", "Moto"], ["Pneus"]],
  ["Moto Pneus Boa Viagem", "Recife", ["Moto"], ["Pneus", "Transmissão"]],
  ["Auto Elétrica Boa Viagem", "Recife", ["Carro", "Moto"], ["Elétrica"]],
  ["Elétrica e Bateria Centro", "Recife", ["Carro"], ["Elétrica"]],
  ["Mecânica Geral Torres", "Recife", ["Carro"], ["Motor", "Elétrica", "Freios", "Troca de óleo"]],
  ["Motor & Cia Diagnóstico", "Recife", ["Carro", "Van"], ["Motor", "Elétrica"]],
  ["Moto Center Olinda", "Olinda", ["Moto"], ["Motor", "Transmissão", "Elétrica", "Troca de óleo"]],
  ["Freios Express", "Recife", ["Carro", "Moto", "Van"], ["Freios", "Suspensão"]],
  ["Clima Car Ar-condicionado", "Recife", ["Carro", "Van"], ["Ar-condicionado"]],
  ["Van Service Recife", "Recife", ["Van", "Carro"], ["Motor", "Ar-condicionado", "Troca de óleo"]],
  ["Truck Pneus Pernambuco", "Jaboatão dos Guararapes", ["Caminhão", "Ônibus"], ["Pneus", "Freios"]],
  ["Caminhões Nordeste Diesel", "Caruaru", ["Caminhão"], ["Motor", "Transmissão", "Troca de óleo", "Freios"]],
  ["Bus Clima e Elétrica", "Recife", ["Ônibus"], ["Ar-condicionado", "Elétrica"]],
  ["Auto Center Petrolina", "Petrolina", ["Carro", "Moto"], ["Pneus", "Elétrica", "Freios"]],
  ["Moto Pneus São Paulo", "São Paulo", ["Moto"], ["Pneus", "Elétrica"]],
  ["Mecânica Paulista Carros", "São Paulo", ["Carro", "Van"], ["Motor", "Suspensão", "Transmissão"]],
  ["Frota Rio Caminhões e Ônibus", "Rio de Janeiro", ["Caminhão", "Ônibus"], ["Motor", "Freios", "Suspensão"]],
  ["Salvador Moto e Carro", "Salvador", ["Carro", "Moto"], ["Pneus", "Troca de óleo", "Elétrica"]],
];

function montarOficinaFixa(i) {
  const [nomeFantasia, cidade, tipos, especialidades] = OFICINAS_FIXAS[i];
  const { uf, ddd, cep } = DDD_POR_CIDADE.get(cidade);
  const numero = String(i + 1).padStart(2, "0");
  return {
    email: `oficina${numero}@${DOMINIO}`,
    nome: "Responsável",
    sobrenome: `Oficina ${numero}`,
    telefone: `${ddd}9${String(77770000 + i).padStart(8, "0")}`,
    uf,
    especialidades,
    tipos,
    nomeFantasia,
    descricao: `Oficina de teste em ${cidade}/${uf}: ${especialidades.join(", ")} (${tipos.join(", ")}).`,
    endereco: {
      logradouro: "Avenida das Oficinas", numero: String(200 + i), bairro: "Centro", cidade, uf,
      cep: `${cep}${String(200 + i).slice(-3)}`,
    },
  };
}

// Cada prestador gerado recebe de 1 a 4 especialidades; o rodízio garante várias oficinas por especialidade.
function montarPrestadorGerado(i) {
  const [cidade, uf, ddd, cepBase] = LOCAIS[i % LOCAIS.length];
  const quantidade = 1 + (i % 4);
  const especialidades = Array.from({ length: quantidade }, (_, k) => ESPECIALIDADES[(i + k * 3) % ESPECIALIDADES.length]);
  const numero = String(i + 1).padStart(2, "0");
  const unicas = [...new Set(especialidades)];
  const tipos = TIPOS[i % TIPOS.length];
  return {
    email: `prestador${numero}@${DOMINIO}`,
    nome: "Responsável",
    sobrenome: `${SOBRENOMES[i % SOBRENOMES.length]} ${numero}`,
    telefone: `${ddd}9${String(88880000 + i).padStart(8, "0")}`,
    uf,
    especialidades: unicas,
    tipos,
    nomeFantasia: `${NOMES[i % NOMES.length]} ${cidade} ${numero}`,
    descricao: `Oficina de teste em ${cidade}/${uf}: ${unicas.join(", ")} (${tipos.join(", ")}).`,
    endereco: {
      logradouro: "Rua das Oficinas", numero: String(100 + i), bairro: "Centro", cidade, uf,
      cep: `${cepBase}${String(100 + i).slice(-3)}`,
    },
  };
}

const montarPrestador = (i) =>
  i < OFICINAS_FIXAS.length ? montarOficinaFixa(i) : montarPrestadorGerado(i - OFICINAS_FIXAS.length);

async function json(resposta) {
  const texto = await resposta.text();
  try { return texto ? JSON.parse(texto) : {}; } catch { return { raw: texto }; }
}

const tokens = new Map();

async function tokenFirebase(email, tentativa = 1) {
  const guardado = tokens.get(email);
  if (guardado && Date.now() - guardado.em < 45 * 60 * 1000) return guardado.token;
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
  tokens.set(email, { token: dados.idToken, em: Date.now() });
  return dados.idToken;
}

async function api(caminho, token, corpo, metodo) {
  const r = await fetch(`${API_URL}/api/v1${caminho}`, {
    method: metodo ?? (corpo ? "POST" : "GET"),
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  return { ok: r.ok, status: r.status, dados: await json(r) };
}

const listaDe = (dados) =>
  Array.isArray(dados) ? dados : dados.content ?? Object.values(dados._embedded ?? {}).flat();

async function catalogo(caminho) {
  const r = await api(caminho);
  if (!r.ok) throw new Error(`Catálogo ${caminho}: HTTP ${r.status}. A API está no ar em ${API_URL}?`);
  return new Map(listaDe(r.dados).map((item) => [normalizar(item.nome), item.id]));
}

const ids = (mapa, nomes, rotulo) =>
  nomes.map((nome) => {
    const id = mapa.get(normalizar(nome));
    if (id === undefined) throw new Error(`${rotulo} "${nome}" não existe no banco.`);
    return id;
  });

const [mapaEspecialidades, mapaTipos] = await Promise.all([catalogo("/especialidades"), catalogo("/tipos-veiculo")]);

// ----------------------------------------------------------------------------- prestadores

const cadastrados = []; // { p, perfilId }
let criados = 0, ignorados = 0, falhas = 0;

for (let i = 0; i < QUANTIDADE; i++) {
  const p = montarPrestador(i);
  try {
    const token = await tokenFirebase(p.email);
    const usuario = await api("/usuarios", token, {
      nome: p.nome, sobrenome: p.sobrenome, email: p.email, telefone: p.telefone, uf: p.uf, tipo: "PRESTADOR",
    });
    if (!usuario.ok && usuario.status !== 409) throw new Error(`usuário HTTP ${usuario.status} ${JSON.stringify(usuario.dados)}`);

    let perfilId;
    const perfil = await api("/prestadores/me/perfil", token, {
      nomeFantasia: p.nomeFantasia, descricao: p.descricao, endereco: p.endereco,
      tiposVeiculoIds: ids(mapaTipos, p.tipos, "Tipo de veículo"),
      especialidadeIds: ids(mapaEspecialidades, p.especialidades, "Especialidade"),
    });
    if (perfil.ok) {
      criados++;
      perfilId = perfil.dados.id;
      console.log(`OK     ${p.email}  ${p.nomeFantasia}  [${p.especialidades.join(", ")}] atende [${p.tipos.join(", ")}]`);
    } else if (perfil.status === 409) {
      ignorados++;
      console.log(`JÁ EXISTE ${p.email}`);
    } else throw new Error(`perfil HTTP ${perfil.status} ${JSON.stringify(perfil.dados)}`);

    if (COM_AVALIACOES && !perfilId) perfilId = (await api("/prestadores/me/perfil", token)).dados.id;
    cadastrados.push({ p, perfilId });
  } catch (erro) {
    falhas++;
    console.error(`FALHOU ${p.email}: ${erro.message}`);
  }
  if (i < QUANTIDADE - 1) await pausa(INTERVALO_MS);
}

console.log(`\nIntervalo usado entre prestadores: ${INTERVALO_MS / 1000}s`);
console.log(`Prestadores: ${criados} criados, ${ignorados} já existiam, ${falhas} falhas. Senha das contas: ${SENHA}`);

// ----------------------------------------------------------------------------- avaliações de demonstração

const COMENTARIOS = {
  5: [
    "Excelente atendimento e serviço muito rápido.",
    "Resolveu meu problema e cobrou um preço justo.",
    "Profissionais honestos, explicaram tudo antes de começar.",
    "Voltarei com certeza, serviço impecável.",
    "Atendimento nota 10 e entregaram antes do prazo.",
  ],
  4: [
    "Bom serviço, só demorou um pouco mais do que o combinado.",
    "Atendimento educado e problema resolvido.",
    "Preço razoável e trabalho bem feito.",
  ],
  3: [
    "Serviço ok, mas a oficina estava bem cheia.",
    "Resolveu, porém precisei voltar para um ajuste.",
  ],
  2: [
    "Demorou bastante e o atendimento foi regular.",
    "O problema voltou depois de alguns dias.",
  ],
};

// Perfis de nota (repetem em rodízio entre os prestadores): permitem testar a ordenação.
// Todo prestador recebe ao menos uma avaliação com comentário.
const PERFIS_DE_NOTAS = [
  [5],                                             // uma única avaliação 5 estrelas
  [5, 5, 5, 5, 5, 5, 5, 4],                        // muitas avaliações, média ~4,9
  [4, 5, 4, 4, 4],                                 // média ~4,2
  [3, 3, 3],                                       // média 3,0
  [5, 5, 4, 5, 5, 4, 5, 5, 4, 5, 5, 5],            // muitas avaliações, média ~4,7
  [5, 4],                                          // poucas avaliações boas
  [3, 3, 2, 3, 2, 3, 3, 2, 3, 4],                  // notas baixas
];

function planoDeAvaliacoes(posicao) {
  return PERFIS_DE_NOTAS[posicao % PERFIS_DE_NOTAS.length].slice(0, CLIENTES_DEMO);
}

function comentarioDe(nota, posicao, k) {
  const lista = COMENTARIOS[nota];
  return lista[(posicao * 3 + k) % lista.length];
}

async function garantirClientesDemo() {
  const clientes = [];
  for (let n = 1; n <= CLIENTES_DEMO; n++) {
    const numero = String(n).padStart(2, "0");
    const email = `avaliador-demo-${numero}@${DOMINIO}`;
    const token = await tokenFirebase(email);
    const usuario = await api("/usuarios", token, {
      nome: "Cliente", sobrenome: `Demo Teste ${numero}`, email, telefone: `819${String(66660000 + n).padStart(8, "0")}`,
      uf: "PE", tipo: "CLIENTE",
    });
    if (!usuario.ok && usuario.status !== 409) throw new Error(`cliente demo ${email}: HTTP ${usuario.status} ${JSON.stringify(usuario.dados)}`);

    const existentes = listaDe((await api("/veiculos/me", token)).dados ?? []);
    const veiculos = new Map(existentes.map((v) => [v.tipoVeiculoId, v.id]));
    for (const [, tipoId] of mapaTipos) {
      if (veiculos.has(tipoId)) continue;
      const criado = await api("/veiculos", token, { tipoVeiculoId: tipoId, marca: "Demo", modelo: "Veículo de teste", ano: 2020 });
      if (!criado.ok) throw new Error(`veículo demo ${email}: HTTP ${criado.status} ${JSON.stringify(criado.dados)}`);
      veiculos.set(tipoId, criado.dados.id);
    }

    const avaliados = new Set();
    for (let pagina = 0; ; pagina++) {
      const r = await api(`/avaliacoes/me?page=${pagina}`, token);
      const conteudo = r.dados.content ?? [];
      conteudo.forEach((a) => avaliados.add(a.prestadorId));
      if (!r.ok || conteudo.length === 0 || r.dados.last === true || pagina + 1 >= (r.dados.totalPages ?? 1)) break;
    }
    clientes.push({ email, token, veiculos, avaliados });
    await pausa(Math.min(INTERVALO_MS, 500));
  }
  return clientes;
}

/** Agenda, confirma, conclui e avalia: o caminho real do sistema, sem atalhos no banco. */
async function criarAvaliacaoDemo(cliente, prestador, slots, nota, comentario, k) {
  const { p, perfilId } = prestador;
  const nomeTipo = p.tipos[k % p.tipos.length];
  const nomeEspecialidade = p.especialidades[k % p.especialidades.length];
  const veiculoId = cliente.veiculos.get(mapaTipos.get(normalizar(nomeTipo)));
  const especialidadeId = mapaEspecialidades.get(normalizar(nomeEspecialidade));
  const tokenPrestador = await tokenFirebase(p.email);

  for (let tentativa = 0; tentativa < 8 && slots.length > 0; tentativa++) {
    const horario = slots.shift();
    const agendamento = await api("/agendamentos", cliente.token, {
      veiculoId, horarioId: horario.id, especialidadeId, especialidadeIds: [especialidadeId],
      descricaoProblema: `${MARCA_TESTE} Atendimento de demonstração para avaliação.`,
    });
    if (!agendamento.ok) continue; // horário/veículo indisponível: tenta o próximo horário
    const id = agendamento.dados.id;
    const confirmado = await api(`/agendamentos/${id}/confirmar`, tokenPrestador, undefined, "PATCH");
    if (!confirmado.ok) throw new Error(`confirmar HTTP ${confirmado.status} ${JSON.stringify(confirmado.dados)}`);
    const concluido = await api(`/agendamentos/${id}/concluir`, tokenPrestador, undefined, "PATCH");
    if (!concluido.ok) throw new Error(`concluir HTTP ${concluido.status} ${JSON.stringify(concluido.dados)}`);
    const avaliacao = await api("/avaliacoes", cliente.token, {
      agendamentoId: id, notaGeral: nota, comentario, servicos: [{ especialidadeId, nota }],
    });
    if (!avaliacao.ok) throw new Error(`avaliar HTTP ${avaliacao.status} ${JSON.stringify(avaliacao.dados)}`);
    cliente.avaliados.add(perfilId);
    return true;
  }
  return false;
}

/** A agenda de um prestador novo é gerada logo após o cadastro; espera um pouco se ainda não estiver pronta. */
async function horariosLivres(perfilId, token) {
  for (let tentativa = 0; tentativa < 6; tentativa++) {
    const r = await api(`/prestadores/${perfilId}/horarios`, token);
    const livres = r.ok ? listaDe(r.dados).filter((h) => (h.vagasDisponiveis ?? 1) > 0) : [];
    if (livres.length > 0) return livres;
    await pausa(2000);
  }
  return [];
}

let avaliacoesCriadas = 0, avaliacoesExistentes = 0, avaliacoesFalhas = 0;

if (COM_AVALIACOES) {
  console.log(`\nAvaliações de demonstração (${MARCA_TESTE}): ${CLIENTES_DEMO} clientes avaliadores...`);
  try {
    const clientes = await garantirClientesDemo();
    for (const [posicao, prestador] of cadastrados.entries()) {
      if (!prestador.perfilId) continue;
      const notas = planoDeAvaliacoes(posicao);
      const slots = notas.length > 0 ? await horariosLivres(prestador.perfilId, clientes[0].token) : [];
      for (const [k, nota] of notas.entries()) {
        const cliente = clientes[(posicao + k) % clientes.length];
        if (cliente.avaliados.has(prestador.perfilId)) { avaliacoesExistentes++; continue; }
        try {
          const ok = await criarAvaliacaoDemo(cliente, prestador, slots, nota, comentarioDe(nota, posicao, k), k);
          if (ok) avaliacoesCriadas++;
          else { avaliacoesFalhas++; console.error(`SEM HORÁRIO ${prestador.p.email}: não há vagas livres para agendar a avaliação ${k + 1}.`); }
        } catch (erro) {
          avaliacoesFalhas++;
          console.error(`FALHOU avaliação ${k + 1} de ${prestador.p.email}: ${erro.message}`);
        }
        await pausa(200);
      }
      if (notas.length > 0) console.log(`AVALIAÇÕES ${prestador.p.email}: perfil [${notas.join(", ")}]`);
    }
  } catch (erro) {
    avaliacoesFalhas++;
    console.error(`FALHOU avaliações de demonstração: ${erro.message}`);
  }
  console.log(`Avaliações de demonstração: ${avaliacoesCriadas} criadas, ${avaliacoesExistentes} já existiam, ${avaliacoesFalhas} falhas.`);
}

process.exit(falhas > 0 || avaliacoesFalhas > 0 ? 1 : 0);
