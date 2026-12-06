package br.com.edu.ifpe.mobifix.api.assistente.application;

import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Acao;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Candidata;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade.Previsao;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.NormalizadorTexto;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.PerguntasTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.RegrasSeguranca;
import br.com.edu.ifpe.mobifix.api.catalogo.application.ListarEspecialidades;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.model.Especialidade;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.BuscarPrestadores;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.FiltroPrestadores;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class TriarProblema {

    static final double CONFIANCA_ALTA = 0.60;

    static final double CONFIANCA_MINIMA = 0.30;

    private static final int MAXIMO_CANDIDATAS = 3;

    private static final int TAMANHO_PAGINA = 5;

    private final ClassificadorEspecialidade classificador;

    private final ListarEspecialidades listarEspecialidades;

    private final BuscarPrestadores buscarPrestadores;

    private final PerguntasTriagem perguntas;

    public TriarProblema(
            ClassificadorEspecialidade classificador,
            ListarEspecialidades listarEspecialidades,
            BuscarPrestadores buscarPrestadores,
            PerguntasTriagem perguntas
    ) {
        this.classificador = classificador;
        this.listarEspecialidades = listarEspecialidades;
        this.buscarPrestadores = buscarPrestadores;
        this.perguntas = perguntas;
    }

    public ResultadoTriagem executar(String mensagem, String cidade, String uf) {
        String alerta = RegrasSeguranca.contemRisco(NormalizadorTexto.normalizar(mensagem))
                ? RegrasSeguranca.ALERTA
                : null;

        List<Especialidade> catalogo = listarEspecialidades.executar();
        Map<String, Especialidade> porNome = new HashMap<>();

        for (Especialidade especialidade : catalogo) {
            porNome.put(especialidade.nome(), especialidade);
        }

        List<Candidata> candidatas = new ArrayList<>();

        for (Previsao previsao : classificador.classificar(mensagem)) {
            Especialidade especialidade = porNome.get(previsao.especialidade());

            if (especialidade != null && candidatas.size() < MAXIMO_CANDIDATAS) {
                candidatas.add(new Candidata(
                        especialidade.id(),
                        especialidade.nome(),
                        previsao.probabilidade(),
                        perguntas.perguntasDe(especialidade.nome())));
            }
        }

        double melhor = candidatas.isEmpty() ? 0.0 : candidatas.get(0).confianca();

        if (melhor < CONFIANCA_MINIMA) {
            List<Candidata> todas = catalogo.stream()
                    .map(especialidade -> new Candidata(especialidade.id(), especialidade.nome(), 0.0, List.of()))
                    .toList();

            return new ResultadoTriagem(Acao.ESCOLHER, alerta, todas, List.of());
        }

        if (melhor < CONFIANCA_ALTA) {
            return new ResultadoTriagem(Acao.CONFIRMAR, alerta, candidatas, List.of());
        }

        FiltroPrestadores filtro = new FiltroPrestadores(
                null,
                candidatas.get(0).especialidadeId(),
                textoOuNulo(uf),
                textoOuNulo(cidade),
                0,
                TAMANHO_PAGINA
        );

        return new ResultadoTriagem(
                Acao.RECOMENDAR,
                alerta,
                candidatas.subList(0, 1),
                buscarPrestadores.executar(filtro).content()
        );
    }

    private static String textoOuNulo(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.strip();
    }
}
