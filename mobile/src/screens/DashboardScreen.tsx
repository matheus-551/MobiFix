import { router } from 'expo-router';
import { Text, View } from 'react-native';

import Tela from '../components/Tela';
import Card from '../components/Card';
import CartaoOficina from '../components/CartaoOficina';
import Botao from '../components/Botao';
import EstadoConsulta from '../components/EstadoConsulta';
import { useAuth } from '../context/AuthContext';
import { useConsulta } from '../hooks/useConsulta';
import { meusAgendamentos } from '../services/agendamentoService';
import { meusVeiculos } from '../services/veiculoService';
import { meuResumo } from '../services/avaliacaoService';
import { consultarPrestadorOpcional } from '../services/prestadorService';
import { hoje, dataBr, hora, futuro, somarDias } from '../utils/datas';
import { layout } from '../theme/layout';

export default function DashboardScreen({ prestador = false }: { prestador?: boolean }) {
    const { sessao } = useAuth();

    const consulta = useConsulta(async () => {
        const [itens, veiculos, resumo] = await Promise.all([
            meusAgendamentos(),
            prestador ? Promise.resolve([]) : meusVeiculos(),
            prestador ? meuResumo() : Promise.resolve(null),
        ]);

        const concluidos = itens
            .filter((item) => item.status === 'CONCLUIDO')
            .sort((a, b) => b.data.localeCompare(a.data));

        const ids = prestador ? [] : [...new Set(concluidos.map((item) => item.prestadorId))].slice(0, 3);

        const oficinas = await Promise.all(ids.map(consultarPrestadorOpcional));

        return {
            itens,
            veiculos,
            resumo,
            oficinas: oficinas.filter((item) => item !== null),
        };
    }, `dashboard:${prestador}`);

    const proximos =
        consulta.dados?.itens
            .filter(
                (item) =>
                    ['PENDENTE', 'CONFIRMADO'].includes(item.status) && futuro(item.data, item.horaInicio),
            )
            .sort((a, b) => `${a.data}${a.horaInicio}`.localeCompare(`${b.data}${b.horaInicio}`)) ?? [];

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>Olá, {sessao?.estado === 'pronta' ? sessao.perfil.nome : ''}</Text>

            <Text style={layout.discreto}>Acompanhe seus serviços automotivos.</Text>

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {consulta.dados && (
                <View style={layout.lista}>
                    {prestador ? (
                        <>
                            <Card>
                                <Text style={layout.subtitulo}>Resumo de atendimentos</Text>

                                <Text style={layout.texto}>
                                    {consulta.dados.itens.filter((item) => item.status === 'PENDENTE').length}{' '}
                                    solicitações pendentes
                                </Text>

                                <Text style={layout.texto}>
                                    {
                                        consulta.dados.itens.filter(
                                            (item) => item.data === hoje() && item.status === 'CONFIRMADO',
                                        ).length
                                    }{' '}
                                    confirmados para hoje
                                </Text>

                                <Text style={layout.texto}>
                                    {
                                        consulta.dados.itens.filter(
                                            (item) =>
                                                item.status === 'CONCLUIDO' &&
                                                item.data >= somarDias(hoje(), -6) &&
                                                item.data <= hoje(),
                                        ).length
                                    }{' '}
                                    concluídos nos últimos 7 dias
                                </Text>

                                <Botao
                                    titulo="Ver solicitações"
                                    icone="list-outline"
                                    onPress={() => router.push('/prestador/solicitacoes')}
                                />
                            </Card>

                            <Card>
                                <Text style={layout.subtitulo}>Reputação da oficina</Text>

                                <Text style={layout.texto}>
                                    {consulta.dados.resumo?.mediaGeral?.toFixed(1) ?? 'Sem notas'} ·{' '}
                                    {consulta.dados.resumo?.quantidade ?? 0} avaliação(ões)
                                </Text>

                                <Botao
                                    titulo="Ver avaliações"
                                    icone="star-outline"
                                    variante="contorno"
                                    onPress={() => router.push('/prestador/avaliacoes')}
                                />

                                <Botao
                                    titulo="Histórico de atendimentos"
                                    icone="time-outline"
                                    variante="contorno"
                                    onPress={() => router.push('/prestador/historico')}
                                />
                            </Card>
                        </>
                    ) : (
                        <>
                            <Card>
                                <Text style={layout.subtitulo}>Seus veículos</Text>

                                <Text style={layout.texto}>
                                    {consulta.dados.veiculos.length} veículo(s) cadastrados
                                </Text>

                                {consulta.dados.veiculos.slice(-3).map((item) => (
                                    <Text key={item.id} style={layout.texto}>
                                        {item.marca} {item.modelo} · {item.ano}
                                    </Text>
                                ))}

                                <Botao
                                    titulo="Gerenciar veículos"
                                    icone="car-outline"
                                    variante="contorno"
                                    onPress={() => router.push('/cliente/veiculos')}
                                />
                            </Card>

                            <View style={layout.lista}>
                                <Text style={layout.subtitulo}>Últimas oficinas visitadas</Text>

                                {!consulta.dados.oficinas.length && (
                                    <Text style={layout.discreto}>
                                        Suas oficinas aparecerão aqui após os primeiros atendimentos
                                        concluídos.
                                    </Text>
                                )}

                                {consulta.dados.oficinas.map((item) => (
                                    <CartaoOficina
                                        key={item.id}
                                        oficina={{
                                            id: item.id,
                                            nome: item.nome,
                                            cidade: item.cidade,
                                            uf: item.uf,
                                            especialidades: item.especialidades.map(
                                                (servico) => servico.nome,
                                            ),
                                        }}
                                    />
                                ))}

                                <Botao
                                    titulo="Buscar oficinas"
                                    icone="search-outline"
                                    variante="contorno"
                                    onPress={() => router.push('/cliente/buscar')}
                                />
                            </View>
                        </>
                    )}

                    <Card>
                        <Text style={layout.subtitulo}>Próximos atendimentos</Text>

                        {!proximos.length && <Text style={layout.discreto}>Nenhum atendimento futuro.</Text>}

                        {proximos.slice(0, 3).map((item) => (
                            <Botao
                                key={item.id}
                                titulo={`${dataBr(item.data)} às ${hora(item.horaInicio)} · ${item.status}`}
                                icone="calendar-outline"
                                variante="contorno"
                                onPress={() =>
                                    router.push({
                                        pathname: prestador
                                            ? '/prestador/solicitacao'
                                            : '/cliente/agendamento',
                                        params: { id: item.id },
                                    })
                                }
                            />
                        ))}
                    </Card>

                    <Botao
                        titulo="Notificações"
                        variante="contorno"
                        icone="notifications-outline"
                        onPress={() =>
                            router.push(prestador ? '/prestador/notificacoes' : '/cliente/notificacoes')
                        }
                    />
                </View>
            )}
        </Tela>
    );
}
