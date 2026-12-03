import { useLocalSearchParams } from 'expo-router';
import Screen from '../../screens/PrestadorDetalhesScreen';

export default function Page() {
  const { id } = useLocalSearchParams<{ id?: string; enviado?: string }>();
  return (
    <Screen
      key={typeof id === 'string' ? id : ''}
      id={typeof id === 'string' ? id : ''}
    />
  );
}
