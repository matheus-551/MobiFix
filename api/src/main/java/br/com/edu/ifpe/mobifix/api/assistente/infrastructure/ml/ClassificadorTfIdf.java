package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.ml;

import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade;
import br.com.edu.ifpe.mobifix.api.assistente.domain.service.NormalizadorTexto;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Executa o modelo treinado pelo ml/treinar.py: TF-IDF de n-gramas de caracteres
 * (analisador char_wb do scikit-learn) + regressão logística multinomial.
 */
public class ClassificadorTfIdf implements ClassificadorEspecialidade {

    private final int ngramMin;

    private final int ngramMax;

    private final List<String> classes;

    private final double[] intercepto;

    private final Map<String, Termo> termos;

    private ClassificadorTfIdf(
            int ngramMin,
            int ngramMax,
            List<String> classes,
            double[] intercepto,
            Map<String, Termo> termos
    ) {
        this.ngramMin = ngramMin;
        this.ngramMax = ngramMax;
        this.classes = classes;
        this.intercepto = intercepto;
        this.termos = termos;
    }

    public static ClassificadorTfIdf carregar(InputStream entrada) throws IOException {
        int min = 0;
        int max = 0;
        List<String> classes = List.of();
        double[] intercepto = new double[0];
        Map<String, Termo> termos = new HashMap<>();

        BufferedReader leitor = new BufferedReader(new InputStreamReader(entrada, StandardCharsets.UTF_8));
        String linha = leitor.readLine();

        while (linha != null) {
            if (linha.startsWith("#ngram\t")) {
                String[] partes = linha.split("\t");
                min = Integer.parseInt(partes[1]);
                max = Integer.parseInt(partes[2]);
            } else if (linha.startsWith("#classes\t")) {
                String[] partes = linha.split("\t");
                classes = List.of(partes).subList(1, partes.length);
            } else if (linha.startsWith("#intercepto\t")) {
                intercepto = lerNumeros(linha.split("\t"), 1);
            } else if (!linha.isEmpty()) {
                String[] partes = linha.split("\t", -1);
                double idf = Double.parseDouble(partes[1]);
                termos.put(partes[0], new Termo(idf, lerNumeros(partes, 2)));
            }

            linha = leitor.readLine();
        }

        if (classes.isEmpty() || min <= 0 || intercepto.length != classes.size()) {
            throw new IllegalStateException("Modelo do assistente inválido ou incompleto.");
        }

        return new ClassificadorTfIdf(min, max, List.copyOf(classes), intercepto, Map.copyOf(termos));
    }

    @Override
    public List<Previsao> classificar(String texto) {
        Map<String, Integer> contagem = contarNgramas(NormalizadorTexto.normalizar(texto));
        double[] scores = intercepto.clone();
        double[] pesos = new double[contagem.size()];
        Termo[] encontrados = new Termo[contagem.size()];
        double somaQuadrados = 0.0;
        int indice = 0;

        for (Map.Entry<String, Integer> entrada : contagem.entrySet()) {
            Termo termo = termos.get(entrada.getKey());

            if (termo == null) {
                continue;
            }

            double peso = (1.0 + Math.log(entrada.getValue())) * termo.idf();
            pesos[indice] = peso;
            encontrados[indice] = termo;
            somaQuadrados += peso * peso;
            indice++;
        }

        if (indice == 0) {
            return List.of();
        }

        double norma = Math.sqrt(somaQuadrados);

        for (int i = 0; i < indice; i++) {
            double valor = pesos[i] / norma;

            for (int c = 0; c < scores.length; c++) {
                scores[c] += valor * encontrados[i].coeficientes()[c];
            }
        }

        return softmax(scores);
    }

    private List<Previsao> softmax(double[] scores) {
        double maior = Double.NEGATIVE_INFINITY;

        for (double score : scores) {
            maior = Math.max(maior, score);
        }

        double soma = 0.0;
        double[] exponenciais = new double[scores.length];

        for (int i = 0; i < scores.length; i++) {
            exponenciais[i] = Math.exp(scores[i] - maior);
            soma += exponenciais[i];
        }

        List<Previsao> previsoes = new ArrayList<>();

        for (int i = 0; i < scores.length; i++) {
            previsoes.add(new Previsao(classes.get(i), exponenciais[i] / soma));
        }

        previsoes.sort(Comparator.comparingDouble(Previsao::probabilidade).reversed());

        return List.copyOf(previsoes);
    }

    /** Reproduz o analisador char_wb: n-gramas dentro de cada palavra, com espaço de cada lado. */
    private Map<String, Integer> contarNgramas(String textoNormalizado) {
        Map<String, Integer> contagem = new HashMap<>();

        if (textoNormalizado.isEmpty()) {
            return contagem;
        }

        for (String palavra : textoNormalizado.split(" ")) {
            String janela = " " + palavra + " ";
            int tamanho = janela.length();

            for (int n = ngramMin; n <= ngramMax; n++) {
                int deslocamento = 0;
                contagem.merge(janela.substring(0, Math.min(n, tamanho)), 1, Integer::sum);

                while (deslocamento + n < tamanho) {
                    deslocamento++;
                    contagem.merge(janela.substring(deslocamento, deslocamento + n), 1, Integer::sum);
                }

                if (deslocamento == 0) {
                    break;
                }
            }
        }

        return contagem;
    }

    private static double[] lerNumeros(String[] partes, int inicio) {
        double[] valores = new double[partes.length - inicio];

        for (int i = inicio; i < partes.length; i++) {
            valores[i - inicio] = Double.parseDouble(partes[i]);
        }

        return valores;
    }

    private record Termo(double idf, double[] coeficientes) {}
}
