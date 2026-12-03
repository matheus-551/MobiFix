package br.com.edu.ifpe.mobifix.api.autenticacao.domain.model;

import java.time.Instant;
import java.time.LocalDate;

public record CodigoEmail(
        String firebaseId,
        String email,
        String hash,
        String nonce,
        Instant expiraEm,
        Instant reenviarEm,
        int tentativas,
        boolean consumido,
        Instant janelaHora,
        int enviosHora,
        LocalDate dia,
        int enviosDia) {

    public static CodigoEmail vazio(String firebaseId) {
        return new CodigoEmail(
                firebaseId, null, null, null, null, null, 0, false, null, 0, null, 0);
    }

    public CodigoEmail registrarTentativa() {
        return new CodigoEmail(
                firebaseId,
                email,
                hash,
                nonce,
                expiraEm,
                reenviarEm,
                tentativas + 1,
                consumido,
                janelaHora,
                enviosHora,
                dia,
                enviosDia);
    }

    public CodigoEmail consumir() {
        return new CodigoEmail(
                firebaseId,
                email,
                null,
                null,
                expiraEm,
                reenviarEm,
                tentativas,
                true,
                janelaHora,
                enviosHora,
                dia,
                enviosDia);
    }
}
