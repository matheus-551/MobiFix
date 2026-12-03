import CadastroScreen from '../screens/CadastroScreen';
import { useAuth } from '../context/AuthContext';
import { useConfirmarSaida } from '../hooks/useConfirmarSaida';

export default function ConcluirCadastro() {
    const { usuario, sessao, recarregar } = useAuth();

    const { pedirSaida, confirmacao } = useConfirmarSaida();

    if (!usuario || sessao?.estado !== 'cadastro') return null;

    return (
        <>
            <CadastroScreen
                usuario={usuario}
                conta={sessao.usuario}
                onConcluido={() => void recarregar()}
                onVoltar={pedirSaida}
            />

            {confirmacao}
        </>
    );
}
