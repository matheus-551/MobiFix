package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.transaction;

import br.com.edu.ifpe.mobifix.api.notificacao.application.port.EnviarPush;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.DispositivoPushEntity;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.EnvioPushEntity;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.EnvioPushEntity.Estado;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository.DispositivoPushJpaRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository.EnvioPushJpaRepository;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
public class DespacharPushTransacional {

    private final EnvioPushJpaRepository envios;

    private final DispositivoPushJpaRepository dispositivos;

    private final EnviarPush transporte;

    private final Clock clock;

    public DespacharPushTransacional(
            EnvioPushJpaRepository envios,
            DispositivoPushJpaRepository dispositivos,
            EnviarPush transporte,
            @Qualifier("agendaClock") Clock clock) {
        this.envios = envios;
        this.dispositivos = dispositivos;
        this.transporte = transporte;
        this.clock = clock;
    }

    @Transactional
    public boolean processarProximo() {
        Instant agora = clock.instant();
        var proximo = envios.proximo(agora);

        if (proximo.isEmpty()) {
            return false;
        }

        EnvioPushEntity envio = proximo.get();
        DispositivoPushEntity dispositivo =
                dispositivos.findById(envio.getDispositivo().getId()).orElseThrow();

        if (!podeEnviar(envio, dispositivo, agora)) {
            envio.finalizar(Estado.CANCELADO, "VINCULO_OU_SESSAO_INATIVA");
            return true;
        }

        try {
            EnviarPush.Resultado resultado =
                    envio.getReciboId() == null
                            ? transporte.enviar(
                                    dispositivo.getToken(),
                                    envio.getNotificacao().getId(),
                                    envio.getNotificacao().getUsuario().getId())
                            : transporte.consultarRecibo(envio.getReciboId());

            aplicar(envio, dispositivo, resultado, agora);
        } catch (HttpClientErrorException exception) {
            if (exception.getStatusCode().value() == 429) {
                envio.tentarNovamente("LIMITE_EXPO", agora);
            } else {
                envio.finalizar(Estado.FALHOU, "HTTP_" + exception.getStatusCode().value());
            }
        } catch (RuntimeException exception) {
            envio.tentarNovamente("FALHA_TRANSITORIA", agora);
        }

        return true;
    }

    private boolean podeEnviar(
            EnvioPushEntity envio, DispositivoPushEntity dispositivo, Instant agora) {
        return dispositivo.isAtivo()
                && dispositivo.getUsuario().isAtivo()
                && dispositivo.getExpiraEm().isAfter(agora)
                && dispositivo.getVinculo().equals(envio.getVinculo())
                && dispositivo
                        .getUsuario()
                        .getId()
                        .equals(envio.getNotificacao().getUsuario().getId())
                && envio.getNotificacao().getCriadaEm().plus(Duration.ofDays(1)).isAfter(agora);
    }

    private void aplicar(
            EnvioPushEntity envio,
            DispositivoPushEntity dispositivo,
            EnviarPush.Resultado resultado,
            Instant agora) {
        if (resultado.dispositivoInvalido()) {
            dispositivos.desativarSeVinculado(
                    dispositivo.getId(), envio.getVinculo(), UUID.randomUUID());
        }

        if (resultado.confirmado()) {
            envio.finalizar(Estado.ACEITO_PROVEDOR, null);
        } else if (resultado.reciboId() != null) {
            envio.aguardarRecibo(resultado.reciboId(), agora);
        } else if (resultado.definitivo()) {
            envio.finalizar(Estado.FALHOU, resultado.erro());
        } else {
            envio.tentarNovamente(resultado.erro(), agora);
        }
    }
}
