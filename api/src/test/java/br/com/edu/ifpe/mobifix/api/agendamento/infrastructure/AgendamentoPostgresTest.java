package br.com.edu.ifpe.mobifix.api.agendamento.infrastructure;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import br.com.edu.ifpe.mobifix.api.agenda.application.AtualizarHorarioCommand;
import br.com.edu.ifpe.mobifix.api.agenda.application.CriarHorarioCommand;
import br.com.edu.ifpe.mobifix.api.agenda.application.GerenciarAgenda;
import br.com.edu.ifpe.mobifix.api.agenda.domain.model.HorarioAtendimento;
import br.com.edu.ifpe.mobifix.api.agenda.domain.port.HorarioAtendimentoRepository;
import br.com.edu.ifpe.mobifix.api.agendamento.application.Agendamentos;
import br.com.edu.ifpe.mobifix.api.agendamento.application.CriarAgendamentoCommand;
import br.com.edu.ifpe.mobifix.api.agendamento.infrastructure.persistence.initializer.AgendamentoSchemaInitializer;
import br.com.edu.ifpe.mobifix.api.agendamento.infrastructure.persistence.repository.AgendamentoJpaRepository;
import br.com.edu.ifpe.mobifix.api.avaliacao.application.AvaliacaoException;
import br.com.edu.ifpe.mobifix.api.avaliacao.application.AvaliarCommand;
import br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.transaction.AvaliacoesTransacionais;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.port.EspecialidadeRepository;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.port.TipoVeiculoRepository;
import br.com.edu.ifpe.mobifix.api.prestador.domain.model.Endereco;
import br.com.edu.ifpe.mobifix.api.prestador.domain.model.PerfilPrestador;
import br.com.edu.ifpe.mobifix.api.prestador.domain.port.PerfilPrestadorRepository;
import br.com.edu.ifpe.mobifix.api.shared.infrastructure.security.VerificadorTokenFirebase;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.TipoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.Usuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.port.UsuarioRepository;
import br.com.edu.ifpe.mobifix.api.veiculo.domain.model.Veiculo;
import br.com.edu.ifpe.mobifix.api.veiculo.domain.port.VeiculoRepository;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@EnabledIfSystemProperty(named = "mobifix.test.postgres", matches = "true")
@SpringBootTest
@Transactional
class AgendamentoPostgresTest {

    @Autowired Agendamentos agendamentos;

    @Autowired AgendamentoJpaRepository reservas;

    @Autowired GerenciarAgenda agenda;

    @Autowired UsuarioRepository usuarios;

    @Autowired VeiculoRepository veiculos;

    @Autowired PerfilPrestadorRepository perfis;

    @Autowired HorarioAtendimentoRepository horarios;

    @Autowired TipoVeiculoRepository tipos;

    @Autowired EspecialidadeRepository especialidades;

    @Autowired WebApplicationContext context;
    @MockitoBean VerificadorTokenFirebase verificador;

    @Autowired private EntityManager entityManager;

    @Autowired private JdbcTemplate jdbc;

    @Autowired private AgendamentoSchemaInitializer indice;

    @Autowired private AvaliacoesTransacionais avaliacoes;

    private MockMvc mvc;

    private Usuario cliente;

    private Usuario outro;

    private Usuario profissional;

    private PerfilPrestador perfil;

    private Veiculo veiculo;

    private HorarioAtendimento horario;

    private Long tipo;

    private Long especialidade;

    private Usuario conta(TipoUsuario tipo) {
        String uid = UUID.randomUUID().toString();

        return usuarios.salvar(
                new Usuario(
                        UUID.randomUUID(),
                        uid,
                        "Ana",
                        "Silva",
                        uid + "@example.com",
                        "81999999999",
                        "PE",
                        tipo,
                        true));
    }

    private PerfilPrestador perfil(Usuario usuario) {
        return perfis.salvar(
                new PerfilPrestador(
                        UUID.randomUUID(),
                        usuario.id(),
                        "Oficina",
                        null,
                        new Endereco("Rua A", "10", null, "Centro", "Recife", "PE", "50000000"),
                        Set.of(tipo),
                        Set.of(especialidade)));
    }

    private Veiculo carro(Usuario usuario) {
        return veiculos.salvar(
                new Veiculo(UUID.randomUUID(), usuario.id(), tipo, "Fiat", "Uno", 2020, null));
    }

