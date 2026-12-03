import { Text } from 'react-native';
import type { StatusAgendamento } from '../services/contratos';
import { colors } from '../theme/colors';

export const STATUS: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

export default function StatusBadge({ status }: { status: StatusAgendamento }) {
  return (
    <Text
      style={{
        color:
          status === 'CANCELADO'
            ? colors.error
            : status === 'CONCLUIDO'
              ? colors.success
              : colors.primary,
        fontWeight: '700',
        marginVertical: 6,
      }}
    >
      {STATUS[status]}
    </Text>
  );
}
