import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { layout } from '../theme/layout';

export default function NotaInput({
    titulo,
    nota,
    alterar,
}: {
    titulo: string;
    nota: number;
    alterar: (valor: number) => void;
}) {
    return (
        <View style={{ marginVertical: 10 }}>
            <Text style={layout.texto}>{titulo}</Text>

            <View style={layout.acoes}>
                {[1, 2, 3, 4, 5].map((valor) => (
                    <Pressable
                        key={valor}
                        accessibilityRole="radio"
                        accessibilityLabel={`${titulo}: ${valor} de 5`}
                        accessibilityState={{ checked: nota === valor }}
                        onPress={() => alterar(valor)}
                        style={{
                            minWidth: 44,
                            minHeight: 44,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name={valor <= nota ? 'star' : 'star-outline'}
                            color={colors.primary}
                            size={30}
                        />
                    </Pressable>
                ))}
            </View>
        </View>
    );
}