    @BeforeEach
    void preparar() {
        tipo = tipos.listarTodos().getFirst().id();
        especialidade = especialidades.listarTodos().getFirst().id();
        cliente = conta(TipoUsuario.CLIENTE);
        outro = conta(TipoUsuario.CLIENTE);
        profissional = conta(TipoUsuario.PRESTADOR);
        perfil = perfil(profissional);
        veiculo = carro(cliente);
        horario =
                agenda.criar(
                        profissional.firebaseId(),
                        new CriarHorarioCommand(
                                LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(2),
                                LocalTime.NOON,
                                3));
        when(verificador.verificar("cliente")).thenReturn(cliente.firebaseId());
        when(verificador.verificar("prestador")).thenReturn(profissional.firebaseId());
        when(verificador.verificar("outro")).thenReturn(outro.firebaseId());
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    private String body(UUID carro, UUID slot, Long esp) {
        return "{\"veiculoId\":\""
                + carro
                + "\",\"horarioId\":\""
                + slot
                + "\",\"especialidadeId\":"
                + esp
                + "}";
    }

    private CriarAgendamentoCommand command(Veiculo carro) {
        return new CriarAgendamentoCommand(carro.id(), horario.id(), especialidade);
    }

    @Test
    void criaComTokenRetorna201LocationEConsultaRestritaAosEnvolvidos() throws Exception {
        var result =
                mvc.perform(
                                post("/api/v1/agendamentos")
                                        .header("Authorization", "Bearer cliente")
                                        .contentType("application/json")
                                        .content(body(veiculo.id(), horario.id(), especialidade)))
                        .andExpect(status().isCreated())
                        .andExpect(jsonPath("$.status").value("PENDENTE"))
                        .andExpect(jsonPath("$.clienteId").value(cliente.id().toString()))
                        .andExpect(jsonPath("$.prestadorId").value(perfil.id().toString()))
                        .andExpect(jsonPath("$._links").doesNotExist())
                        .andExpect(header().exists("Location"))
                        .andReturn();
        String location = result.getResponse().getHeader("Location");
        mvc.perform(get(location).header("Authorization", "Bearer cliente"))
                .andExpect(status().isOk());
        mvc.perform(get(location).header("Authorization", "Bearer prestador"))
                .andExpect(status().isOk());
        mvc.perform(get(location).header("Authorization", "Bearer outro"))
                .andExpect(status().isNotFound());
        mvc.perform(get(location)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/agendamentos/me").header("Authorization", "Bearer prestador"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/agendamentos/me").header("Authorization", "Bearer outro"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void halOfereceAcoesPermitidasEPaginaVaziaNomeada() throws Exception {
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer cliente")
                                .accept("application/hal+json")
                                .contentType("application/json")
                                .content(body(veiculo.id(), horario.id(), especialidade)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$._links.self").exists())
                .andExpect(jsonPath("$._links.collection").exists())
                .andExpect(jsonPath("$._links.cancelar").exists())
                .andExpect(jsonPath("$._links.confirmar").doesNotExist());
        mvc.perform(
                        get("/api/v1/agendamentos/me")
                                .header("Authorization", "Bearer cliente")
                                .accept("application/hal+json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$._embedded.agendamentos[0].status").value("PENDENTE"))
                .andExpect(jsonPath("$.page.totalElements").value(1));
        mvc.perform(
                        get("/api/v1/agendamentos/me")
                                .header("Authorization", "Bearer outro")
                                .accept("application/hal+json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$._embedded.agendamentos").isEmpty())
                .andExpect(jsonPath("$._links.first").doesNotExist());
    }

    @Test
    void disponibilidadeDescontaReservasEOcultaHorarioLotado() throws Exception {
        agendamentos.criar(cliente.firebaseId(), command(veiculo));
        assertEquals(
                2,
                agenda.listarPublicos(perfil.id(), horario.data(), horario.data())
                        .getFirst()
                        .vagasDisponiveis());
        agendamentos.criar(cliente.firebaseId(), command(carro(cliente)));
        agendamentos.criar(cliente.firebaseId(), command(carro(cliente)));
        assertTrue(agenda.listarPublicos(perfil.id(), horario.data(), horario.data()).isEmpty());
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(body(carro(cliente).id(), horario.id(), especialidade)))
                .andExpect(status().isConflict());
        assertEquals(3, reservas.countByHorario_Id(horario.id()));
    }

    @Test
    void capacidadeNaoPodeSerReduzidaAbaixoDaOcupacao() throws Exception {
        agendamentos.criar(cliente.firebaseId(), command(veiculo));
        mvc.perform(
                        put("/api/v1/prestadores/me/horarios/{id}", horario.id())
                                .header("Authorization", "Bearer prestador")
                                .contentType("application/json")
                                .content("{\"capacidadeTotal\":0,\"bloqueado\":false}"))
                .andExpect(status().is(422));
        assertEquals(
                3,
                horarios.buscarPorIdEPrestadorId(horario.id(), perfil.id())
                        .orElseThrow()
                        .capacidadeTotal());
    }

    @Test
    void bloqueioPreservaReservaEPodeReabrirComNovaCapacidade() {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        agenda.atualizar(
                profissional.firebaseId(), horario.id(), new AtualizarHorarioCommand(1, true));
        assertTrue(agenda.listarPublicos(perfil.id(), horario.data(), horario.data()).isEmpty());
        assertEquals(
                reserva.id(), agendamentos.consultar(profissional.firebaseId(), reserva.id()).id());
        agenda.atualizar(
                profissional.firebaseId(), horario.id(), new AtualizarHorarioCommand(2, false));
        assertEquals(
                1,
                agenda.listarPublicos(perfil.id(), horario.data(), horario.data())
                        .getFirst()
                        .vagasDisponiveis());
    }

    @Test
    void mesmoVeiculoNaoReservaMesmoInstanteEmOutroPrestador() throws Exception {
        agendamentos.criar(cliente.firebaseId(), command(veiculo));
        var segundo = conta(TipoUsuario.PRESTADOR);
        perfil(segundo);
        var outroHorario =
                agenda.criar(
                        segundo.firebaseId(),
                        new CriarHorarioCommand(horario.data(), horario.horaInicio(), 3));
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(body(veiculo.id(), outroHorario.id(), especialidade)))
                .andExpect(status().isConflict());
        assertEquals(0, reservas.countByHorario_Id(outroHorario.id()));
    }

    @Test
    void paginacaoTemOrdemDeterministicaEPreservaLinks() throws Exception {
        agendamentos.criar(cliente.firebaseId(), command(veiculo));
        agendamentos.criar(cliente.firebaseId(), command(carro(cliente)));
        var primeira = agendamentos.listarMeus(cliente.firebaseId(), 0, 1);
        var segunda = agendamentos.listarMeus(cliente.firebaseId(), 1, 1);
        assertEquals(2, primeira.totalElements());
        assertNotEquals(primeira.content().getFirst().id(), segunda.content().getFirst().id());
        var resposta =
                mvc.perform(
                                get("/api/v1/agendamentos/me?size=1&page=0")
                                        .header("Authorization", "Bearer cliente")
                                        .accept("application/hal+json"))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$._links.next.href").exists())
                        .andReturn();
        String proxima =
                com.jayway.jsonpath.JsonPath.read(
                        resposta.getResponse().getContentAsString(), "$._links.next.href");
        mvc.perform(
                        get(proxima)
                                .header("Authorization", "Bearer cliente")
                                .accept("application/hal+json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page.number").value(1))
                .andExpect(jsonPath("$._links.next").doesNotExist())
                .andExpect(jsonPath("$._links.prev").exists());
    }

    @Test
    void identidadeAlheiaNoCorpoNaoEscolheProprietario() throws Exception {
        String adulterado =
                body(veiculo.id(), horario.id(), especialidade)
                        .replace("}", ",\"clienteId\":\"" + outro.id() + "\"}");
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(adulterado))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clienteId").value(cliente.id().toString()));
    }

    @Test
    void validoSemTokenNaoCriaEValidacaoRetornaProblemDetails() throws Exception {
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .contentType("application/json")
                                .content(body(veiculo.id(), horario.id(), especialidade)))
                .andExpect(status().isUnauthorized());
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.errors").isArray());
        mvc.perform(
                        get("/api/v1/agendamentos/me?size=101")
                                .header("Authorization", "Bearer cliente"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void veiculoDeOutroClienteEDesativadoSaoIndisponiveis() throws Exception {
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer outro")
                                .contentType("application/json")
                                .content(body(veiculo.id(), horario.id(), especialidade)))
                .andExpect(status().isNotFound());
        veiculos.desativar(veiculo.id(), cliente.id());
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(body(veiculo.id(), horario.id(), especialidade)))
                .andExpect(status().isNotFound());
    }

    @Test
    void contaInativaESolicitacaoPorPrestadorNaoReservam() throws Exception {
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer prestador")
                                .contentType("application/json")
                                .content(body(veiculo.id(), horario.id(), especialidade)))
                .andExpect(status().is(422));
        usuarios.desativarPorFirebaseId(cliente.firebaseId());
        mvc.perform(get("/api/v1/agendamentos/me").header("Authorization", "Bearer cliente"))
                .andExpect(status().is(422));
    }

