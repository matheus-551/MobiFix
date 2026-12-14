package br.com.edu.ifpe.mobifix.api.agenda.application.geracao;

import java.time.Clock;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.UUID;
import br.com.edu.ifpe.mobifix.api.agenda.domain.service.PlanejarAgendaMensal;

public class GerarAgendaMensal {
    private static final YearMonth ULTIMO_MES = YearMonth.of(2027, 3);
    private final GeracaoAgendaMensalPort port;
    private final PlanejarAgendaMensal planejador;
    private final Clock clock;
    public GerarAgendaMensal(GeracaoAgendaMensalPort port, PlanejarAgendaMensal planejador, Clock clock) {
        this.port = port; this.planejador = planejador; this.clock = clock;
    }
    public ResultadoGeracaoMensal executar() {
        YearMonth primeiroMes = YearMonth.now(clock).plusMonths(1);
        YearMonth mesFinal = ULTIMO_MES;
        var prestadores = port.listarPrestadoresElegiveis();
        var falhas = new ArrayList<ResultadoGeracaoMensal.Falha>();
        int criados = 0;
        for (UUID prestadorId : prestadores) {
            try {
                for (YearMonth mes = primeiroMes; !mes.isAfter(mesFinal); mes = mes.plusMonths(1)) {
                    criados += gerar(prestadorId, mes);
                }
            } catch (RuntimeException exception) {
                // Cada prestador e processado em sua propria transacao pelo adaptador.
                falhas.add(new ResultadoGeracaoMensal.Falha(prestadorId, exception.getMessage()));
            }
        }
        return new ResultadoGeracaoMensal(mesFinal, prestadores.size(), criados, falhas);
    }
    public int gerarParaPrestador(UUID prestadorId) {
        int criados = 0;
        YearMonth primeiroMes = YearMonth.now(clock).plusMonths(1);

        for (YearMonth mes = primeiroMes; !mes.isAfter(ULTIMO_MES); mes = mes.plusMonths(1)) {
            criados += gerar(prestadorId, mes);
        }

        return criados;
    }
    private int gerar(UUID prestadorId, YearMonth mes) {
        return port.inserirAusentes(prestadorId, planejador.planejar(prestadorId, mes));
    }
}
