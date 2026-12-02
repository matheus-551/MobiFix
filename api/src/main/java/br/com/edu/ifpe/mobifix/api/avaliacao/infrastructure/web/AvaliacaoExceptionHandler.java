package br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.avaliacao.application.AvaliacaoException;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.sql.SQLException;

@RestControllerAdvice(assignableTypes = AvaliacaoController.class)
public class AvaliacaoExceptionHandler {

    @ExceptionHandler(AvaliacaoException.class)
    public ProblemDetail regra(AvaliacaoException exception) {
        var status =
                switch (exception.motivo()) {
                    case NAO_ENCONTRADO -> HttpStatus.NOT_FOUND;
                    case SEM_PERMISSAO -> HttpStatus.FORBIDDEN;
                    case CONFLITO -> HttpStatus.CONFLICT;
                    case REGRA -> HttpStatus.valueOf(422);
                };
        return ProblemDetail.forStatusAndDetail(status, exception.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail invalido(IllegalArgumentException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, exception.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail validacao(MethodArgumentNotValidException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST, "Revise as notas e os campos informados.");
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ProblemDetail concorrencia(PessimisticLockingFailureException exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.CONFLICT,
                "Este atendimento está sendo alterado. Atualize antes de tentar novamente.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail integridade(DataIntegrityViolationException exception) {
        for (Throwable causa = exception; causa != null; causa = causa.getCause()) {
            if (causa instanceof SQLException sql && "23505".equals(sql.getSQLState())) {
                return ProblemDetail.forStatusAndDetail(
                        HttpStatus.CONFLICT, "Este atendimento já possui uma avaliação.");
            }
        }
        throw exception;
    }
}