    @Test
    void especialidadeNaoAtendidaNaoOcupaVaga() throws Exception {
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(body(veiculo.id(), horario.id(), Long.MAX_VALUE)))
                .andExpect(status().is(422));
        assertEquals(0, reservas.countByHorario_Id(horario.id()));
    }

    @Test
    void openApiDocumentaOperacoesProtegidasEFormatos() throws Exception {
        mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.paths['/api/v1/agendamentos'].post.summary")
                                .value("Criar agendamento"))
                .andExpect(
                        jsonPath("$.paths['/api/v1/agendamentos'].post.security[0].firebaseBearer")
                                .exists())
                .andExpect(
                        jsonPath("$.paths['/api/v1/agendamentos'].post.responses['409']").exists())
                .andExpect(
                        jsonPath(
                                        "$.paths['/api/v1/agendamentos/me'].get.responses['200'].content['application/hal+json'].schema.properties._embedded.properties.agendamentos")
                                .exists());
    }

    @Test
    void confirmarCancelarEReagendarPreservaAuditoriaELiberaVaga() throws Exception {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));

        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/confirmar", reserva.id())
                                .header("Authorization", "Bearer prestador")
                                .accept("application/hal+json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMADO"))
                .andExpect(jsonPath("$.confirmadoPor").value(profissional.id().toString()))
                .andExpect(jsonPath("$.confirmadoEm").isNotEmpty())
                .andExpect(jsonPath("$._links.confirmar").doesNotExist())
                .andExpect(jsonPath("$._links.cancelar").exists());

        assertEquals(1, reservas.countByHorario_Id(horario.id()));

        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/cancelar", reserva.id())
                                .header("Authorization", "Bearer cliente")
                                .accept("application/hal+json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADO"))
                .andExpect(jsonPath("$.canceladoPor").value(cliente.id().toString()))
                .andExpect(jsonPath("$.confirmadoPor").value(profissional.id().toString()))
                .andExpect(jsonPath("$._links.cancelar").doesNotExist());

        assertEquals(0, reservas.countByHorario_Id(horario.id()));
        assertEquals(
                3,
                agenda.listarPublicos(perfil.id(), horario.data(), horario.data())
                        .getFirst()
                        .vagasDisponiveis());

        var nova = agendamentos.criar(cliente.firebaseId(), command(veiculo));

        assertNotEquals(reserva.id(), nova.id());
        assertEquals(2, agendamentos.listarMeus(cliente.firebaseId(), 0, 20).totalElements());
        assertEquals(
                "CANCELADO",
                agendamentos.consultar(cliente.firebaseId(), reserva.id()).status().name());
    }

    @Test
    void acoesRespeitamPermissoesEstadoEPrazo() throws Exception {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));

        mvc.perform(patch("/api/v1/agendamentos/{id}/confirmar", reserva.id()))
                .andExpect(status().isUnauthorized());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/confirmar", reserva.id())
                                .header("Authorization", "Bearer cliente"))
                .andExpect(status().isForbidden());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/cancelar", reserva.id())
                                .header("Authorization", "Bearer outro"))
                .andExpect(status().isNotFound());
        mvc.perform(
                        get("/api/v1/agendamentos/{id}", reserva.id())
                                .header("Authorization", "Bearer prestador")
                                .accept("application/hal+json"))
                .andExpect(jsonPath("$._links.confirmar").exists());

        agendamentos.confirmar(profissional.firebaseId(), reserva.id());

        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/confirmar", reserva.id())
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isConflict());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/concluir", reserva.id())
                                .header("Authorization", "Bearer cliente"))
                .andExpect(status().isForbidden());

        agendamentos.cancelar(profissional.firebaseId(), reserva.id());

        assertEquals(
                profissional.id(),
                agendamentos.consultar(cliente.firebaseId(), reserva.id()).canceladoPor());

        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/cancelar", reserva.id())
                                .header("Authorization", "Bearer cliente"))
                .andExpect(status().isConflict());
    }

    @Test
    void prestadorPodeConcluirAntesDoHorarioPreservandoPermissoesEAuditoria() throws Exception {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        agendamentos.confirmar(profissional.firebaseId(), reserva.id());

        mvc.perform(
                        get("/api/v1/agendamentos/{id}", reserva.id())
                                .header("Authorization", "Bearer prestador")
                                .accept("application/hal+json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$._links.concluir").exists());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/concluir", reserva.id())
                                .header("Authorization", "Bearer outro"))
                .andExpect(status().isNotFound());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/concluir", reserva.id())
                                .header("Authorization", "Bearer cliente"))
                .andExpect(status().isForbidden());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/concluir", reserva.id())
                                .header("Authorization", "Bearer prestador")
                                .accept("application/hal+json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDO"))
                .andExpect(jsonPath("$.concluidoPor").value(profissional.id().toString()))
                .andExpect(jsonPath("$.concluidoEm").isNotEmpty())
                .andExpect(jsonPath("$._links.concluir").doesNotExist());

        assertEquals(0, reservas.countByHorario_Id(horario.id()));
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/concluir", reserva.id())
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isConflict());
    }

    @Test
    void concluirPreservaHistoricoEClienteNaoCancelaConfirmadoAposInicio() throws Exception {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        agendamentos.confirmar(profissional.firebaseId(), reserva.id());
        var ontem = LocalDate.now(ZoneId.of("America/Sao_Paulo")).minusDays(1);

        // Simula a passagem do tempo sem adicionar configurações de relógio ao contexto inteiro.
        jdbc.update("update agendamento set data = ? where id = ?", ontem, reserva.id());
        jdbc.update("update horario_atendimento set data = ? where id = ?", ontem, horario.id());
        entityManager.clear();

        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/cancelar", reserva.id())
                                .header("Authorization", "Bearer cliente"))
                .andExpect(status().is(422));
        mvc.perform(
                        get("/api/v1/agendamentos/{id}", reserva.id())
                                .header("Authorization", "Bearer prestador")
                                .accept("application/hal+json"))
                .andExpect(jsonPath("$._links.concluir").exists())
                .andExpect(jsonPath("$._links.cancelar").exists());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/concluir", reserva.id())
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDO"))
                .andExpect(jsonPath("$.concluidoPor").value(profissional.id().toString()))
                .andExpect(jsonPath("$.confirmadoPor").value(profissional.id().toString()))
                .andExpect(jsonPath("$.concluidoEm").isNotEmpty());

        assertEquals(0, reservas.countByHorario_Id(horario.id()));

        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/concluir", reserva.id())
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isConflict());
    }

    @Test
    void ajusteDoIndicePreservaReservasExistentesEPodeRepetir() {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));

        jdbc.execute(
                "alter table agendamento add constraint uk_agendamento_veiculo_data_hora unique"
                        + " (veiculo_id, data, hora_inicio)");
        jdbc.execute("alter table agendamento drop constraint if exists agendamento_status_check");
        jdbc.execute(
                "alter table agendamento add constraint agendamento_status_check check (status in"
                        + " ('PENDENTE'))");
        indice.afterSingletonsInstantiated();
        indice.afterSingletonsInstantiated();

        assertEquals(reserva.id(), agendamentos.consultar(cliente.firebaseId(), reserva.id()).id());

        agendamentos.confirmar(profissional.firebaseId(), reserva.id());
        agendamentos.cancelar(cliente.firebaseId(), reserva.id());
        var nova = agendamentos.criar(cliente.firebaseId(), command(veiculo));

        assertNotEquals(reserva.id(), nova.id());
    }

    @Test
    void remarcacaoTransfereVagaPreservaIdentidadeEAuditoria() throws Exception {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        entityManager.flush();
        entityManager.clear();
        reserva = agendamentos.consultar(cliente.firebaseId(), reserva.id());
        var destino =
                agenda.criar(
                        profissional.firebaseId(),
                        new CriarHorarioCommand(
                                horario.data().plusDays(1), LocalTime.of(15, 0), 1));
        String rota = "/api/v1/agendamentos/" + reserva.id();
        String corpo = "{\"horarioId\":\"" + destino.id() + "\"}";

        mvc.perform(
                        get(rota)
                                .header("Authorization", "Bearer cliente")
                                .accept("application/hal+json"))
                .andExpect(
                        jsonPath("$._links.remarcar.href")
                                .value("http://localhost" + rota + "/remarcar"));
        mvc.perform(
                        get(rota)
                                .header("Authorization", "Bearer prestador")
                                .accept("application/hal+json"))
                .andExpect(jsonPath("$._links.remarcar").doesNotExist());
        mvc.perform(
                        patch(rota + "/remarcar")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(corpo)
                                .accept("application/hal+json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(reserva.id().toString()))
                .andExpect(jsonPath("$.horarioId").value(destino.id().toString()))
                .andExpect(jsonPath("$.data").value(destino.data().toString()))
                .andExpect(jsonPath("$.status").value("PENDENTE"))
                .andExpect(jsonPath("$.remarcadoPor").value(cliente.id().toString()))
                .andExpect(jsonPath("$.remarcadoEm").isNotEmpty());
        entityManager.flush();
        entityManager.clear();

        var atual = agendamentos.consultar(cliente.firebaseId(), reserva.id());
        assertEquals(reserva.veiculoId(), atual.veiculoId());
        assertEquals(reserva.especialidadeId(), atual.especialidadeId());
        assertEquals(reserva.prestadorId(), atual.prestadorId());
        assertEquals(reserva.criadoEm(), atual.criadoEm());
        assertEquals(0, reservas.countByHorario_Id(horario.id()));
        assertEquals(1, reservas.countByHorario_Id(destino.id()));
        assertEquals(
                3,
                agenda.listarPublicos(perfil.id(), horario.data(), horario.data())
                        .getFirst()
                        .vagasDisponiveis());
        assertTrue(agenda.listarPublicos(perfil.id(), destino.data(), destino.data()).isEmpty());
        assertEquals(
                atual.remarcadoEm(),
                agendamentos
                        .remarcar(cliente.firebaseId(), reserva.id(), destino.id())
                        .remarcadoEm());

        var confirmado = agendamentos.confirmar(profissional.firebaseId(), reserva.id());
        assertEquals(atual.remarcadoEm(), confirmado.remarcadoEm());
        assertEquals(cliente.id(), confirmado.remarcadoPor());
        mvc.perform(
                        get(rota)
                                .header("Authorization", "Bearer cliente")
                                .accept("application/hal+json"))
                .andExpect(jsonPath("$._links.remarcar").doesNotExist());
        mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.paths['/api/v1/agendamentos/{id}/remarcar'].patch.summary")
                                .value("Remarcar agendamento"))
                .andExpect(
                        jsonPath(
                                        "$.paths['/api/v1/agendamentos/{id}/remarcar'].patch.requestBody.content['application/json'].example.horarioId")
                                .exists());
    }

    @Test
    void remarcacaoRecusadaMantemReservaEVagasOriginais() throws Exception {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        var destino =
                agenda.criar(
                        profissional.firebaseId(),
                        new CriarHorarioCommand(horario.data(), LocalTime.of(14, 0), 1));
        var ocupante =
                agendamentos.criar(
                        outro.firebaseId(),
                        new CriarAgendamentoCommand(
                                carro(outro).id(), destino.id(), especialidade));
        String rota = "/api/v1/agendamentos/" + reserva.id() + "/remarcar";
        String corpo = "{\"horarioId\":\"" + destino.id() + "\"}";

        mvc.perform(
                        patch(rota)
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(corpo))
                .andExpect(status().isConflict());
        agendamentos.cancelar(outro.firebaseId(), ocupante.id());
        agenda.atualizar(
                profissional.firebaseId(), destino.id(), new AtualizarHorarioCommand(1, true));
        mvc.perform(
                        patch(rota)
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(corpo))
                .andExpect(status().is(422));
        var segundoPrestador = conta(TipoUsuario.PRESTADOR);
        perfil(segundoPrestador);
        var horarioAlheio =
                agenda.criar(
                        segundoPrestador.firebaseId(),
                        new CriarHorarioCommand(horario.data(), LocalTime.of(15, 0), 1));
        mvc.perform(
                        patch(rota)
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content("{\"horarioId\":\"" + horarioAlheio.id() + "\"}"))
                .andExpect(status().is(422));

        entityManager.flush();
        entityManager.clear();
        var preservado = agendamentos.consultar(cliente.firebaseId(), reserva.id());
        assertEquals(reserva.horarioId(), preservado.horarioId());
        assertNull(preservado.remarcadoEm());
        assertEquals(1, reservas.countByHorario_Id(horario.id()));
        assertEquals(0, reservas.countByHorario_Id(destino.id()));
    }

    @Test
    void remarcacaoExigeClienteResponsavelPendenteAntesDoInicio() throws Exception {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        var destino =
                agenda.criar(
                        profissional.firebaseId(),
                        new CriarHorarioCommand(horario.data(), LocalTime.of(14, 0), 1));
        String rota = "/api/v1/agendamentos/" + reserva.id() + "/remarcar";
        String corpo = "{\"horarioId\":\"" + destino.id() + "\"}";

        mvc.perform(patch(rota).contentType("application/json").content(corpo))
                .andExpect(status().isUnauthorized());
        mvc.perform(
                        patch(rota)
                                .header("Authorization", "Bearer outro")
                                .contentType("application/json")
                                .content(corpo))
                .andExpect(status().isNotFound());
        mvc.perform(
                        patch(rota)
                                .header("Authorization", "Bearer prestador")
                                .contentType("application/json")
                                .content(corpo))
                .andExpect(status().isForbidden());
        mvc.perform(
                        patch(rota)
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content("{}"))
                .andExpect(status().isBadRequest());

        agendamentos.confirmar(profissional.firebaseId(), reserva.id());
        mvc.perform(
                        patch(rota)
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(corpo))
                .andExpect(status().isConflict());
        var pendente = agendamentos.criar(cliente.firebaseId(), command(carro(cliente)));
        jdbc.update(
                "update agendamento set data = ? where id = ?",
                horario.data().minusDays(4),
                pendente.id());
        entityManager.clear();
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/remarcar", pendente.id())
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(corpo))
                .andExpect(status().is(422));
        assertEquals(0, reservas.countByHorario_Id(destino.id()));
    }

    @Test
    void variosServicosMantemUmaReservaEDadosNosDetalhes() throws Exception {
        Long segunda =
                especialidades.listarTodos().stream()
                        .map(item -> item.id())
                        .filter(id -> !id.equals(especialidade))
                        .findFirst()
                        .orElseThrow();
        perfis.salvar(
                new PerfilPrestador(
                        perfil.id(),
                        profissional.id(),
                        "Oficina",
                        null,
                        perfil.endereco(),
                        Set.of(tipo),
                        Set.of(especialidade, segunda)));
        String corpo =
                """
                {"veiculoId":"%s","horarioId":"%s","especialidadeIds":[%d,%d],"descricaoProblema":" Ruído nos freios "}
                """
                        .formatted(veiculo.id(), horario.id(), especialidade, segunda);
        mvc.perform(
                        post("/api/v1/agendamentos")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(corpo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.especialidadeIds.length()").value(2))
                .andExpect(jsonPath("$.especialidadeIds[0]").value(especialidade.intValue()))
                .andExpect(jsonPath("$.descricaoProblema").value("Ruído nos freios"));
        var reserva = agendamentos.listarMeus(cliente.firebaseId(), 0, 20).content().getFirst();
        entityManager.flush();
        entityManager.clear();

        var salvo = agendamentos.consultar(profissional.firebaseId(), reserva.id());
        assertEquals(Set.of(especialidade, segunda), Set.copyOf(salvo.especialidadeIds()));
        assertEquals("Ruído nos freios", salvo.descricaoProblema());
        assertEquals("Ana Silva", salvo.clienteNome());
        assertEquals("Uno", salvo.veiculoModelo());
        assertNotNull(salvo.veiculoTipo());
        assertEquals(1, reservas.countByHorario_Id(horario.id()));
        var confirmado = agendamentos.confirmar(profissional.firebaseId(), reserva.id());
        assertEquals(salvo.especialidadeIds(), confirmado.especialidadeIds());
        assertEquals(salvo.descricaoProblema(), confirmado.descricaoProblema());
    }

    @Test
    void permiteMoverHorarioLivreMasPreservaHorariosComVinculos() {
        var movido =
                agenda.atualizar(
                        profissional.firebaseId(),
                        horario.id(),
                        new AtualizarHorarioCommand(
                                3, false, horario.data().plusDays(1), LocalTime.of(14, 30)));
        assertEquals(LocalTime.of(14, 30), movido.horaInicio());
        agendamentos.criar(cliente.firebaseId(), command(veiculo));
        assertThrows(
                br.com.edu.ifpe.mobifix.api.agenda.application.exception.RegraAgendaException.class,
                () ->
                        agenda.atualizar(
                                profissional.firebaseId(),
                                horario.id(),
                                new AtualizarHorarioCommand(
                                        3, false, movido.data().plusDays(1), movido.horaInicio())));
        var bloqueado =
                agenda.atualizar(
                        profissional.firebaseId(),
                        horario.id(),
                        new AtualizarHorarioCommand(3, true));
        assertTrue(bloqueado.bloqueado());
        assertEquals(movido.data(), bloqueado.data());
    }

    @Test
    void consultaAgendamentoLegadoSemLinhaNaNovaAssociacao() {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        jdbc.update("delete from agendamento_especialidade where agendamento_id = ?", reserva.id());
        entityManager.clear();
        var legado = agendamentos.consultar(cliente.firebaseId(), reserva.id());
        assertEquals(List.of(especialidade), legado.especialidadeIds());
        assertEquals("", legado.descricaoProblema());
    }

    private UUID atendimentoParaAvaliar(boolean concluido) {
        var reserva = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        if (concluido) {
            jdbc.update(
                    "update agendamento set status = 'CONCLUIDO', concluido_em = now() where id ="
                            + " ?",
                    reserva.id());
            entityManager.clear();
        }
        return reserva.id();
    }

    private AvaliarCommand notas(int geral, int servico, String comentario) {
        return new AvaliarCommand(
                geral, comentario, List.of(new AvaliarCommand.NotaServico(especialidade, servico)));
    }

    @Test
    void avaliacoesPreservamNotasPorServicoERecalculamResumoAposEditarEExcluir() {
        var id = atendimentoParaAvaliar(true);
        var segunda =
                especialidades.listarTodos().stream()
                        .filter(item -> !item.id().equals(especialidade))
                        .findFirst()
                        .orElseThrow();
        jdbc.update(
                "insert into agendamento_especialidade (agendamento_id, especialidade_id) values"
                        + " (?, ?)",
                id,
                segunda.id());
        entityManager.clear();
        var command =
                new AvaliarCommand(
                        4,
                        "  Serviço   ótimo!\r\n  Atenção à revisão.  ",
                        List.of(
                                new AvaliarCommand.NotaServico(especialidade, 5),
                                new AvaliarCommand.NotaServico(segunda.id(), 2)));
        var criada = avaliacoes.criar(cliente.firebaseId(), id, command);
        assertEquals("Serviço ótimo!\nAtenção à revisão.", criada.comentario());
        assertEquals(tipo, criada.tipoVeiculoId());
        var resumo = avaliacoes.resumir(perfil.id(), null, null);
        assertEquals(new BigDecimal("4.0000"), resumo.mediaGeral());
        assertEquals(1, resumo.quantidade());
        assertEquals(4, resumo.somaNotas());
        assertEquals(1L, resumo.distribuicao().get(4));
        assertEquals(
                new BigDecimal("2.0000"),
                resumo.servicos().stream()
                        .filter(item -> item.especialidadeId().equals(segunda.id()))
                        .findFirst()
                        .orElseThrow()
                        .media());
        assertEquals(1, avaliacoes.resumir(perfil.id(), segunda.id(), tipo).quantidade());
        assertEquals(0, avaliacoes.resumir(perfil.id(), segunda.id(), Long.MAX_VALUE).quantidade());
        var outroAtendimento = agendamentos.criar(cliente.firebaseId(), command(carro(cliente)));
        jdbc.update(
                "update agendamento set status = 'CONCLUIDO' where id = ?", outroAtendimento.id());
        entityManager.clear();
        var outraAvaliacao =
                avaliacoes.criar(cliente.firebaseId(), outroAtendimento.id(), notas(2, 1, null));
        assertEquals(
                new BigDecimal("3.0000"), avaliacoes.resumir(perfil.id(), null, null).mediaGeral());
        assertEquals(2, avaliacoes.resumir(perfil.id(), null, null).quantidade());
        assertEquals(1, avaliacoes.listarPrestador(perfil.id(), 1, 1).content().size());
        assertEquals(1, avaliacoes.resumir(perfil.id(), segunda.id(), null).quantidade());
        var editada =
                avaliacoes.editar(
                        cliente.firebaseId(),
                        criada.id(),
                        new AvaliarCommand(3, " Atualizado ", command.servicos()));
        assertEquals(criada.criadoEm(), editada.criadoEm());
        assertEquals(
                new BigDecimal("2.5000"), avaliacoes.resumir(perfil.id(), null, null).mediaGeral());
        avaliacoes.excluir(cliente.firebaseId(), criada.id());
        assertEquals(
                new BigDecimal("2.0000"), avaliacoes.resumir(perfil.id(), null, null).mediaGeral());
        avaliacoes.excluir(cliente.firebaseId(), outraAvaliacao.id());
        assertNull(avaliacoes.resumir(perfil.id(), null, null).mediaGeral());
        assertEquals(
                0,
                jdbc.queryForObject(
                        "select count(*) from avaliacao_servico where avaliacao_id = ?",
                        Integer.class,
                        criada.id()));
    }

    @Test
    void avaliacaoExigeClienteDonoAtendimentoConcluidoENotasValidas() {
        var id = atendimentoParaAvaliar(false);
        var regra =
                assertThrows(
                        AvaliacaoException.class,
                        () -> avaliacoes.criar(cliente.firebaseId(), id, notas(5, 5, null)));
        assertEquals(AvaliacaoException.Motivo.REGRA, regra.motivo());
        assertThrows(
                AvaliacaoException.class,
                () -> avaliacoes.criar(outro.firebaseId(), id, notas(5, 5, null)));
        assertThrows(
                AvaliacaoException.class,
                () -> avaliacoes.criar(profissional.firebaseId(), id, notas(5, 5, null)));
        jdbc.update("update agendamento set status = 'CONCLUIDO' where id = ?", id);
        entityManager.clear();
        assertThrows(
                IllegalArgumentException.class,
                () -> avaliacoes.criar(cliente.firebaseId(), id, notas(6, 5, null)));
        assertThrows(
                IllegalArgumentException.class,
                () ->
                        avaliacoes.criar(
                                cliente.firebaseId(), id, new AvaliarCommand(5, null, List.of())));
        assertThrows(
                IllegalArgumentException.class,
                () ->
                        avaliacoes.criar(
                                cliente.firebaseId(),
                                id,
                                new AvaliarCommand(
                                        5,
                                        null,
                                        List.of(
                                                new AvaliarCommand.NotaServico(
                                                        Long.MAX_VALUE, 5)))));
        assertThrows(
                IllegalArgumentException.class,
                () -> avaliacoes.criar(cliente.firebaseId(), id, notas(5, 5, "x".repeat(1001))));
        var criada = avaliacoes.criar(cliente.firebaseId(), id, notas(5, 4, null));
        assertThrows(
                AvaliacaoException.class,
                () -> avaliacoes.editar(outro.firebaseId(), criada.id(), notas(1, 1, null)));
        assertThrows(
                AvaliacaoException.class,
                () -> avaliacoes.excluir(outro.firebaseId(), criada.id()));
        assertThrows(
                AvaliacaoException.class,
                () -> avaliacoes.criar(cliente.firebaseId(), id, notas(1, 1, null)));
    }

    @Test
    void consultaPublicaNaoExpoeIdentificadoresPrivadosEHistoricoAntigoNaoInventaTipo()
            throws Exception {
        var id = atendimentoParaAvaliar(true);
        jdbc.update("update agendamento set tipo_veiculo_id_historico = null where id = ?", id);
        entityManager.clear();
        var criada = avaliacoes.criar(cliente.firebaseId(), id, notas(4, 2, null));
        assertNull(criada.tipoVeiculoId());
        assertEquals(1, avaliacoes.resumir(perfil.id(), null, null).quantidadeSemTipoVeiculo());
        assertEquals(0, avaliacoes.resumir(perfil.id(), null, tipo).quantidade());
        mvc.perform(get("/api/v1/prestadores/{id}/avaliacoes", perfil.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].agendamentoId").doesNotExist())
                .andExpect(jsonPath("$.content[0].clienteId").doesNotExist())
                .andExpect(jsonPath("$.content[0].email").doesNotExist());
        mvc.perform(get("/api/v1/prestadores/{id}/avaliacoes/resumo", perfil.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mediaGeral").value(4));
        mvc.perform(get("/api/v1/avaliacoes/resumos").param("prestadorIds", perfil.id().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$['" + perfil.id() + "'].quantidade").value(1));
        mvc.perform(get("/api/v1/prestadores/me/avaliacoes")).andExpect(status().isUnauthorized());
        mvc.perform(
                        get("/api/v1/avaliacoes/agendamento/{id}", id)
                                .header("Authorization", "Bearer outro"))
                .andExpect(status().isNotFound());
    }

    @Test
    void endpointsDeAvaliacaoValidamNotasFracionadasEPermissoesDeEscrita() throws Exception {
        var id = atendimentoParaAvaliar(true);
        var body =
                """
                {"agendamentoId":"%s","notaGeral":4,"comentario":"  Atendimento   ótimo  ",
                 "servicos":[{"especialidadeId":%d,"nota":5}]}
                """
                        .formatted(id, especialidade);
        mvc.perform(
                        post("/api/v1/avaliacoes")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(body.replace("\"notaGeral\":4", "\"notaGeral\":4.5")))
                .andExpect(status().isBadRequest());
        mvc.perform(
                        post("/api/v1/avaliacoes")
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.comentario").value("Atendimento ótimo"));
        var avaliacao = avaliacoes.consultarAgendamento(cliente.firebaseId(), id);
        mvc.perform(
                        put("/api/v1/avaliacoes/{id}", avaliacao.id())
                                .header("Authorization", "Bearer outro")
                                .contentType("application/json")
                                .content(body))
                .andExpect(status().isNotFound());
        mvc.perform(
                        put("/api/v1/avaliacoes/{id}", avaliacao.id())
                                .header("Authorization", "Bearer cliente")
                                .contentType("application/json")
                                .content(body.replace("\"notaGeral\":4", "\"notaGeral\":3")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notaGeral").value(3));
        mvc.perform(
                        get("/api/v1/prestadores/me/avaliacoes")
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].agendamentoId").value(id.toString()));
        mvc.perform(
                        delete("/api/v1/avaliacoes/{id}", avaliacao.id())
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isForbidden());
        mvc.perform(
                        delete("/api/v1/avaliacoes/{id}", avaliacao.id())
                                .header("Authorization", "Bearer cliente"))
                .andExpect(status().isNoContent());
    }

    @Test
    void pendentesAtrasadosPermitemConfirmacaoRecusaECancelamentoDoCliente() throws Exception {
        var aprovar = agendamentos.criar(cliente.firebaseId(), command(veiculo));
        var recusar = agendamentos.criar(cliente.firebaseId(), command(carro(cliente)));
        var cancelar = agendamentos.criar(cliente.firebaseId(), command(carro(cliente)));
        var ontem = LocalDate.now(ZoneId.of("America/Sao_Paulo")).minusDays(1);

        jdbc.update("update agendamento set data = ? where horario_id = ?", ontem, horario.id());
        jdbc.update("update horario_atendimento set data = ? where id = ?", ontem, horario.id());
        entityManager.clear();

        mvc.perform(
                        get("/api/v1/agendamentos/{id}", aprovar.id())
                                .header("Authorization", "Bearer prestador")
                                .accept("application/hal+json"))
                .andExpect(jsonPath("$._links.confirmar").exists())
                .andExpect(jsonPath("$._links.cancelar").exists());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/confirmar", aprovar.id())
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isOk());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/cancelar", recusar.id())
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isOk());
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/cancelar", cancelar.id())
                                .header("Authorization", "Bearer cliente"))
                .andExpect(status().isOk());
        assertEquals(1, reservas.countByHorario_Id(horario.id()));
        mvc.perform(
                        patch("/api/v1/agendamentos/{id}/cancelar", aprovar.id())
                                .header("Authorization", "Bearer prestador"))
                .andExpect(status().isOk());
        assertEquals(0, reservas.countByHorario_Id(horario.id()));
    }
}
