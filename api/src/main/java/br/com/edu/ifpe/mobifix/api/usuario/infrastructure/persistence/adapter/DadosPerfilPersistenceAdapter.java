package br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.adapter;

import br.com.edu.ifpe.mobifix.api.usuario.application.exception.UsuarioInativoException;
import br.com.edu.ifpe.mobifix.api.usuario.application.exception.UsuarioNaoEncontradoException;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.EnderecoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.FotoPerfil;
import br.com.edu.ifpe.mobifix.api.usuario.domain.port.DadosPerfilRepository;
import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.entity.DadosPerfilEntity;
import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.repository.DadosPerfilJpaRepository;
import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.repository.UsuarioJpaRepository;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Repository
@Transactional(readOnly = true)
public class DadosPerfilPersistenceAdapter implements DadosPerfilRepository {

    private final DadosPerfilJpaRepository dados;

    private final UsuarioJpaRepository usuarios;

    public DadosPerfilPersistenceAdapter(
            DadosPerfilJpaRepository dados, UsuarioJpaRepository usuarios) {
        this.dados = dados;
        this.usuarios = usuarios;
    }

    @Override
    public Optional<EnderecoUsuario> buscarEndereco(UUID usuarioId) {
        return dados.findById(usuarioId).map(DadosPerfilEntity::endereco);
    }

    @Override
    @Transactional
    public void salvarEndereco(String firebaseId, EnderecoUsuario endereco) {
        var perfil = paraAlteracao(firebaseId);
        perfil.atualizarEndereco(endereco);
        dados.saveAndFlush(perfil);
    }

    @Override
    public Optional<FotoPerfil> buscarFoto(UUID usuarioId) {
        return dados.findById(usuarioId)
                .filter(item -> item.getFoto() != null)
                .map(item -> new FotoPerfil(item.getFoto(), item.getFotoTipo()));
    }

    @Override
    public Optional<FotoPerfil> buscarFotoPublica(UUID prestadorId) {
        return dados.buscarFotoPublica(prestadorId)
                .filter(item -> item.getFoto() != null)
                .map(item -> new FotoPerfil(item.getFoto(), item.getFotoTipo()));
    }

    @Override
    @Transactional
    public void salvarFoto(String firebaseId, FotoPerfil foto) {
        var perfil = paraAlteracao(firebaseId);
        perfil.atualizarFoto(foto);
        dados.saveAndFlush(perfil);
    }

    @Override
    @Transactional
    public void removerFoto(String firebaseId) {
        var perfil = paraAlteracao(firebaseId);
        perfil.atualizarFoto(null);
        dados.saveAndFlush(perfil);
    }

    private DadosPerfilEntity paraAlteracao(String firebaseId) {
        var usuario =
                usuarios.buscarParaAlteracao(firebaseId)
                        .orElseThrow(UsuarioNaoEncontradoException::new);
        if (!usuario.isAtivo()) {
            throw new UsuarioInativoException();
        }
        return dados.findById(usuario.getId()).orElseGet(() -> new DadosPerfilEntity(usuario));
    }
}
