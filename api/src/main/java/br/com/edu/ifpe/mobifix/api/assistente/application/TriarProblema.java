package br.com.edu.ifpe.mobifix.api.assistente.application;

import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Acao;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Candidata;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.PrestadorRecomendado;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade.Previsao;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores.Resumo;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.CompreensaoProblema;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.CompreensaoProblema.Compreensao;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.NormalizadorTexto;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.PerguntasTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.RankingPrestadores;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.RegrasSeguranca;
import br.com.edu.ifpe.mobifix.api.catalogo.application.ListarEspecialidades;
import br.com.edu.ifpe.mobifix.api.catalogo.application.ListarTiposVeiculo;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.model.Especialidade;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.model.TipoVeiculo;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.BuscarPrestadores;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.FiltroPrestadores;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PaginaPrestadores;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico.ItemCatalogo;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Triagem do problema do cliente. Considera três informações: o tipo de veículo, o problema relatado e a
 * especialidade necessária. Só recomenda prestadores reais do cadastro que atendam o veículo E a
 * especialidade, ordenados pela reputação (nota média ponderada pela quantidade de avaliações).
 *
 * O classificador TF-IDF continua sendo o modelo de IA; as regras de {@link CompreensaoProblema} apenas
 * reforçam expressões muito características e corrigem erros de digitação.
 */
public class TriarProblema {

    static final double CONFIANCA_ALTA = 0.60;

    static final double CONFIANCA_MINIMA = 0.30;

    /** Confiança mínima atribuída quando uma regra explícita indica uma única especialidade. */
    static final double CONFIANCA_REGRA = 0.85;

    static final int MAXIMO_RECOMENDADOS = 5;

    static final int MAXIMO_COMENTARIOS = 3;

    private static final int MAXIMO_CANDIDATAS = 3;

    private static final int TAMANHO_PAGINA_BUSCA = 100;

    private static final int MAXIMO_PAGINAS_BUSCA = 5;

    private static final Map<String, String> SERVICO_POR_ESPECIALIDADE = Map.of(
            "Pneus", "serviços de reparo de pneus",
            "Freios", "serviços de freios",
            "Elétrica", "serviços de elétrica automotiva",
            "Troca de óleo", "troca de óleo",
            "Motor", "serviços de motor",
            "Transmissão", "serviços de transmissão",
            "Suspensão", "serviços de suspensão",
            "Ar-condicionado", "serviços de ar-condicionado");

    private static final Map<String, String> VEICULO_NO_PLURAL = Map.of(
            "Carro", "carros",
            "Moto", "motocicletas",
            "Caminhão", "caminhões",
            "Van", "vans",
            "Ônibus", "ônibus");

    private final ClassificadorEspecialidade classificador;

    private final ListarEspecialidades listarEspecialidades;

    private final ListarTiposVeiculo listarTiposVeiculo;

    private final BuscarPrestadores buscarPrestadores;

    private final ReputacaoPrestadores reputacao;

    private final PerguntasTriagem perguntas;

    public TriarProblema(
            ClassificadorEspecialidade classificador,
            ListarEspecialidades listarEspecialidades,
            ListarTiposVeiculo listarTiposVeiculo,
            BuscarPrestadores buscarPrestadores,
            ReputacaoPrestadores reputacao,
            PerguntasTriagem perguntas
    ) {
        this.classificador = classificador;
        this.listarEspecialidades = listarEspecialidades;
        this.listarTiposVeiculo = listarTiposVeiculo;
        this.buscarPrestadores = buscarPrestadores;
        this.reputacao = reputacao;
        this.perguntas = perguntas;
    }

    public ResultadoTriagem executar(String mensagem, String cidade, String uf) {
        return executar(new ConsultaTriagem(mensagem, cidade, uf));
    }

