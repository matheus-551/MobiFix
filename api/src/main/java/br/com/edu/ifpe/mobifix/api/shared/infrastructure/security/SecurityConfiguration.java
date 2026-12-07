package br.com.edu.ifpe.mobifix.api.shared.infrastructure.security;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderNotFoundException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfiguration {
    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, VerificadorTokenFirebase verificador)
            throws Exception {
        return http.csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> {})
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(e ->
                        e.authenticationEntryPoint(
                                        (req, res, ex) -> RespostaSeguranca.escrever(res, 401))
                                .accessDeniedHandler(
                                        (req, res, ex) -> RespostaSeguranca.escrever(res, 403)))
                .authorizeHttpRequests(a ->
                        a.dispatcherTypeMatchers(DispatcherType.ERROR)
                                .permitAll()
                                .requestMatchers(
                                        HttpMethod.GET,
                                        "/swagger-ui.html",
                                        "/swagger-ui/**",
                                        "/v3/api-docs",
                                        "/v3/api-docs/**")
                                .permitAll()
                                .requestMatchers(
                                        org.springframework.http.HttpMethod.POST,
                                        "/api/v1/notificacoes/dispositivos/{id}/revogar")
                                .permitAll()
                                .requestMatchers(
                                        org.springframework.http.HttpMethod.POST,
                                        "/api/v1/autenticacao/senha/recuperar")
                                .permitAll()
                                .requestMatchers(
                                        "/api/v1/prestadores/me", "/api/v1/prestadores/me/**")
                                .authenticated()
                                .requestMatchers(
                                        HttpMethod.GET,
                                        "/api/v1/tipos-veiculo",
                                        "/api/v1/especialidades",
                                        "/api/v1/prestadores",
                                        "/api/v1/prestadores/{id}",
                                        "/api/v1/prestadores/{id}/horarios",
                                        "/api/v1/prestadores/{id}/foto",
                                        "/api/v1/prestadores/{id}/avaliacoes",
                                        "/api/v1/prestadores/{id}/avaliacoes/resumo",
                                        "/api/v1/avaliacoes/resumos")
                                .permitAll()
                                .anyRequest()
                                .authenticated())
                .addFilterBefore(
                        new FirebaseAuthenticationFilter(verificador),
                        UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    // Impede a criação de usuário/senha local pelo auto-configurador: somente tokens Firebase.
    @Bean
    AuthenticationManager authenticationManager() {
        return authentication -> {
            throw new ProviderNotFoundException("Utilize um ID token Firebase.");
        };
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins}") String origins) {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(
                Arrays.stream(origins.split(","))
                        .map(String::strip)
                        .filter(s -> !s.isEmpty())
                        .toList());
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        cors.setExposedHeaders(List.of("Location", "WWW-Authenticate", "Retry-After"));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }
}
