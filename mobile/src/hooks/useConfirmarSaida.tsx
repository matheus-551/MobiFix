import { useState } from 'react';
import { Text } from 'react-native';

import Botao from '../components/Botao';
import PainelModal from '../components/PainelModal';
import { mensagemErro, sair } from '../services/authService';
import { layout } from '../theme/layout';

function ConfirmacaoSaida({ fechar }: { fechar: () => void }) {
    const [ocupado, setOcupado] = useState(false);

    const [erro, setErro] = useState('');

    async function confirmar() {
        if (ocupado) return;
        setOcupado(true);
        setErro('');

        try {
            await sair();
            fechar();
        } catch (falha) {
            setErro(mensagemErro(falha));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <PainelModal titulo="Sair da conta?" aberto fechar={fechar} ocupado={ocupado} cancelar="Permanecer">
            <Text style={layout.texto}>Você precisará entrar novamente para acessar seus dados.</Text>

            {erro !== '' && (
                <Text accessibilityRole="alert" style={layout.erro}>
                    {erro}
                </Text>
            )}

            <Botao
                titulo="Sair da conta"
                icone="log-out-outline"
                variante="perigo"
                carregando={ocupado}
                onPress={() => void confirmar()}
            />
        </PainelModal>
    );
}

export function useConfirmarSaida() {
    const [aberto, setAberto] = useState(false);

    return {
        pedirSaida: () => setAberto(true),
        confirmacao: aberto ? <ConfirmacaoSaida fechar={() => setAberto(false)} /> : null,
    };
}
