import { Ionicons } from '@expo/vector-icons';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';

import { colors } from '../theme/colors';
import { celulasMes, mudarMes, nomeMes } from '../utils/calendario';
import { dataBr } from '../utils/datas';
import { feriadoNacional } from '../utils/feriados';

type Props = {
    mes: string;
    selecionado: string;
    diasDisponiveis: Set<string>;
    mudar: (mes: string) => void;
    selecionar: (data: string) => void;
    desabilitado?: boolean;
    mesMinimo?: string;
    mesMaximo?: string;
    vagasPorDia?: Record<string, number>;
    somenteDisponiveis?: boolean;
    permitirDeslizar?: boolean;
};

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function CalendarioMensal({
    mes,
    selecionado,
    diasDisponiveis,
    mudar,
    selecionar,
    desabilitado,
    mesMinimo,
    mesMaximo,
    vagasPorDia,
    somenteDisponiveis = false,
    permitirDeslizar = false,
}: Props) {
    const anteriorBloqueado = Boolean(desabilitado || (mesMinimo && mes <= mesMinimo));

    const proximoBloqueado = Boolean(desabilitado || (mesMaximo && mes >= mesMaximo));

    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponder: (_, gesto) =>
                    permitirDeslizar && Math.abs(gesto.dx) > 12 && Math.abs(gesto.dx) > Math.abs(gesto.dy),
                onPanResponderRelease: (_, gesto) => {
                    if (Math.abs(gesto.dx) < 45) return;

                    if (gesto.dx > 0 && !anteriorBloqueado) mudar(mudarMes(mes, -1));

                    if (gesto.dx < 0 && !proximoBloqueado) mudar(mudarMes(mes, 1));
                },
            }),
        [anteriorBloqueado, mes, mudar, permitirDeslizar, proximoBloqueado],
    );

    return (
        <View style={styles.calendario} {...panResponder.panHandlers}>
            <View style={styles.cabecalho}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Mês anterior"
                    disabled={anteriorBloqueado}
                    onPress={() => mudar(mudarMes(mes, -1))}
                    style={styles.navegar}
                >
                    <Ionicons name="chevron-back" size={24} color={anteriorBloqueado ? colors.muted : colors.primary} />
                </Pressable>

                <Text accessibilityLiveRegion="polite" style={styles.mes}>
                    {nomeMes(mes)}
                </Text>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Próximo mês"
                    disabled={proximoBloqueado}
                    onPress={() => mudar(mudarMes(mes, 1))}
                    style={styles.navegar}
                >
                    <Ionicons name="chevron-forward" size={24} color={proximoBloqueado ? colors.muted : colors.primary} />
                </Pressable>
            </View>

            <View style={styles.grade}>
                {SEMANA.map((dia) => (
                    <Text key={dia} style={styles.semana}>
                        {dia}
                    </Text>
                ))}

                {celulasMes(mes).map((data, indice) => {
                    if (!data) {
                        return <View key={`vazio-${indice}`} style={styles.celula} />;
                    }

                    const disponivel = diasDisponiveis.has(data);

                    const feriado = somenteDisponiveis && feriadoNacional(data);

                    const semVaga = somenteDisponiveis && (!disponivel || feriado);

                    const ativo = data === selecionado;

                    return (
                        <View key={data} style={styles.celula}>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`${dataBr(data)}, ${feriado ? 'feriado nacional' : `${vagasPorDia?.[data] ?? (disponivel ? 'com vagas' : 'sem vagas')} vaga(s)`}`}
                                accessibilityState={{ selected: ativo, disabled: Boolean(desabilitado || semVaga) }}
                                disabled={Boolean(desabilitado || semVaga)}
                                onPress={() => selecionar(data)}
                                style={[
                                    styles.dia,
                                    disponivel ? styles.disponivel : styles.indisponivel,
                                    semVaga && styles.diaSemVagas,
                                    ativo && styles.selecionado,
                                ]}
                            >
                                <Text style={[styles.numero, disponivel && styles.numeroDisponivel]}>
                                    {Number(data.slice(-2))}
                                </Text>
                                {typeof vagasPorDia?.[data] === 'number' && disponivel && (
                                    <Text style={styles.vagas}>{vagasPorDia[data]}v</Text>
                                )}
                            </Pressable>
                        </View>
                    );
                })}
            </View>

            <View style={styles.legenda}>
                <View style={[styles.indicador, styles.disponivel]} />

                <Text style={styles.textoLegenda}>Com vagas</Text>

                <View style={[styles.indicador, styles.indisponivel]} />

                <Text style={styles.textoLegenda}>Sem vagas</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    calendario: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        padding: 12,
        marginVertical: 16,
    },
    cabecalho: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    mes: {
        flex: 1,
        textAlign: 'center',
        color: colors.ink,
        fontSize: 17,
        fontWeight: '600',
        textTransform: 'capitalize',
    },
    navegar: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
    grade: { flexDirection: 'row', flexWrap: 'wrap' },
    semana: { width: '14.285714%', textAlign: 'center', fontSize: 12, color: colors.muted, marginBottom: 8 },
    celula: { width: '14.285714%', alignItems: 'center', paddingVertical: 4 },
    dia: {
        width: '94%',
        maxWidth: 44,
        minHeight: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    disponivel: { backgroundColor: colors.primary },
    indisponivel: { backgroundColor: colors.soft },
    diaSemVagas: { opacity: 0.6 },
    selecionado: { borderColor: colors.ink },
    numero: { fontSize: 14, fontWeight: '600', color: colors.muted },
    numeroDisponivel: { color: colors.ink },
    vagas: { color: colors.ink, fontSize: 9, lineHeight: 10 },
    legenda: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 16, flexWrap: 'wrap' },
    indicador: { width: 12, height: 12, borderRadius: 4 },
    textoLegenda: { color: colors.muted, fontSize: 12, marginRight: 8 },
});
