package br.com.edu.ifpe.mobifix.api.autenticacao.application;

import br.com.edu.ifpe.mobifix.api.autenticacao.domain.model.CodigoEmail;
import br.com.edu.ifpe.mobifix.api.autenticacao.domain.port.VerificacaoEmailPort;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Objects;

public class GerenciarVerificacaoEmail {

    private final VerificacaoEmailPort port;

    private final Clock clock;

    public GerenciarVerificacaoEmail(VerificacaoEmailPort port, Clock clock) {
        this.port = port;
        this.clock = clock;
    }

    public Envio solicitar(String firebaseId) {
        var atual = port.bloquear(firebaseId);
        var conta = contaValida(firebaseId);
        if (conta.verificado()) {
            port.salvar(atual.consumir());
            return new Envio(true, null, null);
        }
        var agora = clock.instant().truncatedTo(ChronoUnit.MICROS);
        var dia = LocalDate.ofInstant(agora, ZoneOffset.UTC);
        var novaHora =
                atual.janelaHora() == null || !agora.isBefore(atual.janelaHora().plusSeconds(3600));
        var enviosHora = novaHora ? 0 : atual.enviosHora();
        var enviosDia = dia.equals(atual.dia()) ? atual.enviosDia() : 0;
        if (atual.reenviarEm() != null && agora.isBefore(atual.reenviarEm())) {
            throw limite("Aguarde antes de solicitar outro código.", agora, atual.reenviarEm());
        }
        if (enviosDia >= 10) {
            throw limite(
                    "Limite diário de envios atingido. Tente novamente amanhã.",
                    agora,
                    dia.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant());
        }
        if (enviosHora >= 5) {
            throw limite(
                    "Limite de envios por hora atingido.",
                    agora,
                    atual.janelaHora().plusSeconds(3600));
        }
        var codigo = novoCodigo(atual);
        var nonce = port.gerarNonce();
        var hash = port.proteger(firebaseId, conta.email(), nonce, codigo);
        var novo =
                new CodigoEmail(
                        firebaseId,
                        conta.email(),
                        hash,
                        nonce,
                        agora.plusSeconds(600),
                        agora.plusSeconds(60),
                        0,
                        false,
                        novaHora ? agora : atual.janelaHora(),
                        enviosHora + 1,
                        dia,
                        enviosDia + 1);
        port.salvar(novo);
        port.enviar(conta.email(), codigo);
        return situacaoDoCodigo(novo, agora);
    }

    public Envio situacao(String firebaseId) {
        var atual = port.bloquear(firebaseId);
        var conta = contaValida(firebaseId);
        return conta.verificado()
                ? new Envio(true, null, null)
                : situacaoDoCodigo(atual, clock.instant());
    }

    public void confirmar(String firebaseId, String codigo) {
        var atual = port.bloquear(firebaseId);
        var conta = contaValida(firebaseId);
        if (conta.verificado()) {
            port.salvar(atual.consumir());
            return;
        }
        if (atual.consumido()
                || atual.hash() == null
                || atual.expiraEm() == null
                || !clock.instant().isBefore(atual.expiraEm())
                || !Objects.equals(conta.email(), atual.email())
                || atual.tentativas() >= 5) {
            throw invalido();
        }
        var tentativa = atual.registrarTentativa();
        port.salvar(tentativa);
        if (codigo == null
                || !codigo.matches("[0-9]{6}")
                || !port.corresponde(
                        atual.hash(),
                        port.proteger(firebaseId, conta.email(), atual.nonce(), codigo))) {
            throw invalido();
        }
        port.marcarVerificado(firebaseId, atual.email());
        port.salvar(tentativa.consumir());
    }

    private Envio situacaoDoCodigo(CodigoEmail codigo, Instant agora) {
        var proximoEnvio = codigo.reenviarEm();
        if (codigo.enviosHora() >= 5 && codigo.janelaHora() != null) {
            var fimJanela = codigo.janelaHora().plusSeconds(3600);
            if (agora.isBefore(fimJanela)
                    && (proximoEnvio == null || proximoEnvio.isBefore(fimJanela))) {
                proximoEnvio = fimJanela;
            }
        }
        var hoje = LocalDate.ofInstant(agora, ZoneOffset.UTC);
        if (codigo.enviosDia() >= 10 && hoje.equals(codigo.dia())) {
            var amanha = hoje.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
            if (proximoEnvio == null || proximoEnvio.isBefore(amanha)) {
                proximoEnvio = amanha;
            }
        }
        return new Envio(false, codigo.expiraEm(), proximoEnvio);
    }

    private String novoCodigo(CodigoEmail anterior) {
        for (int tentativa = 0; tentativa < 5; tentativa++) {
            var codigo = port.gerarCodigo();
            if (anterior.hash() == null
                    || !port.corresponde(
                            anterior.hash(),
                            port.proteger(
                                    anterior.firebaseId(),
                                    anterior.email(),
                                    anterior.nonce(),
                                    codigo))) {
                return codigo;
            }
        }
        throw new IllegalStateException("Não foi possível gerar um novo código.");
    }

    private VerificacaoEmailPort.Conta contaValida(String firebaseId) {
        var conta = port.consultarConta(firebaseId);
        if (conta.desabilitado() || conta.email() == null || conta.email().isBlank()) {
            throw new VerificacaoEmailException(
                    VerificacaoEmailException.Motivo.CONTA_INVALIDA,
                    "Esta conta não permite verificar o e-mail.");
        }
        return conta;
    }

    private VerificacaoEmailException limite(String mensagem, Instant agora, Instant liberarEm) {
        var segundos = Math.max(1, Duration.between(agora, liberarEm).toSeconds() + 1);
        return new VerificacaoEmailException(
                VerificacaoEmailException.Motivo.LIMITE, mensagem, segundos);
    }

    private VerificacaoEmailException invalido() {
        return new VerificacaoEmailException(
                VerificacaoEmailException.Motivo.CODIGO_INVALIDO,
                "Código inválido, expirado ou sem tentativas disponíveis. Solicite outro código"
                        + " quando permitido.");
    }

    public record Envio(boolean verificado, Instant expiraEm, Instant reenviarEm) {}
}
