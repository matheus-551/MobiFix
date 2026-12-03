import { useState } from 'react';
import { router } from 'expo-router';
import { Text } from 'react-native';

import Tela from '../components/Tela';
import Campo from '../components/Campo';
import Botao from '../components/Botao';
import NotaInput from '../components/NotaInput';
import EstadoConsulta from '../components/EstadoConsulta';
import ModalFormulario from '../components/ModalFormulario';
import { useConsulta } from '../hooks/useConsulta';
import { consultarAgendamento } from '../services/agendamentoService';
import { minhaAvaliacao, salvarAvaliacao, excluirAvaliacao } from '../services/avaliacaoService';
import { buscarCatalogos } from '../services/catalogoService';
import { mensagemErro } from '../services/authService';
import { layout } from '../theme/layout';
import type { AgendamentoApi, AvaliacaoApi, ItemCatalogo } from '../services/contratos';

function Formulario({
    item,
    avaliacao,
    servicos,
}: {
    item: AgendamentoApi;
    avaliacao: AvaliacaoApi | null;
    servicos: ItemCatalogo[];
}) {
    const [nota, setNota] = useState(avaliacao?.notaGeral ?? 0);

    const [notas, setNotas] = useState<Record<number, number>>(
        Object.fromEntries(avaliacao?.servicos.map((item) => [item.especialidadeId, item.nota]) ?? []),
    );

    const [comentario, setComentario] = useState(avaliacao?.comentario ?? '');

    const [excluir, setExcluir] = useState(false);

    const [ocupado, setOcupado] = useState(false);

    const [erro, setErro] = useState('');

    async function salvar(remover = false) {
        if (!remover && (!nota || servicos.some((item) => !notas[item.id]))) {
            setErro('Informe uma nota geral e uma nota para cada serviço realizado.');

            return;
        }

        setOcupado(true);
        setErro('');

        try {
            if (remover && avaliacao) await excluirAvaliacao(avaliacao.id);
            else
                await salvarAvaliacao(
                    {
                        agendamentoId: item.id,
                        notaGeral: nota,
                        comentario: comentario.trim(),
                        servicos: servicos.map((item) => ({
                            especialidadeId: item.id,
                            nota: notas[item.id],
                        })),
                    },
                    avaliacao?.id,
                );
            router.back();
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <>
            <Text style={layout.discreto}>
                Avalie apenas os serviços realizados. Seu nome não é exibido publicamente. Não inclua dados
                pessoais no comentário.
            </Text>

            <NotaInput titulo="Nota geral" nota={nota} alterar={setNota} />

            {servicos.map((item) => (
                <NotaInput
                    key={item.id}
                    titulo={item.nome}
                    nota={notas[item.id] ?? 0}
                    alterar={(valor) => setNotas((atual) => ({ ...atual, [item.id]: valor }))}
                />
            ))}

            <Campo
                placeholder="Comentário (opcional, até 1.000 caracteres)"
                value={comentario}
                onChangeText={setComentario}
                multiline
                maxLength={1000}
            />

            {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

            <Botao
                titulo="Salvar avaliação"
                icone="star-outline"
                carregando={ocupado}
                onPress={() => void salvar()}
            />

            {avaliacao && (
                <Botao
                    titulo="Excluir avaliação"
                    variante="perigo"
                    icone="trash-outline"
                    desabilitado={ocupado}
                    onPress={() => setExcluir(true)}
                />
            )}

            <ModalFormulario
                titulo="Excluir avaliação"
                aberto={excluir}
                fechar={() => setExcluir(false)}
                ocupado={ocupado}
            >
                <Text style={layout.texto}>Deseja excluir esta avaliação?</Text>

                {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

                <Botao
                    titulo="Excluir"
                    variante="perigo"
                    carregando={ocupado}
                    onPress={() => void salvar(true)}
                />
            </ModalFormulario>
        </>
    );
}

export default function AvaliarScreen({ id }: { id: string }) {
    const consulta = useConsulta(
        async () => {
            const [item, avaliacao, catalogos] = await Promise.all([
                consultarAgendamento(id),
                minhaAvaliacao(id),
                buscarCatalogos(),
            ]);

            return { item, avaliacao, catalogos };
        },
        `avaliar:${id}`,
        Boolean(id),
    );

    const dados = consulta.dados;

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>{dados?.avaliacao ? 'Editar avaliação' : 'Avaliar prestador'}</Text>

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {dados &&
                (dados.item.status !== 'CONCLUIDO' ? (
                    <Text style={layout.texto}>
                        O atendimento precisa estar concluído para receber uma avaliação.
                    </Text>
                ) : (
                    <Formulario
                        key={dados.avaliacao?.id ?? id}
                        item={dados.item}
                        avaliacao={dados.avaliacao}
                        servicos={(dados.item.especialidadeIds?.length
                            ? dados.item.especialidadeIds
                            : [dados.item.especialidadeId]
                        ).map(
                            (idServico) =>
                                dados.catalogos.especialidades.find((item) => item.id === idServico) ?? {
                                    id: idServico,
                                    nome: 'Serviço',
                                },
                        )}
                    />
                ))}
        </Tela>
    );
}
