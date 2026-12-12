import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import Tela from '../components/Tela';
import Card from '../components/Card';
import Botao from '../components/Botao';
import FiltroChips from '../components/FiltroChips';
import EstadoConsulta from '../components/EstadoConsulta';
import StatusBadge from '../components/StatusBadge';
import { ResumoVeiculo } from '../components/IconeVeiculo';
import AcoesAgendamento from '../components/AcoesAgendamento';
import { useConsulta } from '../hooks/useConsulta';
import { meusAgendamentos } from '../services/agendamentoService';
import { minhasAvaliacoes, todasAvaliacoesRecebidas } from '../services/avaliacaoService';
import { consultarPrestadorOpcional } from '../services/prestadorService';
import { buscarCatalogos } from '../services/catalogoService';
import { dataBr, futuro, hora } from '../utils/datas';
import { layout } from '../theme/layout';

export default function AgendamentosScreen({
    prestador = false,
    historico = false,
}: {
    prestador?: boolean;
    historico?: boolean;
}) {
    const [pagina, setPagina] = useState(0);

    const [filtro, setFiltro] = useState<string | null>(null);

    const consulta = useConsulta(async () => {
        const [itens, catalogos, avaliacoes] = await Promise.all([
            meusAgendamentos(),
            buscarCatalogos(),
            prestador ? (historico ? todasAvaliacoesRecebidas() : Promise.resolve([])) : minhasAvaliacoes(),
        ]);

        const ids = prestador ? [] : [...new Set(itens.map((item) => item.prestadorId))];

        const nomes = Object.fromEntries(
            await Promise.all(
                ids.map(async (id) => {
                    const perfil = await consultarPrestadorOpcional(id);

                    return [id, perfil?.nome ?? 'Oficina indisponível'];
                }),
            ),
        );

        return { itens, catalogos, avaliacoes, nomes };
    }, `agendamentos:${prestador}:${historico}`);

    const itens =
        consulta.dados?.itens
            .filter(
                (item) =>
                    (historico ? ['CONCLUIDO', 'CANCELADO'].includes(item.status) : true) &&
                    (!filtro || item.status === filtro),
            )
            .sort((a, b) => {
                const aCancelado = a.status === 'CANCELADO';
                const bCancelado = b.status === 'CANCELADO';

                if (aCancelado !== bCancelado) {
                    return aCancelado ? 1 : -1;
                }

                const aFuturo = futuro(a.data, a.horaInicio);
                const bFuturo = futuro(b.data, b.horaInicio);

                if (aFuturo !== bFuturo) {
                    return aFuturo ? -1 : 1;
                }

                const ordemData = `${a.data}${a.horaInicio}`.localeCompare(`${b.data}${b.horaInicio}`);

                return aFuturo ? ordemData : -ordemData;
            }) ?? [];

    return (
        <Tela edges={[]}>
            <Text style={layout.discreto}>
                {historico
                    ? 'Consulte seus atendimentos anteriores.'
                    : 'Acompanhe os atendimentos e filtre por situação.'}
            </Text>

            <FiltroChips
                opcoes={
                    historico
                        ? ['CONCLUIDO', 'CANCELADO']
                        : ['PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO']
                }
                valor={filtro}
                onChange={(valor) => {
                    setFiltro(valor);
                    setPagina(0);
                }}
            />

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {consulta.dados && !itens.length && (
                <Text style={layout.discreto}>Nenhum agendamento encontrado.</Text>
            )}

            <View style={layout.lista}>
                {itens.slice(pagina * 20, (pagina + 1) * 20).map((item) => (
                    <Card key={item.id}>
                        <Text style={[layout.subtitulo, { marginTop: 0, marginBottom: 4, fontSize: 17 }]}>
                            {prestador
                                ? item.clienteNome || 'Cliente não informado'
                                : consulta.dados!.nomes[item.prestadorId]}
                        </Text>

                        <StatusBadge status={item.status} />

                        <Text style={layout.texto}>
                            {dataBr(item.data)} às {hora(item.horaInicio)}
                        </Text>

                        <ResumoVeiculo tipo={item.veiculoTipo} modelo={item.veiculoModelo} />

                        <Text style={layout.discreto}>
                            {(item.especialidadeIds?.length ? item.especialidadeIds : [item.especialidadeId])
                                .map(
                                    (id) =>
                                        consulta.dados!.catalogos.especialidades.find((esp) => esp.id === id)
                                            ?.nome ?? 'Serviço',
                                )
                                .join(' · ')}
                        </Text>

                        {historico && <Text style={layout.discreto}>Valor cobrado: não informado.</Text>}

                        {historico && item.status === 'CONCLUIDO' && (
                            <Text style={layout.discreto}>
                                Avaliação:{' '}
                                {consulta.dados!.avaliacoes.find(
                                    (avaliacao) => avaliacao.agendamentoId === item.id,
                                )?.notaGeral ?? 'Ainda não recebida'}
                            </Text>
                        )}

                        <Botao
                            compacto
                            titulo="Ver detalhes"
                            icone="eye-outline"
                            variante="texto"
                            onPress={() =>
                                router.push({
                                    pathname: prestador ? '/prestador/solicitacao' : '/cliente/agendamento',
                                    params: { id: item.id },
                                })
                            }
                        />

                        <AcoesAgendamento
                            item={item}
                            prestador={prestador}
                            avaliado={consulta.dados!.avaliacoes.some(
                                (avaliacao) => avaliacao.agendamentoId === item.id,
                            )}
                            atualizar={consulta.recarregar}
                        />
                    </Card>
                ))}
            </View>

            {consulta.dados && (
                <View style={layout.acoes}>
                    <Botao
                        compacto
                        titulo="Anterior"
                        variante="contorno"
                        desabilitado={pagina === 0}
                        onPress={() => setPagina((valor) => valor - 1)}
                    />

                    <Botao
                        compacto
                        titulo="Próxima"
                        variante="contorno"
                        desabilitado={(pagina + 1) * 20 >= itens.length}
                        onPress={() => setPagina((valor) => valor + 1)}
                    />
                </View>
            )}
        </Tela>
    );
}
