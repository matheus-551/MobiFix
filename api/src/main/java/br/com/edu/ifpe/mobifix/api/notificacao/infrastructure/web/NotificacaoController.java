package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.Notificacao;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.PaginaNotificacoes;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.transaction.NotificacoesTransacionais;
import br.com.edu.ifpe.mobifix.api.shared.infrastructure.security.IdentidadeAtual;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.UUID;

@Tag(name = "Notificações", description = "Histórico privado e registro de aparelhos Android")
@RestController
@RequestMapping(value = "/api/v1/notificacoes", produces = "application/json")
public class NotificacaoController {

    private final NotificacoesTransacionais notificacoes;

    private final IdentidadeAtual identidade;

    public NotificacaoController(
            NotificacoesTransacionais notificacoes, IdentidadeAtual identidade) {
        this.notificacoes = notificacoes;
        this.identidade = identidade;
    }

    @ModelAttribute
    public void impedirCache(HttpServletResponse resposta) {
        resposta.setHeader("Cache-Control", "no-store");
    }

    @GetMapping("/me")
    public PaginaNotificacoes listar(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return notificacoes.listar(identidade.firebaseId(), page, size);
    }

    @GetMapping("/me/{id}")
    public Notificacao consultar(@PathVariable UUID id) {
        return notificacoes.consultar(identidade.firebaseId(), id);
    }

    @PutMapping("/me/{id}/lida")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void marcarLida(@PathVariable UUID id) {
        notificacoes.marcarLida(identidade.firebaseId(), id);
    }

    @PutMapping("/me/dispositivos/{instalacaoId}")
    public VinculoDispositivo registrar(
            @PathVariable UUID instalacaoId, @Valid @RequestBody RegistrarDispositivo request) {
        UUID vinculo =
                notificacoes.registrarDispositivo(
                        identidade.firebaseId(),
                        instalacaoId,
                        request.segredo(),
                        request.token(),
                        request.expiraEm());

        return new VinculoDispositivo(vinculo);
    }

    @PostMapping("/me/dispositivos/{instalacaoId}/desvincular")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remover(
            @PathVariable UUID instalacaoId, @Valid @RequestBody DesvincularDispositivo request) {
        notificacoes.removerDispositivo(identidade.firebaseId(), instalacaoId, request.segredo());
    }

    @Operation(
            summary = "Revogar o vínculo do aparelho",
            description =
                    "Exige o segredo da instalação e o vínculo atual. Permite logout após expirar a"
                        + " sessão; não retorna dados da conta.")
    @PostMapping("/dispositivos/{instalacaoId}/revogar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revogar(
            @PathVariable UUID instalacaoId, @Valid @RequestBody RevogarDispositivo request) {
        notificacoes.revogarDispositivo(instalacaoId, request.segredo(), request.vinculo());
    }

    public record VinculoDispositivo(UUID vinculo) {}

    public record RevogarDispositivo(
            @NotNull @Pattern(regexp = "[a-f0-9]{64}") String segredo, @NotNull UUID vinculo) {}

    public record RegistrarDispositivo(
            @NotNull @Pattern(regexp = "[a-f0-9]{64}") String segredo,
            @NotNull @Size(max = 250) String token,
            @NotNull Instant expiraEm) {}

    public record DesvincularDispositivo(
            @NotNull @Pattern(regexp = "[a-f0-9]{64}") String segredo) {}
}
