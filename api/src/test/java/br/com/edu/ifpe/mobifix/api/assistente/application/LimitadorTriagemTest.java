package br.com.edu.ifpe.mobifix.api.assistente.application;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class LimitadorTriagemTest {

    private Instant agora = Instant.parse("2026-12-05T12:00:00Z");

    private final Clock relogio = new Clock() {

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zona) {
            return this;
        }

        @Override
        public Instant instant() {
            return agora;
        }
    };

    private final LimitadorTriagem limitador = new LimitadorTriagem(2, Duration.ofMinutes(1), relogio);

    @Test
    void bloqueiaAlemDoLimiteIsolaUsuariosELiberaAposAJanela() {
        limitador.registrar("ana");
        limitador.registrar("ana");

        LimiteTriagemExcedidoException excedido = assertThrows(
                LimiteTriagemExcedidoException.class,
                () -> limitador.registrar("ana"));

        assertEquals(60, excedido.aguardarSegundos());
        assertDoesNotThrow(() -> limitador.registrar("bruno"));

        agora = agora.plusSeconds(61);

        assertDoesNotThrow(() -> limitador.registrar("ana"));
    }
}
