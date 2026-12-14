import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useContext, useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaInsetsContext, SafeAreaView } from 'react-native-safe-area-context';

import { ErroApi } from '../services/api';
import { aoPedirAbertura } from '../services/assistenteFlutuante';
import {
    CandidataTriagem,
    PrestadorRecomendado,
    ResultadoTriagem,
    triarProblema,
} from '../services/assistenteService';
import { ItemCatalogo } from '../services/contratos';
import { ErroLocalizacao, localizarCidade } from '../services/localizacaoService';
import { colors } from '../theme/colors';

const LIMITE_MENSAGEM = 500;

const SAUDACAO =
    'Olá! Sou o assistente do MobiFix. Conte o que está acontecendo com o seu veículo (carro, moto, van, caminhão ou ônibus) e eu indico o serviço e as oficinas mais bem avaliadas.';

type Janela = 'fechada' | 'aberta' | 'minimizada';

type Item =
    | { id: number; tipo: 'usuario'; texto: string }
    | { id: number; tipo: 'assistente'; resultado: ResultadoTriagem }
    | { id: number; tipo: 'erro'; texto: string };

type SemId<T> = T extends { id: number } ? Omit<T, 'id'> : never;
type NovoItem = SemId<Item>;

/** O que a API precisa lembrar entre as mensagens (ela não guarda o estado da conversa). */
type Contexto = {
    mensagem: string;
    especialidadeId?: number;
    tipoVeiculoId?: number;
    aguardandoVeiculo: boolean;
};

function mensagemDeErro(erro: unknown) {
    return erro instanceof ErroApi ? erro.message : 'Não foi possível falar com o assistente agora.';
}

function formatarNota(valor: number) {
    return valor.toFixed(1).replace('.', ',');
}

function formatarData(valor: string | null) {
    if (!valor) return '';

    const [ano, mes, dia] = valor.split('-');

    return ano && mes && dia ? `${dia}/${mes}/${ano}` : '';
}

