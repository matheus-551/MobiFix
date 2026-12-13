package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.adapter;

import br.com.edu.ifpe.mobifix.api.autenticacao.domain.port.RecuperacaoSenhaPort;
import br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.transaction.LimitarRecuperacaoSenha;
import br.com.edu.ifpe.mobifix.api.shared.infrastructure.email.EmailMobifix;

import com.google.firebase.auth.AuthErrorCode;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.web.util.UriUtils;
import java.nio.charset.StandardCharsets;

import java.net.URI;
import java.time.Instant;

@Component
public class RecuperacaoSenhaAdapter implements RecuperacaoSenhaPort {

    private final LimitarRecuperacaoSenha limite;

    private final ObjectProvider<FirebaseAuth> firebase;

    private final EmailMobifix mail;

    private final String webUrl;

    public RecuperacaoSenhaAdapter(
            LimitarRecuperacaoSenha limite,
            ObjectProvider<FirebaseAuth> firebase,
            EmailMobifix mail,
            @Value("${app.web-url:}") String webUrl) {
        this.limite = limite;
        this.firebase = firebase;
        this.mail = mail;
        this.webUrl = webUrl.strip().replaceAll("/+$", "");
    }

    @Override
    public boolean permitir(String email, String origem, Instant agora) {
        return limite.permitir(email, origem, agora);
    }

    @Override
    public void enviarLink(String email) {
        URI base = URI.create(webUrl);

        if (!("https".equals(base.getScheme()) || "http".equals(base.getScheme()))
                || base.getHost() == null
                || base.getUserInfo() != null
                || base.getQuery() != null
                || base.getFragment() != null
                || !(base.getPath().isEmpty() || base.getPath().equals("/"))) {
            throw new IllegalStateException("Configure WEB_APP_URL com a origem do frontend.");
        }

        try {
            String gerado = firebase.getObject().generatePasswordResetLink(email);

            String codigo =
                    UriComponentsBuilder.fromUriString(gerado)
                            .build()
                            .getQueryParams()
                            .getFirst("oobCode");

            if (codigo == null || codigo.isBlank()) {
                throw new IllegalStateException("Firebase não retornou um código de recuperação.");
            }

            String link =
                    UriComponentsBuilder.fromUriString(webUrl)
                            .path("/auth/acao")
                            .queryParam("mode", "resetPassword")
                            .queryParam("oobCode", UriUtils.decode(codigo, StandardCharsets.UTF_8))
                            .build()
                            .encode()
                            .toUriString();

            mail.recuperarSenha(email, link);
        } catch (FirebaseAuthException exception) {
            if (exception.getAuthErrorCode() != AuthErrorCode.USER_NOT_FOUND) {
                throw new IllegalStateException(
                        "Recuperação temporariamente indisponível.", exception);
            }
        }
    }
}
