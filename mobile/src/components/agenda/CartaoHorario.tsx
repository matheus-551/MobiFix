import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { HorarioApi } from '../../services/contratos';
import { colors } from '../../theme/colors';
import { layout } from '../../theme/layout';
import { dataBr, futuro, hora } from '../../utils/datas';
import Botao from '../Botao';
import Card from '../Card';

type Props = {
    horario: HorarioApi;
    reservadas: number;
    selecionado: boolean;
    gerenciando: boolean;
    ocupado: boolean;
    selecionar: () => void;
    editar: () => void;
};

export default function CartaoHorario({
    horario,
    reservadas,
    selecionado,
    gerenciando,
    ocupado,
    selecionar,
    editar,
}: Props) {
    const editavel = futuro(horario.data, horario.horaInicio);

    const livres = horario.bloqueado || !editavel ? 0 : Math.max(0, horario.capacidadeTotal - reservadas);

    return (
        <Card destaque={gerenciando && selecionado}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={layout.subtitulo}>{dataBr(horario.data)} · {hora(horario.horaInicio)}</Text>

                {editavel && gerenciando && (
                    <Pressable
                        accessibilityRole="checkbox"
                        accessibilityLabel={`Selecionar horário ${hora(horario.horaInicio)}`}
                        accessibilityState={{ checked: selecionado, disabled: ocupado }}
                        disabled={ocupado}
                        onPress={selecionar}
                        style={{
                            minWidth: 48,
                            minHeight: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons
                            name={selecionado ? 'checkbox' : 'square-outline'}
                            size={25}
                            color={colors.primary}
                        />
                    </Pressable>
                )}
            </View>

            <Text style={layout.texto}>
                {horario.bloqueado
                    ? 'Bloqueado para novos pedidos'
                    : `${livres} ${livres === 1 ? 'vaga livre' : 'vagas livres'} de ${horario.capacidadeTotal}`}
            </Text>

            <Text style={layout.discreto}>
                Capacidade: {horario.capacidadeTotal} · Reservas: {reservadas}
            </Text>

            {editavel && !gerenciando && (
                <Botao
                    compacto
                    titulo="Editar horário"
                    icone="create-outline"
                    variante="texto"
                    desabilitado={ocupado}
                    onPress={editar}
                />
            )}
        </Card>
    );
}
