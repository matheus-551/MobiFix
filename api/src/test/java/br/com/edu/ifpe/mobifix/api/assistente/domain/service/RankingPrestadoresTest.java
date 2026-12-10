package br.com.edu.ifpe.mobifix.api.assistente.domain.service;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RankingPrestadoresTest {

    @Test
    void umaUnicaAvaliacaoCincoEstrelasNaoSuperaMuitasAvaliacoesBoas() {
        double uma = RankingPrestadores.pontuacao(new BigDecimal("5.0"), 1);
        double muitas = RankingPrestadores.pontuacao(new BigDecimal("4.7"), 40);

        assertTrue(muitas > uma);
    }

    @Test
    void semAvaliacoesRecebeAMediaDeReferencia() {
        assertEquals(RankingPrestadores.MEDIA_DE_REFERENCIA, RankingPrestadores.pontuacao(null, 0), 1e-9);
    }

    @Test
    void maisAvaliacoesComAMesmaNotaPontuamMais() {
        assertTrue(RankingPrestadores.pontuacao(new BigDecimal("4.5"), 30)
                > RankingPrestadores.pontuacao(new BigDecimal("4.5"), 3));
    }

    @Test
    void notaBaixaFicaAbaixoDeQuemNaoTemAvaliacoes() {
        assertTrue(RankingPrestadores.pontuacao(new BigDecimal("2.0"), 10)
                < RankingPrestadores.pontuacao(null, 0));
    }

    @Test
    void especialidadePrincipalRecebeBonus() {
        assertEquals(
                RankingPrestadores.pontuacao(new BigDecimal("4.0"), 10) + RankingPrestadores.BONUS_ESPECIALIDADE_PRINCIPAL,
                RankingPrestadores.pontuacao(new BigDecimal("4.0"), 10, true),
                1e-9);
    }
}
