package br.com.edu.ifpe.mobifix.api.shared.infrastructure.security;

import org.springframework.security.authentication.BadCredentialsException;

public class SessaoExpiradaException extends BadCredentialsException {

    public SessaoExpiradaException() {
        super("Sua sessão expirou após cinco horas. Entre novamente para continuar.");
    }
}
