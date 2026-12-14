package br.com.edu.ifpe.mobifix.api.assistente.domain.service;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Deve produzir exatamente o mesmo resultado da função normalizar() do ml/treinar.py:
 * minúsculas, sem acentos, somente letras a-z, números e espaço simples.
 */
public final class NormalizadorTexto {

    private NormalizadorTexto() {
    }

    public static String normalizar(String texto) {
        if (texto == null) {
            return "";
        }

        String decomposto = Normalizer.normalize(texto.toLowerCase(Locale.ROOT), Normalizer.Form.NFD);
        String semAcentos = decomposto.replaceAll("\\p{Mn}", "");
        String somenteBasico = semAcentos.replaceAll("[^a-z0-9 ]", " ");

        return somenteBasico.replaceAll("\\s+", " ").strip();
    }
}
