package br.com.edu.ifpe.mobifix.api.agenda.domain.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.MonthDay;
import java.time.YearMonth;
import java.util.Set;

public final class RegraHorarioAgenda {

    private static final Set<MonthDay> FERIADOS_NACIONAIS_FIXOS = Set.of(
            MonthDay.of(1, 1), MonthDay.of(4, 21), MonthDay.of(5, 1),
            MonthDay.of(9, 7), MonthDay.of(10, 12), MonthDay.of(11, 2),
            MonthDay.of(11, 15), MonthDay.of(11, 20), MonthDay.of(12, 25));

    private RegraHorarioAgenda() {
    }

    public static boolean permite(LocalDate data, LocalTime hora) {
        if (data == null || hora == null || feriadoNacional(data)) {
            return false;
        }

        if (data.isAfter(YearMonth.of(2027, 3).atEndOfMonth())) {
            return false;
        }

        DayOfWeek dia = data.getDayOfWeek();
        int fim = dia == DayOfWeek.SATURDAY ? 13 : 17;

        return dia != DayOfWeek.SUNDAY
                && hora.getMinute() == 0
                && hora.getSecond() == 0
                && hora.getNano() == 0
                && hora.getHour() >= 8
                && hora.getHour() <= fim;
    }

    public static boolean feriadoNacional(LocalDate data) {
        return FERIADOS_NACIONAIS_FIXOS.contains(MonthDay.from(data))
                || data.equals(sextaFeiraSanta(data.getYear()));
    }

    private static LocalDate sextaFeiraSanta(int ano) {
        int a = ano % 19;
        int b = ano / 100;
        int c = ano % 100;
        int d = b / 4;
        int e = b % 4;
        int f = (b + 8) / 25;
        int g = (b - f + 1) / 3;
        int h = (19 * a + b - d - g + 15) % 30;
        int i = c / 4;
        int k = c % 4;
        int l = (32 + 2 * e + 2 * i - h - k) % 7;
        int m = (a + 11 * h + 22 * l) / 451;
        int mes = (h + l - 7 * m + 114) / 31;
        int dia = (h + l - 7 * m + 114) % 31 + 1;

        return LocalDate.of(ano, mes, dia).minusDays(2);
    }
}
