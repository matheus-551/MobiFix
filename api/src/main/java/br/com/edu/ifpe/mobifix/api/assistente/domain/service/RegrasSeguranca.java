package br.com.edu.ifpe.mobifix.api.assistente.domain.service;

import java.util.List;

/**
 * Situações de risco são tratadas por regra explícita, nunca pelo modelo estatístico.
 */
public final class RegrasSeguranca {

    public static final String ALERTA = "Atenção: pelo que você descreveu, pode haver risco à sua segurança. "
            + "Se possível, pare o veículo em local seguro e não continue dirigindo. "
            + "Em emergência, ligue 192 (SAMU) ou 193 (Bombeiros).";

    private static final List<String> TERMOS_DE_RISCO = List.of(
            "perdi o freio",
            "sem freio",
            "freio nao funciona",
            "freio nao responde",
            "pedal do freio foi ao fundo",
            "pedal afundou",
            "fumaca no capo",
            "fumaca saindo do capo",
            "cheiro de gasolina",
            "vazando gasolina",
            "vazamento de gasolina",
            "pegando fogo",
            "pegou fogo"
    );

    private RegrasSeguranca() {
    }

    public static boolean contemRisco(String textoNormalizado) {
        for (String termo : TERMOS_DE_RISCO) {
            if (textoNormalizado.contains(termo)) {
                return true;
            }
        }

        return false;
    }
}
