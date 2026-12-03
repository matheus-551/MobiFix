import CadastroScreen from '../screens/CadastroScreen';
import { useAuth } from '../context/AuthContext';
import { sair } from '../services/authService';

export default function ConcluirCadastro() {
  const { usuario, sessao, recarregar } = useAuth();
  if (!usuario || sessao?.estado !== 'cadastro') return null;
  return (
    <CadastroScreen
      usuario={usuario}
      conta={sessao.usuario}
      onConcluido={() => {
        void recarregar();
      }}
      onVoltar={() => {
        void sair();
      }}
    />
  );
}
