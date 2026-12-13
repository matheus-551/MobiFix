package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.edu.ifpe.mobifix.api.autenticacao.application.VerificacaoEmailException;
import br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.transaction.VerificacaoEmailTransacional;
import br.com.edu.ifpe.mobifix.api.shared.infrastructure.security.VerificadorTokenFirebase;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.UserRecord;

import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.Collections;
import java.util.List;
import java.util.Properties;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Supplier;
import java.util.regex.Pattern;

@EnabledIfSystemProperty(named = "mobifix.test.postgres", matches = "true")
@SpringBootTest(
        properties = {
            "app.email-verification.secret=segredo-exclusivo-dos-testes-com-mais-de-32-caracteres",
            "app.email-verification.from=teste@example.com",
            "spring.mail.host=smtp.invalid"
        })
class VerificacaoEmailPostgresTest {

    @Autowired private WebApplicationContext context;

    @Autowired private JdbcTemplate jdbc;

    @Autowired private VerificacaoEmailTransacional verificacao;

    @MockitoBean private FirebaseAuth firebase;

    @MockitoBean private JavaMailSender mail;

    @MockitoBean private VerificadorTokenFirebase verificador;

    private final String uid = "codigo-teste-" + UUID.randomUUID();

    private final AtomicBoolean verificado = new AtomicBoolean(false);

    private MockMvc mvc;

    private UserRecord conta;

