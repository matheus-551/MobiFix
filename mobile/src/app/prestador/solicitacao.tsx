import { useLocalSearchParams } from 'expo-router';
import Screen from '../../screens/AgendamentoDetalhesScreen';

export default function Page() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <Screen
      key={typeof id === 'string' ? id : ''}
      prestador
      id={typeof id === 'string' ? id : ''}
    />
  );
}
