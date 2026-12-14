import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import type { AgendamentoApi } from '../services/contratos';
import { alterarAgendamento, remarcarAgendamento } from '../services/agendamentoService';
import { mensagemErro } from '../services/authService';
import { futuro, hoje } from '../utils/datas';
import { layout } from '../theme/layout';
import Botao from './Botao';
import ModalFormulario from './ModalFormulario';
import SelecionarHorario from './SelecionarHorario';

type Acao = 'confirmar' | 'cancelar' | 'concluir' | 'remarcar';

const TITULOS: Record<Acao, string> = {
    confirmar: 'Aprovar solicitação',
    cancelar: 'Cancelar atendimento',
    concluir: 'Concluir atendimento',
    remarcar: 'Reagendar atendimento',
};

export default function AcoesAgendamento({
    item,
    prestador,
    avaliado,
    atualizar,
}: {
    item: AgendamentoApi;
    prestador: boolean;
    avaliado?: boolean;
    atualizar: () => void;
}) {
    const [acao, setAcao] = useState<Acao | null>(null);

    const [ocupado, setOcupado] = useState(false);

    const [erro, setErro] = useState('');

    const [data, setData] = useState(hoje());

    const [horario, setHorario] = useState('');

    const ativo = item.status === 'PENDENTE' || item.status === 'CONFIRMADO';

    const podeAlterar = futuro(item.data, item.horaInicio);

    function abrir(valor: Acao) {
        setErro('');
        setHorario('');
        setData(item.data >= hoje() ? item.data : hoje());
        setAcao(valor);
    }

    async function executar() {
        if (!acao || ocupado) return;
        setOcupado(true);
        setErro('');

        try {
            if (acao === 'remarcar') await remarcarAgendamento(item.id, horario);
            else await alterarAgendamento(item.id, acao);
            setAcao(null);
            atualizar();
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <>
            <View style={layout.acoes}>
                {prestador && item.status === 'PENDENTE' && (
                    <Botao
                        compacto
                        expandir
                        titulo="Aprovar"
                        variante="sucesso"
                        icone="checkmark-outline"
                        onPress={() => abrir('confirmar')}
                    />
                )}

                {ativo && (prestador || item.status === 'PENDENTE' || podeAlterar) && (
                    <Botao
                        compacto
                        expandir
                        titulo={prestador && item.status === 'PENDENTE' ? 'Recusar' : 'Cancelar'}
                        icone="close-circle-outline"
                        variante="perigoSuave"
                        onPress={() => abrir('cancelar')}
                    />
                )}

                {!prestador && item.status === 'PENDENTE' && (
                    <Botao
                        compacto
                        expandir
                        titulo="Reagendar"
                        icone="calendar-outline"
                        variante="aviso"
                        onPress={() => abrir('remarcar')}
                    />
                )}

                {prestador && item.status === 'CONFIRMADO' && (
                    <Botao
                        compacto
                        expandir
                        titulo="Concluir"
                        variante="sucesso"
                        icone="checkmark-done-outline"
                        onPress={() => abrir('concluir')}
                    />
                )}

                {!prestador && item.status === 'CONCLUIDO' && (
                    <Botao
                        compacto
                        titulo={avaliado ? 'Editar avaliação' : 'Avaliar prestador'}
                        icone="star-outline"
                        onPress={() =>
                            router.push({
                                pathname: '/cliente/avaliar',
                                params: { id: item.id },
                            })
                        }
                    />
                )}
            </View>

            <ModalFormulario
                titulo={acao ? TITULOS[acao] : ''}
                aberto={acao !== null}
                ocupado={ocupado}
                fechar={() => setAcao(null)}
            >
                {acao === 'remarcar' ? (
                    <SelecionarHorario
                        prestadorId={item.prestadorId}
                        data={data}
                        alterarData={setData}
                        selecionado={horario}
                        selecionar={setHorario}
                        excluirId={item.horarioId}
                    />
                ) : (
                    <Text style={layout.texto}>
                        {acao === 'concluir'
                            ? 'Confirme que o atendimento foi realizado. A conclusão permitirá a avaliação pelo cliente.'
                            : 'Confirme esta alteração no agendamento.'}
                    </Text>
                )}

                {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

                <Botao
                    titulo="Confirmar"
                    variante={acao === 'cancelar' ? 'perigo' : 'primario'}
                    carregando={ocupado}
                    desabilitado={acao === 'remarcar' && !horario}
                    onPress={() => void executar()}
                />
            </ModalFormulario>
        </>
    );
}
