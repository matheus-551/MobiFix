package br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.persistence.entity;

import br.com.edu.ifpe.mobifix.api.agendamento.infrastructure.persistence.entity.AgendamentoEntity;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.Check;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(
        name = "avaliacao",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uk_avaliacao_agendamento",
                        columnNames = "agendamento_id"),
        indexes = {
            @Index(name = "ix_avaliacao_prestador", columnList = "prestador_id,criado_em,id"),
            @Index(name = "ix_avaliacao_cliente", columnList = "cliente_id,criado_em,id")
        })
@Check(constraints = "nota_geral between 1 and 5")
public class AvaliacaoEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "agendamento_id", nullable = false, updatable = false)
    private AgendamentoEntity agendamento;

    @Column(name = "prestador_id", nullable = false, updatable = false)
    private UUID prestadorId;

    @Column(name = "cliente_id", nullable = false, updatable = false)
    private UUID clienteId;

    @Column(name = "nota_geral", nullable = false)
    private int notaGeral;

    @Column(length = 1000)
    private String comentario;

    @Column(name = "data_atendimento", nullable = false, updatable = false)
    private LocalDate dataAtendimento;

    @Column(name = "tipo_veiculo_id", updatable = false)
    private Long tipoVeiculoId;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    @OneToMany(mappedBy = "avaliacao", cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = 100)
    private List<AvaliacaoServicoEntity> servicos = new ArrayList<>();

    public AvaliacaoEntity(Avaliacao avaliacao, AgendamentoEntity agendamento) {
        this.id = avaliacao.id();
        this.agendamento = agendamento;
        this.prestadorId = avaliacao.prestadorId();
        this.clienteId = avaliacao.clienteId();
        this.dataAtendimento = avaliacao.dataAtendimento();
        this.tipoVeiculoId = avaliacao.tipoVeiculoId();
        this.criadoEm = avaliacao.criadoEm();
        this.notaGeral = avaliacao.notaGeral();
        this.comentario = avaliacao.comentario();
        this.atualizadoEm = avaliacao.atualizadoEm();
        avaliacao
                .servicos()
                .forEach(servico -> servicos.add(new AvaliacaoServicoEntity(this, servico)));
    }

    public void atualizar(Avaliacao avaliacao) {
        this.notaGeral = avaliacao.notaGeral();
        this.comentario = avaliacao.comentario();
        this.atualizadoEm = avaliacao.atualizadoEm();
        var notas =
                avaliacao.servicos().stream()
                        .collect(
                                Collectors.toMap(
                                        Avaliacao.NotaServico::especialidadeId,
                                        Avaliacao.NotaServico::nota));
        for (var servico : servicos) {
            servico.atualizarNota(notas.get(servico.getEspecialidadeId()));
        }
    }

    public Avaliacao toDomain() {
        return new Avaliacao(
                id,
                agendamento.getId(),
                prestadorId,
                clienteId,
                notaGeral,
                comentario,
                dataAtendimento,
                tipoVeiculoId,
                servicos.stream()
                        .map(AvaliacaoServicoEntity::toDomain)
                        .sorted(Comparator.comparing(Avaliacao.NotaServico::especialidadeId))
                        .toList(),
                criadoEm,
                atualizadoEm);
    }
}
