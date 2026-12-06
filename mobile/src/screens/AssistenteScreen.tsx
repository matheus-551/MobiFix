import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Botao from '../components/Botao';
import Campo from '../components/Campo';
import CartaoOficina from '../components/CartaoOficina';
import Tela from '../components/Tela';
import { ErroApi } from '../services/api';
import { CandidataTriagem, ResultadoTriagem, triarProblema } from '../services/assistenteService';
import { notasPrestadores } from '../services/avaliacaoService';
import { ErroLocalizacao, localizarCidade } from '../services/localizacaoService';
import { buscarPrestadores, Prestador } from '../services/prestadorService';
import { colors } from '../theme/colors';
import { layout } from '../theme/layout';

const LIMITE_MENSAGEM = 500;

type Notas = Record<string, { mediaGeral: number | null; quantidade: number }>;

type Turno = {
    id: number;
    pergunta: string;
    resultado?: ResultadoTriagem;
    escolha?: CandidataTriagem;
    prestadores?: Prestador[];
    notas: Notas;
    erro?: string;
};

function mensagemDeErro(erro: unknown) {
    return erro instanceof ErroApi ? erro.message : 'Não foi possível falar com o assistente agora.';
}

async function carregarNotas(ids: string[]): Promise<Notas> {
    try {
        return await notasPrestadores(ids);
    } catch {
        // Avaliações são opcionais: o cartão da oficina funciona sem elas.
        return {};
    }
}

function paraPrestador(item: ResultadoTriagem['prestadores'][number]): Prestador {
    return {
        id: item.id,
        nomeExibicao: item.nome,
        cidade: item.cidade,
        uf: item.uf,
        tiposVeiculo: item.tiposVeiculo.map((tipo) => tipo.nome),
        especialidades: item.especialidades.map((especialidade) => especialidade.nome),
    };
}

function AlertaSeguranca({ mensagem }: { mensagem: string }) {
    return (
        <View accessibilityRole="alert" style={styles.alerta}>
            <Ionicons name="warning" size={24} color={colors.error} />

            <View style={styles.alertaTexto}>
                <Text style={styles.alertaTitulo}>ALERTA DE SEGURANÇA</Text>

                <Text style={styles.alertaCorpo}>{mensagem}</Text>
            </View>
        </View>
    );
}

