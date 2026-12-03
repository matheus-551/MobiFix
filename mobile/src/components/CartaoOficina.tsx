import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { AvatarPrestador } from './FotoPerfil';
import Botao from './Botao';

type Props = {
    oficina: { id: string; nome: string; cidade: string; uf: string; especialidades: string[] };
    nota?: { mediaGeral: number | null; quantidade: number };
};

export default function CartaoOficina({ oficina, nota }: Props) {
    const extras = Math.max(0, oficina.especialidades.length - 2);

    return (
        <View style={styles.card}>
            <View style={styles.capa} accessible={false}>
                <MaterialCommunityIcons name="wrench" size={40} color={colors.primary} />
            </View>

            <View style={styles.conteudo}>
                <View style={styles.identidade}>
                    <AvatarPrestador id={oficina.id} nome={oficina.nome} />

                    <View style={styles.nome}>
                        <Text style={styles.titulo}>{oficina.nome}</Text>

                        <Text style={styles.local}>
                            {oficina.cidade} / {oficina.uf}
                        </Text>
                    </View>
                </View>

                <View style={styles.servicos}>
                    {oficina.especialidades.slice(0, 2).map((nome) => (
                        <Text key={nome} style={styles.servico}>
                            {nome}
                        </Text>
                    ))}

                    {extras > 0 && <Text style={styles.servico}>+{extras}</Text>}
                </View>

                {nota && (
                    <View style={styles.avaliacao}>
                        <Ionicons name="star" size={16} color={colors.warning} />

                        <Text style={styles.local}>
                            {nota.mediaGeral == null
                                ? 'Sem avaliações'
                                : `${nota.mediaGeral.toFixed(1)} / 5 · ${nota.quantidade} avaliação(ões)`}
                        </Text>
                    </View>
                )}

                <Botao
                    titulo="Ver oficina"
                    icone="arrow-forward-outline"
                    onPress={() =>
                        router.push({ pathname: '/cliente/prestador', params: { id: oficina.id } })
                    }
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: colors.white,
    },
    capa: { height: 110, backgroundColor: '#273343', alignItems: 'center', justifyContent: 'center' },
    conteudo: { padding: 16, gap: 8 },
    identidade: { flexDirection: 'row', gap: 12, alignItems: 'center' },
    nome: { flex: 1, gap: 6 },
    titulo: { fontSize: 17, lineHeight: 23, fontWeight: '700', color: colors.ink },
    local: { color: colors.muted, fontSize: 13, lineHeight: 20 },
    servicos: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
    servico: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        backgroundColor: colors.soft,
        color: colors.muted,
        borderRadius: 6,
        fontSize: 12,
    },
    avaliacao: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
