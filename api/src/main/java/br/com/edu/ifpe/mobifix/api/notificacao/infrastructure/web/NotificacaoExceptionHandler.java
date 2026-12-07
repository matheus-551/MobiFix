package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.notificacao.application.NotificacaoException;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = NotificacaoController.class)
public class NotificacaoExceptionHandler {

    @ExceptionHandler(NotificacaoException.class)
    public ProblemDetail regra(NotificacaoException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatusCode.valueOf(exception.status()), exception.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail conflito(DataIntegrityViolationException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatusCode.valueOf(409),
                "A instalação foi atualizada por outra requisição. Tente novamente.");
    }
}
