package br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.persistence.adapter;

import br.com.edu.ifpe.mobifix.api.agendamento.infrastructure.persistence.entity.AgendamentoEntity;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.ResumoAvaliacoes;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.port.AvaliacaoRepository;
import br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.persistence.entity.AvaliacaoEntity;
import br.com.edu.ifpe.mobifix.api.catalogo.infrastructure.persistence.entity.EspecialidadeEntity;
import br.com.edu.ifpe.mobifix.api.prestador.infrastructure.persistence.repository.PerfilPrestadorJpaRepository;
import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.repository.UsuarioJpaRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.TypedQuery;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Repository
@Transactional(propagation = Propagation.MANDATORY)
public class AvaliacaoPersistenceAdapter implements AvaliacaoRepository {

    private final EntityManager entityManager;

    private final UsuarioJpaRepository usuarios;

    private final PerfilPrestadorJpaRepository prestadores;

    public AvaliacaoPersistenceAdapter(
            EntityManager entityManager,
            UsuarioJpaRepository usuarios,
            PerfilPrestadorJpaRepository prestadores) {
        this.entityManager = entityManager;
        this.usuarios = usuarios;
        this.prestadores = prestadores;
    }

    @Override
    public Optional<Autor> buscarAutor(String firebaseId, boolean bloquear) {
        var usuario =
                bloquear
                        ? usuarios.buscarParaAlteracao(firebaseId)
                        : usuarios.findByFirebaseId(firebaseId);
        return usuario.map(item ->
                new Autor(
                        item.getId(),
                        prestadores
                                .findByUsuario_Id(item.getId())
                                .map(perfil -> perfil.getId())
                                .orElse(null),
                        item.getTipo(),
                        item.isAtivo()));
    }

    @Override
    public Optional<Contexto> buscarContexto(UUID agendamentoId) {
        var agendamento =
                entityManager.find(
                        AgendamentoEntity.class, agendamentoId, LockModeType.PESSIMISTIC_WRITE);
        if (agendamento == null) {
            return Optional.empty();
        }
        var servicos =
                Stream.concat(
                                Stream.of(agendamento.getEspecialidade()),
                                agendamento.getEspecialidades().stream())
                        .collect(
                                Collectors.toMap(
                                        EspecialidadeEntity::getId,
                                        EspecialidadeEntity::getNome,
                                        (primeiro, outro) -> primeiro,
                                        LinkedHashMap::new));
        return Optional.of(
                new Contexto(
                        agendamento.getCliente().getId(),
                        agendamento.getPrestador().getId(),
                        agendamento.getStatus(),
                        agendamento.getData(),
                        agendamento.getTipoVeiculoIdHistorico(),
                        servicos));
    }

    @Override
    public Optional<Avaliacao> buscar(UUID id) {
        return Optional.ofNullable(entityManager.find(AvaliacaoEntity.class, id))
                .map(AvaliacaoEntity::toDomain);
    }

    @Override
    public Optional<Avaliacao> buscarPorAgendamento(UUID agendamentoId) {
        return entityManager
                .createQuery(
                        "select a from AvaliacaoEntity a where a.agendamento.id = :id",
                        AvaliacaoEntity.class)
                .setParameter("id", agendamentoId)
                .getResultStream()
                .findFirst()
                .map(AvaliacaoEntity::toDomain);
    }

    @Override
    public Avaliacao salvar(Avaliacao avaliacao) {
        var entity = entityManager.find(AvaliacaoEntity.class, avaliacao.id());
        if (entity == null) {
            entity =
                    new AvaliacaoEntity(
                            avaliacao,
                            entityManager.getReference(
                                    AgendamentoEntity.class, avaliacao.agendamentoId()));
            entityManager.persist(entity);
        } else {
            entity.atualizar(avaliacao);
        }
        entityManager.flush();
        return entity.toDomain();
    }

    @Override
    public void excluir(UUID id) {
        entityManager.remove(entityManager.getReference(AvaliacaoEntity.class, id));
        entityManager.flush();
    }

    @Override
    public boolean prestadorAtivo(UUID id) {
        return entityManager
                        .createQuery(
                                """
                                select count(p) from PerfilPrestadorEntity p
                                where p.id = :id and p.usuario.ativo = true and p.usuario.tipo = 'PRESTADOR'
                                """,
                                Long.class)
                        .setParameter("id", id)
                        .getSingleResult()
                > 0;
    }

    @Override
    public Pagina listar(UUID clienteId, UUID prestadorId, int page, int size) {
        var campo = clienteId != null ? "a.clienteId" : "a.prestadorId";
        var id = clienteId != null ? clienteId : prestadorId;
        var where = " where " + campo + " = :id";
        var total =
                entityManager
                        .createQuery("select count(a) from AvaliacaoEntity a" + where, Long.class)
                        .setParameter("id", id)
                        .getSingleResult();
        var content =
                entityManager
                        .createQuery(
                                "select a from AvaliacaoEntity a"
                                        + where
                                        + " order by a.criadoEm desc, a.id desc",
                                AvaliacaoEntity.class)
                        .setParameter("id", id)
                        .setFirstResult(Math.multiplyExact(page, size))
                        .setMaxResults(size)
                        .getResultList()
                        .stream()
                        .map(AvaliacaoEntity::toDomain)
                        .toList();
        return new Pagina(content, total, page, size);
    }

