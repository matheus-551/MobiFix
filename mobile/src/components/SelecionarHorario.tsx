import { useState } from 'react';
import { Text, View } from 'react-native';

import Botao from './Botao';
import CalendarioMensal from './CalendarioMensal';
import EstadoConsulta from './EstadoConsulta';
import { useConsulta } from '../hooks/useConsulta';
import { horariosDisponiveis } from '../services/agendamentoService';
import { layout } from '../theme/layout';
import { fimMes, inicioMes } from '../utils/calendario';
import { dataValida, futuro, hoje, hora } from '../utils/datas';

const ULTIMO_MES = '2027-03-01';

const ULTIMO_DIA = '2027-03-31';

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
    const [mesNavegado, setMesNavegado] = useState(inicioMes(hoje()));

    const mes = data ? inicioMes(data) : mesNavegado;

    const mesConsultavel = mes >= inicioMes(hoje()) && mes <= ULTIMO_MES;

    const consulta = useConsulta(
        () => horariosDisponiveis(prestadorId, mes, fimMes(mes)),
        `horarios:${prestadorId}:${mes}`,
        mesConsultavel,
    );

    const horariosDoMes =
        consulta.dados?.filter(
            (item) => item.id !== excluirId && futuro(item.data, item.horaInicio) && item.vagasDisponiveis > 0,
        ) ?? [];

    const horarios = horariosDoMes
        .filter((item) => item.data === data)
        .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

    const vagasPorDia = horariosDoMes.reduce<Record<string, number>>((total, item) => {
        total[item.data] = (total[item.data] ?? 0) + item.vagasDisponiveis;

        return total;
    }, {});

    const diasDisponiveis = new Set(Object.keys(vagasPorDia));

    const dataEscolhidaValida = dataValida(data) && data >= hoje() && data <= ULTIMO_DIA;

    function selecionarDia(valor: string) {
        alterarData(valor);
        selecionar('');
        informarHora?.('');
    }

    function trocarMes(valor: string) {
        setMesNavegado(valor);
        alterarData('');
        selecionar('');
        informarHora?.('');
    }

    return (
        <View>
            <Text style={layout.subtitulo}>Data e horário</Text>
            <Text style={layout.discreto}>Escolha um dia disponível. Deslize o calendário para trocar o mês.</Text>

            <CalendarioMensal
                mes={mes}
                selecionado={data}
                diasDisponiveis={diasDisponiveis}
                vagasPorDia={vagasPorDia}
                somenteDisponiveis
                permitirDeslizar
                mesMinimo={inicioMes(hoje())}
                mesMaximo={ULTIMO_MES}
                desabilitado={!mesConsultavel || consulta.carregando}
                mudar={trocarMes}
                selecionar={selecionarDia}
            />

            {!mesConsultavel ? (
                <Text style={layout.discreto}>Os agendamentos estão disponíveis até março de 2027.</Text>
            ) : (
                <>
                    <EstadoConsulta
                        carregando={consulta.carregando}
                        erro={consulta.erro}
                        tentar={consulta.recarregar}
                    />

                    {consulta.dados && !horariosDoMes.length && (
                        <Text style={layout.discreto}>Nenhuma vaga disponível neste mês.</Text>
                    )}

                    {dataEscolhidaValida && consulta.dados && !horarios.length && (
                        <Text style={layout.discreto}>Nenhuma vaga disponível nesta data.</Text>
                    )}

                    {dataEscolhidaValida && (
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
                    )}
                </>
            )}
        </View>
    );
}
