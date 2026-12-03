package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.adapter;

import br.com.edu.ifpe.mobifix.api.autenticacao.application.VerificacaoEmailException;
import br.com.edu.ifpe.mobifix.api.autenticacao.domain.model.CodigoEmail;
import br.com.edu.ifpe.mobifix.api.autenticacao.domain.port.VerificacaoEmailPort;
import br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.persistence.entity.CodigoEmailEntity;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.UserRecord;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

@Component
@Transactional(propagation = Propagation.MANDATORY, noRollbackFor = VerificacaoEmailException.class)
public class VerificacaoEmailAdapter implements VerificacaoEmailPort {

    private final EntityManager entityManager;

    private final ObjectProvider<FirebaseAuth> firebase;

    private final ObjectProvider<JavaMailSender> mail;

    private final String segredo;

    private final String remetente;

    private final String smtpHost;

    private final SecureRandom random = new SecureRandom();

    public VerificacaoEmailAdapter(
            EntityManager entityManager,
            ObjectProvider<FirebaseAuth> firebase,
            ObjectProvider<JavaMailSender> mail,
            @Value("${app.email-verification.secret:}") String segredo,
            @Value("${app.email-verification.from:}") String remetente,
            @Value("${spring.mail.host:}") String smtpHost) {
        this.entityManager = entityManager;
        this.firebase = firebase;
        this.mail = mail;
        this.segredo = segredo;
        this.remetente = remetente;
        this.smtpHost = smtpHost;
    }

    @Override
    public CodigoEmail bloquear(String firebaseId) {
        entityManager
                .createNativeQuery(
                        """
                        insert into codigo_verificacao_email (firebase_id, tentativas, consumido, envios_hora, envios_dia)
                        values (:uid, 0, false, 0, 0) on conflict (firebase_id) do nothing
                        """)
                .setParameter("uid", firebaseId)
                .executeUpdate();
        return entityManager
                .find(CodigoEmailEntity.class, firebaseId, LockModeType.PESSIMISTIC_WRITE)
                .toDomain();
    }

    @Override
    public void salvar(CodigoEmail codigo) {
        entityManager.find(CodigoEmailEntity.class, codigo.firebaseId()).atualizar(codigo);
        entityManager.flush();
    }

    @Override
    public Conta consultarConta(String firebaseId) {
        try {
            var conta = firebaseAuth().getUser(firebaseId);
            return new Conta(conta.getEmail(), conta.isEmailVerified(), conta.isDisabled());
        } catch (FirebaseAuthException exception) {
            throw new IllegalStateException("Não foi possível consultar a conta no Firebase.");
        }
    }

    @Override
    public void marcarVerificado(String firebaseId, String emailEsperado) {
        var conta = consultarConta(firebaseId);
        if (conta.desabilitado() || !Objects.equals(conta.email(), emailEsperado)) {
            throw new VerificacaoEmailException(
                    VerificacaoEmailException.Motivo.CONTA_INVALIDA,
                    "A conta foi alterada. Solicite um novo código para o e-mail atual.");
        }
        try {
            firebaseAuth()
                    .updateUser(
                            new UserRecord.UpdateRequest(firebaseId)
                                    .setEmail(emailEsperado)
                                    .setEmailVerified(true));
        } catch (FirebaseAuthException exception) {
            throw new IllegalStateException("Não foi possível confirmar o e-mail no Firebase.");
        }
    }

    private FirebaseAuth firebaseAuth() {
        try {
            return firebase.getObject();
        } catch (RuntimeException exception) {
            throw new IllegalStateException("Serviço Firebase indisponível.");
        }
    }

    @Override
    public String gerarCodigo() {
        return String.format(Locale.ROOT, "%06d", random.nextInt(1000000));
    }

    @Override
    public String gerarNonce() {
        return UUID.randomUUID().toString();
    }

    @Override
    public String proteger(String firebaseId, String email, String nonce, String codigo) {
        if (segredo.length() < 32) {
            throw new IllegalStateException("Configure o segredo de verificação de e-mail.");
        }
        try {
            var mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(segredo.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            var valor = firebaseId + "\n" + email + "\n" + nonce + "\n" + codigo;
            return HexFormat.of().formatHex(mac.doFinal(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("Não foi possível proteger o código de verificação.");
        }
    }

    @Override
    public boolean corresponde(String hash, String recebido) {
        return MessageDigest.isEqual(
                hash.getBytes(StandardCharsets.UTF_8), recebido.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public void enviar(String email, String codigo) {
        if (smtpHost.isBlank() || remetente.isBlank()) {
            throw new IllegalStateException("Configure o envio de e-mails por SMTP.");
        }
        var mensagem = new SimpleMailMessage();
        mensagem.setFrom(remetente);
        mensagem.setTo(email);
        mensagem.setSubject("MobiFix: código de verificação do e-mail");
        mensagem.setText(
                "Seu código de verificação do MobiFix é: "
                        + codigo
                        + "\n\n"
                        + "Ele é válido por 10 minutos e só pode ser usado uma vez.\n"
                        + "Não compartilhe este código. Se você não solicitou, ignore esta"
                        + " mensagem.");
        var sender = mail.getIfAvailable();
        if (sender == null) {
            throw new IllegalStateException("Envio SMTP não configurado.");
        }
        sender.send(mensagem);
    }
}
