package br.com.edu.ifpe.mobifix.api.shared.infrastructure.security;

import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;

@Configuration
public class FirebaseConfiguration {
    // Inicialização adiada: rotas públicas não dependem de credenciais disponíveis.
    @Bean(destroyMethod = "delete")
    @Lazy
    FirebaseApp firebaseApp(
            @Value("${app.firebase.project-id}") String projectId,
            @Value("${app.firebase.credentials-path:}") String credentialsPath
    ) throws IOException {
        if (projectId.isBlank()) throw new IllegalStateException("Configure FIREBASE_PROJECT_ID.");
        if (System.getenv("FIREBASE_AUTH_EMULATOR_HOST") != null) {
            throw new IllegalStateException("O emulador Firebase não é permitido nesta configuração.");
        }
        return FirebaseApp.initializeApp(FirebaseOptions.builder()
                .setProjectId(projectId)
                .setCredentials(carregarCredenciais(credentialsPath))
                .build(), "mobifix-api");
    }

    // Com caminho informado (GOOGLE_APPLICATION_CREDENTIALS, inclusive vindo do .env) lê o arquivo;
    // sem caminho, mantém o comportamento anterior (credenciais padrão do ambiente).
    private static GoogleCredentials carregarCredenciais(String credentialsPath) throws IOException {
        if (credentialsPath.isBlank()) {
            return GoogleCredentials.getApplicationDefault();
        }
        try (InputStream arquivo = new FileInputStream(credentialsPath.strip())) {
            return GoogleCredentials.fromStream(arquivo);
        }
    }

    @Bean
    @Lazy
    FirebaseAuth firebaseAuth(FirebaseApp app) { return FirebaseAuth.getInstance(app); }
}
