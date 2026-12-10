package br.com.edu.ifpe.mobifix.api.assistente.application;

import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Acao;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade.Previsao;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores.Comentario;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores.Resumo;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.PerguntasTriagem;
import br.com.edu.ifpe.mobifix.api.catalogo.application.ListarEspecialidades;
import br.com.edu.ifpe.mobifix.api.catalogo.application.ListarTiposVeiculo;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.model.Especialidade;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.model.TipoVeiculo;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.BuscarPrestadores;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.FiltroPrestadores;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PaginaPrestadores;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico.ItemCatalogo;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class TriarProblemaTest {

    private static final Especialidade FREIOS = new Especialidade(1L, "Freios");

    private static final Especialidade SUSPENSAO = new Especialidade(2L, "Suspensão");

    private static final Especialidade ELETRICA = new Especialidade(3L, "Elétrica");

    private static final Especialidade MOTOR = new Especialidade(5L, "Motor");

    private static final Especialidade PNEUS = new Especialidade(7L, "Pneus");

    private static final TipoVeiculo CARRO = new TipoVeiculo(1L, "Carro");

    private static final TipoVeiculo MOTO = new TipoVeiculo(2L, "Moto");

    private final ClassificadorEspecialidade classificador = mock(ClassificadorEspecialidade.class);

    private final ListarEspecialidades listarEspecialidades = mock(ListarEspecialidades.class);

    private final ListarTiposVeiculo listarTiposVeiculo = mock(ListarTiposVeiculo.class);

    private final BuscarPrestadores buscarPrestadores = mock(BuscarPrestadores.class);

    private final ReputacaoPrestadores reputacao = mock(ReputacaoPrestadores.class);

    private final TriarProblema triar = new TriarProblema(
            classificador,
            listarEspecialidades,
            listarTiposVeiculo,
            buscarPrestadores,
            reputacao,
            PerguntasTriagem.vazias());

    TriarProblemaTest() {
        when(listarEspecialidades.executar()).thenReturn(List.of(FREIOS, SUSPENSAO, ELETRICA, MOTOR, PNEUS));
        when(listarTiposVeiculo.executar()).thenReturn(List.of(CARRO, MOTO));
        when(classificador.classificar(any())).thenReturn(List.of());
        when(reputacao.resumir(any())).thenReturn(Map.of());
        when(reputacao.comentarios(any(), org.mockito.ArgumentMatchers.anyInt())).thenReturn(List.of());
    }

    @Test
    void motoComPneuFuradoRecomendaSomentePrestadoresDeMotoComPneus() {
        PrestadorPublico borracharia = prestador("Borracharia da Moto", List.of(MOTO), List.of(PNEUS));
        PrestadorPublico soCarro = prestador("Pneus do Carro", List.of(CARRO), List.of(PNEUS));
        PrestadorPublico soFreio = prestador("Freios da Moto", List.of(MOTO), List.of(FREIOS));
        // Mesmo que a consulta devolva prestadores incompatíveis, eles não podem ser recomendados.
        when(buscarPrestadores.executar(any())).thenReturn(pagina(borracharia, soCarro, soFreio));

        ResultadoTriagem resultado = triar.executar("Minha moto furou o pneu.", null, "PE");

        assertEquals(Acao.RECOMENDAR, resultado.acao());
        assertEquals("Moto", resultado.veiculo().nome());
        assertEquals("Pneus", resultado.candidatas().get(0).nome());
        assertEquals(1, resultado.prestadores().size());
        assertEquals(borracharia.id(), resultado.prestadores().get(0).prestador().id());
    }

    @Test
    void filtraNoBancoPorVeiculoEEspecialidade() {
        when(buscarPrestadores.executar(any())).thenReturn(pagina());

        triar.executar("minha moto furou o pneu", "Recife", "PE");

        verify(buscarPrestadores).executar(new FiltroPrestadores(2L, 7L, "PE", "Recife", 0, 100));
    }

    @Test
    void erroDeDigitacaoEGiriaAindaIdentificamVeiculoEServico() {
        when(buscarPrestadores.executar(any())).thenReturn(pagina());

        ResultadoTriagem resultado = triar.executar("minha mtoo furou o pnue", null, null);

        assertEquals("Moto", resultado.veiculo().nome());
        assertEquals("Pneus", resultado.candidatas().get(0).nome());
    }

    @Test
    void ordenaPorNotaPonderadaPelaQuantidadeDeAvaliacoes() {
        PrestadorPublico umaAvaliacao = prestador("Uma avaliação", List.of(MOTO), List.of(PNEUS));
        PrestadorPublico muitasAvaliacoes = prestador("Muitas avaliações", List.of(MOTO), List.of(PNEUS));
        PrestadorPublico semAvaliacoes = prestador("Sem avaliações", List.of(MOTO), List.of(PNEUS));
        PrestadorPublico notaBaixa = prestador("Nota baixa", List.of(MOTO), List.of(PNEUS));
        when(buscarPrestadores.executar(any()))
                .thenReturn(pagina(semAvaliacoes, umaAvaliacao, notaBaixa, muitasAvaliacoes));
        when(reputacao.resumir(any())).thenReturn(Map.of(
                umaAvaliacao.id(), new Resumo(new BigDecimal("5.00"), 1),
                muitasAvaliacoes.id(), new Resumo(new BigDecimal("4.90"), 38),
                notaBaixa.id(), new Resumo(new BigDecimal("2.00"), 12)));

        ResultadoTriagem resultado = triar.executar("moto furou o pneu", null, null);

        List<String> ordem = resultado.prestadores().stream().map(item -> item.prestador().nome()).toList();

        assertEquals(List.of("Muitas avaliações", "Uma avaliação", "Sem avaliações", "Nota baixa"), ordem);
    }

    @Test
    void mostraMediaQuantidadeEComentariosReaisSemInventarParaQuemNaoTem() {
        PrestadorPublico avaliado = prestador("Avaliado", List.of(MOTO), List.of(PNEUS));
        PrestadorPublico novo = prestador("Novo", List.of(MOTO), List.of(PNEUS));
        when(buscarPrestadores.executar(any())).thenReturn(pagina(avaliado, novo));
        when(reputacao.resumir(any())).thenReturn(Map.of(avaliado.id(), new Resumo(new BigDecimal("4.50"), 2)));
        when(reputacao.comentarios(avaliado.id(), TriarProblema.MAXIMO_COMENTARIOS))
                .thenReturn(List.of(new Comentario("Atendimento rápido.", 5, LocalDate.of(2026, 5, 10))));

        ResultadoTriagem resultado = triar.executar("moto furou o pneu", null, null);

        var primeiro = resultado.prestadores().get(0);
        var segundo = resultado.prestadores().get(1);

        assertEquals(new BigDecimal("4.50"), primeiro.mediaGeral());
        assertEquals(2, primeiro.quantidadeAvaliacoes());
        assertEquals("Atendimento rápido.", primeiro.comentarios().get(0).texto());
        assertNull(segundo.mediaGeral());
        assertEquals(0, segundo.quantidadeAvaliacoes());
        assertTrue(segundo.comentarios().isEmpty());
        verify(reputacao, never()).comentarios(novo.id(), TriarProblema.MAXIMO_COMENTARIOS);
    }

    @Test
    void semPrestadoresCompativeisInformaClaramenteENaoRecomendaOutros() {
        when(buscarPrestadores.executar(any())).thenReturn(pagina());

        ResultadoTriagem resultado = triar.executar("minha moto furou o pneu", null, "PE");

        assertEquals(Acao.SEM_PRESTADORES, resultado.acao());
        assertTrue(resultado.prestadores().isEmpty());
        assertEquals(
                "Não conseguimos encontrar prestadores disponíveis que atendam motocicletas e realizem "
                        + "serviços de reparo de pneus na sua região. "
                        + "Você pode tentar novamente com outra localização.",
                resultado.mensagem());
    }

    @Test
    void semVeiculoInformadoPerguntaOTipoEmVezDeChutar() {
        ResultadoTriagem resultado = triar.executar("meu pneu furou", null, null);

        assertEquals(Acao.INFORMAR_VEICULO, resultado.acao());
        assertEquals(2, resultado.opcoesVeiculo().size());
        assertEquals("Pneus", resultado.candidatas().get(0).nome());
        verify(buscarPrestadores, never()).executar(any());
    }

    @Test
    void tipoVeiculoEEspecialidadeEscolhidosNoChatValemMaisQueOTexto() {
        when(buscarPrestadores.executar(any())).thenReturn(pagina());

        ResultadoTriagem resultado = triar.executar(new ConsultaTriagem("barulho estranho", null, null, 7L, 2L));

        assertEquals(Acao.SEM_PRESTADORES, resultado.acao());
        verify(buscarPrestadores).executar(new FiltroPrestadores(2L, 7L, null, null, 0, 100));
    }

    @Test
    void identificadoresInvalidosRetornamErroDeArgumento() {
        assertThrows(IllegalArgumentException.class,
                () -> triar.executar(new ConsultaTriagem("freio", null, null, 99L, null)));
        assertThrows(IllegalArgumentException.class,
                () -> triar.executar(new ConsultaTriagem("freio", null, null, null, 99L)));
    }

    @Test
    void carroQueNaoLigaAceitaPrestadoresDeEletricaOuMotor() {
        PrestadorPublico eletrica = prestador("Elétrica", List.of(CARRO), List.of(ELETRICA));
        PrestadorPublico motor = prestador("Motor", List.of(CARRO), List.of(MOTOR));
        PrestadorPublico suspensao = prestador("Suspensão", List.of(CARRO), List.of(SUSPENSAO));
        when(buscarPrestadores.executar(new FiltroPrestadores(1L, 3L, null, null, 0, 100)))
                .thenReturn(pagina(eletrica, suspensao));
        when(buscarPrestadores.executar(new FiltroPrestadores(1L, 5L, null, null, 0, 100)))
                .thenReturn(pagina(motor));

        ResultadoTriagem resultado = triar.executar("Meu carro não está ligando.", null, null);

        List<String> nomes = resultado.prestadores().stream().map(item -> item.prestador().nome()).toList();

        assertEquals(Acao.RECOMENDAR, resultado.acao());
        assertEquals("Elétrica", resultado.candidatas().get(0).nome());
        assertEquals(List.of("Elétrica", "Motor"), nomes);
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
        ResultadoTriagem resultado = triar.executar("xyz", null, null);

        assertEquals(Acao.ESCOLHER, resultado.acao());
        assertEquals(5, resultado.candidatas().size());
    }

    @Test
    void doisProblemasNaMesmaFrasePedemConfirmacao() {
        ResultadoTriagem resultado = triar.executar("meu carro furou o pneu e o freio esta mole", null, null);

        assertEquals(Acao.CONFIRMAR, resultado.acao());
        assertTrue(resultado.candidatas().stream().anyMatch(item -> item.nome().equals("Pneus")));
        assertTrue(resultado.candidatas().stream().anyMatch(item -> item.nome().equals("Freios")));
    }

    @Test
    void situacaoDeRiscoGeraAlerta() {
        when(buscarPrestadores.executar(any())).thenReturn(pagina());

        assertNotNull(triar.executar("Perdi o freio do meu carro!", null, null).alerta());
        assertNull(triar.executar("quero revisar o carro", null, null).alerta());
    }

    private static PrestadorPublico prestador(String nome, List<TipoVeiculo> tipos, List<Especialidade> especialidades) {
        return new PrestadorPublico(
                UUID.nameUUIDFromBytes(nome.getBytes()),
                nome,
                null,
                "Recife",
                "PE",
                tipos.stream().map(tipo -> new ItemCatalogo(tipo.id(), tipo.nome())).toList(),
                especialidades.stream().map(item -> new ItemCatalogo(item.id(), item.nome())).toList());
    }

    private static PaginaPrestadores pagina(PrestadorPublico... prestadores) {
        return new PaginaPrestadores(List.of(prestadores), 0, 100, prestadores.length, 1);
    }
}
