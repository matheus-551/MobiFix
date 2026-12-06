package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.assistente.application.LimitadorTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.Acao;
import br.com.edu.ifpe.mobifix.api.assistente.application.TriarProblema;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Clock;
import java.time.Duration;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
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
        when(triarProblema.executar(eq("pedal mole"), any(), any()))
                .thenReturn(new ResultadoTriagem(Acao.ESCOLHER, null, List.of(), List.of()));

        mvc.perform(post("/api/v1/assistente/triagem")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mensagem\":\"pedal mole\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acao").value("ESCOLHER"));
    }

    @Test
    void ufInvalidaRetorna400() throws Exception {
        when(triarProblema.executar(any(), any(), eq("XX")))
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
        when(triarProblema.executar(any(), any(), any()))
                .thenReturn(new ResultadoTriagem(Acao.ESCOLHER, null, List.of(), List.of()));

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
