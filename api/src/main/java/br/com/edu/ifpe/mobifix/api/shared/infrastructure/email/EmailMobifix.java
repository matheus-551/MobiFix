package br.com.edu.ifpe.mobifix.api.shared.infrastructure.email;

import jakarta.mail.MessagingException;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;

@Component
public class EmailMobifix {

    private final ObjectProvider<JavaMailSender> mail;

    private final String remetente;

    private final String smtpHost;

    public EmailMobifix(
            ObjectProvider<JavaMailSender> mail,
            @Value("${app.email-verification.from:}") String remetente,
            @Value("${spring.mail.host:}") String smtpHost) {
        this.mail = mail;
        this.remetente = remetente;
        this.smtpHost = smtpHost;
    }

    public void codigo(String email, String codigo) {
        enviar(
                email,
                "MobiFix: código de verificação do e-mail",
                "Verifique seu e-mail",
                "Seu código é: "
                        + codigo
                        + ". Ele vale por 10 minutos e só pode ser usado uma vez.",
                "<p>Digite este código no MobiFix para confirmar seu e-mail:</p><p"
                    + " style=\"font-size:32px;letter-spacing:8px;font-weight:bold;color:#f97316\">"
                        + HtmlUtils.htmlEscape(codigo)
                        + "</p>"
                        + "<p>Válido por 10 minutos. Não compartilhe este código.</p>");
    }

    public void recuperarSenha(String email, String link) {
        String seguro = HtmlUtils.htmlEscape(link);

        enviar(
                email,
                "MobiFix: redefina sua senha",
                "Redefina sua senha",
                "Acesse este link para criar uma nova senha: " + link,
                "<p>Recebemos uma solicitação para redefinir sua senha.</p>"
                        + "<p style=\"margin:28px 0\"><a href=\""
                        + seguro
                        + "\" style=\"background:#f97316;color:#fff;padding:14px"
                        + " 24px;border-radius:8px;text-decoration:none;font-weight:bold\">Criar"
                        + " nova senha</a></p><p>Se o botão não abrir, copie e cole este endereço"
                        + " no navegador:</p><p style=\"word-break:break-all;font-size:12px\">"
                        + seguro
                        + "</p>");
    }

    private void enviar(
            String destinatario, String assunto, String titulo, String texto, String conteudo) {
        JavaMailSender sender = mail.getIfAvailable();

        if (sender == null || smtpHost.isBlank() || remetente.isBlank()) {
            throw new IllegalStateException("Configure o envio de e-mails por SMTP.");
        }

        try {
            var mensagem = sender.createMimeMessage();

            var helper = new MimeMessageHelper(mensagem, true, StandardCharsets.UTF_8.name());

            helper.setFrom(remetente, "MobiFix");
            helper.setTo(destinatario);
            helper.setSubject(assunto);
            String rodape = "Se você não solicitou esta ação, ignore esta mensagem.";

            String html =
                    """
                    <!doctype html><html lang="pt-BR"><head><meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width,initial-scale=1"></head>
                    <body style="margin:0;background:#f3f4f6;font-family:Arial,sans-serif;color:#1f2937">
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0"><tr>
                    <td align="center" style="padding:32px 12px"><table role="presentation" width="100%%"
                    style="max-width:560px;background:#fff;border-radius:12px;border-top:5px solid #f97316"
                    cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:28px 24px">
                    <img src="cid:logo-mobifix" alt="Logo MobiFix" width="88" height="88">
                    <div style="font-size:28px;font-weight:bold;color:#f97316;margin-top:8px">MobiFix</div>
                    </td></tr><tr><td style="padding:0 28px 28px;line-height:1.6">
                    <h1 style="font-size:22px;text-align:center">%s</h1>%s
                    <hr style="border:0;border-top:1px solid #e5e7eb;margin-top:28px">
                    <p style="font-size:12px;color:#6b7280">%s</p>
                    </td></tr></table><p style="font-size:12px;color:#6b7280">MobiFix · Serviços automotivos</p>
                    </td></tr></table></body></html>
                    """
                            .formatted(HtmlUtils.htmlEscape(titulo), conteudo, rodape);

            helper.setText(texto + "\n\n" + rodape, html);
            helper.addInline("logo-mobifix", new ClassPathResource("email/logo.png"), "image/png");
            mensagem.saveChanges();
            sender.send(mensagem);
        } catch (MessagingException | java.io.UnsupportedEncodingException exception) {
            throw new IllegalStateException("Não foi possível preparar o e-mail.", exception);
        }
    }
}
