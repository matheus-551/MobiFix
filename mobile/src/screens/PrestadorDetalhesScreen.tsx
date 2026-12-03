import { router } from 'expo-router';
import { Text } from 'react-native';

import Tela from '../components/Tela';
import Botao from '../components/Botao';
import EstadoConsulta from '../components/EstadoConsulta';
import ListaAvaliacoes from '../components/ListaAvaliacoes';
import { AvatarPrestador } from '../components/FotoPerfil';
import { useConsulta } from '../hooks/useConsulta';
import { consultarPrestador } from '../services/prestadorService';
import { layout } from '../theme/layout';

export default function PrestadorDetalhesScreen({ id }: { id: string }) {
    const consulta = useConsulta(() => consultarPrestador(id), `prestador:${id}`, Boolean(id));

    return (
        <Tela edges={[]}>
            <Botao
                titulo="Voltar à busca"
                variante="contorno"
                icone="arrow-back"
                onPress={() => router.back()}
            />

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {consulta.dados && (
                <>
                    <AvatarPrestador id={id} nome={consulta.dados.nome} />

                    <Text style={layout.titulo}>{consulta.dados.nome}</Text>

                    <Text style={layout.texto}>
                        {consulta.dados.cidade} / {consulta.dados.uf}
                    </Text>

                    <Text style={layout.texto}>{consulta.dados.descricao || 'Descrição não informada.'}</Text>

                    <Text style={layout.subtitulo}>Veículos atendidos</Text>

                    <Text style={layout.texto}>
                        {consulta.dados.tiposVeiculo.map((item) => item.nome).join(' · ')}
                    </Text>

                    <Text style={layout.subtitulo}>Serviços</Text>

                    <Text style={layout.texto}>
                        {consulta.dados.especialidades.map((item) => item.nome).join(' · ')}
                    </Text>

                    <Botao
                        titulo="Solicitar agendamento"
                        icone="calendar-outline"
                        onPress={() => router.push({ pathname: '/cliente/agendar', params: { id } })}
                    />

                    <ListaAvaliacoes prestadorId={id} />
                </>
            )}
        </Tela>
    );
}
