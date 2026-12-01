package br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.entity;

import br.com.edu.ifpe.mobifix.api.usuario.domain.model.EnderecoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.FotoPerfil;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Getter
@Table(name = "dados_perfil_usuario")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DadosPerfilEntity {

    @Id
    @Column(name = "usuario_id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false, insertable = false, updatable = false)
    private UsuarioEntity usuario;

    @Column(name = "foto", columnDefinition = "bytea")
    private byte[] foto;

    @Column(name = "foto_tipo", length = 30)
    private String fotoTipo;

    @Column(length = 200)
    private String logradouro;

    @Column(length = 20)
    private String numero;

    @Column(length = 100)
    private String complemento;

    @Column(length = 100)
    private String bairro;

    @Column(length = 100)
    private String cidade;

    @Column(length = 2)
    private String uf;

    @Column(length = 8)
    private String cep;

    public DadosPerfilEntity(UsuarioEntity usuario) {
        this.usuario = usuario;
        this.id = usuario.getId();
    }

    public EnderecoUsuario endereco() {
        return cep == null
                ? null
                : new EnderecoUsuario(logradouro, numero, complemento, bairro, cidade, uf, cep);
    }

    public void atualizarEndereco(EnderecoUsuario endereco) {
        this.logradouro = endereco == null ? null : endereco.logradouro();
        this.numero = endereco == null ? null : endereco.numero();
        this.complemento = endereco == null ? null : endereco.complemento();
        this.bairro = endereco == null ? null : endereco.bairro();
        this.cidade = endereco == null ? null : endereco.cidade();
        this.uf = endereco == null ? null : endereco.uf();
        this.cep = endereco == null ? null : endereco.cep();
    }

    public void atualizarFoto(FotoPerfil foto) {
        this.foto = foto == null ? null : foto.conteudo();
        this.fotoTipo = foto == null ? null : foto.tipo();
    }
}