    @BeforeEach
    void preparar() throws Exception {
        when(mail.createMimeMessage())
                .thenAnswer(invocation -> new MimeMessage(Session.getInstance(new Properties())));
        conta = mock(UserRecord.class);
        when(conta.getEmail()).thenReturn("cliente@example.com");
        when(conta.isEmailVerified()).thenAnswer(invocation -> verificado.get());
        when(firebase.getUser(uid)).thenReturn(conta);
        when(firebase.updateUser(any(UserRecord.UpdateRequest.class)))
                .thenAnswer(invocation -> {
                    verificado.set(true);
                    return conta;
                });
        when(verificador.verificar("token-teste")).thenReturn(uid);
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @AfterEach
    void limpar() {
        jdbc.update(
                "delete from codigo_verificacao_email where firebase_id in (?, ?)",
                uid,
                uid + "-outro");
    }

    private void enviar() throws Exception {
        mvc.perform(
                        post("/api/v1/autenticacao/email/codigo")
                                .header("Authorization", "Bearer token-teste"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiraEm").isNotEmpty());
    }

    private String ultimoCodigo() throws Exception {
        var captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mail, org.mockito.Mockito.atLeastOnce()).send(captor.capture());
        var mensagem = captor.getAllValues().getLast();
        assertEquals(
                "cliente@example.com",
                ((jakarta.mail.internet.InternetAddress) mensagem.getAllRecipients()[0])
                        .getAddress());
        var matcher = Pattern.compile("\\b[0-9]{6}\\b").matcher(texto(mensagem));
        assertTrue(matcher.find());
        return matcher.group();
    }

    private String texto(Part parte) throws Exception {
        if (parte.isMimeType("text/plain")) {
            return (String) parte.getContent();
        }

        if (parte.getContent() instanceof Multipart multipart) {
            for (int indice = 0; indice < multipart.getCount(); indice++) {
                String resultado = texto(multipart.getBodyPart(indice));

                if (!resultado.isBlank()) return resultado;
            }
        }

        return "";
    }

    private org.springframework.test.web.servlet.ResultActions confirmar(String codigo)
            throws Exception {
        return mvc.perform(
                post("/api/v1/autenticacao/email/confirmar")
                        .header("Authorization", "Bearer token-teste")
                        .contentType("application/json")
                        .content("{\"codigo\":\"" + codigo + "\"}"));
    }

    private void liberarReenvio() {
        jdbc.update(
                "update codigo_verificacao_email set reenviar_em = now() - interval '1 minute'"
                        + " where firebase_id = ?",
                uid);
    }

    @Test
    void codigoProtegidoConfirmaSomenteAContaAutenticadaESucessoPodeSerRetomado() throws Exception {
        mvc.perform(post("/api/v1/autenticacao/email/codigo")).andExpect(status().isUnauthorized());
        enviar();
        var codigo = ultimoCodigo();
        var hash =
                jdbc.queryForObject(
                        "select codigo_hash from codigo_verificacao_email where firebase_id = ?",
                        String.class,
                        uid);
        assertEquals(64, hash.length());
        assertNotEquals(codigo, hash);
        var outraConta = mock(UserRecord.class);
        when(outraConta.getEmail()).thenReturn("outra@example.com");
        when(firebase.getUser(uid + "-outro")).thenReturn(outraConta);
        when(verificador.verificar("outro-token")).thenReturn(uid + "-outro");
        mvc.perform(
                        post("/api/v1/autenticacao/email/confirmar")
                                .header("Authorization", "Bearer outro-token")
                                .contentType("application/json")
                                .content("{\"codigo\":\"" + codigo + "\"}"))
                .andExpect(status().is(422));
        confirmar(codigo)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificado").value(true));
        assertTrue(
                jdbc.queryForObject(
                        "select consumido from codigo_verificacao_email where firebase_id = ?",
                        Boolean.class,
                        uid));
        assertEquals(
                null,
                jdbc.queryForObject(
                        "select codigo_hash from codigo_verificacao_email where firebase_id = ?",
                        String.class,
                        uid));
        confirmar(codigo).andExpect(status().isOk());
        verify(firebase, times(1)).updateUser(any(UserRecord.UpdateRequest.class));
        mvc.perform(
                        get("/api/v1/autenticacao/email/codigo")
                                .header("Authorization", "Bearer token-teste"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificado").value(true));
    }

    @Test
    void cincoErrosContinuamPersistidosEReenvioInvalidaCodigoAnterior() throws Exception {
        enviar();
        var primeiro = ultimoCodigo();
        var errado = primeiro.equals("000000") ? "000001" : "000000";
        for (int tentativa = 0; tentativa < 5; tentativa++) {
            confirmar(errado).andExpect(status().is(422));
        }
        assertEquals(
                5,
                jdbc.queryForObject(
                        "select tentativas from codigo_verificacao_email where firebase_id = ?",
                        Integer.class,
                        uid));
        confirmar(primeiro).andExpect(status().is(422));
        verify(firebase, never()).updateUser(any(UserRecord.UpdateRequest.class));
        liberarReenvio();
        enviar();
        var segundo = ultimoCodigo();
        if (primeiro.equals(segundo)) {
            liberarReenvio();
            enviar();
            segundo = ultimoCodigo();
        }
        assertNotEquals(primeiro, segundo);
        confirmar(primeiro).andExpect(status().is(422));
        confirmar(segundo).andExpect(status().isOk());
    }

    @Test
    void codigoExpiradoOuDeEmailAlteradoNaoConfirmaConta() throws Exception {
        enviar();
        var codigo = ultimoCodigo();
        jdbc.update(
                "update codigo_verificacao_email set expira_em = now() - interval '1 second' where"
                        + " firebase_id = ?",
                uid);
        confirmar(codigo).andExpect(status().is(422));
        liberarReenvio();
        enviar();
        var novo = ultimoCodigo();
        when(conta.getEmail()).thenReturn("alterado@example.com");
        confirmar(novo).andExpect(status().is(422));
        verify(firebase, never()).updateUser(any(UserRecord.UpdateRequest.class));
    }

    @Test
    void reenviosRespeitamIntervaloHoraEDiaNoServidor() throws Exception {
        enviar();
        mvc.perform(
                        post("/api/v1/autenticacao/email/codigo")
                                .header("Authorization", "Bearer token-teste"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
        for (int envio = 1; envio < 5; envio++) {
            liberarReenvio();
            enviar();
        }
        liberarReenvio();
        mvc.perform(
                        post("/api/v1/autenticacao/email/codigo")
                                .header("Authorization", "Bearer token-teste"))
                .andExpect(status().isTooManyRequests());
        jdbc.update(
                "update codigo_verificacao_email set envios_dia = 10, janela_hora = now() -"
                        + " interval '2 hours' where firebase_id = ?",
                uid);
        mvc.perform(
                        post("/api/v1/autenticacao/email/codigo")
                                .header("Authorization", "Bearer token-teste"))
                .andExpect(status().isTooManyRequests());
        verify(mail, times(5)).send(any(MimeMessage.class));
    }

    @Test
    void doisEnviosSimultaneosRespeitamBloqueioDoMesmoUsuario() throws Exception {
        var inicio = new CountDownLatch(1);
        Supplier<String> enviar =
                () -> {
                    try {
                        if (!inicio.await(10, TimeUnit.SECONDS)) throw new IllegalStateException();
                        verificacao.solicitar(uid);
                        return "enviado";
                    } catch (VerificacaoEmailException exception) {
                        assertEquals(VerificacaoEmailException.Motivo.LIMITE, exception.motivo());
                        return "limitado";
                    } catch (InterruptedException exception) {
                        Thread.currentThread().interrupt();
                        throw new IllegalStateException(exception);
                    }
                };
        try (var executor = Executors.newFixedThreadPool(2)) {
            var primeiro = executor.submit(enviar::get);
            var segundo = executor.submit(enviar::get);
            inicio.countDown();
            var resultados =
                    List.of(primeiro.get(15, TimeUnit.SECONDS), segundo.get(15, TimeUnit.SECONDS));
            assertEquals(1, Collections.frequency(resultados, "enviado"));
            assertEquals(1, Collections.frequency(resultados, "limitado"));
        }
        verify(mail, times(1)).send(any(MimeMessage.class));
    }

    @Test
    void falhasSmtpEFirebaseNaoProduzemSucessoNemConsomemCodigoValido() throws Exception {
        doThrow(new MailSendException("Falha simulada de SMTP"))
                .when(mail)
                .send(any(MimeMessage.class));
        mvc.perform(
                        post("/api/v1/autenticacao/email/codigo")
                                .header("Authorization", "Bearer token-teste"))
                .andExpect(status().isServiceUnavailable());
        assertEquals(
                0,
                jdbc.queryForObject(
                        "select count(*) from codigo_verificacao_email where firebase_id = ?",
                        Integer.class,
                        uid));
        doNothing().when(mail).send(any(MimeMessage.class));
        enviar();
        var codigo = ultimoCodigo();
        when(firebase.updateUser(any(UserRecord.UpdateRequest.class)))
                .thenThrow(mock(FirebaseAuthException.class));
        confirmar(codigo).andExpect(status().isServiceUnavailable());
        assertFalse(
                jdbc.queryForObject(
                        "select consumido from codigo_verificacao_email where firebase_id = ?",
                        Boolean.class,
                        uid));
        when(firebase.updateUser(any(UserRecord.UpdateRequest.class)))
                .thenAnswer(invocation -> {
                    verificado.set(true);
                    return conta;
                });
        confirmar(codigo).andExpect(status().isOk());
    }
}
