package br.com.edu.ifpe.mobifix.api.assistente.domain.port;

import java.util.List;

public interface ClassificadorEspecialidade {

    List<Previsao> classificar(String texto);

    record Previsao(String especialidade, double probabilidade) {}
}
