package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository;

import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.NotificacaoEntity;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface NotificacaoJpaRepository extends JpaRepository<NotificacaoEntity, UUID> {

    Page<NotificacaoEntity> findByUsuario_IdOrderByCriadaEmDescIdDesc(
            UUID usuarioId, Pageable pageable);

    Optional<NotificacaoEntity> findByIdAndUsuario_Id(UUID id, UUID usuarioId);

    long countByUsuario_IdAndLidaEmIsNull(UUID usuarioId);

    @Modifying
    @Query(
            "update NotificacaoEntity n set n.lidaEm = coalesce(n.lidaEm, :agora) where n.id = :id"
                    + " and n.usuario.id = :usuarioId")
    int marcarLida(
            @Param("usuarioId") UUID usuarioId,
            @Param("id") UUID id,
            @Param("agora") Instant agora);
}
