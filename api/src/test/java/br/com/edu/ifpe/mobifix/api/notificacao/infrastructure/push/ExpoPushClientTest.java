package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.push;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.util.UUID;

class ExpoPushClientTest {

    @Test
    void ticketAceitoAguardaReciboSemEnviarDadosPessoais() {
        RestClient.Builder builder =
                RestClient.builder().baseUrl("https://exp.host/--/api/v2/push");

        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        ExpoPushClient client = new ExpoPushClient(builder.build());

        UUID notificacao = UUID.randomUUID();

        UUID usuario = UUID.randomUUID();

        server.expect(requestTo("https://exp.host/--/api/v2/push/send"))
                .andExpect(jsonPath("$.channelId").value("mobifix"))
                .andExpect(jsonPath("$.data.notificacaoId").value(notificacao.toString()))
                .andExpect(jsonPath("$.data.usuarioId").value(usuario.toString()))
                .andRespond(
                        withSuccess(
                                """
                                {"data":{"status":"ok","id":"recibo-1"}}
                                """,
                                MediaType.APPLICATION_JSON));

        server.expect(requestTo("https://exp.host/--/api/v2/push/getReceipts"))
                .andRespond(
                        withSuccess(
                                """
                                {"data":{"recibo-1":{"status":"error","message":"Removido",
                                  "details":{"error":"DeviceNotRegistered","expoPushToken":"token"}}}}
                                """,
                                MediaType.APPLICATION_JSON));

        assertEquals(
                "recibo-1",
                client.enviar("ExpoPushToken[tokenvalido123]", notificacao, usuario).reciboId());

        assertTrue(client.consultarRecibo("recibo-1").dispositivoInvalido());
        server.verify();
    }
}
