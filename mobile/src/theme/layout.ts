import { StyleSheet } from 'react-native';

import { colors } from './colors';

export const layout = StyleSheet.create({
    titulo: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.ink,
        marginBottom: 16,
    },
    subtitulo: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.ink,
        marginVertical: 12,
    },
    texto: { fontSize: 15, color: colors.ink, lineHeight: 23, marginBottom: 6 },
    discreto: {
        fontSize: 14,
        color: colors.muted,
        lineHeight: 21,
        marginBottom: 6,
    },
    erro: { color: colors.error, marginVertical: 12 },
    sucesso: { color: colors.success, marginVertical: 12 },
    lista: { gap: 16 },
    acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