function CartaoPrestador({
    prestador,
    posicao,
    aoAbrir,
}: {
    prestador: PrestadorRecomendado;
    posicao: number;
    aoAbrir: () => void;
}) {
    const [comentarios, setComentarios] = useState(false);

    const avaliado = prestador.quantidadeAvaliacoes > 0 && prestador.mediaGeral !== null;

    return (
        <View style={estilos.cartao}>
            <View style={estilos.cartaoTopo}>
                <Text style={estilos.posicao}>{posicao}</Text>

                <View style={estilos.cartaoTitulo}>
                    <Text style={estilos.nomeOficina}>{prestador.nome}</Text>

                    {avaliado ? (
                        <View style={estilos.linha}>
                            <Ionicons name="star" size={15} color="#F59E0B" />

                            <Text style={estilos.nota}>{formatarNota(prestador.mediaGeral ?? 0)}</Text>

                            <Text style={estilos.discreto}>
                                ({prestador.quantidadeAvaliacoes}{' '}
                                {prestador.quantidadeAvaliacoes === 1 ? 'avaliação' : 'avaliações'})
                            </Text>
                        </View>
                    ) : (
                        <Text style={estilos.discreto}>Ainda sem avaliações</Text>
                    )}
                </View>
            </View>

            <Text style={estilos.rotulo}>Especialidades</Text>

            <View style={estilos.fichas}>
                {prestador.especialidades.map((item) => (
                    <Text key={item.id} style={estilos.ficha}>
                        {item.nome}
                    </Text>
                ))}
            </View>

            <Text style={estilos.rotulo}>Atende</Text>

            <View style={estilos.fichas}>
                {prestador.tiposVeiculo.map((item) => (
                    <Text key={item.id} style={[estilos.ficha, estilos.fichaVeiculo]}>
                        {item.nome}
                    </Text>
                ))}
            </View>

            <Text style={estilos.discreto}>
                {prestador.cidade} / {prestador.uf}
            </Text>

            {prestador.comentarios.length > 0 && (
                <>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ expanded: comentarios }}
                        onPress={() => setComentarios((atual) => !atual)}
                        hitSlop={8}
                    >
                        <Text style={estilos.link}>
                            {comentarios ? 'Ocultar comentários' : `Ver comentários (${prestador.comentarios.length})`}
                        </Text>
                    </Pressable>

                    {comentarios &&
                        prestador.comentarios.map((comentario, indice) => (
                            <View key={`${indice}-${comentario.data ?? ''}`} style={estilos.comentario}>
                                <Text style={estilos.comentarioTexto}>“{comentario.texto}”</Text>

                                <Text style={estilos.discreto}>
                                    {comentario.nota}/5
                                    {comentario.data ? ` · ${formatarData(comentario.data)}` : ''} · cliente verificado
                                </Text>
                            </View>
                        ))}
                </>
            )}

            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver oficina ${prestador.nome}`}
                onPress={aoAbrir}
                style={estilos.botaoOficina}
            >
                <Text style={estilos.botaoOficinaTexto}>Ver oficina, avaliações e agendar</Text>
            </Pressable>
        </View>
    );
}

function Opcao({ titulo, desabilitado, aoPressionar }: { titulo: string; desabilitado: boolean; aoPressionar: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            disabled={desabilitado}
            onPress={aoPressionar}
            style={[estilos.opcao, desabilitado && estilos.opcaoDesabilitada]}
        >
            <Text style={estilos.opcaoTexto}>{titulo}</Text>
        </Pressable>
    );
}

export default function AssistenteFlutuante() {
    const insets = useContext(SafeAreaInsetsContext);

    const [janela, setJanela] = useState<Janela>('fechada');

    const [itens, setItens] = useState<Item[]>([]);

    const [texto, setTexto] = useState('');

    const [enviando, setEnviando] = useState(false);

    const [local, setLocal] = useState({ cidade: '', uf: '' });

    const [localizando, setLocalizando] = useState(false);

    const [erroLocal, setErroLocal] = useState('');

    const proximoId = useRef(1);

    const contexto = useRef<Contexto | null>(null);

    const lista = useRef<ComponentRef<typeof ScrollView>>(null);

    useEffect(() => aoPedirAbertura(() => setJanela('aberta')), []);

    function adicionar(item: NovoItem) {
        const id = proximoId.current++;

        setItens((atuais) => [...atuais, { ...item, id } as Item]);
    }

    async function perguntar(
        consulta: { mensagem: string; especialidadeId?: number; tipoVeiculoId?: number },
        proximo: Contexto,
    ) {
        setEnviando(true);

        try {
            const resultado = await triarProblema({ ...consulta, cidade: local.cidade, uf: local.uf });

            contexto.current = {
                mensagem: proximo.mensagem,
                // Guarda o que a API já entendeu para não perguntar de novo.
                tipoVeiculoId: resultado.veiculo?.id ?? proximo.tipoVeiculoId,
                especialidadeId:
                    resultado.acao === 'INFORMAR_VEICULO' ||
                    resultado.acao === 'RECOMENDAR' ||
                    resultado.acao === 'SEM_PRESTADORES'
                        ? (resultado.candidatas[0]?.especialidadeId ?? proximo.especialidadeId)
                        : undefined,
                aguardandoVeiculo: resultado.acao === 'INFORMAR_VEICULO',
            };

            adicionar({ tipo: 'assistente', resultado });
        } catch (erro) {
            adicionar({ tipo: 'erro', texto: mensagemDeErro(erro) });
        } finally {
            setEnviando(false);
        }
    }

    async function enviar() {
        const mensagem = texto.trim();

        if (!mensagem || enviando) return;

        setTexto('');
        adicionar({ tipo: 'usuario', texto: mensagem });

        const anterior = contexto.current;

        const proximo: Contexto = anterior?.aguardandoVeiculo
            ? // Resposta à pergunta "qual é o veículo?": junta com o problema já descrito.
              {
                  ...anterior,
                  mensagem: `${anterior.mensagem} ${mensagem}`.slice(0, LIMITE_MENSAGEM),
                  aguardandoVeiculo: false,
              }
            : { mensagem, aguardandoVeiculo: false };

        await perguntar(
            {
                mensagem: proximo.mensagem,
                especialidadeId: proximo.especialidadeId,
                tipoVeiculoId: proximo.tipoVeiculoId,
            },
            proximo,
        );
    }

    async function escolherEspecialidade(candidata: CandidataTriagem) {
        if (enviando || !contexto.current) return;

        adicionar({ tipo: 'usuario', texto: candidata.nome });

        const proximo: Contexto = {
            ...contexto.current,
            especialidadeId: candidata.especialidadeId,
            aguardandoVeiculo: false,
        };

        await perguntar(
            {
                mensagem: proximo.mensagem,
                especialidadeId: candidata.especialidadeId,
                tipoVeiculoId: proximo.tipoVeiculoId,
            },
            proximo,
        );
    }

    async function escolherVeiculo(veiculo: ItemCatalogo) {
        if (enviando || !contexto.current) return;

        adicionar({ tipo: 'usuario', texto: veiculo.nome });

        const proximo: Contexto = { ...contexto.current, tipoVeiculoId: veiculo.id, aguardandoVeiculo: false };

        await perguntar(
            { mensagem: proximo.mensagem, especialidadeId: proximo.especialidadeId, tipoVeiculoId: veiculo.id },
            proximo,
        );
    }

    async function usarLocalizacao() {
        if (localizando) return;

        setLocalizando(true);
        setErroLocal('');

        try {
            setLocal(await localizarCidade());
        } catch (erro) {
            setErroLocal(erro instanceof ErroLocalizacao ? erro.message : 'Não foi possível identificar sua cidade.');
        } finally {
            setLocalizando(false);
        }
    }

    function novaConversa() {
        if (enviando) return;

        setItens([]);
        contexto.current = null;
        proximoId.current = 1;
    }

    function abrirOficina(id: string) {
        // Minimiza o chat para a tela da oficina aparecer; a conversa continua disponível.
        setJanela('minimizada');
        router.push({ pathname: '/cliente/prestador', params: { id } });
    }

    const ultimoId = itens.length > 0 ? itens[itens.length - 1].id : undefined;

    const base = 72 + (insets?.bottom ?? 0);

    return (
        <>
            {janela === 'fechada' && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Abrir o assistente do MobiFix"
                    onPress={() => setJanela('aberta')}
                    style={[estilos.botaoFlutuante, { bottom: base }]}
                >
                    <Ionicons name="chatbubble-ellipses" size={32} color="#fff" />

                    {itens.length > 0 && <View style={estilos.indicador} />}
                </Pressable>
            )}

            {janela === 'minimizada' && (
                <View style={[estilos.minimizada, { bottom: base }]}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Restaurar o assistente"
                        onPress={() => setJanela('aberta')}
                        style={estilos.minimizadaTexto}
                    >
                        <View style={estilos.iconeMini}>
                            <Ionicons name="chatbubble-ellipses" size={18} color="#fff" />
                        </View>

                        <Text style={estilos.minimizadaTitulo}>Assistente MobiFix</Text>
                    </Pressable>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Fechar o assistente"
                        onPress={() => setJanela('fechada')}
                        hitSlop={10}
                    >
                        <Ionicons name="close" size={20} color="#D1D5DB" />
                    </Pressable>
                </View>
            )}

            <Modal
                visible={janela === 'aberta'}
                transparent
                animationType="slide"
                onRequestClose={() => setJanela('minimizada')}
            >
                <View style={estilos.fundo}>
                    <SafeAreaView edges={['bottom']} style={estilos.janela}>
                        <View style={estilos.cabecalho}>
                            <Image source={require('../../assets/logo.png')} style={estilos.logoCabecalho} />

                            <View style={estilos.cabecalhoTexto}>
                                <Text style={estilos.cabecalhoTitulo}>Assistente MobiFix</Text>

                                <Text style={estilos.cabecalhoSub}>Triagem e oficinas bem avaliadas</Text>
                            </View>

                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Nova conversa"
                                onPress={novaConversa}
                                disabled={enviando || itens.length === 0}
                                hitSlop={8}
                                style={(enviando || itens.length === 0) && estilos.opcaoDesabilitada}
                            >
                                <Ionicons name="refresh" size={20} color="#fff" />
                            </Pressable>

                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Minimizar o assistente"
                                onPress={() => setJanela('minimizada')}
                                hitSlop={8}
                            >
                                <Ionicons name="remove" size={24} color="#fff" />
                            </Pressable>

                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Fechar o assistente"
                                onPress={() => setJanela('fechada')}
                                hitSlop={8}
                            >
                                <Ionicons name="close" size={24} color="#fff" />
                            </Pressable>
                        </View>

                        <KeyboardAvoidingView
                            style={estilos.corpo}
                            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        >
                            <ScrollView
                                ref={lista}
                                style={estilos.mensagens}
                                contentContainerStyle={estilos.mensagensConteudo}
                                keyboardShouldPersistTaps="handled"
                                onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}
                            >
                                <View style={estilos.balaoAssistente}>
                                    <Text style={estilos.balaoTexto}>{SAUDACAO}</Text>

                                    <Text style={estilos.discreto}>
                                        Eu só oriento a especialidade: não faço diagnóstico nem informo preços. As
                                        oficinas e avaliações vêm do cadastro do MobiFix.
                                    </Text>
                                </View>

                                {itens.map((item) => {
                                    if (item.tipo === 'usuario') {
                                        return (
                                            <View key={item.id} style={estilos.balaoUsuario}>
                                                <Text style={estilos.balaoUsuarioTexto}>{item.texto}</Text>
                                            </View>
                                        );
                                    }

                                    if (item.tipo === 'erro') {
                                        return (
                                            <Text key={item.id} accessibilityRole="alert" style={estilos.erro}>
                                                {item.texto}
                                            </Text>
                                        );
                                    }

                                    const { resultado } = item;

                                    const ativo = item.id === ultimoId;

                                    return (
                                        <View key={item.id} style={estilos.bloco}>
                                            <View style={estilos.balaoAssistente}>
                                                {resultado.alerta && (
                                                    <View accessibilityRole="alert" style={estilos.alerta}>
                                                        <Ionicons name="warning" size={22} color={colors.error} />

                                                        <View style={estilos.alertaTexto}>
                                                            <Text style={estilos.alertaTitulo}>ALERTA DE SEGURANÇA</Text>

                                                            <Text style={estilos.alertaCorpo}>{resultado.alerta}</Text>
                                                        </View>
                                                    </View>
                                                )}

                                                <Text style={estilos.balaoTexto}>{resultado.mensagem}</Text>

                                                {resultado.acao === 'CONFIRMAR' &&
                                                    resultado.candidatas
                                                        .flatMap((candidata) => candidata.perguntas)
                                                        .slice(0, 4)
                                                        .map((pergunta) => (
                                                            <Text key={pergunta} style={estilos.discreto}>
                                                                • {pergunta}
                                                            </Text>
                                                        ))}

                                                {(resultado.acao === 'CONFIRMAR' || resultado.acao === 'ESCOLHER') && (
                                                    <View style={estilos.opcoes}>
                                                        {resultado.candidatas.map((candidata) => (
                                                            <Opcao
                                                                key={candidata.especialidadeId}
                                                                titulo={candidata.nome}
                                                                desabilitado={enviando || !ativo}
                                                                aoPressionar={() => void escolherEspecialidade(candidata)}
                                                            />
                                                        ))}
                                                    </View>
                                                )}

                                                {resultado.acao === 'INFORMAR_VEICULO' && (
                                                    <View style={estilos.opcoes}>
                                                        {resultado.opcoesVeiculo.map((veiculo) => (
                                                            <Opcao
                                                                key={veiculo.id}
                                                                titulo={veiculo.nome}
                                                                desabilitado={enviando || !ativo}
                                                                aoPressionar={() => void escolherVeiculo(veiculo)}
                                                            />
                                                        ))}
                                                    </View>
                                                )}
                                            </View>

                                            {resultado.prestadores.map((prestador, indice) => (
                                                <CartaoPrestador
                                                    key={prestador.id}
                                                    prestador={prestador}
                                                    posicao={indice + 1}
                                                    aoAbrir={() => abrirOficina(prestador.id)}
                                                />
                                            ))}
                                        </View>
                                    );
                                })}

                                {enviando && (
                                    <View style={[estilos.balaoAssistente, estilos.carregando]} accessibilityRole="progressbar">
                                        <ActivityIndicator color={colors.primary} />

                                        <Text style={estilos.discreto}>Analisando o problema…</Text>
                                    </View>
                                )}
                            </ScrollView>

                            {erroLocal !== '' && (
                                <Text accessibilityRole="alert" style={estilos.erroLocal}>
                                    {erroLocal}
                                </Text>
                            )}

                            <View style={estilos.localizacao}>
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={() => void usarLocalizacao()}
                                    disabled={localizando || enviando}
                                    hitSlop={8}
                                >
                                    <Text style={estilos.link}>
                                        {localizando ? 'Localizando…' : 'Usar minha localização'}
                                    </Text>
                                </Pressable>

                                {(local.cidade || local.uf) && (
                                    <Pressable
                                        accessibilityRole="button"
                                        onPress={() => setLocal({ cidade: '', uf: '' })}
                                        hitSlop={8}
                                    >
                                        <Text style={estilos.discreto}>
                                            {[local.cidade, local.uf].filter(Boolean).join(' / ')} ✕
                                        </Text>
                                    </Pressable>
                                )}
                            </View>

                            <View style={estilos.entrada}>
                                <TextInput
                                    accessibilityLabel="Descreva o problema do veículo"
                                    placeholder="Ex.: minha moto furou o pneu"
                                    placeholderTextColor={colors.muted}
                                    value={texto}
                                    onChangeText={setTexto}
                                    maxLength={LIMITE_MENSAGEM}
                                    multiline
                                    editable={!enviando}
                                    style={estilos.campo}
                                />

                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Enviar mensagem"
                                    disabled={enviando || !texto.trim()}
                                    onPress={() => void enviar()}
                                    style={[estilos.enviar, (enviando || !texto.trim()) && estilos.enviarDesabilitado]}
                                >
                                    {enviando ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <Ionicons name="send" size={18} color="#fff" />
                                    )}
                                </Pressable>
                            </View>
                        </KeyboardAvoidingView>
                    </SafeAreaView>
                </View>
            </Modal>
        </>
    );
}

const estilos = StyleSheet.create({
    botaoFlutuante: {
        position: 'absolute',
        right: 16,
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
        borderWidth: 3,
        borderColor: colors.white,
    },
    indicador: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#22C55E',
        borderWidth: 2,
        borderColor: colors.white,
    },
    minimizada: {
        position: 'absolute',
        right: 16,
        left: 16,
        maxWidth: 300,
        alignSelf: 'flex-end',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.ink,
        borderRadius: 999,
        paddingVertical: 6,
        paddingHorizontal: 8,
        elevation: 8,
    },
    minimizadaTexto: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
    minimizadaTitulo: { color: '#fff', fontWeight: '600', fontSize: 14 },
    iconeMini: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
    janela: {
        height: '88%',
        backgroundColor: '#F5F6F8',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        overflow: 'hidden',
    },
    cabecalho: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: colors.ink,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    logoCabecalho: { width: 38, height: 38, borderRadius: 19 },
    cabecalhoTexto: { flex: 1 },
    cabecalhoTitulo: { color: '#fff', fontWeight: '700', fontSize: 15 },
    cabecalhoSub: { color: '#D1D5DB', fontSize: 11 },
    corpo: { flex: 1 },
    mensagens: { flex: 1 },
    mensagensConteudo: { padding: 12, gap: 12 },
    bloco: { gap: 10 },
    balaoAssistente: {
        alignSelf: 'flex-start',
        maxWidth: '92%',
        backgroundColor: '#fff',
        borderRadius: 16,
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 12,
        gap: 8,
    },
    balaoTexto: { fontSize: 14, lineHeight: 21, color: colors.ink },
    balaoUsuario: {
        alignSelf: 'flex-end',
        maxWidth: '85%',
        backgroundColor: colors.primary,
        borderRadius: 16,
        borderBottomRightRadius: 4,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    balaoUsuarioTexto: { color: '#fff', fontSize: 14, lineHeight: 20 },
    carregando: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    discreto: { fontSize: 12, color: colors.muted, lineHeight: 18 },
    erro: {
        color: colors.error,
        backgroundColor: colors.errorBg,
        borderRadius: 10,
        padding: 10,
        fontSize: 13,
        overflow: 'hidden',
    },
    erroLocal: { color: colors.error, fontSize: 12, paddingHorizontal: 14, paddingTop: 6 },
    opcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    opcao: {
        borderWidth: 1,
        borderColor: '#FDBA74',
        backgroundColor: colors.primarySoft,
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 8,
        minHeight: 36,
        justifyContent: 'center',
    },
    opcaoDesabilitada: { opacity: 0.45 },
    opcaoTexto: { color: '#C2410C', fontWeight: '600', fontSize: 13 },
    alerta: {
        flexDirection: 'row',
        gap: 8,
        padding: 10,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: colors.error,
        backgroundColor: colors.errorBg,
    },
    alertaTexto: { flex: 1 },
    alertaTitulo: { color: colors.error, fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },
    alertaCorpo: { color: colors.ink, fontSize: 13, lineHeight: 19, marginTop: 2 },
    cartao: {
        alignSelf: 'stretch',
        backgroundColor: '#fff',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 12,
        gap: 6,
    },
    cartaoTopo: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    posicao: {
        width: 24,
        height: 24,
        borderRadius: 12,
        textAlign: 'center',
        textAlignVertical: 'center',
        lineHeight: 24,
        fontWeight: '700',
        fontSize: 12,
        color: '#C2410C',
        backgroundColor: '#FFEDD5',
        overflow: 'hidden',
    },
    cartaoTitulo: { flex: 1, gap: 2 },
    nomeOficina: { fontSize: 15, fontWeight: '700', color: colors.ink },
    linha: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    nota: { fontSize: 14, fontWeight: '700', color: colors.ink },
    rotulo: { fontSize: 12, fontWeight: '600', color: '#374151', marginTop: 2 },
    fichas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    ficha: {
        fontSize: 11,
        color: '#4B5563',
        backgroundColor: colors.soft,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 3,
        overflow: 'hidden',
    },
    fichaVeiculo: { backgroundColor: '#FFF7ED', color: '#C2410C' },
    link: { color: '#EA580C', fontWeight: '600', fontSize: 13 },
    comentario: { backgroundColor: '#F9FAFB', borderRadius: 10, padding: 8, gap: 2 },
    comentarioTexto: { fontSize: 13, color: '#374151', lineHeight: 19 },
    botaoOficina: {
        marginTop: 6,
        backgroundColor: colors.primary,
        borderRadius: 10,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    botaoOficinaTexto: { color: '#fff', fontWeight: '600', fontSize: 14 },
    localizacao: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingTop: 6,
    },
    entrada: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        padding: 10,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: '#fff',
    },
    campo: {
        flex: 1,
        minHeight: 44,
        maxHeight: 110,
        borderWidth: 1,
        borderColor: '#D1D5DB',
        borderRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 15,
        color: colors.ink,
    },
    enviar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    enviarDesabilitado: { backgroundColor: '#FDBA74' },
});
