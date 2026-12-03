import { useState } from 'react';
import { Text } from 'react-native';

import type { HorarioApi } from '../../services/contratos';
import { criarHorario, editarHorario } from '../../services/agendaService';
import { mensagemErro } from '../../services/authService';
import { layout } from '../../theme/layout';
import { dataValida, futuro, hora } from '../../utils/datas';
import Botao from '../Botao';
import Campo from '../Campo';

type Props = {
    dataInicial: string;
    horario: HorarioApi | null;
    salvo: () => void;
    ocupar: (valor: boolean) => void;
};

export default function FormularioHorario({ dataInicial, horario, salvo, ocupar }: Props) {
    const [data, setData] = useState(horario?.data ?? dataInicial);

    const [inicio, setInicio] = useState(horario ? hora(horario.horaInicio) : '08:00');

    const [capacidade, setCapacidade] = useState(String(horario?.capacidadeTotal ?? 3));

    const [bloqueado, setBloqueado] = useState(horario?.bloqueado ?? false);

    const [erro, setErro] = useState('');

    const [ocupado, setOcupado] = useState(false);

    async function salvar() {
        if (ocupado) {
            return;
        }

        if (
            !dataValida(data) ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(inicio) ||
            !/^\d+$/.test(capacidade) ||
            !futuro(data, inicio)
        ) {
            setErro('Informe data e horário futuros e uma capacidade inteira igual ou maior que zero.');

            return;
        }

        setOcupado(true);
        ocupar(true);
        setErro('');

        try {
            const body = { data, horaInicio: `${inicio}:00`, capacidadeTotal: Number(capacidade) };

            if (horario) {
                await editarHorario(horario.id, { ...body, bloqueado });
            } else {
                await criarHorario(body);
            }

            salvo();
        } catch (falha) {
            setErro(mensagemErro(falha));
        } finally {
            setOcupado(false);
            ocupar(false);
        }
    }

    return (
        <>
            <Text style={layout.discreto}>
                Horários com reservas não podem mudar de data ou hora. A capacidade não pode ficar abaixo das
                reservas existentes.
            </Text>

            <Campo
                placeholder="Data (AAAA-MM-DD)"
                value={data}
                onChangeText={setData}
                maxLength={10}
                editable={!ocupado}
            />

            <Campo
                placeholder="Hora (HH:MM)"
                value={inicio}
                onChangeText={setInicio}
                maxLength={5}
                editable={!ocupado}
            />

            <Campo
                placeholder="Capacidade total"
                keyboardType="number-pad"
                value={capacidade}
                onChangeText={setCapacidade}
                maxLength={5}
                editable={!ocupado}
            />

            {horario && (
                <Botao
                    titulo={bloqueado ? 'Bloqueado · tocar para liberar' : 'Liberado · tocar para bloquear'}
                    variante={bloqueado ? 'perigo' : 'contorno'}
                    icone={bloqueado ? 'lock-closed-outline' : 'lock-open-outline'}
                    desabilitado={ocupado}
                    onPress={() => setBloqueado((valor) => !valor)}
                />
            )}

            {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

            <Botao titulo="Salvar horário" carregando={ocupado} onPress={() => void salvar()} />
        </>
    );
}
