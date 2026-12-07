package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.autenticacao.application.VerificacaoEmailException;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(
        assignableTypes = {VerificacaoEmailController.class, RecuperacaoSenhaController.class})
public class VerificacaoEmailExceptionHandler {

    @ExceptionHandler(VerificacaoEmailException.class)
    public ResponseEntity<ProblemDetail> regra(VerificacaoEmailException exception) {
        var status =
                switch (exception.motivo()) {
                    case CODIGO_INVALIDO -> HttpStatus.valueOf(422);
                    case LIMITE -> HttpStatus.TOO_MANY_REQUESTS;
                    case CONTA_INVALIDA -> HttpStatus.FORBIDDEN;
                };
        var problema = ProblemDetail.forStatusAndDetail(status, exception.getMessage());
        var resposta = ResponseEntity.status(status).cacheControl(CacheControl.noStore());
        if (exception.aguardarSegundos() > 0) {
            problema.setProperty("aguardarSegundos", exception.aguardarSegundos());
            resposta.header("Retry-After", Long.toString(exception.aguardarSegundos()));
        }
        return resposta.body(problema);
    }

    @ExceptionHandler({IllegalStateException.class, MailException.class})
    public ProblemDetail indisponivel(RuntimeException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Não foi possível concluir a solicitação ou enviar o e-mail agora. Tente novamente"
                        + " mais tarde.");
    }
}
