package br.com.edu.ifpe.mobifix.api.usuario.domain.port;

import br.com.edu.ifpe.mobifix.api.usuario.domain.model.EnderecoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.FotoPerfil;

import java.util.Optional;
import java.util.UUID;

public interface DadosPerfilRepository {

    Optional<EnderecoUsuario> buscarEndereco(UUID usuarioId);

    void salvarEndereco(String firebaseId, EnderecoUsuario endereco);

    Optional<FotoPerfil> buscarFoto(UUID usuarioId);

    Optional<FotoPerfil> buscarFotoPublica(UUID prestadorId);

    void salvarFoto(String firebaseId, FotoPerfil foto);

    void removerFoto(String firebaseId);
}
