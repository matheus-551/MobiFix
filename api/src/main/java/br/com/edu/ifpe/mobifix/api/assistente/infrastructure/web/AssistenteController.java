package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.assistente.application.ConsultaTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.LimitadorTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.ResultadoTriagem.PrestadorRecomendado;
import br.com.edu.ifpe.mobifix.api.assistente.application.TriarProblema;
import br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web.dto.TriagemRequest;
import br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web.dto.TriagemResponse;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.PrestadorPublico;
import br.com.edu.ifpe.mobifix.api.prestador.infrastructure.web.dto.PrestadorPublicoResponse.ItemCatalogoResponse;
import br.com.edu.ifpe.mobifix.api.shared.infrastructure.security.IdentidadeAtual;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Exige autenticação Firebase: a regra anyRequest().authenticated() do SecurityConfiguration já cobre
 * esta rota, portanto não é preciso alterar a configuração de segurança.
 */
@RestController
@RequestMapping(value = "/api/v1/assistente", produces = "application/json")
public class AssistenteController {

    private final TriarProblema triarProblema;

    private final LimitadorTriagem limitador;

    private final IdentidadeAtual identidade;

    public AssistenteController(
            TriarProblema triarProblema,
            LimitadorTriagem limitador,
            IdentidadeAtual identidade
    ) {
        this.triarProblema = triarProblema;
        this.limitador = limitador;
        this.identidade = identidade;
    }

    @PostMapping("/triagem")
    public TriagemResponse triar(@Valid @RequestBody TriagemRequest request) {
        limitador.registrar(identidade.firebaseId());

        ResultadoTriagem resultado = triarProblema.executar(new ConsultaTriagem(
                request.mensagem(),
                request.cidade(),
                request.uf(),
                request.especialidadeId(),
                request.tipoVeiculoId()));

        return new TriagemResponse(
                resultado.acao().name(),
                resultado.mensagem(),
                resultado.alerta(),
                resultado.veiculo() == null ? null : converter(resultado.veiculo()),
                resultado.candidatas().stream()
                        .map(c -> new TriagemResponse.CandidataResponse(
                                c.especialidadeId(), c.nome(), c.confianca(), c.perguntas()))
                        .toList(),
                resultado.opcoesVeiculo().stream().map(this::converter).toList(),
                resultado.prestadores().stream().map(this::toResponse).toList()
        );
    }

    private TriagemResponse.PrestadorRecomendadoResponse toResponse(PrestadorRecomendado recomendado) {
        PrestadorPublico prestador = recomendado.prestador();

        return new TriagemResponse.PrestadorRecomendadoResponse(
                prestador.id(),
                prestador.nome(),
                prestador.descricao(),
                prestador.cidade(),
                prestador.uf(),
                converter(prestador.tiposVeiculo()),
                converter(prestador.especialidades()),
                recomendado.mediaGeral(),
                recomendado.quantidadeAvaliacoes(),
                recomendado.comentarios().stream()
                        .map(c -> new TriagemResponse.ComentarioResponse(c.texto(), c.nota(), c.data()))
                        .toList()
        );
    }

    private ItemCatalogoResponse converter(PrestadorPublico.ItemCatalogo item) {
        return new ItemCatalogoResponse(item.id(), item.nome());
    }

    private List<ItemCatalogoResponse> converter(List<PrestadorPublico.ItemCatalogo> itens) {
        return itens.stream().map(this::converter).toList();
    }
}
