package br.com.edu.ifpe.mobifix.api.usuario.application;

import br.com.edu.ifpe.mobifix.api.usuario.application.exception.UsuarioInativoException;
import br.com.edu.ifpe.mobifix.api.usuario.application.useCase.consultarUsuarioAtual.ConsultarUsuarioAtual;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.EnderecoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.FotoPerfil;
import br.com.edu.ifpe.mobifix.api.usuario.domain.port.DadosPerfilRepository;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Optional;
import java.util.UUID;

import javax.imageio.ImageIO;

public class GerenciarPerfilPessoal {

    public static final int LIMITE_FOTO = 1024 * 1024;

    private final ConsultarUsuarioAtual consultarUsuario;

    private final DadosPerfilRepository dados;

    public GerenciarPerfilPessoal(
            ConsultarUsuarioAtual consultarUsuario, DadosPerfilRepository dados) {
        this.consultarUsuario = consultarUsuario;
        this.dados = dados;
    }

    public Optional<EnderecoUsuario> consultarEndereco(String firebaseId) {
        return dados.buscarEndereco(usuarioAtivo(firebaseId));
    }

    public void atualizarEndereco(String firebaseId, EnderecoUsuario endereco) {
        usuarioAtivo(firebaseId);
        dados.salvarEndereco(firebaseId, endereco);
    }

    public Optional<FotoPerfil> consultarFoto(String firebaseId) {
        return dados.buscarFoto(usuarioAtivo(firebaseId));
    }

    public Optional<FotoPerfil> consultarFotoPublica(UUID prestadorId) {
        return dados.buscarFotoPublica(prestadorId);
    }

    public void atualizarFoto(String firebaseId, byte[] conteudo, String tipo) {
        usuarioAtivo(firebaseId);
        validarFoto(conteudo, tipo);
        dados.salvarFoto(firebaseId, new FotoPerfil(conteudo, tipo));
    }

    public void removerFoto(String firebaseId) {
        usuarioAtivo(firebaseId);
        dados.removerFoto(firebaseId);
    }

    private UUID usuarioAtivo(String firebaseId) {
        var usuario = consultarUsuario.executar(firebaseId);
        if (!usuario.ativo()) {
            throw new UsuarioInativoException();
        }
        return usuario.id();
    }

    private void validarFoto(byte[] conteudo, String tipo) {
        if (conteudo == null || conteudo.length == 0 || conteudo.length > LIMITE_FOTO) {
            throw new IllegalArgumentException("A foto deve ter até 1 MB.");
        }
        if (!"image/jpeg".equals(tipo) && !"image/png".equals(tipo)) {
            throw new IllegalArgumentException("Envie uma imagem JPEG ou PNG.");
        }
        try (var input = ImageIO.createImageInputStream(new ByteArrayInputStream(conteudo))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw new IllegalArgumentException("O arquivo não contém uma imagem válida.");
            }
            var reader = readers.next();
            try {
                reader.setInput(input);
                String formato = reader.getFormatName();
                boolean formatoValido =
                        "image/png".equals(tipo)
                                ? "png".equalsIgnoreCase(formato)
                                : "jpeg".equalsIgnoreCase(formato);
                if (!formatoValido || reader.getWidth(0) > 2048 || reader.getHeight(0) > 2048) {
                    throw new IllegalArgumentException(
                            "Use uma foto JPEG/PNG com até 2048 pixels por lado.");
                }
                reader.read(0);
            } finally {
                reader.dispose();
            }
        } catch (IOException exception) {
            throw new IllegalArgumentException("Não foi possível ler a imagem enviada.");
        }
    }
}
