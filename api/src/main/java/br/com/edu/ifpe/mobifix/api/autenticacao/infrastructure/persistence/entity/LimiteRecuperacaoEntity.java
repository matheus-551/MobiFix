package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.NoArgsConstructor;

import java.time.Duration;
import java.time.Instant;

@Entity
@Table(name = "limite_recuperacao_senha")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LimiteRecuperacaoEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false)
    private Instant janela;

    @Column(nullable = false)
    private Instant ultimo;

    @Column(nullable = false)
    private int tentativas;

    public boolean registrar(Instant agora, int limite, int intervaloSegundos) {
        if (!agora.isBefore(janela.plus(Duration.ofHours(1)))) {
            janela = agora;
            tentativas = 0;
        }

        if (tentativas >= limite || agora.isBefore(ultimo.plusSeconds(intervaloSegundos))) {
            return false;
        }

        ultimo = agora;
        tentativas++;
        return true;
    }
}
