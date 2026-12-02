package br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.ResumoAvaliacoes;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.port.AvaliacaoRepository;
import br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.transaction.AvaliacoesTransacionais;
import br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.web.dto.AvaliacaoRequest;
import br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.web.dto.AvaliacaoResponse;
import br.com.edu.ifpe.mobifix.api.shared.infrastructure.security.IdentidadeAtual;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@Tag(name = "Avaliações", description = "Avaliações verificadas de atendimentos concluídos")
public class AvaliacaoController {

    private final AvaliacoesTransacionais avaliacoes;

    private final IdentidadeAtual identidade;

    public AvaliacaoController(AvaliacoesTransacionais avaliacoes, IdentidadeAtual identidade) {
        this.avaliacoes = avaliacoes;
        this.identidade = identidade;
    }

    @PostMapping("/api/v1/avaliacoes")
    public ResponseEntity<AvaliacaoResponse> criar(@Valid @RequestBody AvaliacaoRequest request) {
        if (request.agendamentoId() == null) {
            throw new IllegalArgumentException("Informe o agendamento.");
        }
        var resposta =
                AvaliacaoResponse.privada(
                        avaliacoes.criar(
                                identidade.firebaseId(),
                                request.agendamentoId(),
                                request.toCommand()));
        return ResponseEntity.created(
                        URI.create("/api/v1/avaliacoes/agendamento/" + resposta.agendamentoId()))
                .body(resposta);
    }

    @PutMapping("/api/v1/avaliacoes/{id}")
    public AvaliacaoResponse editar(
            @PathVariable UUID id, @Valid @RequestBody AvaliacaoRequest request) {
        return AvaliacaoResponse.privada(
                avaliacoes.editar(identidade.firebaseId(), id, request.toCommand()));
    }

    @DeleteMapping("/api/v1/avaliacoes/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        avaliacoes.excluir(identidade.firebaseId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/v1/avaliacoes/agendamento/{id}")
    public AvaliacaoResponse consultar(@PathVariable UUID id) {
        return AvaliacaoResponse.privada(
                avaliacoes.consultarAgendamento(identidade.firebaseId(), id));
    }

    @GetMapping("/api/v1/avaliacoes/me")
    public PaginaResponse minhas(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return pagina(avaliacoes.listarCliente(identidade.firebaseId(), page, size), false);
    }

    @GetMapping("/api/v1/prestadores/me/avaliacoes")
    public PaginaResponse recebidas(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return pagina(
                avaliacoes.listarPrestador(
                        avaliacoes.prestadorAtual(identidade.firebaseId()), page, size),
                false);
    }

    @GetMapping("/api/v1/prestadores/me/avaliacoes/resumo")
    public ResumoAvaliacoes meuResumo() {
        return avaliacoes.resumir(avaliacoes.prestadorAtual(identidade.firebaseId()), null, null);
    }

    @GetMapping("/api/v1/prestadores/{id}/avaliacoes")
    public PaginaResponse publicas(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return pagina(avaliacoes.listarPrestador(id, page, size), true);
    }

    @GetMapping("/api/v1/prestadores/{id}/avaliacoes/resumo")
    @Operation(
            summary = "Resumo completo, com notas gerais e por serviço separadas",
            description =
                    "Os filtros selecionam os atendimentos. Não inclui dados pessoais de clientes."
                            + " Ausência de notas resulta em média nula.")
    public ResumoAvaliacoes resumo(
            @PathVariable UUID id,
            @RequestParam(required = false) Long especialidadeId,
            @RequestParam(required = false) Long tipoVeiculoId) {
        return avaliacoes.resumir(id, especialidadeId, tipoVeiculoId);
    }

    @GetMapping("/api/v1/avaliacoes/resumos")
    public Map<UUID, AvaliacaoRepository.ResumoBasico> resumos(
            @RequestParam List<UUID> prestadorIds) {
        return avaliacoes.resumirPrestadores(prestadorIds);
    }

    private PaginaResponse pagina(AvaliacaoRepository.Pagina pagina, boolean publica) {
        var content =
                pagina.content().stream()
                        .map(item ->
                                publica
                                        ? AvaliacaoResponse.publica(item)
                                        : AvaliacaoResponse.privada(item))
                        .toList();
        return new PaginaResponse(content, pagina.totalElements(), pagina.number(), pagina.size());
    }

    public record PaginaResponse(
            List<AvaliacaoResponse> content, long totalElements, int number, int size) {}
}
