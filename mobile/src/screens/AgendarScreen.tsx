import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import Tela from '../components/Tela';
import Campo from '../components/Campo';
import Card from '../components/Card';
import Botao from '../components/Botao';
import EstadoConsulta from '../components/EstadoConsulta';
import SelecaoCatalogo from '../components/SelecaoCatalogo';
import SelecionarHorario from '../components/SelecionarHorario';
import { useConsulta } from '../hooks/useConsulta';
import { consultarPrestador } from '../services/prestadorService';
import { meusVeiculos } from '../services/veiculoService';
import { criarAgendamento } from '../services/agendamentoService';
import { mensagemErro } from '../services/authService';
import { hoje, dataBr } from '../utils/datas';
import { layout } from '../theme/layout';

export default function AgendarScreen({ id }: { id: string }) {
    const consulta = useConsulta(
        async () => {
            const [prestador, veiculos] = await Promise.all([consultarPrestador(id), meusVeiculos()]);

            return { prestador, veiculos };
        },
        `novo:${id}`,
        Boolean(id),
    );

    const [veiculoId, setVeiculoId] = useState('');

    const [servicos, setServicos] = useState<number[]>([]);

    const [descricao, setDescricao] = useState('');

    const [data, setData] = useState(hoje());

    const [horario, setHorario] = useState('');

    const [horarioTexto, setHorarioTexto] = useState('');

    const [etapa, setEtapa] = useState(1);

    const [erro, setErro] = useState('');

    const [ocupado, setOcupado] = useState(false);

    const compativeis =
        consulta.dados?.veiculos.filter((item) =>
            consulta.dados!.prestador.tiposVeiculo.some((tipo) => tipo.id === item.tipoVeiculoId),
        ) ?? [];

    async function enviar() {
        if (ocupado) return;

        if (servicos.length > 20) {
            setErro('Selecione no máximo 20 serviços por agendamento.');

            return;
        }

        if (!compativeis.some((item) => item.id === veiculoId) || !servicos.length || !horario) {
            setErro('Selecione veículo, serviços e horário.');

            return;
        }

        setOcupado(true);
        setErro('');

        try {
            const criado = await criarAgendamento({
                veiculoId,
                horarioId: horario,
                especialidadeIds: servicos,
                descricaoProblema: descricao.trim(),
            });

            router.replace({
                pathname: '/cliente/agendamento',
                params: { id: criado.id, enviado: '1' },
            });
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>Novo agendamento</Text>

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {consulta.dados && (
                <>
                    <Text style={layout.subtitulo}>{consulta.dados.prestador.nome}</Text>

                    <Text style={layout.discreto}>Etapa {etapa} de 3</Text>

                    {etapa === 1 && (
                        <>
                            <Text style={layout.subtitulo}>Seu veículo</Text>

                            {compativeis.map((item) => (
                                <Botao
                                    key={item.id}
                                    tipoVeiculo={
                                        consulta.dados!.prestador.tiposVeiculo.find(
                                            (tipo) => tipo.id === item.tipoVeiculoId,
                                        )?.nome
                                    }
                                    titulo={`${item.marca} ${item.modelo} · ${item.placa ?? item.ano}${veiculoId === item.id ? ' ✓' : ''}`}
                                    variante={veiculoId === item.id ? 'primario' : 'contorno'}
                                    onPress={() => setVeiculoId(item.id)}
                                />
                            ))}

                            {!compativeis.length && (
                                <>
                                    <Text style={layout.texto}>
                                        Cadastre um veículo de um tipo atendido pela oficina para continuar.
                                    </Text>

                                    <Botao
                                        titulo="Meus veículos"
                                        onPress={() => router.push('/cliente/veiculos')}
                                    />
                                </>
                            )}

                            <SelecaoCatalogo
                                titulo="Serviços desejados (selecione um ou mais)"
                                textoSelecionadoBranco
                                itens={consulta.dados.prestador.especialidades}
                                valores={servicos}
                                alterar={setServicos}
                            />

                            <Campo
                                placeholder="Descrição do problema (opcional)"
                                value={descricao}
                                onChangeText={setDescricao}
                                multiline
                                maxLength={2000}
                            />

                            <Botao
                                titulo="Escolher horário"
                                desabilitado={!veiculoId || !servicos.length}
                                onPress={() => setEtapa(2)}
                            />
                        </>
                    )}

                    {etapa === 2 && (
                        <>
                            <SelecionarHorario
                                prestadorId={id}
                                data={data}
                                alterarData={setData}
                                selecionado={horario}
                                selecionar={setHorario}
                                informarHora={setHorarioTexto}
                            />

                            <Botao
                                titulo="Revisar solicitação"
                                desabilitado={!horario}
                                onPress={() => setEtapa(3)}
                            />
                        </>
                    )}

                    {etapa === 3 && (
                        <Card>
                            <Text style={layout.subtitulo}>Confira sua solicitação</Text>

                            <Text style={layout.texto}>
                                {compativeis.find((item) => item.id === veiculoId)?.modelo} · {dataBr(data)}{' '}
                                às {horarioTexto}
                            </Text>

                            <Text style={layout.texto}>
                                {consulta.dados.prestador.especialidades
                                    .filter((item) => servicos.includes(item.id))
                                    .map((item) => item.nome)
                                    .join(' · ')}
                            </Text>

                            <Text style={layout.texto}>{descricao || 'Sem descrição do problema.'}</Text>

                            <Text style={layout.discreto}>
                                O horário fica pendente até a confirmação do prestador. Confira os detalhes
                                após enviar.
                            </Text>

                            <Botao
                                titulo="Enviar solicitação"
                                icone="send-outline"
                                carregando={ocupado}
                                onPress={() => void enviar()}
                            />
                        </Card>
                    )}

                    {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

                    <View style={layout.acoes}>
                        {etapa > 1 && (
                            <Botao
                                compacto
                                expandir
                                titulo="Etapa anterior"
                                variante="contorno"
                                desabilitado={ocupado}
                                onPress={() => setEtapa((valor) => valor - 1)}
                            />
                        )}

                        <Botao
                            compacto
                            expandir
                            titulo="Cancelar"
                            variante="perigo"
                            desabilitado={ocupado}
                            onPress={() => router.back()}
                        />
                    </View>
                </>
            )}
        </Tela>
    );
}
