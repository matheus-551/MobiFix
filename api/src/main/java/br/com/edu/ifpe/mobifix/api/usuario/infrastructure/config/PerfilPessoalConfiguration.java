package br.com.edu.ifpe.mobifix.api.usuario.infrastructure.config;

import br.com.edu.ifpe.mobifix.api.usuario.application.GerenciarPerfilPessoal;
import br.com.edu.ifpe.mobifix.api.usuario.application.useCase.consultarUsuarioAtual.ConsultarUsuarioAtual;
import br.com.edu.ifpe.mobifix.api.usuario.domain.port.DadosPerfilRepository;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class PerfilPessoalConfiguration {

    @Bean
    GerenciarPerfilPessoal gerenciarPerfilPessoal(
            ConsultarUsuarioAtual usuarios, DadosPerfilRepository dados) {
        return new GerenciarPerfilPessoal(usuarios, dados);
    }
}
