import { useConfirmarSaida } from '../hooks/useConfirmarSaida';
import Botao from './Botao';

export default function BotaoSair({
    titulo = 'Sair da conta',
    desabilitado = false,
}: {
    titulo?: string;
    desabilitado?: boolean;
}) {
    const { pedirSaida, confirmacao } = useConfirmarSaida();

    return (
        <>
            <Botao
                titulo={titulo}
                variante="contorno"
                icone="log-out-outline"
                onPress={pedirSaida}
                desabilitado={desabilitado}
            />

            {confirmacao}
        </>
    );
}
