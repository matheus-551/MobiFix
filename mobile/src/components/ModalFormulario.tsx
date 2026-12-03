import { Modal, View, Text } from 'react-native';
import type { ReactNode } from 'react';

import Tela from './Tela';
import Botao from './Botao';
import { colors } from '../theme/colors';

export default function ModalFormulario({
    titulo,
    aberto,
    fechar,
    ocupado,
    children,
}: {
    titulo: string;
    aberto: boolean;
    fechar: () => void;
    ocupado?: boolean;
    children: ReactNode;
}) {
    return (
        <Modal
            visible={aberto}
            animationType="slide"
            onRequestClose={() => {
                if (!ocupado) fechar();
            }}
        >
            <Tela>
                <View>
                    <Text
                        style={{
                            color: colors.ink,
                            fontSize: 22,
                            fontWeight: '700',
                            marginBottom: 20,
                        }}
                    >
                        {titulo}
                    </Text>

                    {children}

                    <Botao titulo="Voltar" variante="contorno" onPress={fechar} desabilitado={ocupado} />
                </View>
            </Tela>
        </Modal>
    );
}
