package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.adapter;

import br.com.edu.ifpe.mobifix.api.notificacao.application.NotificacaoException;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.Notificacao;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.PaginaNotificacoes;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.port.NotificacaoPort;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.DispositivoPushEntity;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.EnvioPushEntity;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.entity.NotificacaoEntity;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository.DispositivoPushJpaRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository.EnvioPushJpaRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.persistence.repository.NotificacaoJpaRepository;
import br.com.edu.ifpe.mobifix.api.prestador.infrastructure.persistence.entity.PerfilPrestadorEntity;
import br.com.edu.ifpe.mobifix.api.usuario.infrastructure.persistence.entity.UsuarioEntity;

import jakarta.persistence.EntityManager;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

@Repository
public class NotificacaoPersistenceAdapter implements NotificacaoPort {

    private final EntityManager em;

    private final NotificacaoJpaRepository notificacoes;

    private final DispositivoPushJpaRepository dispositivos;

    private final EnvioPushJpaRepository envios;

    public NotificacaoPersistenceAdapter(
            EntityManager em,
            NotificacaoJpaRepository notificacoes,
            DispositivoPushJpaRepository dispositivos,
            EnvioPushJpaRepository envios) {
        this.em = em;
        this.notificacoes = notificacoes;
        this.dispositivos = dispositivos;
        this.envios = envios;
    }

    @Override
    public UUID usuarioPrestador(UUID prestadorId) {
        PerfilPrestadorEntity perfil = em.find(PerfilPrestadorEntity.class, prestadorId);

        if (perfil == null) {
            throw new IllegalStateException("Prestador vinculado ao evento não encontrado.");
        }

        return perfil.getUsuario().getId();
    }

    @Override
    public void registrar(Notificacao item) {
        NotificacaoEntity notificacao =
                notificacoes.save(
                        new NotificacaoEntity(
                                item, em.getReference(UsuarioEntity.class, item.usuarioId())));

        dispositivos
                .findByUsuario_IdAndAtivoTrueAndExpiraEmAfter(item.usuarioId(), item.criadaEm())
                .forEach(dispositivo -> envios.save(new EnvioPushEntity(notificacao, dispositivo)));
    }

    @Override
    public PaginaNotificacoes listar(UUID usuarioId, int page, int size) {
        var pagina =
                notificacoes.findByUsuario_IdOrderByCriadaEmDescIdDesc(
                        usuarioId, PageRequest.of(page, size));

        return new PaginaNotificacoes(
                pagina.map(NotificacaoEntity::toDomain).getContent(),
                page,
                size,
                pagina.getTotalElements(),
                pagina.getTotalPages(),
                notificacoes.countByUsuario_IdAndLidaEmIsNull(usuarioId));
    }

    @Override
    public Optional<Notificacao> consultar(UUID usuarioId, UUID notificacaoId) {
        return notificacoes
                .findByIdAndUsuario_Id(notificacaoId, usuarioId)
                .map(NotificacaoEntity::toDomain);
    }

    @Override
    public boolean marcarLida(UUID usuarioId, UUID id, Instant agora) {
        return notificacoes.marcarLida(usuarioId, id, agora) > 0;
    }

    @Override
    public UUID registrarDispositivo(
            UUID usuarioId,
            UUID instalacaoId,
            String segredo,
            String token,
            Instant expiraEm,
            Instant agora) {
        dispositivos
                .findByToken(token)
                .filter(outro -> !outro.getId().equals(instalacaoId))
                .ifPresent(outro -> {
                    if (outro.isAtivo()
                            && outro.getExpiraEm().isAfter(agora)
                            && !outro.getUsuario().getId().equals(usuarioId)) {
                        throw new NotificacaoException(
                                409,
                                "Token vinculado a outra instalação ativa. Saia da conta anterior"
                                        + " ou aguarde o vínculo anterior vencer.");
                    }

                    outro.liberarToken();
                    dispositivos.flush();
                });

        var atual = dispositivos.bloquear(instalacaoId);
        UsuarioEntity usuario = em.getReference(UsuarioEntity.class, usuarioId);

        if (atual.isPresent()) {
            DispositivoPushEntity dispositivo = atual.get();
            validarInstalacao(dispositivo, segredo);
            dispositivo.atualizar(usuario, token, expiraEm);
            return dispositivo.getVinculo();
        } else {
            DispositivoPushEntity dispositivo =
                    dispositivos.save(
                            new DispositivoPushEntity(
                                    instalacaoId, usuario, hash(segredo), token, expiraEm));
            return dispositivo.getVinculo();
        }
    }

    @Override
    public void revogarDispositivo(UUID instalacaoId, String segredo, UUID vinculo) {
        dispositivos
                .bloquear(instalacaoId)
                .ifPresent(dispositivo -> {
                    boolean segredoValido =
                            MessageDigest.isEqual(
                                    dispositivo
                                            .getSegredoHash()
                                            .getBytes(StandardCharsets.US_ASCII),
                                    hash(segredo).getBytes(StandardCharsets.US_ASCII));

                    if (segredoValido && dispositivo.getVinculo().equals(vinculo)) {
                        dispositivo.desativar();
                    }
                });
    }

    @Override
    public void removerDispositivo(UUID usuarioId, UUID instalacaoId, String segredo) {
        dispositivos
                .bloquear(instalacaoId)
                .ifPresent(dispositivo -> {
                    validarInstalacao(dispositivo, segredo);

                    if (!dispositivo.getUsuario().getId().equals(usuarioId)) {
                        throw new NotificacaoException(403, "Instalação vinculada a outra conta.");
                    }

                    dispositivo.desativar();
                });
    }

    private void validarInstalacao(DispositivoPushEntity dispositivo, String segredo) {
        boolean valido =
                MessageDigest.isEqual(
                        dispositivo.getSegredoHash().getBytes(StandardCharsets.US_ASCII),
                        hash(segredo).getBytes(StandardCharsets.US_ASCII));

        if (!valido) {
            throw new NotificacaoException(403, "Identificação da instalação inválida.");
        }
    }

    private String hash(String segredo) {
        try {
            byte[] bytes =
                    MessageDigest.getInstance("SHA-256")
                            .digest(segredo.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(bytes);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 indisponível.", exception);
        }
    }
}
