import React from 'react';
import { Pressable, View, StyleSheet, Text } from 'react-native';

import { colors } from '../theme/colors';

const ROTULOS: Record<string, string> = {
    PENDENTE: 'Pendentes',
    CONFIRMADO: 'Confirmados',
    CONCLUIDO: 'Concluídos',
    CANCELADO: 'Cancelados',
};

type Props = {
    opcoes: string[];
    /** Opção selecionada; null significa "Todos". */
    valor: string | null;
    onChange: (v: string | null) => void;
    rotuloTodos?: string;
};

export default function FiltroChips({ opcoes, valor, onChange, rotuloTodos = 'Todos' }: Props) {
    const itens: { rotulo: string; valor: string | null }[] = [
        { rotulo: rotuloTodos, valor: null },
        ...opcoes.map((o) => ({ rotulo: ROTULOS[o] ?? o, valor: o })),
    ];

    return (
        <View style={styles.linha}>
            {itens.map((i) => {
                const on = i.valor === valor;

                return (
                    <Pressable
                        key={i.rotulo}
                        onPress={() => onChange(i.valor)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        style={[styles.chip, on && styles.chipOn]}
                    >
                        <Text style={[styles.texto, on && { color: colors.ink }]}>{i.rotulo}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    linha: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 6, marginBottom: 12 },
    chip: {
        minHeight: 44,
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingVertical: 7,
        paddingHorizontal: 14,
    },
    chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    texto: { fontSize: 12, color: colors.ink },
});