    @Override
    public ResumoAvaliacoes resumir(UUID prestadorId, Long especialidadeId, Long tipoVeiculoId) {
        var where = " where a.prestadorId = :prestadorId";
        if (tipoVeiculoId != null) {
            where += " and a.tipoVeiculoId = :tipoVeiculoId";
        }
        var filtroGeral =
                especialidadeId == null
                        ? ""
                        : " and exists (select s.id from AvaliacaoServicoEntity s where s.avaliacao"
                                + " = a and s.especialidadeId = :especialidadeId)";
        var grupos =
                parametros(
                                entityManager.createQuery(
                                        """
                                        select a.notaGeral, count(a), sum(case when a.tipoVeiculoId is null then 1 else 0 end), max(a.atualizadoEm)
                                        from AvaliacaoEntity a
                                        """
                                                + where
                                                + filtroGeral
                                                + " group by a.notaGeral",
                                        Object[].class),
                                prestadorId,
                                especialidadeId,
                                tipoVeiculoId)
                        .getResultList();
        var distribuicao = new LinkedHashMap<Integer, Long>();
        for (int nota = 1; nota <= 5; nota++) {
            distribuicao.put(nota, 0L);
        }
        long quantidade = 0;
        long soma = 0;
        long semTipo = 0;
        Instant atualizadoEm = null;
        for (var grupo : grupos) {
            int nota = ((Number) grupo[0]).intValue();
            long total = ((Number) grupo[1]).longValue();
            distribuicao.put(nota, total);
            quantidade += total;
            soma += nota * total;
            semTipo += ((Number) grupo[2]).longValue();
            var alterado = (Instant) grupo[3];
            if (atualizadoEm == null || alterado.isAfter(atualizadoEm)) {
                atualizadoEm = alterado;
            }
        }
        var filtroServico =
                especialidadeId == null ? "" : " and s.especialidadeId = :especialidadeId";
        var notas =
                parametros(
                                entityManager.createQuery(
                                        """
                                        select s.especialidadeId, coalesce(e.nome, max(s.nome)), sum(s.nota), count(s)
                                        from AvaliacaoServicoEntity s join s.avaliacao a
                                        left join EspecialidadeEntity e on e.id = s.especialidadeId
                                        """
                                                + where
                                                + filtroServico
                                                + " group by s.especialidadeId, e.nome order by"
                                                + " s.especialidadeId",
                                        Object[].class),
                                prestadorId,
                                especialidadeId,
                                tipoVeiculoId)
                        .getResultList();
        var servicos =
                notas.stream()
                        .map(item -> {
                            long somaNotas = ((Number) item[2]).longValue();
                            long total = ((Number) item[3]).longValue();
                            return new ResumoAvaliacoes.ResumoServico(
                                    (Long) item[0],
                                    (String) item[1],
                                    media(somaNotas, total),
                                    total,
                                    somaNotas);
                        })
                        .toList();
        return new ResumoAvaliacoes(
                media(soma, quantidade),
                quantidade,
                soma,
                distribuicao,
                semTipo,
                servicos,
                atualizadoEm);
    }

    @Override
    public Map<UUID, ResumoBasico> resumirPrestadores(List<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        var ativos =
                entityManager
                        .createQuery(
                                """
                                select p.id from PerfilPrestadorEntity p where p.id in :ids
                                and p.usuario.ativo = true and p.usuario.tipo = 'PRESTADOR'
                                """,
                                UUID.class)
                        .setParameter("ids", ids)
                        .getResultList();
        var resultado = new LinkedHashMap<UUID, ResumoBasico>();
        ativos.forEach(id -> resultado.put(id, new ResumoBasico(null, 0)));
        if (ativos.isEmpty()) {
            return resultado;
        }
        entityManager
                .createQuery(
                        """
                        select a.prestadorId, sum(a.notaGeral), count(a) from AvaliacaoEntity a
                        where a.prestadorId in :ids group by a.prestadorId
                        """,
                        Object[].class)
                .setParameter("ids", ativos)
                .getResultList()
                .forEach(item -> {
                    long soma = ((Number) item[1]).longValue();
                    long quantidade = ((Number) item[2]).longValue();
                    resultado.put(
                            (UUID) item[0], new ResumoBasico(media(soma, quantidade), quantidade));
                });
        return resultado;
    }

    private <T> TypedQuery<T> parametros(
            TypedQuery<T> query, UUID prestadorId, Long especialidadeId, Long tipoVeiculoId) {
        query.setParameter("prestadorId", prestadorId);
        if (especialidadeId != null) {
            query.setParameter("especialidadeId", especialidadeId);
        }
        if (tipoVeiculoId != null) {
            query.setParameter("tipoVeiculoId", tipoVeiculoId);
        }
        return query;
    }

    private BigDecimal media(long soma, long quantidade) {
        return quantidade == 0
                ? null
                : BigDecimal.valueOf(soma)
                        .divide(BigDecimal.valueOf(quantidade), 4, RoundingMode.HALF_UP);
    }
}
