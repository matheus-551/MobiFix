package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.transaction;

import br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.persistence.entity.LimiteRecuperacaoEntity;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;

@Service
public class LimitarRecuperacaoSenha {

    private final EntityManager em;

    public LimitarRecuperacaoSenha(EntityManager em) {
        this.em = em;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public boolean permitir(String email, String origem, Instant agora) {
        boolean ipPermitido = registrar("ip:" + origem, agora, 60, 0);

        return ipPermitido && registrar("email:" + email, agora, 5, 60);
    }

    private boolean registrar(String chave, Instant agora, int limite, int intervalo) {
        String hash = hash(chave);

        em.createNativeQuery(
                        """
                        insert into limite_recuperacao_senha (id, janela, ultimo, tentativas)
                        values (:id, :agora, :anterior, 0) on conflict (id) do nothing
                        """)
                .setParameter("id", hash)
                .setParameter("agora", agora)
                .setParameter("anterior", agora.minusSeconds(61))
                .executeUpdate();

        return em.find(LimiteRecuperacaoEntity.class, hash, LockModeType.PESSIMISTIC_WRITE)
                .registrar(agora, limite, intervalo);
    }

    private String hash(String valor) {
        try {
            return HexFormat.of()
                    .formatHex(
                            MessageDigest.getInstance("SHA-256")
                                    .digest(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 indisponível.", exception);
        }
    }
}
