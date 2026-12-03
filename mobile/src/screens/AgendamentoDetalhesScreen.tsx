import { Text } from 'react-native';

import Tela from '../components/Tela';
import EstadoConsulta from '../components/EstadoConsulta';
import StatusBadge from '../components/StatusBadge';
import { ResumoVeiculo } from '../components/IconeVeiculo';
import AcoesAgendamento from '../components/AcoesAgendamento';
import { useConsulta } from '../hooks/useConsulta';
import { consultarAgendamento } from '../services/agendamentoService';
import { minhaAvaliacao } from '../services/avaliacaoService';
import { consultarPrestadorOpcional } from '../services/prestadorService';
import { buscarCatalogos } from '../services/catalogoService';
import { dataBr, hora } from '../utils/datas';
import { layout } from '../theme/layout';

export default function AgendamentoDetalhesScreen({
    id,
    prestador = false,
    enviado = false,
}: {
    id: string;
    prestador?: boolean;
    enviado?: boolean;
}) {
    const consulta = useConsulta(
        async () => {
            const [item, catalogos, avaliacao] = await Promise.all([
                consultarAgendamento(id),
                buscarCatalogos(),
                prestador ? Promise.resolve(null) : minhaAvaliacao(id),
            ]);

            const oficina = prestador ? null : await consultarPrestadorOpcional(item.prestadorId);

            return { item, catalogos, avaliacao, oficina };
        },
        `agendamento:${id}:${prestador}`,
        Boolean(id),
    );

    const dados = consulta.dados;

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>Detalhes do agendamento</Text>

            {enviado && (
                <Text style={layout.sucesso}>Solicitação enviada. Aguarde a confirmação do prestador.</Text>
            )}

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {dados && (
                <>
                    <StatusBadge status={dados.item.status} />

                    <Text style={layout.subtitulo}>
                        {prestador
                            ? dados.item.clienteNome || 'Cliente não informado'
                            : (dados.oficina?.nome ?? 'Oficina indisponível')}
                    </Text>

                    <Text style={layout.texto}>
                        {dataBr(dados.item.data)} às {hora(dados.item.horaInicio)}
                    </Text>

                    <ResumoVeiculo tipo={dados.item.veiculoTipo} modelo={dados.item.veiculoModelo} />

                    <Text style={layout.subtitulo}>Serviços solicitados</Text>

                    {(dados.item.especialidadeIds?.length
                        ? dados.item.especialidadeIds
                        : [dados.item.especialidadeId]
                    ).map((idServico) => (
                        <Text key={idServico} style={layout.texto}>
                            {dados.catalogos.especialidades.find((item) => item.id === idServico)?.nome ??
                                'Serviço não identificado'}
                        </Text>
                    ))}

                    <Text style={layout.subtitulo}>Descrição do problema</Text>

                    <Text style={layout.texto}>{dados.item.descricaoProblema || 'Não informada.'}</Text>

                    {dados.item.status === 'CONCLUIDO' && (
                        <Text style={layout.discreto}>Valor cobrado: não informado.</Text>
                    )}

                    <Text style={layout.discreto}>Código: {id}</Text>

                    <AcoesAgendamento
                        item={dados.item}
                        prestador={prestador}
                        avaliado={Boolean(dados.avaliacao)}
                        atualizar={consulta.recarregar}
                    />
                </>
            )}
        </Tela>
    );
}
