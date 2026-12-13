package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.times;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.transaction.LimitarRecuperacaoSenha;

import com.google.firebase.auth.AuthErrorCode;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;

import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.Instant;
import java.util.Properties;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@EnabledIfSystemProperty(named = "mobifix.test.postgres", matches = "true")
@SpringBootTest(
        properties = {
            "app.web-url=https://mobifix.example",
            "spring.mail.host=smtp.test",
            "app.email-verification.from=contato@example.com"
        })
class RecuperacaoSenhaPostgresTest {

    @Autowired
    private WebApplicationContext contexto;

    @Autowired
    private LimitarRecuperacaoSenha limite;

    @MockitoBean
    private FirebaseAuth firebase;

    @MockitoBean
    private JavaMailSender mail;

    private MockMvc mvc;

    private final String email = UUID.randomUUID() + "@example.com";

    @BeforeEach
    void preparar() throws Exception {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
        when(mail.createMimeMessage())
                .thenAnswer(invocation -> new MimeMessage(Session.getInstance(new Properties())));
    }

    @Test
    void recuperacaoPublicaEnviaHtmlComLinkFirebaseERejeitaReenvioImediato() throws Exception {
        when(firebase.generatePasswordResetLink(email))
                .thenReturn(
                        "https://projeto.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=CODIGO_VALIDO&apiKey=publica");

        solicitar(email).andExpect(status().isNoContent());
        solicitar(email).andExpect(status().isTooManyRequests());

        var captor = ArgumentCaptor.forClass(MimeMessage.class);

        verify(mail).send(captor.capture());
        String conteudo = texto(captor.getValue());

        assertTrue(conteudo.contains("MobiFix"));
        assertTrue(conteudo.contains("cid:logo-mobifix"));
        assertTrue(conteudo.contains("https://mobifix.example/auth/acao?mode=resetPassword"));
        assertTrue(conteudo.contains("CODIGO_VALIDO"));

        var desconhecido = mock(FirebaseAuthException.class);

        when(desconhecido.getAuthErrorCode()).thenReturn(AuthErrorCode.USER_NOT_FOUND);
        when(firebase.generatePasswordResetLink("ausente-" + email)).thenThrow(desconhecido);
        solicitar("ausente-" + email).andExpect(status().isNoContent());
        verify(mail, times(1)).send(any(MimeMessage.class));
    }

    @Test
    void limitePersistidoImpedeEnviosConcorrentesParaOMesmoEmail() {
        Instant agora = Instant.now();

        String origem = UUID.randomUUID().toString();

        var primeira = CompletableFuture.supplyAsync(() -> limite.permitir(email, origem, agora));

        var segunda = CompletableFuture.supplyAsync(() -> limite.permitir(email, origem, agora));

        assertEquals(1, (primeira.join() ? 1 : 0) + (segunda.join() ? 1 : 0));
    }

    private org.springframework.test.web.servlet.ResultActions solicitar(String endereco)
            throws Exception {
        return mvc.perform(
                post("/api/v1/autenticacao/senha/recuperar")
                        .contentType("application/json")
                        .content("{\"email\":\"" + endereco + "\"}"));
    }

    private String texto(Part parte) throws Exception {
        Object conteudo = parte.getContent();

        if (conteudo instanceof String texto) return texto;

        StringBuilder resultado = new StringBuilder();

        if (conteudo instanceof Multipart multipart) {
            for (int indice = 0; indice < multipart.getCount(); indice++) {
                resultado.append(texto(multipart.getBodyPart(indice)));
            }
        }

        return resultado.toString();
    }
}
