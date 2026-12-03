package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.persistence.entity;

import br.com.edu.ifpe.mobifix.api.autenticacao.domain.model.CodigoEmail;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "codigo_verificacao_email")
public class CodigoEmailEntity {

    @Id
    @Column(name = "firebase_id", length = 128)
    private String firebaseId;

    @Column(length = 254)
    private String email;

    @Column(name = "codigo_hash", length = 64)
    private String hash;

    @Column(length = 36)
    private String nonce;

    @Column(name = "expira_em")
    private Instant expiraEm;

    @Column(name = "reenviar_em")
    private Instant reenviarEm;

    @Column(nullable = false)
    private int tentativas;

    @Column(nullable = false)
    private boolean consumido;

    @Column(name = "janela_hora")
    private Instant janelaHora;

    @Column(name = "envios_hora", nullable = false)
    private int enviosHora;

    private LocalDate dia;

    @Column(name = "envios_dia", nullable = false)
    private int enviosDia;

    public void atualizar(CodigoEmail codigo) {
        this.firebaseId = codigo.firebaseId();
        this.email = codigo.email();
        this.hash = codigo.hash();
        this.nonce = codigo.nonce();
        this.expiraEm = codigo.expiraEm();
        this.reenviarEm = codigo.reenviarEm();
        this.tentativas = codigo.tentativas();
        this.consumido = codigo.consumido();
        this.janelaHora = codigo.janelaHora();
        this.enviosHora = codigo.enviosHora();
        this.dia = codigo.dia();
        this.enviosDia = codigo.enviosDia();
    }

    public CodigoEmail toDomain() {
        return new CodigoEmail(
                firebaseId,
                email,
                hash,
                nonce,
                expiraEm,
                reenviarEm,
                tentativas,
                consumido,
                janelaHora,
                enviosHora,
                dia,
                enviosDia);
    }
}
