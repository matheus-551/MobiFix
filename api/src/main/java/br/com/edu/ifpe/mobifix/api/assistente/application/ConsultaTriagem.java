package br.com.edu.ifpe.mobifix.api.assistente.application;

/**
 * Entrada da triagem. {@code especialidadeId} e {@code tipoVeiculoId} são opcionais e vêm de escolhas
 * que o cliente já fez no chat (botões); quando presentes, valem mais que a interpretação do texto.
 */
public record ConsultaTriagem(
        String mensagem,
        String cidade,
        String uf,
        Long especialidadeId,
        Long tipoVeiculoId
) {

    public ConsultaTriagem(String mensagem, String cidade, String uf) {
        this(mensagem, cidade, uf, null, null);
    }
}
