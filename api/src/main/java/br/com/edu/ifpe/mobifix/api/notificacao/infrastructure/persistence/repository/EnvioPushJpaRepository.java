package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository;

import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.EnvioPushEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface EnvioPushJpaRepository extends JpaRepository<EnvioPushEntity, UUID> {

    @Query(
            value =
                    "select * from envio_push where estado in ('PENDENTE', 'RECIBO_PENDENTE') and"
                        + " proxima_tentativa <= :agora order by proxima_tentativa, id limit 1 for"
                        + " update skip locked",
            nativeQuery = true)
    Optional<EnvioPushEntity> proximo(@Param("agora") Instant agora);
}
