package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.autenticacao.application.GerenciarVerificacaoEmail;
import br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.transaction.VerificacaoEmailTransacional;
import br.com.edu.ifpe.mobifix.api.shared.infrastructure.security.IdentidadeAtual;

import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/autenticacao/email")
@Tag(
        name = "Verificação de e-mail",
        description = "Código numérico enviado ao endereço da conta Firebase autenticada")
public class VerificacaoEmailController {

    private final VerificacaoEmailTransacional verificacao;

    private final IdentidadeAtual identidade;

    public VerificacaoEmailController(
            VerificacaoEmailTransacional verificacao, IdentidadeAtual identidade) {
        this.verificacao = verificacao;
        this.identidade = identidade;
    }

    @PostMapping("/codigo")
    public GerenciarVerificacaoEmail.Envio solicitar() {
        return verificacao.solicitar(identidade.firebaseId());
    }

    @GetMapping("/codigo")
    public GerenciarVerificacaoEmail.Envio situacao() {
        return verificacao.situacao(identidade.firebaseId());
    }

    @PostMapping("/confirmar")
    public Confirmacao confirmar(@RequestBody ConfirmarCodigo request) {
        verificacao.confirmar(identidade.firebaseId(), request.codigo());
        return new Confirmacao(true);
    }

    public record ConfirmarCodigo(String codigo) {}

    public record Confirmacao(boolean verificado) {}
}
