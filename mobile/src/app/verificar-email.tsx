import VerificarEmailScreen from '../screens/VerificarEmailScreen';
import { useAuth } from '../context/AuthContext';

export default function VerificarEmail() {
  const { usuario, verificarEmail } = useAuth();
  return (
    <VerificarEmailScreen
      email={usuario?.email ?? ''}
      onVerificado={verificarEmail}
    />
  );
}
