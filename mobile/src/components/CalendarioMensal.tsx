import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { celulasMes, mudarMes, nomeMes } from '../utils/calendario';
import { dataBr } from '../utils/datas';

type Props = {
    mes: string;
    selecionado: string;
    diasDisponiveis: Set<string>;
    mudar: (mes: string) => void;
    selecionar: (data: string) => void;
    desabilitado?: boolean;
};

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function CalendarioMensal({
    mes,
    selecionado,
    diasDisponiveis,
    mudar,
    selecionar,
    desabilitado,
}: Props) {
    return (
        <View style={styles.calendario}>
            <View style={styles.cabecalho}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Mês anterior"
                    disabled={desabilitado}
                    onPress={() => mudar(mudarMes(mes, -1))}
                    style={styles.navegar}
                >
                    <Ionicons name="chevron-back" size={24} color={colors.primary} />
                </Pressable>

                <Text accessibilityLiveRegion="polite" style={styles.mes}>
                    {nomeMes(mes)}
                </Text>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Próximo mês"
                    disabled={desabilitado}
                    onPress={() => mudar(mudarMes(mes, 1))}
                    style={styles.navegar}
                >
                    <Ionicons name="chevron-forward" size={24} color={colors.primary} />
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

                    const ativo = data === selecionado;

                    return (
                        <View key={data} style={styles.celula}>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`${dataBr(data)}, ${disponivel ? 'com vagas' : 'sem vagas'}`}
                                accessibilityState={{ selected: ativo, disabled: desabilitado }}
                                disabled={desabilitado}
                                onPress={() => selecionar(data)}
                                style={[
                                    styles.dia,
                                    disponivel ? styles.disponivel : styles.indisponivel,
                                    ativo && styles.selecionado,
                                ]}
                            >
                                <Text style={[styles.numero, disponivel && styles.numeroDisponivel]}>
                                    {Number(data.slice(-2))}
                                </Text>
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
    selecionado: { borderColor: colors.ink },
    numero: { fontSize: 14, fontWeight: '600', color: colors.muted },
    numeroDisponivel: { color: colors.ink },
    legenda: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 16, flexWrap: 'wrap' },
    indicador: { width: 12, height: 12, borderRadius: 4 },
    textoLegenda: { color: colors.muted, fontSize: 12, marginRight: 8 },
});
