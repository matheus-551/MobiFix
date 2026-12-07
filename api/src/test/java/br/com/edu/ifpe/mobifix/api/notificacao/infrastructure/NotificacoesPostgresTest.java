package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.edu.ifpe.mobifix.api.agenda.application.CriarHorarioCommand;
import br.com.edu.ifpe.mobifix.api.agenda.application.GerenciarAgenda;
import br.com.edu.ifpe.mobifix.api.agenda.domain.model.HorarioAtendimento;
import br.com.edu.ifpe.mobifix.api.agendamento.application.Agendamentos;
import br.com.edu.ifpe.mobifix.api.agendamento.application.CriarAgendamentoCommand;
import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.Agendamento;
import br.com.edu.ifpe.mobifix.api.avaliacao.application.AvaliarCommand;
import br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.transaction.AvaliacoesTransacionais;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.port.EspecialidadeRepository;
import br.com.edu.ifpe.mobifix.api.catalogo.domain.port.TipoVeiculoRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.application.NotificacaoException;
import br.com.edu.ifpe.mobifix.api.notificacao.application.port.EnviarPush;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.EnvioPushEntity.Estado;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository.DispositivoPushJpaRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository.EnvioPushJpaRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository.NotificacaoJpaRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.transaction.DespacharPushTransacional;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.transaction.NotificacoesTransacionais;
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
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@EnabledIfSystemProperty(named = "mobifix.test.postgres", matches = "true")
@SpringBootTest(properties = {"app.push.enabled=false", "app.agenda.geracao.automatica=false"})
@Transactional
class NotificacoesPostgresTest {

    @Autowired
    private UsuarioRepository usuarios;

    @Autowired
    private PerfilPrestadorRepository perfis;

    @Autowired
    private VeiculoRepository veiculos;

    @Autowired
    private TipoVeiculoRepository tipos;

    @Autowired
    private EspecialidadeRepository especialidades;

    @Autowired
    private GerenciarAgenda agenda;

    @Autowired
    private Agendamentos agendamentos;

    @Autowired
    private AvaliacoesTransacionais avaliacoes;

    @Autowired
    private NotificacoesTransacionais notificacoes;

    @Autowired
    private NotificacaoJpaRepository historico;

    @Autowired
    private EnvioPushJpaRepository envios;

    @Autowired
    private DispositivoPushJpaRepository dispositivos;

    @Autowired
    private DespacharPushTransacional despachar;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager em;

    @Autowired
    private PlatformTransactionManager transacoes;

    @Autowired
    private WebApplicationContext contexto;

    @MockitoBean
    private EnviarPush transporte;

    @MockitoBean
    private VerificadorTokenFirebase verificador;

    private MockMvc mvc;

    private record Cenario(
            Usuario cliente,
            Usuario prestador,
            PerfilPrestador perfil,
            Veiculo veiculo,
            HorarioAtendimento horario,
            Long especialidade) {}

