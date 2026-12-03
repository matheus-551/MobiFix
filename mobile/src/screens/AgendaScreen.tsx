import { useState } from 'react';
import { Text, View } from 'react-native';

import Botao from '../components/Botao';
import CalendarioMensal from '../components/CalendarioMensal';
import EstadoConsulta from '../components/EstadoConsulta';
import ModalFormulario from '../components/ModalFormulario';
import PainelModal from '../components/PainelModal';
import { colors } from '../theme/colors';
import Tela from '../components/Tela';
import CartaoHorario from '../components/agenda/CartaoHorario';
import FormularioHorario from '../components/agenda/FormularioHorario';
import { useConsulta } from '../hooks/useConsulta';
import { minhaAgenda, aplicarDisponibilidade } from '../services/agendaService';
import { meusAgendamentos } from '../services/agendamentoService';
import { mensagemErro } from '../services/authService';
import type { HorarioApi } from '../services/contratos';
import { layout } from '../theme/layout';
import { inicioMes, fimMes } from '../utils/calendario';
import { hoje, dataBr, hora, futuro } from '../utils/datas';
import { contarReservas, vagasLivres, type AcaoDisponibilidade } from '../utils/disponibilidadeAgenda';

type Confirmacao = { acao: AcaoDisponibilidade; ids: string[] };

const TITULOS: Record<AcaoDisponibilidade, string> = {
    bloquear: 'Bloquear horários',
    liberar: 'Liberar horários',
    remover: 'Remover vagas livres',
};

