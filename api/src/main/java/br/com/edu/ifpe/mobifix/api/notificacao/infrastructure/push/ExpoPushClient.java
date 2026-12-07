package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.push;

import br.com.edu.ifpe.mobifix.api.notificacao.application.port.EnviarPush;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
public class ExpoPushClient implements EnviarPush {

    private final RestClient client;

    @Autowired
    public ExpoPushClient(@Value("${app.push.access-token:}") String accessToken) {
        this(RestClient.builder(), accessToken);
    }

    ExpoPushClient(RestClient.Builder builder, String accessToken) {
        HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(10));

        this.client =
                builder.baseUrl("https://exp.host/--/api/v2/push")
                        .requestFactory(factory)
                        .defaultHeaders(headers -> {
                            if (!accessToken.isBlank()) {
                                headers.setBearerAuth(accessToken);
                            }
                        })
                        .build();
    }

    ExpoPushClient(RestClient client) {
        this.client = client;
    }

    @Override
    public Resultado enviar(String token, UUID notificacaoId, UUID usuarioId) {
        Map<String, Object> body =
                Map.of(
                        "to",
                        token,
                        "title",
                        "MobiFix",
                        "body",
                        "Você tem uma atualização. Abra o aplicativo para consultar.",
                        "channelId",
                        "mobifix",
                        "ttl",
                        3600,
                        "data",
                        Map.of(
                                "notificacaoId",
                                notificacaoId.toString(),
                                "usuarioId",
                                usuarioId.toString()));

        RespostaEnvio resposta =
                client.post().uri("/send").body(body).retrieve().body(RespostaEnvio.class);

        if (resposta == null || resposta.data() == null) {
            return Resultado.falha("RESPOSTA_INVALIDA", false, false);
        }

        Ticket ticket = resposta.data();

        if ("ok".equals(ticket.status()) && ticket.id() != null) {
            return Resultado.aguardar(ticket.id());
        }

        return erro(ticket.details());
    }

    @Override
    public Resultado consultarRecibo(String reciboId) {
        RespostaRecibos resposta =
                client.post()
                        .uri("/getReceipts")
                        .body(Map.of("ids", List.of(reciboId)))
                        .retrieve()
                        .body(RespostaRecibos.class);

        Ticket ticket =
                resposta == null || resposta.data() == null ? null : resposta.data().get(reciboId);

        if (ticket == null) {
            return Resultado.falha("RECIBO_AINDA_INDISPONIVEL", false, false);
        }

        return "ok".equals(ticket.status()) ? Resultado.sucesso() : erro(ticket.details());
    }

    private Resultado erro(Detalhes detalhes) {
        String codigo =
                detalhes == null || detalhes.error() == null ? "ERRO_EXPO" : detalhes.error();
        boolean invalido = "DeviceNotRegistered".equals(codigo);
        boolean definitivo =
                invalido
                        || "MessageTooBig".equals(codigo)
                        || "InvalidCredentials".equals(codigo)
                        || "MismatchSenderId".equals(codigo);

        return Resultado.falha(codigo, definitivo, invalido);
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Detalhes(String error) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Ticket(String status, String id, String message, Detalhes details) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RespostaEnvio(Ticket data) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RespostaRecibos(Map<String, Ticket> data) {}
}