    @BeforeEach
    void prepararMvc() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
    }

    private Usuario conta(TipoUsuario tipo) {
        String uid = UUID.randomUUID().toString();

        return usuarios.salvar(
                new Usuario(
                        UUID.randomUUID(),
                        uid,
                        "Teste",
                        "Push",
                        uid + "@example.com",
                        "81999999999",
                        "PE",
                        tipo,
                        true));
    }

    private Cenario cenario() {
        Usuario cliente = conta(TipoUsuario.CLIENTE);
        Usuario prestador = conta(TipoUsuario.PRESTADOR);
        Long tipo = tipos.listarTodos().getFirst().id();
        Long especialidade = especialidades.listarTodos().getFirst().id();
        PerfilPrestador perfil =
                perfis.salvar(
                        new PerfilPrestador(
                                UUID.randomUUID(),
                                prestador.id(),
                                "Oficina push",
                                null,
                                new Endereco(
                                        "Rua A", "1", null, "Centro", "Recife", "PE", "50000000"),
                                Set.of(tipo),
                                Set.of(especialidade)));
        Veiculo veiculo =
                veiculos.salvar(
                        new Veiculo(
                                UUID.randomUUID(), cliente.id(), tipo, "Fiat", "Uno", 2020, null));
        HorarioAtendimento horario =
                agenda.criar(
                        prestador.firebaseId(),
                        new CriarHorarioCommand(
                                LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(2),
                                LocalTime.NOON,
                                3));

        return new Cenario(cliente, prestador, perfil, veiculo, horario, especialidade);
    }

    private Agendamento reservar(Cenario cenario) {
        return agendamentos.criar(
                cenario.cliente().firebaseId(),
                new CriarAgendamentoCommand(
                        cenario.veiculo().id(), cenario.horario().id(), cenario.especialidade()));
    }

    private UUID dispositivo(Usuario usuario, UUID instalacao) {
        return notificacoes.registrarDispositivo(
                usuario.firebaseId(),
                instalacao,
                "a".repeat(64),
                "ExpoPushToken[" + instalacao.toString().replace("-", "") + "]");
    }

    @Test
    void eventosReaisGeramAvisosParaOsDestinatariosCorretosSemEnviarAntesDoCommit() {
        Cenario dados = cenario();
        dispositivo(dados.cliente(), UUID.randomUUID());
        dispositivo(dados.prestador(), UUID.randomUUID());
        Agendamento item = reservar(dados);

        LocalDate ontem = LocalDate.now(ZoneId.of("America/Sao_Paulo")).minusDays(1);

        em.flush();
        jdbc.update("update agendamento set data = ? where id = ?", ontem, item.id());
        jdbc.update(
                "update horario_atendimento set data = ? where id = ?",
                ontem,
                dados.horario().id());
        em.clear();

        agendamentos.confirmar(dados.prestador().firebaseId(), item.id());
        agendamentos.concluir(dados.prestador().firebaseId(), item.id());
        avaliacoes.criar(
                dados.cliente().firebaseId(),
                item.id(),
                new AvaliarCommand(
                        5,
                        "Bom serviço",
                        List.of(new AvaliarCommand.NotaServico(dados.especialidade(), 5))));
        em.flush();

        assertEquals(2, notificacoes.listar(dados.cliente().firebaseId(), 0, 20).totalElements());
        assertEquals(4, notificacoes.listar(dados.prestador().firebaseId(), 0, 20).totalElements());
        assertEquals(6, envios.count());
        verify(transporte, never()).enviar(any(), any(), any());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void rollbackDaReservaTambemRemoveHistoricoEFila() {
        long antes = historico.count();
        TransactionTemplate transacao = new TransactionTemplate(transacoes);

        transacao.executeWithoutResult(status -> {
            Cenario dados = cenario();
            dispositivo(dados.prestador(), UUID.randomUUID());
            reservar(dados);
            em.flush();
            assertEquals(antes + 1, historico.count());
            status.setRollbackOnly();
        });

        assertEquals(antes, historico.count());
    }

    @Test
    void leituraExigeContaDonaDaNotificacao() throws Exception {
        Cenario dados = cenario();
        reservar(dados);
        UUID id =
                notificacoes
                        .listar(dados.prestador().firebaseId(), 0, 20)
                        .content()
                        .getFirst()
                        .id();
        when(verificador.verificar("cliente-push")).thenReturn(dados.cliente().firebaseId());
        when(verificador.verificar("prestador-push")).thenReturn(dados.prestador().firebaseId());

        mvc.perform(get("/api/v1/notificacoes/me")).andExpect(status().isUnauthorized());
        mvc.perform(
                        get("/api/v1/notificacoes/me/{id}", id)
                                .header("Authorization", "Bearer cliente-push"))
                .andExpect(status().isNotFound());
        mvc.perform(
                        put("/api/v1/notificacoes/me/{id}/lida", id)
                                .header("Authorization", "Bearer cliente-push"))
                .andExpect(status().isNotFound());
        mvc.perform(
                        put("/api/v1/notificacoes/me/{id}/lida", id)
                                .header("Authorization", "Bearer prestador-push"))
                .andExpect(status().isNoContent());

        assertEquals(0, notificacoes.listar(dados.prestador().firebaseId(), 0, 20).naoLidas());
    }

    @Test
    void trocaDeContaCancelaEnvioAntigoERevogacaoAntigaNaoAfetaNovoVinculo() throws Exception {
        Cenario dados = cenario();
        UUID instalacao = UUID.randomUUID();
        UUID antigo = dispositivo(dados.prestador(), instalacao);
        reservar(dados);
        UUID novo = dispositivo(dados.cliente(), instalacao);
        em.flush();

        mvc.perform(
                        post("/api/v1/notificacoes/dispositivos/{id}/revogar", instalacao)
                                .contentType("application/json")
                                .content(
                                        "{\"segredo\":\"%s\",\"vinculo\":\"%s\"}"
                                                .formatted("a".repeat(64), antigo)))
                .andExpect(status().isNoContent());

        assertTrue(dispositivos.findById(instalacao).orElseThrow().isAtivo());
        assertEquals(novo, dispositivos.findById(instalacao).orElseThrow().getVinculo());
        assertTrue(despachar.processarProximo());
        assertEquals(Estado.CANCELADO, envios.findAll().getFirst().getEstado());
        verify(transporte, never()).enviar(any(), any(), any());
        assertThrows(
                NotificacaoException.class,
                () ->
                        notificacoes.registrarDispositivo(
                                dados.cliente().firebaseId(),
                                instalacao,
                                "b".repeat(64),
                                "ExpoPushToken[qualqueroutrotokenvalido]"));
    }

    @Test
    void falhaTransitoriaMantemFilaEReciboInvalidoDesativaToken() {
        Cenario dados = cenario();
        UUID instalacao = UUID.randomUUID();
        dispositivo(dados.prestador(), instalacao);
        reservar(dados);
        em.flush();

        when(transporte.enviar(any(), any(), any()))
                .thenThrow(new IllegalStateException("offline"));
        assertTrue(despachar.processarProximo());
        assertEquals(Estado.PENDENTE, envios.findAll().getFirst().getEstado());
        assertEquals(1, envios.findAll().getFirst().getTentativas());

        jdbc.update(
                "update envio_push set proxima_tentativa = ?",
                java.sql.Timestamp.from(Instant.now().minusSeconds(60)));
        em.clear();
        org.mockito.Mockito.doReturn(EnviarPush.Resultado.aguardar("recibo-teste"))
                .when(transporte)
                .enviar(any(), any(), any());
        assertTrue(despachar.processarProximo());
        assertEquals(Estado.RECIBO_PENDENTE, envios.findAll().getFirst().getEstado());

        jdbc.update(
                "update envio_push set proxima_tentativa = ?",
                java.sql.Timestamp.from(Instant.now().minusSeconds(60)));
        em.clear();
        clearInvocations(transporte);
        when(transporte.consultarRecibo("recibo-teste"))
                .thenReturn(EnviarPush.Resultado.falha("DeviceNotRegistered", true, true));
        assertTrue(despachar.processarProximo());
        assertEquals(Estado.FALHOU, envios.findAll().getFirst().getEstado());
        em.flush();
        em.clear();
        assertFalse(dispositivos.findById(instalacao).orElseThrow().isAtivo());
        verify(transporte, never()).enviar(any(), any(), any());
    }

    @Test
    void reinstalacaoDaMesmaContaReutilizaTokenMasOutraContaNaoTomaVinculoAtivo() {
        Cenario dados = cenario();

        UUID anterior = UUID.randomUUID();

        UUID nova = UUID.randomUUID();

        dispositivo(dados.prestador(), anterior);

        String token = dispositivos.findById(anterior).orElseThrow().getToken();

        assertThrows(
                NotificacaoException.class,
                () ->
                        notificacoes.registrarDispositivo(
                                dados.cliente().firebaseId(), nova, "b".repeat(64), token));

        notificacoes.registrarDispositivo(
                dados.prestador().firebaseId(), nova, "b".repeat(64), token);

        assertFalse(dispositivos.findById(anterior).orElseThrow().isAtivo());
        assertTrue(dispositivos.findById(nova).orElseThrow().isAtivo());
    }

    @Test
    void servidorDefineValidadeDoAparelhoERenovaSemDependerDaSessao() throws Exception {
        Cenario dados = cenario();

        UUID instalacao = UUID.randomUUID();

        String token = "ExpoPushToken[tokenregistrovalido123]";

        when(verificador.verificar("prestador-push")).thenReturn(dados.prestador().firebaseId());

        Instant antes = Instant.now();

        mvc.perform(
                        put("/api/v1/notificacoes/me/dispositivos/{id}", instalacao)
                                .header("Authorization", "Bearer prestador-push")
                                .contentType("application/json")
                                .content(
                                        "{\"segredo\":\"%s\",\"token\":\"%s\",\"expiraEm\":\"2000-01-01T00:00:00Z\"}"
                                                .formatted("a".repeat(64), token)))
                .andExpect(status().isOk());

        var dispositivo = dispositivos.findById(instalacao).orElseThrow();

        UUID vinculo = dispositivo.getVinculo();

        assertTrue(dispositivo.getExpiraEm().isAfter(antes.plusSeconds(29 * 24 * 3600)));
        assertTrue(dispositivo.getExpiraEm().isBefore(Instant.now().plusSeconds(31 * 24 * 3600)));

        em.flush();
        jdbc.update(
                "update dispositivo_push set expira_em = ? where id = ?",
                java.sql.Timestamp.from(Instant.now().plusSeconds(6 * 3600)),
                instalacao);
        em.clear();

        UUID renovado =
                notificacoes.registrarDispositivo(
                        dados.prestador().firebaseId(), instalacao, "a".repeat(64), token);

        assertEquals(vinculo, renovado);
        assertTrue(
                dispositivos
                        .findById(instalacao)
                        .orElseThrow()
                        .getExpiraEm()
                        .isAfter(Instant.now().plusSeconds(29 * 24 * 3600)));
    }
}
