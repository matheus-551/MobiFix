package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.assistente.application.LimiteTriagemExcedidoException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = AssistenteController.class)
public class AssistenteExceptionHandler {

    @ExceptionHandler(LimiteTriagemExcedidoException.class)
    public ResponseEntity<ProblemDetail> limite(LimiteTriagemExcedidoException exception) {
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(
                HttpStatus.TOO_MANY_REQUESTS,
                exception.getMessage()
        );

        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header("Retry-After", Long.toString(exception.aguardarSegundos()))
                .body(problema);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail invalido(IllegalArgumentException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, exception.getMessage());
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    public ProblemDetail corpoInvalido(Exception exception) {
        return ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST,
                "Descreva o problema em até 500 caracteres e informe uma UF válida, se quiser filtrar."
        );
    }
}
