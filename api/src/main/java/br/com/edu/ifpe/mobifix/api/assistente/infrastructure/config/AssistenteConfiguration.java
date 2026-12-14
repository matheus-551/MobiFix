package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.config;

import br.com.edu.ifpe.mobifix.api.assistente.application.LimitadorTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.application.TriarProblema;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade;
import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.PerguntasTriagem;
import br.com.edu.ifpe.mobifix.api.assistente.infrastructure.ml.ClassificadorTfIdf;
import br.com.edu.ifpe.mobifix.api.catalogo.application.ListarEspecialidades;
import br.com.edu.ifpe.mobifix.api.catalogo.application.ListarTiposVeiculo;
import br.com.edu.ifpe.mobifix.api.prestador.application.busca.BuscarPrestadores;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.io.InputStream;
import java.time.Clock;
import java.time.Duration;

@Configuration
public class AssistenteConfiguration {

    @Bean
    public ClassificadorEspecialidade classificadorEspecialidade() throws IOException {
        try (InputStream entrada = new ClassPathResource("assistente/modelo.txt").getInputStream()) {
            return ClassificadorTfIdf.carregar(entrada);
        }
    }

    @Bean
    public PerguntasTriagem perguntasTriagem() throws IOException {
        try (InputStream entrada = new ClassPathResource("assistente/perguntas.txt").getInputStream()) {
            return PerguntasTriagem.carregar(entrada);
        }
    }

    @Bean
    public LimitadorTriagem limitadorTriagem(
            @Value("${app.assistente.limite-por-minuto:10}") int limitePorMinuto
    ) {
        return new LimitadorTriagem(limitePorMinuto, Duration.ofMinutes(1), Clock.systemUTC());
    }

    @Bean
    public TriarProblema triarProblema(
            ClassificadorEspecialidade classificador,
            ListarEspecialidades listarEspecialidades,
            ListarTiposVeiculo listarTiposVeiculo,
            BuscarPrestadores buscarPrestadores,
            ReputacaoPrestadores reputacao,
            PerguntasTriagem perguntas
    ) {
        return new TriarProblema(
                classificador, listarEspecialidades, listarTiposVeiculo, buscarPrestadores, reputacao, perguntas);
    }
}
