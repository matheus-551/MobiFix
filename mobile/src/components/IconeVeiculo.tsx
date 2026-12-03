import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { layout } from '../theme/layout';
import { iconeVeiculo } from '../utils/iconesVeiculo';

export default function IconeVeiculo({ tipo, tamanho = 22 }: { tipo: string; tamanho?: number }) {
    return (
        <MaterialCommunityIcons
            name={iconeVeiculo(tipo)}
            size={tamanho}
            color={colors.muted}
            accessible={false}
        />
    );
}

export function ResumoVeiculo({ tipo, modelo }: { tipo?: string | null; modelo?: string | null }) {
    return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 6 }}>
            <IconeVeiculo tipo={tipo ?? ''} />

            <Text style={[layout.texto, { flex: 1, marginBottom: 0 }]}>
                {[tipo, modelo].filter(Boolean).join(' · ') || 'Veículo não informado'}
            </Text>
        </View>
    );
}
