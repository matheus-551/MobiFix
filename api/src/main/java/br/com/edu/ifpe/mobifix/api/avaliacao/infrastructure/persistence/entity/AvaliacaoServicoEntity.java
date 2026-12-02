package br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.persistence.entity;

import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.Check;

import java.util.UUID;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(
        name = "avaliacao_servico",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uk_avaliacao_servico",
                        columnNames = {"avaliacao_id", "especialidade_id"}),
        indexes =
                @Index(
                        name = "ix_avaliacao_servico_especialidade",
                        columnList = "especialidade_id,avaliacao_id"))
@Check(constraints = "nota between 1 and 5")
public class AvaliacaoServicoEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "avaliacao_id", nullable = false)
    private AvaliacaoEntity avaliacao;

    @Column(name = "especialidade_id", nullable = false)
    private Long especialidadeId;

    @Column(name = "nome_servico", nullable = false, length = 150)
    private String nome;

    @Column(nullable = false)
    private int nota;

    public AvaliacaoServicoEntity(AvaliacaoEntity avaliacao, Avaliacao.NotaServico servico) {
        this.id = UUID.randomUUID();
        this.avaliacao = avaliacao;
        this.especialidadeId = servico.especialidadeId();
        this.nome = servico.nome();
        this.nota = servico.nota();
    }

    public void atualizarNota(int nota) {
        this.nota = nota;
    }

    public Avaliacao.NotaServico toDomain() {
        return new Avaliacao.NotaServico(especialidadeId, nome, nota);
    }
}
