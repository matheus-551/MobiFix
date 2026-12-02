package br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.edu.ifpe.mobifix.api.catalogo.domain.port.EspecialidadeRepository;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.port.TipoVeiculoRepository;
import br.com.edu.ifpe.mobifix.api.prestador.domain.model.Endereco;
import br.com.edu.ifpe.mobifix.api.prestador.domain.model.PerfilPrestador;
import br.com.edu.ifpe.mobifix.api.prestador.domain.port.PerfilPrestadorRepository;
import br.com.edu.ifpe.mobifix.api.shared.infrastructure.security.VerificadorTokenFirebase;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.TipoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.Usuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.port.UsuarioRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Set;
import java.util.UUID;

import javax.imageio.ImageIO;

@SpringBootTest
@Transactional
@EnabledIfSystemProperty(named = "mobifix.test.postgres", matches = "true")
class PerfilPessoalPostgresTest {

    @Autowired private UsuarioRepository usuarios;

    @Autowired private EntityManager entityManager;

    @Autowired private WebApplicationContext context;

    @Autowired private PerfilPrestadorRepository perfis;

    @Autowired private TipoVeiculoRepository tipos;

    @Autowired private EspecialidadeRepository especialidades;

    @MockitoBean private VerificadorTokenFirebase verificador;

    private MockMvc mvc;

    @BeforeEach
    void preparar() {
        for (String token : java.util.List.of("dono", "outro")) {
            String firebaseId = UUID.randomUUID().toString();
            usuarios.salvar(
                    new Usuario(
                            UUID.randomUUID(),
                            firebaseId,
                            "Ana",
                            "Silva",
                            firebaseId + "@example.com",
                            "81999999999",
                            "PE",
                            TipoUsuario.CLIENTE,
                            true));
            when(verificador.verificar(token)).thenReturn(firebaseId);
        }
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void enderecoEFotoPersistemSemExporDadosDaOutraConta() throws Exception {
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), "png", output);
        byte[] imagem = output.toByteArray();
        mvc.perform(
                        multipart(HttpMethod.PUT, "/api/v1/usuarios/me/foto")
                                .file(
                                        new MockMultipartFile(
                                                "arquivo", "perfil.png", "image/png", imagem))
                                .header("Authorization", "Bearer dono"))
                .andExpect(status().isNoContent());
        mvc.perform(
                        put("/api/v1/usuarios/me/endereco")
                                .header("Authorization", "Bearer dono")
                                .contentType("application/json")
                                .content(
                                        """
                                        {"logradouro":"Rua A","numero":"10","bairro":"Centro","cidade":"Recife","uf":"PE","cep":"50000000"}
                                        """))
                .andExpect(status().isNoContent());
        entityManager.flush();
        entityManager.clear();
        mvc.perform(get("/api/v1/usuarios/me/endereco").header("Authorization", "Bearer dono"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cidade").value("Recife"));
        byte[] salvo =
                mvc.perform(get("/api/v1/usuarios/me/foto").header("Authorization", "Bearer dono"))
                        .andExpect(status().isOk())
                        .andReturn()
                        .getResponse()
                        .getContentAsByteArray();
        assertArrayEquals(imagem, salvo);
        mvc.perform(get("/api/v1/usuarios/me/foto").header("Authorization", "Bearer outro"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/usuarios/me/endereco").header("Authorization", "Bearer outro"))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/usuarios/me/foto").header("Authorization", "Bearer dono"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/usuarios/me/foto").header("Authorization", "Bearer dono"))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejeitaArquivoInvalidoETamanhoExcedidoESemAutenticacao() throws Exception {
        mvc.perform(
                        multipart(HttpMethod.PUT, "/api/v1/usuarios/me/foto")
                                .file(
                                        new MockMultipartFile(
                                                "arquivo",
                                                "falso.png",
                                                "image/png",
                                                "não é imagem".getBytes()))
                                .header("Authorization", "Bearer dono"))
                .andExpect(status().isBadRequest());
        mvc.perform(
                        multipart(HttpMethod.PUT, "/api/v1/usuarios/me/foto")
                                .file(
                                        new MockMultipartFile(
                                                "arquivo",
                                                "grande.png",
                                                "image/png",
                                                new byte[1024 * 1024 + 1]))
                                .header("Authorization", "Bearer dono"))
                .andExpect(status().is(413));
        mvc.perform(get("/api/v1/usuarios/me/foto")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/prestadores/{id}/foto", UUID.randomUUID()))
                .andExpect(status().isNotFound());
    }

    @Test
    void fotoPublicaExigePerfilDePrestadorAtivo() throws Exception {
        String firebaseId = UUID.randomUUID().toString();
        var usuario =
                usuarios.salvar(
                        new Usuario(
                                UUID.randomUUID(),
                                firebaseId,
                                "João",
                                "Silva",
                                firebaseId + "@example.com",
                                "81999999999",
                                "PE",
                                TipoUsuario.PRESTADOR,
                                true));
        var perfil =
                perfis.salvar(
                        new PerfilPrestador(
                                UUID.randomUUID(),
                                usuario.id(),
                                "Oficina",
                                null,
                                new Endereco(
                                        "Rua A", "1", null, "Centro", "Recife", "PE", "50000000"),
                                Set.of(tipos.listarTodos().getFirst().id()),
                                Set.of(especialidades.listarTodos().getFirst().id())));
        when(verificador.verificar("profissional")).thenReturn(firebaseId);
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), "png", output);
        mvc.perform(
                        multipart(HttpMethod.PUT, "/api/v1/usuarios/me/foto")
                                .file(
                                        new MockMultipartFile(
                                                "arquivo",
                                                "perfil.png",
                                                "image/png",
                                                output.toByteArray()))
                                .header("Authorization", "Bearer profissional"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/prestadores/{id}/foto", perfil.id())).andExpect(status().isOk());
        usuarios.desativarPorFirebaseId(firebaseId);
        mvc.perform(get("/api/v1/prestadores/{id}/foto", perfil.id()))
                .andExpect(status().isNotFound());
    }
}