    public ResultadoTriagem executar(ConsultaTriagem consulta) {
        String alerta = RegrasSeguranca.contemRisco(NormalizadorTexto.normalizar(consulta.mensagem()))
                ? RegrasSeguranca.ALERTA
                : null;

        List<Especialidade> catalogo = listarEspecialidades.executar();
        List<TipoVeiculo> tipos = listarTiposVeiculo.executar();
        Compreensao compreensao = CompreensaoProblema.interpretar(consulta.mensagem());
        ItemCatalogo veiculo = resolverVeiculo(consulta.tipoVeiculoId(), compreensao.tipoVeiculo(), tipos);
        Especialidades especialidades = consulta.especialidadeId() != null
                ? escolhida(consulta.especialidadeId(), catalogo)
                : interpretar(compreensao, catalogo);

        if (especialidades.resposta != null) {
            return new ResultadoTriagem(
                    especialidades.resposta,
                    especialidades.resposta == Acao.CONFIRMAR
                            ? "Não tenho certeza. Qual destas especialidades se parece mais com o seu problema?"
                            : "Não consegui identificar o problema só pelo texto. Escolha a especialidade que mais combina:",
                    alerta,
                    veiculo,
                    especialidades.candidatas,
                    List.of(),
                    List.of());
        }

        Candidata principal = especialidades.candidatas.get(0);

        if (veiculo == null) {
            return new ResultadoTriagem(
                    Acao.INFORMAR_VEICULO,
                    "Entendi que o serviço indicado é " + principal.nome()
                            + ". Para encontrar prestadores compatíveis, qual é o tipo do seu veículo?",
                    alerta,
                    null,
                    List.of(principal),
                    tipos.stream().map(tipo -> new ItemCatalogo(tipo.id(), tipo.nome())).toList(),
                    List.of());
        }

        List<PrestadorPublico> compativeis = buscarCompativeis(
                veiculo.id(), especialidades.aceitas, textoOuNulo(consulta.uf()), textoOuNulo(consulta.cidade()));

        if (compativeis.isEmpty()) {
            return new ResultadoTriagem(
                    Acao.SEM_PRESTADORES,
                    mensagemSemPrestadores(veiculo, especialidades.nomesAceitos, consulta),
                    alerta,
                    veiculo,
                    List.of(principal),
                    List.of(),
                    List.of());
        }

        List<PrestadorRecomendado> recomendados = ranquear(compativeis, principal.especialidadeId());

        return new ResultadoTriagem(
                Acao.RECOMENDAR,
                mensagemRecomendacao(veiculo, principal, especialidades.nomesAceitos, compativeis.size(), recomendados.size()),
                alerta,
                veiculo,
                List.of(principal),
                List.of(),
                recomendados);
    }

    // ------------------------------------------------------------ interpretação

    private ItemCatalogo resolverVeiculo(Long tipoVeiculoId, String nomeCitado, List<TipoVeiculo> tipos) {
        if (tipoVeiculoId != null) {
            return tipos.stream()
                    .filter(tipo -> tipo.id().equals(tipoVeiculoId))
                    .findFirst()
                    .map(tipo -> new ItemCatalogo(tipo.id(), tipo.nome()))
                    .orElseThrow(() -> new IllegalArgumentException("Tipo de veículo inválido."));
        }

        if (nomeCitado == null) {
            return null;
        }

        return tipos.stream()
                .filter(tipo -> semAcento(tipo.nome()).equals(semAcento(nomeCitado)))
                .findFirst()
                .map(tipo -> new ItemCatalogo(tipo.id(), tipo.nome()))
                .orElse(null);
    }

