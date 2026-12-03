import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';
import Botao from './Botao';

type Props = {
    titulo: string;
    aberto: boolean;
    fechar: () => void;
    ocupado?: boolean;
    cancelar?: string;
    children: ReactNode;
};

export default function PainelModal({
    titulo,
    aberto,
    fechar,
    ocupado,
    cancelar = 'Cancelar',
    children,
}: Props) {
    return (
        <Modal
            transparent
            visible={aberto}
            animationType="fade"
            onRequestClose={() => {
                if (!ocupado) fechar();
            }}
        >
            <SafeAreaView style={styles.fundo}>
                <View accessibilityViewIsModal style={styles.painel}>
                    <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
                        <Text accessibilityRole="header" style={styles.titulo}>
                            {titulo}
                        </Text>

                        {children}

                        <Botao
                            titulo={cancelar}
                            variante="contorno"
                            desabilitado={ocupado}
                            onPress={fechar}
                        />
                    </ScrollView>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    fundo: {
        flex: 1,
        backgroundColor: 'rgba(17,24,39,0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    painel: {
        backgroundColor: colors.white,
        borderRadius: 20,
        width: '100%',
        maxWidth: 480,
        maxHeight: '85%',
    },
    conteudo: { padding: 22 },
    titulo: { color: colors.ink, fontSize: 20, fontWeight: '700', marginBottom: 16 },
});