export default function AgendaScreen() {
    const [gerenciando, setGerenciando] = useState(false);

    const [opcoesDia, setOpcoesDia] = useState(false);

    const [acoesSelecao, setAcoesSelecao] = useState(false);

    const [mes, setMes] = useState(() => inicioMes(hoje()));

    const [dia, setDia] = useState(hoje);

    const [selecionados, setSelecionados] = useState<string[]>([]);

    const [formulario, setFormulario] = useState<{ horario: HorarioApi | null } | null>(null);

    const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null);

    const [ocupado, setOcupado] = useState(false);

    const [aviso, setAviso] = useState('');

    const [erro, setErro] = useState('');

    const consulta = useConsulta(async () => {
        const [horarios, agendamentos] = await Promise.all([
            minhaAgenda(mes, fimMes(mes)),
            meusAgendamentos(),
        ]);

        return { horarios, reservas: contarReservas(agendamentos) };
    }, `agenda:${mes}`);

    const dados = consulta.dados;

    const horariosDia =
        dados?.horarios
            .filter((item) => item.data === dia)
            .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)) ?? [];

    const editaveis = horariosDia.filter((item) => futuro(item.data, item.horaInicio));

    const diasDisponiveis = new Set(
        dados?.horarios.filter((item) => vagasLivres(item, dados.reservas) > 0).map((item) => item.data) ??
            [],
    );

    function selecionarDia(data: string) {
        setDia(data);
        setGerenciando(false);
        setOpcoesDia(false);
        setAcoesSelecao(false);
        setSelecionados([]);
        setAviso('');
        setErro('');
    }

    function mudarMes(valor: string) {
        setMes(valor);
        selecionarDia(valor === inicioMes(hoje()) ? hoje() : valor);
    }

    function alternarHorario(id: string) {
        setSelecionados((atuais) =>
            atuais.includes(id) ? atuais.filter((item) => item !== id) : [...atuais, id],
        );
    }

    async function aplicar() {
        if (!confirmacao || !dados || ocupado) {
            return;
        }

        const horarios = editaveis.filter((item) => confirmacao.ids.includes(item.id));

        if (!horarios.length) {
            setErro('Os horários selecionados não estão mais disponíveis para alteração. Atualize a agenda.');
            setConfirmacao(null);

            return;
        }

        setOcupado(true);
        setErro('');
        setAviso('');

        try {
            const resultado = await aplicarDisponibilidade(horarios, dados.reservas, confirmacao.acao);

            if (resultado.falhas.length) {
                const mensagens = resultado.falhas
                    .map((item) => `${hora(item.hora)}: ${mensagemErro(item.erro)}`)
                    .join(' · ');

                setErro(`${resultado.alterados} horário(s) alterado(s). Falhas: ${mensagens}`);
            } else {
                setAviso(
                    `${resultado.alterados} horário(s) atualizado(s). As reservas existentes foram preservadas.`,
                );
            }

            setSelecionados(resultado.falhas.map((item) => item.id));
            setConfirmacao(null);
            consulta.recarregar();
        } finally {
            setOcupado(false);
        }
    }

    function escolherAcao(acao: AcaoDisponibilidade, ids: string[]) {
        setOpcoesDia(false);
        setAcoesSelecao(false);
        setConfirmacao({ acao, ids });
    }

    function encerrarSelecao() {
        setGerenciando(false);
        setSelecionados([]);
    }

    return (
        <Tela edges={[]}>
            <Text style={layout.discreto}>Selecione uma data para consultar ou gerenciar seus horários.</Text>

            <CalendarioMensal
                mes={mes}
                selecionado={dia}
                diasDisponiveis={diasDisponiveis}
                mudar={mudarMes}
                selecionar={selecionarDia}
                desabilitado={ocupado}
            />

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {aviso !== '' && (
                <Text accessibilityLiveRegion="polite" style={layout.sucesso}>
                    {aviso}
                </Text>
            )}

            {erro !== '' && (
                <Text accessibilityRole="alert" style={layout.erro}>
                    {erro}
                </Text>
            )}

            {dados && (
                <>
                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                        }}
                    >
                        <Text style={[layout.subtitulo, { flex: 1 }]}>Dia {dataBr(dia)}</Text>

                        {editaveis.length > 0 && (
                            <Botao
                                titulo="Opções do dia"
                                compacto
                                variante="texto"
                                icone="ellipsis-horizontal"
                                desabilitado={ocupado}
                                onPress={() => setOpcoesDia(true)}
                            />
                        )}
                    </View>

                    {!gerenciando && (
                        <>
                            {dia >= hoje() && (
                                <Botao
                                    titulo="Adicionar horário"
                                    icone="add-outline"
                                    desabilitado={ocupado}
                                    onPress={() => setFormulario({ horario: null })}
                                />
                            )}

                            {editaveis.length > 0 && (
                                <Botao
                                    titulo="Gerenciar horários"
                                    variante="texto"
                                    icone="options-outline"
                                    desabilitado={ocupado}
                                    onPress={() => {
                                        setGerenciando(true);
                                        setSelecionados([]);
                                    }}
                                />
                            )}
                        </>
                    )}

                    {gerenciando && (
                        <View
                            style={{
                                backgroundColor: colors.soft,
                                padding: 16,
                                borderRadius: 12,
                                marginVertical: 12,
                            }}
                        >
                            <Text style={layout.texto}>
                                {selecionados.length
                                    ? `${selecionados.length} horário(s) selecionado(s)`
                                    : 'Toque nos horários que deseja alterar.'}
                            </Text>

                            <View style={layout.acoes}>
                                <Botao
                                    titulo={
                                        selecionados.length === editaveis.length
                                            ? 'Limpar seleção'
                                            : 'Selecionar todos'
                                    }
                                    variante="texto"
                                    compacto
                                    desabilitado={ocupado}
                                    onPress={() =>
                                        setSelecionados(
                                            selecionados.length === editaveis.length
                                                ? []
                                                : editaveis.map((item) => item.id),
                                        )
                                    }
                                />

                                <Botao
                                    titulo="Encerrar seleção"
                                    variante="texto"
                                    compacto
                                    desabilitado={ocupado}
                                    onPress={encerrarSelecao}
                                />
                            </View>

                            {selecionados.length > 0 && (
                                <Botao
                                    titulo="Ações dos selecionados"
                                    icone="options-outline"
                                    desabilitado={ocupado}
                                    onPress={() => setAcoesSelecao(true)}
                                />
                            )}
                        </View>
                    )}

                    {!horariosDia.length && (
                        <Text style={layout.discreto}>Nenhum horário cadastrado neste dia.</Text>
                    )}

                    <View style={layout.lista}>
                        {horariosDia.map((item) => (
                            <CartaoHorario
                                key={item.id}
                                horario={item}
                                reservadas={dados.reservas.get(item.id) ?? 0}
                                selecionado={selecionados.includes(item.id)}
                                gerenciando={gerenciando}
                                ocupado={ocupado}
                                selecionar={() => alternarHorario(item.id)}
                                editar={() => setFormulario({ horario: item })}
                            />
                        ))}
                    </View>
                </>
            )}

            <ModalFormulario
                titulo={formulario?.horario ? 'Editar horário' : 'Novo horário'}
                aberto={formulario !== null}
                ocupado={ocupado}
                fechar={() => setFormulario(null)}
            >
                {formulario && (
                    <FormularioHorario
                        key={formulario.horario?.id ?? dia}
                        dataInicial={dia}
                        horario={formulario.horario}
                        ocupar={setOcupado}
                        salvo={() => {
                            setFormulario(null);
                            consulta.recarregar();
                        }}
                    />
                )}
            </ModalFormulario>

            <PainelModal
                titulo={
                    confirmacao
                        ? TITULOS[confirmacao.acao]
                        : opcoesDia
                          ? 'Opções do dia'
                          : 'Ações dos selecionados'
                }
                aberto={opcoesDia || acoesSelecao || confirmacao !== null}
                fechar={() => {
                    setOpcoesDia(false);
                    setAcoesSelecao(false);
                    setConfirmacao(null);
                }}
                ocupado={ocupado}
            >
                {confirmacao ? (
                    <>
                        <Text style={layout.texto}>
                            Confirma a alteração de {confirmacao.ids.length} horário(s) de {dataBr(dia)}?
                        </Text>
                        <Text style={layout.discreto}>
                            {confirmacao.acao === 'remover'
                                ? 'Apenas vagas livres serão removidas. Os horários ficarão bloqueados e todas as reservas serão preservadas.'
                                : 'Os agendamentos existentes serão mantidos. O bloqueio impede novos pedidos; a liberação reabre apenas as vagas disponíveis.'}
                        </Text>
                        <Botao
                            titulo="Confirmar alteração"
                            variante={
                                confirmacao.acao === 'remover'
                                    ? 'perigo'
                                    : confirmacao.acao === 'liberar'
                                      ? 'sucesso'
                                      : 'aviso'
                            }
                            carregando={ocupado}
                            onPress={() => void aplicar()}
                        />
                    </>
                ) : opcoesDia ? (
                    <>
                        <Text style={layout.discreto}>
                            As ações abaixo afetam os horários futuros de {dataBr(dia)}.
                        </Text>
                        <Botao
                            titulo="Remover vagas livres do dia"
                            icone="trash-outline"
                            variante="perigoSuave"
                            onPress={() =>
                                escolherAcao(
                                    'remover',
                                    editaveis.map((item) => item.id),
                                )
                            }
                        />
                    </>
                ) : (
                    <>
                        <Text style={layout.discreto}>
                            {selecionados.length} horário(s) de {dataBr(dia)}
                        </Text>
                        <Botao
                            titulo="Bloquear novas solicitações"
                            icone="lock-closed-outline"
                            variante="aviso"
                            onPress={() => escolherAcao('bloquear', selecionados)}
                        />
                        <Botao
                            titulo="Liberar horários"
                            icone="lock-open-outline"
                            variante="sucesso"
                            onPress={() => escolherAcao('liberar', selecionados)}
                        />
                        <Botao
                            titulo="Remover vagas livres"
                            icone="trash-outline"
                            variante="perigoSuave"
                            onPress={() => escolherAcao('remover', selecionados)}
                        />
                    </>
                )}
            </PainelModal>
        </Tela>
    );
}
