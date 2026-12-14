package br.com.edu.ifpe.mobifix.api.assistente.application;

import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores.Comentario;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico.ItemCatalogo;

import java.math.BigDecimal;
import java.util.List;

public record ResultadoTriagem(
        Acao acao,
        String mensagem,
        String alerta,
        ItemCatalogo veiculo,
        List<Candidata> candidatas,
        List<ItemCatalogo> opcoesVeiculo,
        List<PrestadorRecomendado> prestadores
) {

    public ResultadoTriagem {
        candidatas = List.copyOf(candidatas);
        opcoesVeiculo = List.copyOf(opcoesVeiculo);
        prestadores = List.copyOf(prestadores);
    }

    public enum Acao {
        /** Há prestadores compatíveis com o veículo e a especialidade, já ordenados por reputação. */
        RECOMENDAR,
        /** Veículo e especialidade foram entendidos, mas nenhum prestador cadastrado atende os dois. */
        SEM_PRESTADORES,
        /** A especialidade é provável, mas o cliente precisa confirmar entre algumas opções. */
        CONFIRMAR,
        /** Não deu para identificar o problema: o cliente escolhe a especialidade. */
        ESCOLHER,
        /** O tipo de veículo não foi informado: o cliente escolhe entre os tipos do catálogo. */
        INFORMAR_VEICULO
    }

    public record Candidata(Long especialidadeId, String nome, double confianca, List<String> perguntas) {

        public Candidata {
            perguntas = List.copyOf(perguntas);
        }
    }

    /** Prestador do cadastro com a reputação real calculada a partir das avaliações cadastradas. */
    public record PrestadorRecomendado(
            PrestadorPublico prestador,
            BigDecimal mediaGeral,
            long quantidadeAvaliacoes,
            List<Comentario> comentarios
    ) {

        public PrestadorRecomendado {
            comentarios = List.copyOf(comentarios);
        }
    }
}
