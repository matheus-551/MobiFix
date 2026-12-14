import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../theme/colors';
import IconeVeiculo from './IconeVeiculo';

const APARENCIAS = {
    primario: { fundo: colors.primary, borda: colors.primary, texto: colors.white },
    contorno: { fundo: colors.white, borda: colors.border, texto: colors.ink },
    texto: { fundo: 'transparent', borda: 'transparent', texto: colors.muted },
    sucesso: { fundo: colors.success, borda: colors.success, texto: colors.white },
    perigo: { fundo: colors.error, borda: colors.error, texto: colors.white },
    perigoSuave: { fundo: colors.errorBg, borda: colors.errorBg, texto: colors.error },
    aviso: { fundo: colors.warningBg, borda: colors.warningBg, texto: colors.warning },
};

type Props = {
    titulo: string;
    onPress?: () => void;
    variante?: keyof typeof APARENCIAS;
    carregando?: boolean;
    desabilitado?: boolean;
    compacto?: boolean;
    expandir?: boolean;
    icone?: keyof typeof Ionicons.glyphMap;
    tipoVeiculo?: string;
};

export default function Botao({
    titulo,
    onPress,
    variante = 'primario',
    carregando,
    desabilitado,
    compacto,
    expandir,
    icone,
    tipoVeiculo,
}: Props) {
    const aparencia = APARENCIAS[variante];

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={titulo}
            accessibilityState={{ disabled: Boolean(desabilitado || carregando), busy: Boolean(carregando) }}
            disabled={desabilitado || carregando}
            onPress={onPress}
            style={({ pressed }) => [
                styles.base,
                { backgroundColor: aparencia.fundo, borderColor: aparencia.borda },
                compacto && styles.compacto,
                expandir && styles.expandido,
                (pressed || desabilitado || carregando) && styles.reduzido,
            ]}
        >
            {carregando ? (
                <ActivityIndicator color={aparencia.texto} />
            ) : (
                <>
                    {tipoVeiculo && <IconeVeiculo tipo={tipoVeiculo} tamanho={22} />}

                    {icone && <Ionicons name={icone} size={18} color={aparencia.texto} />}

                    <Text style={[styles.texto, { color: aparencia.texto }]}>{titulo}</Text>
                </>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        flexDirection: 'row',
        gap: 8,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        minHeight: 48,
        maxWidth: '100%',
    },
    compacto: { alignSelf: 'flex-start', paddingVertical: 10 },
    expandido: { flex: 1, maxWidth: undefined },
    reduzido: { opacity: 0.5 },
    texto: { fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
});
