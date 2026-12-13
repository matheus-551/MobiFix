package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.scheduler;

import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.transaction.DespacharPushTransacional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ProcessarPushPendente {

    private static final Logger LOG = LoggerFactory.getLogger(ProcessarPushPendente.class);

    private final DespacharPushTransacional despachar;

    private final boolean habilitado;

    public ProcessarPushPendente(
            DespacharPushTransacional despachar,
            @Value("${app.push.enabled:false}") boolean habilitado,
            @Value("${app.push.access-token:}") String accessToken) {
        if (habilitado && accessToken.isBlank()) {
            throw new IllegalStateException(
                    "Configure EXPO_PUSH_ACCESS_TOKEN antes de habilitar push.");
        }

        this.despachar = despachar;
        this.habilitado = habilitado;
    }

    @Scheduled(fixedDelayString = "${app.push.interval-ms:30000}")
    public void executar() {
        if (!habilitado) {
            return;
        }

        try {
            for (int indice = 0; indice < 10; indice++) {
                if (!despachar.processarProximo()) {
                    break;
                }
            }
        } catch (RuntimeException exception) {
            LOG.warn(
                    "Não foi possível processar a fila push. A próxima execução tentará"
                            + " novamente.");
        }
    }
}
