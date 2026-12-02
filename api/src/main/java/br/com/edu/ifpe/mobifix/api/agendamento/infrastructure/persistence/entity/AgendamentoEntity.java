package br.com.edu.ifpe.mobifix.api.agendamento.infrastructure.persistence.entity;

import br.com.edu.ifpe.mobifix.api.agenda.infrastructure.persistence.entity.HorarioAtendimentoEntity;
import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.Agendamento;
import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.StatusAgendamento;
import br.com.edu.ifpe.mobifix.api.catalogo.infrastructure.persistence.entity.EspecialidadeEntity;
import br.com.edu.ifpe.mobifix.api.prestador.infrastructure.persistence.entity.PerfilPrestadorEntity;
import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.entity.UsuarioEntity;
import br.com.edu.ifpe.mobifix.api.veiculo.infrastructure.persistence.entity.VeiculoEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.BatchSize;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(
        name = "agendamento",
        indexes = {
            @Index(name = "ix_agendamento_horario", columnList = "horario_id"),
            @Index(
                    name = "ix_agendamento_cliente_data",
                    columnList = "cliente_id,data,hora_inicio,id"),
            @Index(
                    name = "ix_agendamento_prestador_data",
                    columnList = "prestador_id,data,hora_inicio,id")
        })
public class AgendamentoEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private UsuarioEntity cliente;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prestador_id", nullable = false)
    private PerfilPrestadorEntity prestador;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "veiculo_id", nullable = false)
    private VeiculoEntity veiculo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "horario_id", nullable = false)
    private HorarioAtendimentoEntity horario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "especialidade_id", nullable = false)
    private EspecialidadeEntity especialidade;

    @ManyToMany
    @BatchSize(size = 100)
    @JoinTable(
            name = "agendamento_especialidade",
            joinColumns = @JoinColumn(name = "agendamento_id"),
            inverseJoinColumns = @JoinColumn(name = "especialidade_id"),
            uniqueConstraints =
                    @UniqueConstraint(columnNames = {"agendamento_id", "especialidade_id"}))
    private Set<EspecialidadeEntity> especialidades = new LinkedHashSet<>();

    @Column(name = "descricao_problema", length = 2000)
    private String descricaoProblema;

    @Column(name = "tipo_veiculo_id_historico", updatable = false)
    private Long tipoVeiculoIdHistorico;

    public void definirServicos(Set<EspecialidadeEntity> especialidades, String descricaoProblema) {
        this.especialidades = new LinkedHashSet<>(especialidades);
        this.descricaoProblema = descricaoProblema;
    }

    @Column(nullable = false)
    private LocalDate data;

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime horaInicio;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusAgendamento status;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm;

    @Column(name = "confirmado_em")
    private Instant confirmadoEm;

    @Column(name = "confirmado_por")
    private UUID confirmadoPor;

    @Column(name = "cancelado_em")
    private Instant canceladoEm;

    @Column(name = "cancelado_por")
    private UUID canceladoPor;

    @Column(name = "concluido_em")
    private Instant concluidoEm;

    @Column(name = "concluido_por")
    private UUID concluidoPor;

    @Column(name = "remarcado_em")
    private Instant remarcadoEm;

    @Column(name = "remarcado_por")
    private UUID remarcadoPor;

    public AgendamentoEntity(
            UUID id,
            UsuarioEntity cliente,
            PerfilPrestadorEntity prestador,
            VeiculoEntity veiculo,
            HorarioAtendimentoEntity horario,
            EspecialidadeEntity especialidade,
            LocalDate data,
            LocalTime horaInicio,
            StatusAgendamento status,
            Instant criadoEm) {
        this.id = id;
        this.cliente = cliente;
        this.prestador = prestador;
        this.veiculo = veiculo;
        this.tipoVeiculoIdHistorico = veiculo.getTipoVeiculo().getId();
        this.horario = horario;
        this.especialidade = especialidade;
        this.data = data;
        this.horaInicio = horaInicio;
        this.status = status;
        this.criadoEm = criadoEm;
    }

    public void registrarAlteracao(Agendamento agendamento, HorarioAtendimentoEntity horario) {
        this.horario = horario;
        this.data = agendamento.data();
        this.horaInicio = agendamento.horaInicio();
        this.remarcadoEm = agendamento.remarcadoEm();
        this.remarcadoPor = agendamento.remarcadoPor();
        this.status = agendamento.status();
        this.confirmadoEm = agendamento.confirmadoEm();
        this.confirmadoPor = agendamento.confirmadoPor();
        this.canceladoEm = agendamento.canceladoEm();
        this.canceladoPor = agendamento.canceladoPor();
        this.concluidoEm = agendamento.concluidoEm();
        this.concluidoPor = agendamento.concluidoPor();
    }
}
