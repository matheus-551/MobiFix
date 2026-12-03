import { useState } from 'react';
import { Text, View } from 'react-native';

import { useConsulta } from '../hooks/useConsulta';
import {
    avaliacoesPrestador,
    resumoPrestador,
    avaliacoesRecebidas,
    meuResumo,
} from '../services/avaliacaoService';
import { dataBr } from '../utils/datas';
import { layout } from '../theme/layout';
import EstadoConsulta from './EstadoConsulta';
import Botao from './Botao';
import Card from './Card';

export default function ListaAvaliacoes({ prestadorId }: { prestadorId?: string }) {
    const [pagina, setPagina] = useState(0);

    const consulta = useConsulta(
        async () => {
            const [avaliacoes, resumo] = await Promise.all([
                prestadorId ? avaliacoesPrestador(prestadorId, pagina) : avaliacoesRecebidas(pagina),
                prestadorId ? resumoPrestador(prestadorId) : meuResumo(),
            ]);

            return { avaliacoes, resumo };
        },
        `avaliacoes:${prestadorId ?? 'me'}:${pagina}`,
    );

    return (
        <View>
            <Text style={layout.subtitulo}>Avaliações</Text>

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {consulta.dados && (
                <>
                    <Text style={layout.texto}>
                        {consulta.dados.resumo.mediaGeral == null
                            ? 'Sem avaliações'
                            : `${consulta.dados.resumo.mediaGeral.toFixed(1)} / 5`}{' '}
                        · {consulta.dados.resumo.quantidade} avaliação(ões)
                    </Text>

                    {[5, 4, 3, 2, 1].map((nota) => (
                        <Text key={nota} style={layout.discreto}>
                            {nota} estrela(s): {consulta.dados!.resumo.distribuicao[String(nota)] ?? 0}
                        </Text>
                    ))}

                    {consulta.dados.resumo.servicos.map((item) => (
                        <Text key={item.especialidadeId} style={layout.texto}>
                            {item.nome}: {item.media.toFixed(1)} / 5 · {item.quantidade} avaliação(ões)
                        </Text>
                    ))}

                    <View style={layout.lista}>
                        {consulta.dados.avaliacoes.content.map((item) => (
                            <Card key={item.id}>
                                <Text style={layout.texto}>Nota geral: {item.notaGeral} / 5</Text>

                                <Text style={layout.discreto}>
                                    Atendimento em {dataBr(item.dataAtendimento)}
                                </Text>

                                {item.servicos.map((servico) => (
                                    <Text key={servico.especialidadeId} style={layout.texto}>
                                        {servico.nome}: {servico.nota} / 5
                                    </Text>
                                ))}

                                {item.comentario && <Text style={layout.texto}>{item.comentario}</Text>}
                            </Card>
                        ))}
                    </View>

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
                            desabilitado={(pagina + 1) * 20 >= consulta.dados.avaliacoes.totalElements}
                            onPress={() => setPagina((valor) => valor + 1)}
                        />
                    </View>
                </>
            )}
        </View>
    );
}
