import { useState } from 'react';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { Keyboard, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { HorarioApi } from '../../services/contratos';
import { criarHorario, editarHorario } from '../../services/agendaService';
import { mensagemErro } from '../../services/authService';
import { colors } from '../../theme/colors';
import { layout } from '../../theme/layout';
import { dataBr, dataValida, futuro, hora } from '../../utils/datas';
import Botao from '../Botao';
import Campo from '../Campo';

type Props = {
    dataInicial: string;
    horario: HorarioApi | null;
    salvo: () => void;
    ocupar: (valor: boolean) => void;
};

type SeletorAberto = 'data' | 'hora' | null;

function dataParaDate(data: string) {
    const [ano, mes, dia] = data.split('-').map(Number);

    return new Date(ano, mes - 1, dia, 12, 0, 0);
}

function dateParaData(valor: Date) {
    const ano = valor.getFullYear();

    const mes = String(valor.getMonth() + 1).padStart(2, '0');

    const dia = String(valor.getDate()).padStart(2, '0');

    return `${ano}-${mes}-${dia}`;
}

function combinarDataHora(data: string, inicio: string) {
    const valor = dataParaDate(data);

    const [horas, minutos] = inicio.split(':').map(Number);

    valor.setHours(horas, minutos, 0, 0);

    return valor;
}

function dateParaHora(valor: Date) {
    const horas = String(valor.getHours()).padStart(2, '0');

    const minutos = String(valor.getMinutes()).padStart(2, '0');

    return `${horas}:${minutos}`;
}

function CampoSeletor({
    titulo,
    valor,
    icone,
    desabilitado,
    aoPressionar,
}: {
    titulo: string;
    valor: string;
    icone: 'calendar-outline' | 'time-outline';
    desabilitado: boolean;
    aoPressionar: () => void;
}) {
    return (
        <View style={styles.grupoCampo}>
            <Text style={styles.rotulo}>{titulo}</Text>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${titulo}: ${valor}`}
                accessibilityState={{ disabled: desabilitado }}
                disabled={desabilitado}
                onPress={aoPressionar}
                style={[styles.campoSeletor, desabilitado && styles.campoDesabilitado]}
            >
                <Text style={styles.valorCampo}>{valor}</Text>

                <Ionicons name={icone} size={20} color={colors.primary} />
            </Pressable>
        </View>
    );
}

export default function FormularioHorario({ dataInicial, horario, salvo, ocupar }: Props) {
    const [data, setData] = useState(horario?.data ?? dataInicial);

    const [inicio, setInicio] = useState(horario ? hora(horario.horaInicio) : '08:00');

    const [capacidade, setCapacidade] = useState(String(horario?.capacidadeTotal ?? 3));

    const [bloqueado, setBloqueado] = useState(horario?.bloqueado ?? false);

    const [erro, setErro] = useState('');

    const [ocupado, setOcupado] = useState(false);

    const [seletorAberto, setSeletorAberto] = useState<SeletorAberto>(null);

    const [valorTemporario, setValorTemporario] = useState(() => new Date());

    function abrirSeletorData() {
        Keyboard.dismiss();

        const valor = dataParaDate(data);

        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({
                value: valor,
                mode: 'date',
                display: 'calendar',
                minimumDate: new Date(),
                onValueChange: (_evento, selecionada) => setData(dateParaData(selecionada)),
            });

            return;
        }

        setValorTemporario(valor);
        setSeletorAberto('data');
    }

    function abrirSeletorHora() {
        Keyboard.dismiss();

        const valor = combinarDataHora(data, inicio);

        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({
                value: valor,
                mode: 'time',
                display: 'clock',
                is24Hour: true,
                onValueChange: (_evento, selecionada) => setInicio(dateParaHora(selecionada)),
            });

            return;
        }

        setValorTemporario(valor);
        setSeletorAberto('hora');
    }

    function confirmarSeletor() {
        if (seletorAberto === 'data') {
            setData(dateParaData(valorTemporario));
        }

        if (seletorAberto === 'hora') {
            setInicio(dateParaHora(valorTemporario));
        }

        setSeletorAberto(null);
    }

    async function salvar() {
        if (ocupado) {
            return;
        }

        if (
            !dataValida(data) ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(inicio) ||
            !/^\d+$/.test(capacidade) ||
            !futuro(data, inicio)
        ) {
            setErro('Informe data e horário futuros e uma capacidade inteira igual ou maior que zero.');

            return;
        }

        setOcupado(true);
        ocupar(true);
        setErro('');

        try {
            const body = { data, horaInicio: `${inicio}:00`, capacidadeTotal: Number(capacidade) };

            if (horario) {
                await editarHorario(horario.id, { ...body, bloqueado });
            } else {
                await criarHorario(body);
            }

            salvo();
        } catch (falha) {
            setErro(mensagemErro(falha));
        } finally {
            setOcupado(false);
            ocupar(false);
        }
    }

    return (
        <>
            <Text style={layout.discreto}>
                Horários com reservas não podem mudar de data ou hora. A capacidade não pode ficar abaixo das
                reservas existentes.
            </Text>

            <CampoSeletor
                titulo="Data"
                valor={dataBr(data)}
                icone="calendar-outline"
                desabilitado={ocupado}
                aoPressionar={abrirSeletorData}
            />

            <CampoSeletor
                titulo="Hora"
                valor={inicio}
                icone="time-outline"
                desabilitado={ocupado}
                aoPressionar={abrirSeletorHora}
            />

            <View style={styles.grupoCampo}>
                <Text style={styles.rotulo}>Quantidade de vagas</Text>

                <Campo
                    placeholder="Quantidade de vagas"
                    keyboardType="number-pad"
                    value={capacidade}
                    onChangeText={setCapacidade}
                    maxLength={5}
                    editable={!ocupado}
                />
            </View>

            {horario && (
                <Botao
                    titulo={bloqueado ? 'Bloqueado · tocar para liberar' : 'Liberado · tocar para bloquear'}
                    variante={bloqueado ? 'perigo' : 'contorno'}
                    icone={bloqueado ? 'lock-closed-outline' : 'lock-open-outline'}
                    desabilitado={ocupado}
                    onPress={() => setBloqueado((valor) => !valor)}
                />
            )}

            {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

            <Botao titulo="Salvar horário" carregando={ocupado} onPress={() => void salvar()} />

            <Modal
                visible={Platform.OS === 'ios' && seletorAberto !== null}
                transparent
                animationType="slide"
                onRequestClose={() => setSeletorAberto(null)}
            >
                <View style={styles.fundoModal}>
                    <SafeAreaView edges={['bottom']} style={styles.areaModal}>
                        <View style={styles.painelModal}>
                            <Text style={styles.tituloModal}>
                                {seletorAberto === 'data' ? 'Selecionar data' : 'Selecionar hora'}
                            </Text>

                            {seletorAberto && (
                                <DateTimePicker
                                    mode={seletorAberto === 'data' ? 'date' : 'time'}
                                    display="spinner"
                                    value={valorTemporario}
                                    is24Hour
                                    minimumDate={seletorAberto === 'data' ? new Date() : undefined}
                                    onValueChange={(_evento, valor) => setValorTemporario(valor)}
                                />
                            )}

                            <View style={styles.acoesModal}>
                                <Botao
                                    titulo="Cancelar"
                                    variante="contorno"
                                    onPress={() => setSeletorAberto(null)}
                                />

                                <Botao titulo="Confirmar" onPress={confirmarSeletor} />
                            </View>
                        </View>
                    </SafeAreaView>
                </View>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    grupoCampo: { marginBottom: 12 },
    rotulo: { color: colors.ink, fontSize: 13, fontWeight: '600', marginBottom: 6 },
    campoSeletor: {
        alignItems: 'center',
        backgroundColor: colors.background,
        borderColor: colors.border,
        borderRadius: 10,
        borderWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
        minHeight: 48,
        paddingHorizontal: 14,
    },
    campoDesabilitado: { opacity: 0.6 },
    valorCampo: { color: colors.ink, fontSize: 14 },
    fundoModal: { backgroundColor: 'rgba(17,24,39,0.45)', flex: 1, justifyContent: 'flex-end' },
    areaModal: { flex: 1, justifyContent: 'flex-end' },
    painelModal: {
        backgroundColor: colors.white,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
    },
    tituloModal: { color: colors.ink, fontSize: 18, fontWeight: '700', marginBottom: 12 },
    acoesModal: { gap: 8, marginTop: 12 },
});
