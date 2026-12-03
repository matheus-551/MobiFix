import { StyleSheet, Text, View } from 'react-native';

import type { StatusAgendamento } from '../services/contratos';
import { colors } from '../theme/colors';

export const STATUS: Record<StatusAgendamento, string> = {
    PENDENTE: 'Pendente',
    CONFIRMADO: 'Confirmado',
    CANCELADO: 'Cancelado',
    CONCLUIDO: 'Concluído',
};

const APARENCIAS = {
    PENDENTE: { color: colors.warning, backgroundColor: colors.warningBg },
    CONFIRMADO: { color: '#1D4ED8', backgroundColor: '#EFF6FF' },
    CANCELADO: { color: colors.error, backgroundColor: colors.errorBg },
    CONCLUIDO: { color: colors.success, backgroundColor: colors.successBg },
};

export default function StatusBadge({ status }: { status: StatusAgendamento }) {
    return (
        <View style={styles.container}>
            <Text style={[styles.texto, APARENCIAS[status]]}>{STATUS[status]}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { alignSelf: 'flex-start', marginVertical: 6 },
    texto: { fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
});