export default function AssistenteScreen() {
    const proximoId = useRef(1);

    const emLocalizacao = useRef(false);

    const [texto, setTexto] = useState('');

    const [enviando, setEnviando] = useState(false);

    const [localizando, setLocalizando] = useState(false);

    const [erroLocal, setErroLocal] = useState('');

    const [local, setLocal] = useState({ cidade: '', uf: '' });

    const [turnos, setTurnos] = useState<Turno[]>([]);

    function atualizar(id: number, mudanca: Partial<Turno>) {
        setTurnos((atuais) => atuais.map((turno) => (turno.id === id ? { ...turno, ...mudanca } : turno)));
    }

    async function usarLocalizacao() {
        if (emLocalizacao.current) return;

        emLocalizacao.current = true;
        setLocalizando(true);
        setErroLocal('');

        try {
            setLocal(await localizarCidade());
        } catch (erro) {
            setErroLocal(
                erro instanceof ErroLocalizacao ? erro.message : 'Não foi possível identificar sua cidade.',
            );
        } finally {
            emLocalizacao.current = false;
            setLocalizando(false);
        }
    }

    async function enviar() {
        const mensagem = texto.trim();

        if (!mensagem || enviando) return;

        const id = proximoId.current++;

        setTexto('');
        setEnviando(true);
        setTurnos((atuais) => [{ id, pergunta: mensagem, notas: {} }, ...atuais]);

        try {
            const resultado = await triarProblema(mensagem, local.cidade, local.uf);

            const prestadores = resultado.acao === 'RECOMENDAR' ? resultado.prestadores.map(paraPrestador) : undefined;

            const notas = prestadores ? await carregarNotas(prestadores.map((item) => item.id)) : {};

            atualizar(id, {
                resultado,
                escolha: prestadores ? resultado.candidatas[0] : undefined,
                prestadores,
                notas,
            });
        } catch (erro) {
            atualizar(id, { erro: mensagemDeErro(erro) });
        } finally {
            setEnviando(false);
        }
    }

    async function escolher(turno: Turno, candidata: CandidataTriagem) {
        if (enviando) return;

        setEnviando(true);
        atualizar(turno.id, { erro: undefined });

        try {
            // Mesma busca da tela de oficinas: o assistente nunca inventa prestadores.
            const pagina = await buscarPrestadores({
                page: 0,
                especialidadeId: candidata.especialidadeId,
                cidade: local.cidade || undefined,
                uf: local.uf || undefined,
            });

            atualizar(turno.id, {
                escolha: candidata,
                prestadores: pagina.content,
                notas: await carregarNotas(pagina.content.map((item) => item.id)),
            });
        } catch (erro) {
            atualizar(turno.id, { erro: mensagemDeErro(erro) });
        } finally {
            setEnviando(false);
        }
    }

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>Assistente de triagem</Text>

            <Text style={layout.discreto}>
                Descreva o problema do veículo (carro, moto, van, caminhão ou ônibus). Eu indico a especialidade e as
                oficinas cadastradas. Não faço diagnóstico e não informo preços ou disponibilidade.
            </Text>

            <Campo
                placeholder="Ex.: meu carro faz barulho quando passo em buracos"
                value={texto}
                onChangeText={setTexto}
                maxLength={LIMITE_MENSAGEM}
                multiline
                editable={!enviando}
                style={styles.entrada}
            />

            <Text style={layout.discreto}>
                {texto.length}/{LIMITE_MENSAGEM}
            </Text>

            <View style={layout.acoes}>
                <Botao
                    titulo="Enviar"
                    icone="send-outline"
                    compacto
                    carregando={enviando}
                    desabilitado={!texto.trim() || localizando}
                    onPress={() => void enviar()}
                />

                <Botao
                    titulo="Usar minha localização"
                    icone="locate-outline"
                    variante="texto"
                    compacto
                    carregando={localizando}
                    desabilitado={enviando}
                    onPress={() => void usarLocalizacao()}
                />
            </View>

            {erroLocal !== '' && (
                <Text accessibilityRole="alert" style={layout.erro}>
                    {erroLocal}
                </Text>
            )}

            {(local.cidade || local.uf) && (
                <View style={layout.acoes}>
                    <Text style={layout.discreto}>
                        Filtrando por {[local.cidade, local.uf].filter(Boolean).join(' / ')}
                    </Text>

                    <Botao
                        titulo="Limpar região"
                        variante="texto"
                        compacto
                        desabilitado={enviando}
                        onPress={() => setLocal({ cidade: '', uf: '' })}
                    />
                </View>
            )}

            <View style={styles.turnos}>
                {turnos.map((turno) => (
                    <View key={turno.id} style={styles.turno}>
                        <Text style={styles.pergunta}>{turno.pergunta}</Text>

                        {turno.erro && (
                            <Text accessibilityRole="alert" style={layout.erro}>
                                {turno.erro}
                            </Text>
                        )}

                        {turno.resultado?.alerta && <AlertaSeguranca mensagem={turno.resultado.alerta} />}

                        {turno.resultado?.acao === 'RECOMENDAR' && turno.escolha && (
                            <Text style={layout.texto}>
                                O serviço indicado é {turno.escolha.nome}. Estas são as oficinas cadastradas:
                            </Text>
                        )}

                        {turno.resultado && turno.resultado.acao !== 'RECOMENDAR' && !turno.prestadores && (
                            <>
                                <Text style={layout.texto}>
                                    {turno.resultado.acao === 'CONFIRMAR'
                                        ? 'Não tenho certeza. Qual destas especialidades se parece mais com o seu problema?'
                                        : 'Não consegui identificar o problema. Escolha a especialidade:'}
                                </Text>

                                {turno.resultado.acao === 'CONFIRMAR' &&
                                    turno.resultado.candidatas
                                        .flatMap((candidata) => candidata.perguntas)
                                        .slice(0, 4)
                                        .map((pergunta) => (
                                            <Text key={pergunta} style={layout.discreto}>
                                                • {pergunta}
                                            </Text>
                                        ))}

                                <View style={layout.acoes}>
                                    {turno.resultado.candidatas.map((candidata) => (
                                        <Botao
                                            key={candidata.especialidadeId}
                                            titulo={
                                                candidata.confianca > 0
                                                    ? `${candidata.nome} (${Math.round(candidata.confianca * 100)}%)`
                                                    : candidata.nome
                                            }
                                            variante="contorno"
                                            compacto
                                            desabilitado={enviando}
                                            onPress={() => void escolher(turno, candidata)}
                                        />
                                    ))}
                                </View>
                            </>
                        )}

                        {turno.prestadores && turno.prestadores.length === 0 && (
                            <Text style={layout.discreto}>
                                Ainda não há oficinas de {turno.escolha?.nome ?? 'esta especialidade'} cadastradas
                                {local.uf ? ` em ${local.uf}` : ''}. Tente limpar a região ou use a aba Buscar.
                            </Text>
                        )}

                        {turno.prestadores?.map((item) => (
                            <CartaoOficina
                                key={item.id}
                                oficina={{
                                    id: item.id,
                                    nome: item.nomeExibicao,
                                    cidade: item.cidade,
                                    uf: item.uf,
                                    especialidades: item.especialidades,
                                }}
                                nota={turno.notas[item.id]}
                            />
                        ))}
                    </View>
                ))}
            </View>
        </Tela>
    );
}

const styles = StyleSheet.create({
    entrada: { minHeight: 90, textAlignVertical: 'top' },
    turnos: { gap: 20, marginTop: 16 },
    turno: { gap: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 },
    pergunta: {
        alignSelf: 'flex-end',
        backgroundColor: colors.primarySoft,
        color: colors.ink,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        fontSize: 14,
        overflow: 'hidden',
    },
    alerta: {
        flexDirection: 'row',
        gap: 10,
        padding: 14,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: colors.error,
        backgroundColor: colors.errorBg,
    },
    alertaTexto: { flex: 1 },
    alertaTitulo: { color: colors.error, fontWeight: '800', fontSize: 13, letterSpacing: 0.5 },
    alertaCorpo: { color: colors.ink, fontSize: 14, lineHeight: 21, marginTop: 4 },
});
