package br.com.edu.ifpe.mobifix.api.assistente.application;

import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Acao;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade.Previsao;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.PerguntasTriagem;
import br.com.edu.ifpe.mobifix.api.catalogo.application.ListarEspecialidades;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.model.Especialidade;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.BuscarPrestadores;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PaginaPrestadores;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class TriarProblemaTest {

    private final ClassificadorEspecialidade classificador = mock(ClassificadorEspecialidade.class);

    private final ListarEspecialidades listarEspecialidades = mock(ListarEspecialidades.class);

    private final BuscarPrestadores buscarPrestadores = mock(BuscarPrestadores.class);

    private final TriarProblema triar = new TriarProblema(
            classificador,
            listarEspecialidades,
            buscarPrestadores,
            PerguntasTriagem.vazias());

    TriarProblemaTest() {
        when(listarEspecialidades.executar()).thenReturn(List.of(
                new Especialidade(1L, "Freios"),
                new Especialidade(2L, "Suspensão")));
    }

    @Test
    void confiancaAltaBuscaPrestadoresReais() {
        when(classificador.classificar("buraco")).thenReturn(List.of(new Previsao("Suspensão", 0.80)));
        when(buscarPrestadores.executar(any()))
                .thenReturn(new PaginaPrestadores(List.of(), 0, 5, 0, 0));

        ResultadoTriagem resultado = triar.executar("buraco", "Recife", "PE");

        assertEquals(Acao.RECOMENDAR, resultado.acao());
        assertEquals(2L, resultado.candidatas().get(0).especialidadeId());
    }

    @Test
    void confiancaMediaPedeConfirmacaoSemBuscar() {
        when(classificador.classificar("barulho")).thenReturn(List.of(new Previsao("Freios", 0.40)));

        ResultadoTriagem resultado = triar.executar("barulho", null, null);

        assertEquals(Acao.CONFIRMAR, resultado.acao());
        verify(buscarPrestadores, never()).executar(any());
    }

    @Test
    void confiancaBaixaOfereceTodasAsEspecialidades() {
        when(classificador.classificar("xyz")).thenReturn(List.of());

        ResultadoTriagem resultado = triar.executar("xyz", null, null);

        assertEquals(Acao.ESCOLHER, resultado.acao());
        assertEquals(2, resultado.candidatas().size());
    }

    @Test
    void situacaoDeRiscoGeraAlerta() {
        when(classificador.classificar("perdi o freio")).thenReturn(List.of());

        assertNotNull(triar.executar("Perdi o freio!", null, null).alerta());
        assertNull(triar.executar("quero revisar", null, null).alerta());
    }
}
