package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity;

import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.Notificacao;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.TipoNotificacao;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.TipoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.entity.UsuarioEntity;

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

import java.time.Instant;
import java.util.UUID;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(
        name = "notificacao",
        indexes =
                @Index(name = "idx_notificacao_usuario_data", columnList = "usuario_id,criada_em"))
public class NotificacaoEntity {

    @Id private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private UsuarioEntity usuario;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoUsuario destinatario;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private TipoNotificacao tipo;

    @Column(name = "referencia_id", nullable = false)
    private UUID referenciaId;

    @Column(nullable = false, length = 100)
    private String titulo;

    @Column(nullable = false, length = 300)
    private String mensagem;

    @Column(name = "criada_em", nullable = false)
    private Instant criadaEm;

    @Column(name = "lida_em")
    private Instant lidaEm;

    public NotificacaoEntity(Notificacao item, UsuarioEntity usuario) {
        this.id = item.id();
        this.usuario = usuario;
        this.destinatario = item.destinatario();
        this.tipo = item.tipo();
        this.referenciaId = item.referenciaId();
        this.titulo = item.titulo();
        this.mensagem = item.mensagem();
        this.criadaEm = item.criadaEm();
    }

    public Notificacao toDomain() {
        return new Notificacao(
                id,
                usuario.getId(),
                destinatario,
                tipo,
                referenciaId,
                titulo,
                mensagem,
                criadaEm,
                lidaEm);
    }
}
