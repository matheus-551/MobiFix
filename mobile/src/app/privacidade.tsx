import { router } from 'expo-router';
import { Text } from 'react-native';

import Tela from '../components/Tela';
import Botao from '../components/Botao';
import { layout } from '../theme/layout';

export default function Page() {
    return (
        <Tela>
            <Text style={layout.titulo}>Política de Privacidade</Text>

            <Text style={layout.texto}>
                O texto oficial da Política de Privacidade do MobiFix ainda não foi fornecido. Assim como no
                projeto web, este conteúdo aguarda o documento definitivo.
            </Text>

            <Botao titulo="Voltar" variante="contorno" onPress={() => router.back()} />
        </Tela>
    );
}
