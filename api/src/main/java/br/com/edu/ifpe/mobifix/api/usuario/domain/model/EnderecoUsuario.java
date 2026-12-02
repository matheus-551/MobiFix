package br.com.edu.ifpe.mobifix.api.usuario.domain.model;

import java.util.Locale;

public record EnderecoUsuario(
        String logradouro,
        String numero,
        String complemento,
        String bairro,
        String cidade,
        String uf,
        String cep) {

    public EnderecoUsuario {
        logradouro = texto(logradouro, "Logradouro", 200);
        numero = texto(numero, "Número", 20);
        bairro = texto(bairro, "Bairro", 100);
        cidade = texto(cidade, "Cidade", 100);
        uf = texto(uf, "UF", 2).toUpperCase(Locale.ROOT);
        cep = texto(cep, "CEP", 8);
        complemento = complemento == null || complemento.isBlank() ? null : complemento.strip();
        if (complemento != null && complemento.length() > 100) {
            throw new IllegalArgumentException("O complemento deve ter no máximo 100 caracteres.");
        }
        if (!cep.matches("[0-9]{8}")
                || !uf.matches(
                        "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO")) {
            throw new IllegalArgumentException("Informe CEP e UF válidos.");
        }
    }

    private static String texto(String valor, String campo, int limite) {
        if (valor == null || valor.isBlank() || valor.strip().length() > limite) {
            throw new IllegalArgumentException(
                    campo + " é obrigatório e deve ter até " + limite + " caracteres.");
        }
        return valor.strip();
    }
}
