import { router, useLocalSearchParams } from 'expo-router';
import RecuperarSenhaScreen from '../screens/RecuperarSenhaScreen';

export default function RecuperarSenha() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  return (
    <RecuperarSenhaScreen
      emailInicial={email ?? ''}
      onVoltar={() => router.replace('/login')}
    />
  );
}
