package br.com.edu.ifpe.mobifix.api.shared.infrastructure.security;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Set;

@Component
public class FirebaseAdminTokenVerifier implements VerificadorTokenFirebase {

    private final ObjectProvider<FirebaseAuth> firebaseAuth;

    private final Clock clock;

    public FirebaseAdminTokenVerifier(
            ObjectProvider<FirebaseAuth> firebaseAuth, @Qualifier("agendaClock") Clock clock) {
        this.firebaseAuth = firebaseAuth;
        this.clock = clock;
    }

    @Override
    public String verificar(String token) {
        final FirebaseAuth auth;
        try {
            auth = firebaseAuth.getObject();
        } catch (RuntimeException ex) {
            throw new AuthenticationServiceException("Serviço de autenticação indisponível.");
        }
        try {
            // Além de assinatura, projeto e validade, verifica revogação e usuário desabilitado.
            var validado = auth.verifyIdToken(token, true);
            var authTime = validado.getClaims().get("auth_time");
            if (!(authTime instanceof Number instante)) {
                throw new BadCredentialsException("Token sem instante de autenticação.");
            }
            var loginEm = Instant.ofEpochSecond(instante.longValue());
            if (loginEm.isAfter(clock.instant().plusSeconds(60))) {
                throw new BadCredentialsException("Instante de autenticação inválido.");
            }
            if (!clock.instant().isBefore(loginEm.plus(Duration.ofHours(5)))) {
                throw new SessaoExpiradaException();
            }
            return validado.getUid();
        } catch (FirebaseAuthException ex) {
            String code = String.valueOf(ex.getAuthErrorCode());
            if (Set.of(
                            "EXPIRED_ID_TOKEN",
                            "INVALID_ID_TOKEN",
                            "REVOKED_ID_TOKEN",
                            "USER_DISABLED",
                            "USER_NOT_FOUND")
                    .contains(code)) {
                throw new BadCredentialsException("Token Firebase inválido.");
            }
            throw new AuthenticationServiceException("Não foi possível validar a autenticação.");
        } catch (IllegalArgumentException ex) {
            throw new BadCredentialsException("Token Firebase inválido.");
        } catch (BadCredentialsException ex) {
            throw ex;
        } catch (RuntimeException ex) {
            // Falha de configuração ou acesso ao serviço não deve parecer token inválido.
            throw new AuthenticationServiceException("Serviço de autenticação indisponível.");
        }
    }
}
