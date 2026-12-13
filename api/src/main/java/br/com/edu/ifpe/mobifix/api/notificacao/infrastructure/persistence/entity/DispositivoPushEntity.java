package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity;

import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.entity.UsuarioEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
        name = "dispositivo_push",
        indexes = @Index(name = "idx_dispositivo_usuario", columnList = "usuario_id"))
public class DispositivoPushEntity {

    @Id private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private UsuarioEntity usuario;

    @Column(name = "segredo_hash", nullable = false, length = 64)
    private String segredoHash;

    @Column(nullable = false, unique = true, length = 250)
    private String token;

    @Column(nullable = false)
    private UUID vinculo;

    @Column(name = "expira_em", nullable = false)
    private Instant expiraEm;

    @Column(nullable = false)
    private boolean ativo;

    public DispositivoPushEntity(
            UUID id, UsuarioEntity usuario, String segredoHash, String token, Instant expiraEm) {
        this.id = id;
        this.segredoHash = segredoHash;
        atualizar(usuario, token, expiraEm);
    }

    public void atualizar(UsuarioEntity usuario, String token, Instant expiraEm) {
        if (this.usuario == null
                || !this.usuario.getId().equals(usuario.getId())
                || !token.equals(this.token)
                || !ativo) {
            this.vinculo = UUID.randomUUID();
        }

        this.usuario = usuario;
        this.token = token;
        this.expiraEm = expiraEm;
        this.ativo = true;
    }

    public void liberarToken() {
        desativar();
        this.token = "revogado:" + UUID.randomUUID();
    }

    public void desativar() {
        this.ativo = false;
        this.vinculo = UUID.randomUUID();
    }
}
