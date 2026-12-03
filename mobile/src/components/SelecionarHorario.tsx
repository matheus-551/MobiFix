import { Text, View } from 'react-native';

import Campo from './Campo';
import Botao from './Botao';
import EstadoConsulta from './EstadoConsulta';
import { useConsulta } from '../hooks/useConsulta';
import { horariosDisponiveis } from '../services/agendamentoService';
import { dataValida, futuro, hoje, hora } from '../utils/datas';
import { layout } from '../theme/layout';

export default function SelecionarHorario({
    prestadorId,
    data,
    alterarData,
    selecionado,
    selecionar,
    excluirId,
    informarHora,
}: {
    prestadorId: string;
    data: string;
    alterarData: (valor: string) => void;
    selecionado: string;
    selecionar: (id: string) => void;
    excluirId?: string;
    informarHora?: (valor: string) => void;
}) {
    const valida = dataValida(data) && data >= hoje();

    const consulta = useConsulta(
        () => horariosDisponiveis(prestadorId, data),
        `horarios:${prestadorId}:${data}`,
        valida,
    );

    const horarios =
        consulta.dados?.filter(
            (item) =>
                item.id !== excluirId && futuro(item.data, item.horaInicio) && item.vagasDisponiveis > 0,
        ) ?? [];

    return (
        <View>
            <Text style={layout.subtitulo}>Data e horário</Text>

            <Campo
                placeholder="Data (AAAA-MM-DD)"
                value={data}
                onChangeText={(valor) => {
                    alterarData(valor);
                    selecionar('');
                }}
                maxLength={10}
            />

            {!valida ? (
                <Text style={layout.discreto}>
                    Informe uma data válida a partir de hoje, no formato AAAA-MM-DD.
                </Text>
            ) : (
                <>
                    <EstadoConsulta
                        carregando={consulta.carregando}
                        erro={consulta.erro}
                        tentar={consulta.recarregar}
                    />

                    {consulta.dados && !horarios.length && (
                        <Text style={layout.discreto}>Nenhuma vaga disponível nesta data.</Text>
                    )}

                    <View style={layout.acoes}>
                        {horarios.map((item) => (
                            <Botao
                                key={item.id}
                                compacto
                                titulo={`${hora(item.horaInicio)} · ${item.vagasDisponiveis} vaga(s)${selecionado === item.id ? ' ✓' : ''}`}
                                variante={selecionado === item.id ? 'primario' : 'contorno'}
                                onPress={() => {
                                    selecionar(item.id);
                                    informarHora?.(hora(item.horaInicio));
                                }}
                            />
                        ))}
                    </View>
                </>
            )}
        </View>
    );
}
