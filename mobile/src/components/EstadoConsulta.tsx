import { ActivityIndicator, Text, View } from 'react-native';

import { mensagemErro } from '../services/authService';
import { colors } from '../theme/colors';
import Botao from './Botao';

type Props = {
    carregando?: boolean;
    erro?: unknown;
    tentar?: () => void;
    vazio?: string;
};

export default function EstadoConsulta({ carregando, erro, tentar, vazio }: Props) {
    if (carregando)
        return (
            <ActivityIndicator
                color={colors.primary}
                accessibilityLabel="Carregando"
                style={{ marginVertical: 24 }}
            />
        );

    if (erro)
        return (
            <View accessibilityLiveRegion="polite">
                <Text style={{ color: colors.error, marginTop: 12 }}>
                    {typeof erro === 'string' ? erro : mensagemErro(erro)}
                </Text>

                {tentar && <Botao titulo="Tentar novamente" onPress={tentar} variante="contorno" />}
            </View>
        );

    return vazio ? <Text style={{ color: colors.muted, paddingVertical: 16 }}>{vazio}</Text> : null;
}
