package br.com.edu.ifpe.mobifix.api.usuario.domain.model;

public record FotoPerfil(byte[] conteudo, String tipo) {

    public FotoPerfil {
        conteudo = conteudo.clone();
    }

    @Override
    public byte[] conteudo() {
        return conteudo.clone();
    }
}
