package br.com.edu.ifpe.mobifix.api.notificacao.application.port;

import java.util.UUID;

public interface EnviarPush {

    record Resultado(
            String reciboId,
            String erro,
            boolean definitivo,
            boolean dispositivoInvalido,
            boolean confirmado) {

        public static Resultado aguardar(String reciboId) {
            return new Resultado(reciboId, null, false, false, false);
        }

        public static Resultado sucesso() {
            return new Resultado(null, null, true, false, true);
        }

        public static Resultado falha(String erro, boolean definitivo, boolean invalido) {
            return new Resultado(null, erro, definitivo, invalido, false);
        }
    }

    Resultado enviar(String token, UUID notificacaoId, UUID usuarioId);

    Resultado consultarRecibo(String reciboId);
}
