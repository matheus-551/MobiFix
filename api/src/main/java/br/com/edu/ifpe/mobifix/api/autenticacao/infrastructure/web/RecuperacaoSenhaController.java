package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.autenticacao.application.RecuperarSenha;
import br.com.edu.ifpe.mobifix.api.autenticacao.domain.port.RecuperacaoSenhaPort;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;

@RestController
@RequestMapping("/api/v1/autenticacao/senha")
public class RecuperacaoSenhaController {

    private final RecuperarSenha recuperar;

    public RecuperacaoSenhaController(
            RecuperacaoSenhaPort port, @Qualifier("agendaClock") Clock clock) {
        this.recuperar = new RecuperarSenha(port, clock);
    }

    @PostMapping("/recuperar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void solicitar(@Valid @RequestBody Solicitacao request, HttpServletRequest http) {
        recuperar.solicitar(request.email(), http.getRemoteAddr());
    }

    public record Solicitacao(@NotBlank @Email @Size(max = 254) String email) {}
}
