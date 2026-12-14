package br.com.edu.ifpe.mobifix.api.assistente.domain.service;

import java.math.BigDecimal;

/**
 * Pontuação de reputação com média bayesiana: a nota média é "puxada" para uma média de referência
 * quando há poucas avaliações. Assim, um prestador com uma única avaliação 5 estrelas não passa
 * automaticamente na frente de outro com dezenas de avaliações muito boas.
 *
 * pontuação = (n * média + PESO * REFERÊNCIA) / (n + PESO)
 *
 * Prestador sem avaliações recebe exatamente a média de referência (neutro): fica abaixo de quem tem
 * avaliações boas e acima de quem tem avaliações ruins. A pontuação serve apenas para ordenar; o que
 * é exibido ao cliente continua sendo a média e a quantidade reais.
 */
public final class RankingPrestadores {

    /** Quantas avaliações "imaginárias" na média de referência pesam na conta. */
    public static final double PESO_DA_REFERENCIA = 5.0;

    public static final double MEDIA_DE_REFERENCIA = 3.5;

    /** Vantagem de quem atende exatamente a especialidade principal, entre especialidades aceitas. */
    public static final double BONUS_ESPECIALIDADE_PRINCIPAL = 0.3;

    private RankingPrestadores() {
    }

    public static double pontuacao(BigDecimal media, long quantidade) {
        if (media == null || quantidade <= 0) {
            return MEDIA_DE_REFERENCIA;
        }

        return (quantidade * media.doubleValue() + PESO_DA_REFERENCIA * MEDIA_DE_REFERENCIA)
                / (quantidade + PESO_DA_REFERENCIA);
    }

    public static double pontuacao(BigDecimal media, long quantidade, boolean especialidadePrincipal) {
        return pontuacao(media, quantidade) + (especialidadePrincipal ? BONUS_ESPECIALIDADE_PRINCIPAL : 0.0);
    }
}
