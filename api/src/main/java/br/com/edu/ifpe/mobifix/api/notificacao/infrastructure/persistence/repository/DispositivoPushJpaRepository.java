package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository;

import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.DispositivoPushEntity;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DispositivoPushJpaRepository extends JpaRepository<DispositivoPushEntity, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from DispositivoPushEntity d where d.id = :id")
    Optional<DispositivoPushEntity> bloquear(@Param("id") UUID id);

    List<DispositivoPushEntity> findByUsuario_IdAndAtivoTrueAndExpiraEmAfter(
            UUID usuarioId, Instant agora);

    @Modifying(flushAutomatically = true)
    @Query(
            "update DispositivoPushEntity d set d.ativo = false, d.vinculo = :novoVinculo where"
                    + " d.id = :id and d.vinculo = :vinculo")
    int desativarSeVinculado(
            @Param("id") UUID id,
            @Param("vinculo") UUID vinculo,
            @Param("novoVinculo") UUID novoVinculo);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<DispositivoPushEntity> findByToken(String token);
}
