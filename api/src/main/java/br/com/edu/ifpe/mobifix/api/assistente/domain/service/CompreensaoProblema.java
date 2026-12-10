package br.com.edu.ifpe.mobifix.api.assistente.domain.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Interpreta a frase do cliente antes (e além) do classificador TF-IDF: identifica o tipo de veículo,
 * corrige erros de digitação em palavras-chave conhecidas e aplica regras explícitas de especialidade
 * para expressões muito características (por exemplo, "furou o pneu" ou "não liga").
 *
 * Não usa nenhum serviço externo. Os nomes de veículo e de especialidade são os do catálogo do banco.
 * A função {@link NormalizadorTexto#normalizar(String)} continua sendo a base e não foi alterada,
 * pois precisa produzir o mesmo texto do ml/treinar.py.
 */
public final class CompreensaoProblema {

    public static final String CARRO = "Carro";

    public static final String MOTO = "Moto";

    public static final String CAMINHAO = "Caminhão";

    public static final String VAN = "Van";

    public static final String ONIBUS = "Ônibus";

    public static final String FREIOS = "Freios";

    public static final String SUSPENSAO = "Suspensão";

    public static final String ELETRICA = "Elétrica";

    public static final String TROCA_DE_OLEO = "Troca de óleo";

    public static final String MOTOR = "Motor";

    public static final String TRANSMISSAO = "Transmissão";

    public static final String PNEUS = "Pneus";

    public static final String AR_CONDICIONADO = "Ar-condicionado";

    private static final int TAMANHO_MINIMO_CORRECAO = 4;

    /**
     * Palavras de uma só palavra que valem a pena corrigir. Veículos com nome muito curto ou
     * ambíguo (cg, mt, ka, gol, uno...) ficam de fora para não "corrigir" palavras corretas.
     */
    private static final String[] PALAVRAS_PARA_CORRECAO = {
            "moto", "motos", "motocicleta", "motocicletas", "motoca", "scooter", "lambreta", "carro", "carros", "carrao",
            "automovel", "caminhao", "caminhoes", "carreta", "onibus", "busao", "microonibus", "kombi", "sprinter",
            "pneu", "pneus", "pneumatico", "borracharia", "borracheiro", "estepe", "furou", "furado", "furada",
            "calibrar", "calibragem", "alinhamento", "balanceamento", "freio", "freios", "frear", "freando", "pastilha",
            "pastilhas", "amortecedor", "amortecedores", "suspensao", "bandeja", "oleo", "revisao", "lubrificacao",
            "bateria", "alternador", "arranque", "farol", "lanterna", "buzina", "fusivel", "chicote", "eletrica",
            "eletrico", "motor", "esquentando", "superaquecendo", "aquecendo", "fumaca", "falhando", "radiador",
            "cabecote", "cambio", "embreagem", "marcha", "marchas", "diferencial", "transmissao", "condicionado",
            "arcondicionado", "gelando", "compressor", "ligar", "partida", "vazando", "vazamento", "engasgando",
            "careca", "lombada", "buraco", "buracos", "amortecendo", "corrente", "coroa", "pinhao", "tranco"
    };

    private static final Map<String, String> VEICULO_POR_PALAVRA = veiculos();

    private static final List<Regra> REGRAS = regras();

    private static final Pattern FALHA_AO_LIGAR = Pattern.compile(
            "\\bnao (quer |consegue )?(liga|ligar|pega|pegar|vira|funciona|parte|gira|da partida|da a partida|da arranque)\\b"
                    + "|\\bnao (esta |ta |fica |vai )?(ligando|pegando|girando|partindo)\\b"
                    + "|\\b(nem|nao) (liga|pega)\\b|\\bnao tem (partida|arranque)\\b|\\bmorreu e nao\\b"
                    + "|\\bpane\\b|\\bpanes\\b|\\bdeu pane\\b|\\bnao da sinal de vida\\b");

    private static final Set<String> PALAVRAS_CONHECIDAS = palavrasConhecidas();

    private static final List<String> VOCABULARIO_CORRECAO = vocabularioDeCorrecao();

    private CompreensaoProblema() {
    }

    /**
     * @param tipoVeiculo       nome do tipo de veículo citado na frase, ou null quando não foi citado
     * @param especialidades    especialidades indicadas pelas regras, da mais provável para a menos provável
     * @param aceitaTodas       true quando qualquer uma das especialidades listadas resolve o problema
     *                          (ex.: "não liga" pode ser elétrica ou motor); false quando as especialidades
     *                          listadas são hipóteses concorrentes e o cliente deve escolher
     * @param textoCorrigido    frase normalizada, com os erros de digitação das palavras-chave corrigidos
     */
    public record Compreensao(
            String tipoVeiculo,
            List<String> especialidades,
            boolean aceitaTodas,
            String textoCorrigido
    ) {

        public Compreensao {
            especialidades = List.copyOf(especialidades);
        }

        public boolean temEspecialidadeDeterminada() {
            return especialidades.size() == 1 || (aceitaTodas && !especialidades.isEmpty());
        }
    }

    public static Compreensao interpretar(String mensagem) {
        String corrigido = corrigirDigitacao(NormalizadorTexto.normalizar(mensagem));

        return aplicarRegras(identificarVeiculo(corrigido), corrigido);
    }

    // ---------------------------------------------------------------- veículo

    static String identificarVeiculo(String textoCorrigido) {
        if (textoCorrigido.isEmpty()) {
            return null;
        }

        Map<String, Integer> pontos = new LinkedHashMap<>();
        String[] palavras = textoCorrigido.split(" ");

        for (int i = 0; i < palavras.length; i++) {
            String veiculo = VEICULO_POR_PALAVRA.get(palavras[i]);

            if (i + 1 < palavras.length) {
                String composta = VEICULO_POR_PALAVRA.get(palavras[i] + " " + palavras[i + 1]);

                if (composta != null) {
                    veiculo = composta;
                }
            }

            if (veiculo != null) {
                pontos.merge(veiculo, 1, Integer::sum);
            }
        }

        if (pontos.isEmpty()) {
            return null;
        }

        // Em empate vale o primeiro veículo citado.
        String melhor = null;
        int maior = 0;

        for (Map.Entry<String, Integer> entrada : pontos.entrySet()) {
            if (entrada.getValue() > maior) {
                melhor = entrada.getKey();
                maior = entrada.getValue();
            }
        }

        return melhor;
    }

    private static Map<String, String> veiculos() {
        Map<String, String> mapa = new HashMap<>();

        adicionar(mapa, MOTO, "moto", "motos", "motocicleta", "motocicletas", "motoca", "motinha", "scooter",
                "lambreta", "biz", "titan", "bros", "xre", "pcx", "cg", "motoqueiro", "mobilete", "cb", "twister",
                "ninja", "hornet", "yamaha", "honda cg", "mt");
        adicionar(mapa, CARRO, "carro", "carros", "carrao", "carrinho", "automovel", "automoveis", "sedan", "hatch",
                "suv", "picape", "pickup", "uno", "gol", "palio", "civic", "corolla", "onix", "hb20", "celta", "fiesta",
                "siena", "saveiro", "strada", "hilux", "kwid", "mobi", "argo", "polo", "fusca", "caminhonete", "jipe");
        adicionar(mapa, CAMINHAO, "caminhao", "caminhoes", "caminhaozinho", "truck", "carreta", "carretas", "cavalo mecanico",
                "basculante", "bitrem", "toco", "munck", "betoneira");
        adicionar(mapa, VAN, "van", "vans", "kombi", "sprinter", "ducato", "furgao", "transit", "vanzinha", "topic");
        adicionar(mapa, ONIBUS, "onibus", "busao", "microonibus", "micro onibus", "coletivo", "circular", "rodoviario");

        return Map.copyOf(mapa);
    }

    private static void adicionar(Map<String, String> mapa, String valor, String... palavras) {
        for (String palavra : palavras) {
            mapa.put(palavra, valor);
        }
    }

    // ------------------------------------------------------ regras de especialidade

    private static Compreensao aplicarRegras(String tipoVeiculo, String corrigido) {
        Map<String, Integer> acertos = new LinkedHashMap<>();
        Set<String> suprimidas = new HashSet<>();

        for (Regra regra : REGRAS) {
            int quantidade = regra.contar(corrigido);

            if (quantidade > 0) {
                acertos.merge(regra.especialidade(), quantidade, Integer::sum);
                suprimidas.addAll(regra.suprime());
            }
        }

        suprimidas.forEach(acertos::remove);

        if (acertos.isEmpty()) {
            if (FALHA_AO_LIGAR.matcher(corrigido).find()) {
                return new Compreensao(tipoVeiculo, List.of(ELETRICA, MOTOR), true, corrigido);
            }

            return new Compreensao(tipoVeiculo, List.of(), false, corrigido);
        }

        int maior = acertos.values().stream().mapToInt(Integer::intValue).max().orElse(0);
        List<String> melhores = new ArrayList<>();

        for (Map.Entry<String, Integer> entrada : acertos.entrySet()) {
            // Uma especialidade só vale sozinha se tiver pelo menos 2 indícios a mais que as outras.
            if (entrada.getValue() > maior - 2) {
                melhores.add(entrada.getKey());
            }
        }

        // "bateria" + "não liga": a causa citada (elétrica) vale mais do que a hipótese genérica.
        return new Compreensao(tipoVeiculo, melhores, false, corrigido);
    }


    private static List<Regra> regras() {
        List<Regra> regras = new ArrayList<>();

        regras.add(new Regra(AR_CONDICIONADO, Set.of(),
                "\\bar condicionado\\b", "\\barcondicionado\\b", "\\bar cond\\b", "\\bar nao (esta |ta )?(gel\\w*|resfri\\w*)",
                "\\bar (esta |ta )?quente\\b", "\\bgas do ar\\b", "\\bcompressor\\b", "\\bcondensador\\b", "\\bevaporador\\b",
                "\\bclimatiza\\w*", "\\bfiltro de cabine\\b", "\\bcheiro (ruim|de mofo|de azedo) (no|do) ar\\b",
                "\\bbotao do ar\\b"));

        regras.add(new Regra(PNEUS, Set.of(),
                "\\bpneus?\\b", "\\bborracharia\\b", "\\bborracheiro\\b", "\\bestepe\\b", "\\bcamara de ar\\b",
                "\\bcalibr\\w+", "\\balinhamento\\b", "\\bbalanceamento\\b", "\\bfurou\\b", "\\bfurad[oa]s?\\b",
                "\\bfuro\\b", "\\bsem ar na roda\\b", "\\broda (murcha|vazia|furada)\\b", "\\bcareca\\b",
                "\\bpneu\\w* (arriou|arreou|murchou|esvaziou)\\b", "\\barriou o pneu\\b", "\\bremendo\\b",
                "\\btala\\b"));

        regras.add(new Regra(FREIOS, Set.of(),
                "\\bfreios?\\b", "\\bfrear\\b", "\\bfreando\\b", "\\bfreada\\b", "\\bbreque\\b", "\\bbreques\\b",
                "\\bpastilhas?\\b", "\\bdisco de freio\\b", "\\bfluido de freio\\b", "\\blonas? de freio\\b",
                "\\bpinca\\b", "\\bpedal (do freio )?(afunda|afundando|mole|baixo)\\b", "\\babs\\b",
                "\\bfreio de mao\\b", "\\bcilindro mestre\\b"));

        regras.add(new Regra(SUSPENSAO, Set.of(),
                "\\bsuspensao\\b", "\\bamortecedor(es)?\\b", "\\bmolas?\\b", "\\bbandeja\\b", "\\bpivo\\b",
                "\\bbieleta\\b", "\\bbucha(s)?\\b", "\\bbengala(s)?\\b", "\\bretentor\\b", "\\bbatente\\b",
                "\\bbarulho (em|nos|nas|ao passar|quando passo) (em )?(buraco|buracos|lombada|lombadas)\\b",
                "\\b(buraco|buracos|lombada|lombadas)\\b", "\\bterminal de direcao\\b", "\\bcaixa de direcao\\b",
                "\\bpuxando para (um )?lado\\b", "\\bdirecao (puxando|vibrando|tremendo)\\b"));

        regras.add(new Regra(TROCA_DE_OLEO, Set.of(),
                "\\boleo\\b", "\\brevisao\\b", "\\blubrific\\w+", "\\bfiltro de (oleo|ar|combustivel)\\b",
                "\\btroca de oleo\\b", "\\bluz do oleo\\b"));

        // Vazamento ou consumo de óleo é problema de motor; suprime a regra de troca de óleo.
        regras.add(new Regra(MOTOR, Set.of(TROCA_DE_OLEO),
                "\\b(vazando|vazamento|vaza|vazou|pingando|consumindo|queimando) (de |o |do )?oleo\\b",
                "\\boleo (vazando|pingando|queimando|vazou)\\b"));

        regras.add(new Regra(ELETRICA, Set.of(),
                "\\bbateria\\b", "\\balternador\\b", "\\bmotor de (partida|arranque)\\b", "\\barranque\\b",
                "\\bfarol\\b", "\\bfaroletes?\\b", "\\blanterna\\b", "\\bbuzina\\b", "\\bfusivel\\b", "\\bfusiveis\\b",
                "\\bchicote\\b", "\\bcurto\\b", "\\bcurto circuito\\b", "\\bpane eletrica\\b", "\\beletric\\w+",
                "\\bvidro eletrico\\b", "\\btrava eletrica\\b", "\\blampada\\b", "\\bseta\\b", "\\bsetas\\b",
                "\\bbobina\\b", "\\bvela\\b", "\\bvelas\\b", "\\bcdi\\b", "\\bregulador de (voltagem|tensao)\\b",
                "\\bretificador\\b", "\\bignicao\\b", "\\bpainel (apagou|apagado|sem luz)\\b", "\\bdescarregou\\b",
                "\\bdescarregando\\b", "\\bpegando no tranco\\b", "\\bno tranco\\b"));

        regras.add(new Regra(MOTOR, Set.of(),
                "\\bmotor\\b(?! de (partida|arranque))", "\\besquent\\w+", "\\bsuperaquec\\w+", "\\baquecendo\\b",
                "\\bfumaca\\b", "\\bfalhando\\b", "\\bfalha no motor\\b", "\\bperdendo forca\\b", "\\bsem forca\\b",
                "\\bradiador\\b", "\\bcabecote\\b", "\\bjunta\\b", "\\bcorreia dentada\\b", "\\bbiela\\b",
                "\\bpistao\\b", "\\bturbo\\b", "\\binjecao\\b", "\\bbico injetor\\b", "\\bcarburador\\b",
                "\\bengasgando\\b", "\\bengasga\\b", "\\bbatendo pino\\b", "\\bmarcha lenta\\b", "\\bsolavanco no motor\\b",
                "\\bmotor (morrendo|morre|batendo|fervendo|fundiu)\\b", "\\bfundiu\\b", "\\bferveu\\b", "\\bferver\\b"));

        regras.add(new Regra(TRANSMISSAO, Set.of(),
                "\\bcambio\\b", "\\bembreagem\\b", "\\bmarchas?\\b(?! lenta)", "\\bcardan\\b", "\\bdiferencial\\b",
                "\\bkit relacao\\b", "\\brelacao\\b", "\\bcorrent(e|inha)\\b", "\\bcoroa\\b", "\\bpinhao\\b",
                "\\btransmissao\\b", "\\bcaixa de marcha\\b", "\\bcaixa de cambio\\b", "\\bpatinando\\b",
                "\\btrocar de marcha\\b", "\\bengatar\\b", "\\bengate\\b", "\\bsemi eixo\\b", "\\bhomocinetica\\b"));

        return List.copyOf(regras);
    }

    private record Regra(String especialidade, Set<String> suprime, Pattern[] padroes) {

        Regra(String especialidade, Set<String> suprime, String... expressoes) {
            this(especialidade, suprime, compilar(expressoes));
        }

        int contar(String texto) {
            int quantidade = 0;

            for (Pattern padrao : padroes) {
                if (padrao.matcher(texto).find()) {
                    quantidade++;
                }
            }

            return quantidade;
        }

        private static Pattern[] compilar(String[] expressoes) {
            Pattern[] padroes = new Pattern[expressoes.length];

            for (int i = 0; i < expressoes.length; i++) {
                padroes[i] = Pattern.compile(expressoes[i]);
            }

            return padroes;
        }
    }

    // --------------------------------------------------- correção de digitação

    /**
     * Corrige palavras com erro de digitação para uma palavra-chave conhecida (veículos e termos de problema).
     * Só corrige palavras desconhecidas, com no mínimo quatro letras, mesma letra inicial e distância
     * de edição pequena, para não alterar palavras corretas.
     */
    static String corrigirDigitacao(String textoNormalizado) {
        if (textoNormalizado.isEmpty()) {
            return textoNormalizado;
        }

        String[] palavras = textoNormalizado.split(" ");
        StringBuilder resultado = new StringBuilder();

        for (String palavra : palavras) {
            if (resultado.length() > 0) {
                resultado.append(' ');
            }

            resultado.append(corrigirPalavra(palavra));
        }

        return resultado.toString();
    }

    private static String corrigirPalavra(String palavra) {
        if (palavra.length() < TAMANHO_MINIMO_CORRECAO
                || PALAVRAS_CONHECIDAS.contains(palavra)
                || palavra.chars().anyMatch(Character::isDigit)) {
            return palavra;
        }

        int limite = palavra.length() >= 9 ? 2 : 1;
        String melhor = null;
        int menorDistancia = limite + 1;

        for (String candidata : VOCABULARIO_CORRECAO) {
            if (candidata.charAt(0) != palavra.charAt(0)
                    || Math.abs(candidata.length() - palavra.length()) > limite) {
                continue;
            }

            int distancia = distanciaDeEdicao(palavra, candidata, menorDistancia);

            if (distancia < menorDistancia) {
                melhor = candidata;
                menorDistancia = distancia;
            }
        }

        return melhor == null ? palavra : melhor;
    }

    /** Distância de Damerau-Levenshtein (transposição conta 1), com corte quando passa do limite. */
    static int distanciaDeEdicao(String a, String b, int corte) {
        int[][] d = new int[a.length() + 1][b.length() + 1];

        for (int i = 0; i <= a.length(); i++) {
            d[i][0] = i;
        }

        for (int j = 0; j <= b.length(); j++) {
            d[0][j] = j;
        }

        for (int i = 1; i <= a.length(); i++) {
            for (int j = 1; j <= b.length(); j++) {
                int custo = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                d[i][j] = Math.min(Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1), d[i - 1][j - 1] + custo);

                if (i > 1 && j > 1 && a.charAt(i - 1) == b.charAt(j - 2) && a.charAt(i - 2) == b.charAt(j - 1)) {
                    d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
                }
            }
        }

        return Math.min(d[a.length()][b.length()], corte);
    }

    private static Set<String> palavrasConhecidas() {
        Set<String> conhecidas = new HashSet<>(VEICULO_POR_PALAVRA.keySet());

        conhecidas.addAll(vocabularioDeCorrecao());
        conhecidas.addAll(List.of(
                "meu", "minha", "meus", "minhas", "esta", "estou", "esse", "essa", "esta", "esta", "para", "pelo",
                "pela", "quando", "como", "porque", "muito", "pouco", "preciso", "quero", "queria", "fazer", "tenho",
                "carga", "carta", "cara", "casa", "mais", "menos", "tudo", "nada", "algo", "isso", "aqui", "ali",
                "agora", "ontem", "hoje", "bom", "boa", "dia", "tarde", "noite", "ajuda", "problema", "problemas",
                "barulho", "barulhos", "estranho", "estranha", "troca", "trocar", "preco", "valor", "servico",
                "oficina", "mecanico", "mecanica", "carroceria", "pintura", "lataria", "banco", "porta", "vidro",
                "roda", "rodas", "sem", "com", "uma", "uns", "umas", "nao", "sim", "ligar", "liga", "deu", "dando",
                "acendeu", "acesa", "painel", "luz", "aceso", "toda", "todo", "todos", "vez", "vezes", "depois",
                "antes", "ainda", "apenas", "tambem", "ficou", "ficando", "fica", "esta", "estava", "estao", "pode",
                "sobre", "entre", "desde", "ate", "mas", "que", "dos", "das", "nos", "nas", "num", "numa", "pra",
                "meio", "forte", "fraco", "fraca", "baixo", "baixa", "alto", "alta", "novo", "nova", "velho", "velha",
                "motorista", "carros", "ruim", "bem", "mal", "junto", "perto", "longe", "horas", "hora", "dias",
                "semana", "mes", "ano", "anos", "frente", "tras", "lado", "direito", "esquerdo", "direita", "esquerda",
                "dianteiro", "traseiro", "dianteira", "traseira", "fiat", "ford", "chevrolet", "volkswagen", "toyota",
                "hyundai", "renault", "jeep", "nissan", "peugeot", "citroen", "mercedes", "volvo", "scania", "iveco",
                "marcopolo", "agrale", "yamaha", "honda", "suzuki", "kawasaki", "bmw", "triumph", "royal", "enfield"
        ));

        return Set.copyOf(conhecidas);
    }

    private static List<String> vocabularioDeCorrecao() {
        return List.of(PALAVRAS_PARA_CORRECAO);
    }

}
