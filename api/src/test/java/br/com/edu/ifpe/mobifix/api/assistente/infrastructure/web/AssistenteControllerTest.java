package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.assistente.application.ConsultaTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.LimitadorTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Acao;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Candidata;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.PrestadorRecomendado;
import br.com.edu.ifpe.mobifix.api.assistente.application.TriarProblema;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores.Comentario;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico.ItemCatalogo;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AssistenteControllerTest {

    private final TriarProblema triarProblema = mock(TriarProblema.class);

    private final LimitadorTriagem limitador = new LimitadorTriagem(2, Duration.ofMinutes(1), Clock.systemUTC());

    private MockMvc mvc;

    @BeforeEach
    void configurar() {
        mvc = MockMvcBuilders
                .standaloneSetup(new AssistenteController(triarProblema, limitador, () -> "uid-1"))
                .setControllerAdvice(new AssistenteExceptionHandler())
                .build();
    }

    @Test
    void retornaTriagem() throws Exception {
        when(triarProblema.executar(argThat((ConsultaTriagem c) -> "pedal mole".equals(c.mensagem()))))
                .thenReturn(new ResultadoTriagem(Acao.ESCOLHER, "Escolha", null, null, List.of(), List.of(), List.of()));

        mvc.perform(post("/api/v1/assistente/triagem")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mensagem\":\"pedal mole\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acao").value("ESCOLHER"));
    }

    @Test
    void retornaPrestadoresComReputacaoEComentarios() throws Exception {
        PrestadorPublico prestador = new PrestadorPublico(
                UUID.fromString("00000000-0000-0000-0000-000000000001"),
                "Oficina Central",
                null,
                "Recife",
                "PE",
                List.of(new ItemCatalogo(2L, "Moto")),
                List.of(new ItemCatalogo(7L, "Pneus")));

        when(triarProblema.executar(any(ConsultaTriagem.class)))
                .thenReturn(new ResultadoTriagem(
                        Acao.RECOMENDAR,
                        "Encontrei 1 prestador.",
                        null,
                        new ItemCatalogo(2L, "Moto"),
                        List.of(new Candidata(7L, "Pneus", 0.9, List.of())),
                        List.of(),
                        List.of(new PrestadorRecomendado(
                                prestador,
                                new BigDecimal("4.90"),
                                38,
                                List.of(new Comentario("Excelente atendimento.", 5, LocalDate.of(2026, 5, 10)))))));

        mvc.perform(post("/api/v1/assistente/triagem")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mensagem\":\"minha moto furou o pneu\",\"tipoVeiculoId\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acao").value("RECOMENDAR"))
                .andExpect(jsonPath("$.veiculo.nome").value("Moto"))
                .andExpect(jsonPath("$.prestadores[0].nome").value("Oficina Central"))
                .andExpect(jsonPath("$.prestadores[0].mediaGeral").value(4.9))
                .andExpect(jsonPath("$.prestadores[0].quantidadeAvaliacoes").value(38))
                .andExpect(jsonPath("$.prestadores[0].comentarios[0].texto").value("Excelente atendimento."));
    }

    @Test
    void ufInvalidaRetorna400() throws Exception {
        when(triarProblema.executar(argThat((ConsultaTriagem c) -> "XX".equals(c.uf()))))
                .thenThrow(new IllegalArgumentException("Informe uma UF brasileira válida."));

        mvc.perform(post("/api/v1/assistente/triagem")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mensagem\":\"freio\",\"uf\":\"XX\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mensagemEmBrancoNaoChegaAoCasoDeUso() throws Exception {
        mvc.perform(post("/api/v1/assistente/triagem")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mensagem\":\"  \"}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(triarProblema);
    }

    @Test
    void excessoDeRequisicoesRetorna429ComRetryAfter() throws Exception {
        when(triarProblema.executar(any(ConsultaTriagem.class)))
                .thenReturn(new ResultadoTriagem(Acao.ESCOLHER, "Escolha", null, null, List.of(), List.of(), List.of()));

        for (int i = 0; i < 2; i++) {
            mvc.perform(post("/api/v1/assistente/triagem")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"mensagem\":\"freio\"}"))
                    .andExpect(status().isOk());
        }

        mvc.perform(post("/api/v1/assistente/triagem")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mensagem\":\"freio\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }
}
