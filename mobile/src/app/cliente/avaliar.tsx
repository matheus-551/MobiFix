import { useLocalSearchParams } from 'expo-router';
import Screen from '../../screens/AvaliarScreen';

export default function Page() {
  const { id } = useLocalSearchParams<{ id?: string; enviado?: string }>();
  return (
    <Screen
      key={typeof id === 'string' ? id : ''}
      id={typeof id === 'string' ? id : ''}
    />
  );
}
