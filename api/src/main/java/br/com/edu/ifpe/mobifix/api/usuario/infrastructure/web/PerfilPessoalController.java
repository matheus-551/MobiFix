package br.com.edu.ifpe.mobifix.api.usuario.infrastructure.web;

import br.com.edu.ifpe.mobifix.api.shared.infrastructure.security.IdentidadeAtual;
import br.com.edu.ifpe.mobifix.api.usuario.application.GerenciarPerfilPessoal;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.EnderecoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.FotoPerfil;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.Optional;
import java.util.UUID;

@RestController
public class PerfilPessoalController {

    private final GerenciarPerfilPessoal perfil;

    private final IdentidadeAtual identidade;

    public PerfilPessoalController(GerenciarPerfilPessoal perfil, IdentidadeAtual identidade) {
        this.perfil = perfil;
        this.identidade = identidade;
    }

    @GetMapping("/api/v1/usuarios/me/endereco")
    public ResponseEntity<EnderecoUsuario> consultarEndereco() {
        return ResponseEntity.of(perfil.consultarEndereco(identidade.firebaseId()));
    }

    @PutMapping("/api/v1/usuarios/me/endereco")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void atualizarEndereco(@RequestBody EnderecoUsuario endereco) {
        perfil.atualizarEndereco(identidade.firebaseId(), endereco);
    }

    @DeleteMapping("/api/v1/usuarios/me/endereco")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerEndereco() {
        perfil.atualizarEndereco(identidade.firebaseId(), null);
    }

    @GetMapping("/api/v1/usuarios/me/foto")
    public ResponseEntity<byte[]> consultarFoto() {
        return foto(perfil.consultarFoto(identidade.firebaseId()));
    }

    @GetMapping("/api/v1/prestadores/{id}/foto")
    public ResponseEntity<byte[]> fotoPublica(@PathVariable UUID id) {
        return foto(perfil.consultarFotoPublica(id));
    }

    @PutMapping(value = "/api/v1/usuarios/me/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void atualizarFoto(@RequestParam("arquivo") MultipartFile arquivo) throws IOException {
        if (arquivo.getSize() > GerenciarPerfilPessoal.LIMITE_FOTO) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE, "A foto deve ter até 1 MB.");
        }
        perfil.atualizarFoto(identidade.firebaseId(), arquivo.getBytes(), arquivo.getContentType());
    }

    @DeleteMapping("/api/v1/usuarios/me/foto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerFoto() {
        perfil.removerFoto(identidade.firebaseId());
    }

    private ResponseEntity<byte[]> foto(Optional<FotoPerfil> foto) {
        return foto.map(item ->
                        ResponseEntity.ok()
                                .cacheControl(CacheControl.noStore())
                                .header("X-Content-Type-Options", "nosniff")
                                .contentType(MediaType.parseMediaType(item.tipo()))
                                .body(item.conteudo()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
