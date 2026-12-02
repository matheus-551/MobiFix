package br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.repository;

import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.entity.DadosPerfilEntity;

import org.jspecify.annotations.NullMarked;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

@NullMarked
public interface DadosPerfilJpaRepository extends JpaRepository<DadosPerfilEntity, UUID> {

    @Query(
            "select d from DadosPerfilEntity d, PerfilPrestadorEntity p where p.id = :prestadorId"
                + " and p.usuario.id = d.usuario.id and p.usuario.ativo = true and p.usuario.tipo ="
                + " 'PRESTADOR'")
    Optional<DadosPerfilEntity> buscarFotoPublica(UUID prestadorId);
}