    private Especialidades escolhida(Long especialidadeId, List<Especialidade> catalogo) {
        Especialidade especialidade = catalogo.stream()
                .filter(item -> item.id().equals(especialidadeId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Especialidade inválida."));

        return Especialidades.unica(new Candidata(
                especialidade.id(), especialidade.nome(), 1.0, perguntas.perguntasDe(especialidade.nome())));
    }

    private Especialidades interpretar(Compreensao compreensao, List<Especialidade> catalogo) {
        Map<String, Especialidade> porNome = new HashMap<>();

        for (Especialidade especialidade : catalogo) {
            porNome.put(especialidade.nome(), especialidade);
        }

        Map<String, Double> probabilidades = new HashMap<>();
        List<Candidata> candidatas = new ArrayList<>();

        for (Previsao previsao : classificador.classificar(compreensao.textoCorrigido())) {
            probabilidades.put(previsao.especialidade(), previsao.probabilidade());
            Especialidade especialidade = porNome.get(previsao.especialidade());

            if (especialidade != null && candidatas.size() < MAXIMO_CANDIDATAS) {
                candidatas.add(candidata(especialidade, previsao.probabilidade()));
            }
        }

        List<Especialidade> porRegra = compreensao.especialidades().stream()
                .map(porNome::get)
                .filter(item -> item != null)
                .toList();

        if (compreensao.temEspecialidadeDeterminada() && !porRegra.isEmpty()) {
            Especialidade principal = porRegra.get(0);
            double confianca = Math.max(probabilidades.getOrDefault(principal.nome(), 0.0), CONFIANCA_REGRA);
            List<Especialidade> aceitas = compreensao.aceitaTodas() ? porRegra : List.of(principal);

            return new Especialidades(
                    null,
                    List.of(candidata(principal, confianca)),
                    aceitas.stream().map(Especialidade::id).toList(),
                    aceitas.stream().map(Especialidade::nome).toList());
        }

        if (porRegra.size() > 1) {
            // Mais de um problema citado: o cliente escolhe sobre qual quer falar.
            List<Candidata> hipoteses = porRegra.stream()
                    .map(item -> candidata(item, probabilidades.getOrDefault(item.nome(), 0.0)))
                    .sorted(Comparator.comparingDouble(Candidata::confianca).reversed())
                    .limit(MAXIMO_CANDIDATAS)
                    .toList();

            return Especialidades.pergunta(Acao.CONFIRMAR, hipoteses);
        }

        double melhor = candidatas.isEmpty() ? 0.0 : candidatas.get(0).confianca();

        if (melhor < CONFIANCA_MINIMA) {
            return Especialidades.pergunta(
                    Acao.ESCOLHER,
                    catalogo.stream().map(item -> new Candidata(item.id(), item.nome(), 0.0, List.of())).toList());
        }

        if (melhor < CONFIANCA_ALTA) {
            return Especialidades.pergunta(Acao.CONFIRMAR, candidatas);
        }

        return Especialidades.unica(candidatas.get(0));
    }

    private Candidata candidata(Especialidade especialidade, double confianca) {
        return new Candidata(especialidade.id(), especialidade.nome(), confianca, perguntas.perguntasDe(especialidade.nome()));
    }

    // ------------------------------------------------------- busca e ordenação

    /**
     * Busca no cadastro todos os prestadores que atendem o tipo de veículo e ao menos uma das
     * especialidades aceitas. A filtragem acontece no banco e é conferida de novo nos dados devolvidos.
     */
    private List<PrestadorPublico> buscarCompativeis(Long tipoVeiculoId, List<Long> especialidadeIds, String uf, String cidade) {
        Map<UUID, PrestadorPublico> encontrados = new LinkedHashMap<>();

        for (Long especialidadeId : especialidadeIds) {
            int pagina = 0;
            int totalPaginas;

            do {
                PaginaPrestadores resultado = buscarPrestadores.executar(new FiltroPrestadores(
                        tipoVeiculoId, especialidadeId, uf, cidade, pagina, TAMANHO_PAGINA_BUSCA));

                for (PrestadorPublico prestador : resultado.content()) {
                    if (atende(prestador, tipoVeiculoId, especialidadeIds)) {
                        encontrados.putIfAbsent(prestador.id(), prestador);
                    }
                }

                totalPaginas = resultado.totalPages();
                pagina++;
            } while (pagina < totalPaginas && pagina < MAXIMO_PAGINAS_BUSCA);
        }

        return List.copyOf(encontrados.values());
    }

    private static boolean atende(PrestadorPublico prestador, Long tipoVeiculoId, List<Long> especialidadeIds) {
        boolean veiculo = prestador.tiposVeiculo().stream().anyMatch(tipo -> tipo.id().equals(tipoVeiculoId));
        boolean especialidade = prestador.especialidades().stream().anyMatch(item -> especialidadeIds.contains(item.id()));

        return veiculo && especialidade;
    }

    private List<PrestadorRecomendado> ranquear(List<PrestadorPublico> compativeis, Long especialidadePrincipalId) {
        Map<UUID, Resumo> resumos = reputacao.resumir(compativeis.stream().map(PrestadorPublico::id).toList());

        Comparator<PrestadorPublico> porReputacao = Comparator
                .comparingDouble((PrestadorPublico prestador) -> pontuacao(prestador, resumos, especialidadePrincipalId))
                .reversed()
                .thenComparing(Comparator.comparingLong((PrestadorPublico prestador) -> quantidade(resumos, prestador)).reversed())
                .thenComparing(PrestadorPublico::nome, String.CASE_INSENSITIVE_ORDER)
                .thenComparing(PrestadorPublico::id);

        return compativeis.stream()
                .sorted(porReputacao)
                .limit(MAXIMO_RECOMENDADOS)
                .map(prestador -> {
                    Resumo resumo = resumos.get(prestador.id());
                    boolean avaliado = resumo != null && resumo.quantidade() > 0;

                    return new PrestadorRecomendado(
                            prestador,
                            avaliado ? resumo.media() : null,
                            avaliado ? resumo.quantidade() : 0,
                            avaliado ? reputacao.comentarios(prestador.id(), MAXIMO_COMENTARIOS) : List.of());
                })
                .toList();
    }

    private static double pontuacao(PrestadorPublico prestador, Map<UUID, Resumo> resumos, Long principalId) {
        Resumo resumo = resumos.get(prestador.id());
        boolean principal = prestador.especialidades().stream().anyMatch(item -> item.id().equals(principalId));

        return resumo == null
                ? RankingPrestadores.pontuacao(null, 0, principal)
                : RankingPrestadores.pontuacao(resumo.media(), resumo.quantidade(), principal);
    }

    private static long quantidade(Map<UUID, Resumo> resumos, PrestadorPublico prestador) {
        Resumo resumo = resumos.get(prestador.id());

        return resumo == null ? 0 : resumo.quantidade();
    }

    // ---------------------------------------------------------------- mensagens

    private static String mensagemRecomendacao(
            ItemCatalogo veiculo, Candidata principal, List<String> nomesAceitos, int compativeis, int mostrados) {
        String plural = compativeis == 1 ? "1 prestador compatível" : compativeis + " prestadores compatíveis";
        String resto = compativeis > mostrados ? " Mostro os " + mostrados + " mais bem avaliados." : " Os mais bem avaliados aparecem primeiro.";

        return "Pelo que você descreveu (" + veiculo.nome().toLowerCase(Locale.ROOT) + "), o serviço indicado é "
                + descreverEspecialidades(nomesAceitos, principal.nome()) + ". Encontrei " + plural
                + " no MobiFix para " + plural(veiculo) + " nesse serviço." + resto;
    }

    private static String mensagemSemPrestadores(ItemCatalogo veiculo, List<String> nomesAceitos, ConsultaTriagem consulta) {
        boolean comLocalizacao = textoOuNulo(consulta.uf()) != null || textoOuNulo(consulta.cidade()) != null;
        String servico = nomesAceitos.stream()
                .map(nome -> SERVICO_POR_ESPECIALIDADE.getOrDefault(nome, "serviços de " + nome.toLowerCase(Locale.ROOT)))
                .reduce((a, b) -> a + " ou " + b)
                .orElse("esse serviço");
        String base = "Não conseguimos encontrar prestadores disponíveis que atendam " + plural(veiculo)
                + " e realizem " + servico;

        return comLocalizacao
                ? base + " na sua região. Você pode tentar novamente com outra localização."
                : base + " no momento. Você pode tentar novamente mais tarde ou descrever outro problema.";
    }

    private static String descreverEspecialidades(List<String> nomesAceitos, String principal) {
        return nomesAceitos.size() > 1 ? String.join(" ou ", nomesAceitos) : principal;
    }

    private static String plural(ItemCatalogo veiculo) {
        return VEICULO_NO_PLURAL.getOrDefault(veiculo.nome(), veiculo.nome().toLowerCase(Locale.ROOT));
    }

    private static String semAcento(String texto) {
        return NormalizadorTexto.normalizar(texto);
    }

    private static String textoOuNulo(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.strip();
    }

    /** Resultado da etapa de especialidade: ou já está decidida (resposta == null) ou o cliente precisa escolher. */
    private static final class Especialidades {

        final Acao resposta;

        final List<Candidata> candidatas;

        final List<Long> aceitas;

        final List<String> nomesAceitos;

        Especialidades(Acao resposta, List<Candidata> candidatas, List<Long> aceitas, List<String> nomesAceitos) {
            this.resposta = resposta;
            this.candidatas = candidatas;
            this.aceitas = aceitas;
            this.nomesAceitos = nomesAceitos;
        }

        static Especialidades unica(Candidata candidata) {
            return new Especialidades(null, List.of(candidata), List.of(candidata.especialidadeId()), List.of(candidata.nome()));
        }

        static Especialidades pergunta(Acao acao, List<Candidata> candidatas) {
            return new Especialidades(acao, candidatas, List.of(), List.of());
        }
    }
}
