package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(
        name = "envio_push",
        indexes = @Index(name = "idx_envio_push_pendente", columnList = "estado,proxima_tentativa"))
public class EnvioPushEntity {

    public enum Estado {
        PENDENTE,
        RECIBO_PENDENTE,
        ACEITO_PROVEDOR,
        CANCELADO,
        FALHOU
    }

    @Id private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "notificacao_id", nullable = false)
    private NotificacaoEntity notificacao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dispositivo_id", nullable = false)
    private DispositivoPushEntity dispositivo;

    @Column(nullable = false)
    private UUID vinculo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private Estado estado;

    @Column(nullable = false)
    private int tentativas;

    @Column(name = "proxima_tentativa", nullable = false)
    private Instant proximaTentativa;

    @Column(name = "recibo_id", length = 100)
    private String reciboId;

    @Column(name = "codigo_erro", length = 80)
    private String codigoErro;

    public EnvioPushEntity(NotificacaoEntity notificacao, DispositivoPushEntity dispositivo) {
        this.id = UUID.randomUUID();
        this.notificacao = notificacao;
        this.dispositivo = dispositivo;
        this.vinculo = dispositivo.getVinculo();
        this.estado = Estado.PENDENTE;
        this.proximaTentativa = notificacao.getCriadaEm();
    }

    public void aguardarRecibo(String id, Instant agora) {
        this.reciboId = id;
        this.estado = Estado.RECIBO_PENDENTE;
        this.tentativas = 0;
        this.proximaTentativa = agora.plus(Duration.ofMinutes(15));
    }

    public void finalizar(Estado estado, String erro) {
        this.estado = estado;
        this.codigoErro = erro;
    }

    public void tentarNovamente(String erro, Instant agora) {
        this.tentativas++;
        this.codigoErro = erro;

        if (tentativas >= 8) {
            this.estado = Estado.FALHOU;
            return;
        }

        long segundos = Math.min(3600, 30L << tentativas);
        this.proximaTentativa = agora.plusSeconds(segundos);
    }
}
