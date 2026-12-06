package br.com.edu.ifpe.mobifix.api.assistente.application;

import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico;

import java.util.List;

public record ResultadoTriagem(
        Acao acao,
        String alerta,
        List<Candidata> candidatas,
        List<PrestadorPublico> prestadores
) {

    public ResultadoTriagem {
        candidatas = List.copyOf(candidatas);
        prestadores = List.copyOf(prestadores);
    }

    public enum Acao {
        RECOMENDAR,
        CONFIRMAR,
        ESCOLHER
    }

    public record Candidata(Long especialidadeId, String nome, double confianca, List<String> perguntas) {

        public Candidata {
            perguntas = List.copyOf(perguntas);
        }
    }
}
