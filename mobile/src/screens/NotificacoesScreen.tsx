import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import Botao from '../components/Botao';
import Card from '../components/Card';
import EstadoConsulta from '../components/EstadoConsulta';
import Tela from '../components/Tela';
import { useAuth } from '../context/AuthContext';
import { usePush } from '../context/PushContext';
import { useConsulta } from '../hooks/useConsulta';
import { mensagemErro } from '../services/authService';
import {
    minhasNotificacoes,
    marcarNotificacaoLida,
    type NotificacaoApi,
} from '../services/notificacaoService';
import { colors } from '../theme/colors';
import { layout } from '../theme/layout';
import { destinoNotificacao } from '../utils/destinoNotificacao';

export default function NotificacoesScreen() {
    const { usuario, sessao } = useAuth();

    const push = usePush();

    const [pagina, setPagina] = useState(0);

    const [ocupado, setOcupado] = useState<string | null>(null);

    const [erro, setErro] = useState('');

    const consulta = useConsulta(() => minhasNotificacoes(pagina), `notificacoes:${pagina}:${push.versao}`);

    async function abrir(item: NotificacaoApi, navegar: boolean) {
        if (ocupado || !usuario || sessao?.estado !== 'pronta') return;

        setOcupado(item.id);
        setErro('');

        try {
            const destino = destinoNotificacao(item, sessao.perfil);

            await marcarNotificacaoLida(item.id, usuario.uid);
            consulta.recarregar();

            if (navegar && destino) router.push(destino);
        } catch (falha) {
            setErro(mensagemErro(falha));
        } finally {
            setOcupado(null);
        }
    }

    return (
        <Tela edges={[]}>
            <Card>
                <Text style={layout.subtitulo}>Notificações no aparelho</Text>
                <Text style={layout.discreto}>{push.situacao}</Text>
                <Botao
                    titulo="Ativar ou atualizar push"
                    icone="notifications-outline"
                    variante="contorno"
                    carregando={push.ocupado}
                    onPress={() => void push.ativar()}
                />
            </Card>
            <Text style={layout.subtitulo}>
                Histórico {consulta.dados ? `· ${consulta.dados.naoLidas} não lida(s)` : ''}
            </Text>
            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />
            {erro !== '' && (
                <Text accessibilityRole="alert" style={layout.erro}>
                    {erro}
                </Text>
            )}
            {consulta.dados && !consulta.dados.content.length && (
                <Text style={layout.discreto}>Você ainda não recebeu notificações.</Text>
            )}
            <View style={layout.lista}>
                {consulta.dados?.content.map((item) => (
                    <Card key={item.id} destaque={!item.lidaEm}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Ionicons
                                name={item.lidaEm ? 'mail-open-outline' : 'mail-unread-outline'}
                                size={21}
                                color={colors.muted}
                            />
                            <Text style={[layout.subtitulo, { flex: 1 }]}>{item.titulo}</Text>
                        </View>
                        <Text style={layout.texto}>{item.mensagem}</Text>
                        <Text style={layout.discreto}>
                            {new Date(item.criadaEm).toLocaleString('pt-BR')} ·{' '}
                            {item.lidaEm ? 'Lida' : 'Não lida'}
                        </Text>
                        <View style={layout.acoes}>
                            <Botao
                                titulo="Abrir"
                                compacto
                                icone="open-outline"
                                variante="contorno"
                                carregando={ocupado === item.id}
                                desabilitado={ocupado !== null}
                                onPress={() => void abrir(item, true)}
                            />
                            {!item.lidaEm && (
                                <Botao
                                    titulo="Marcar como lida"
                                    compacto
                                    variante="texto"
                                    desabilitado={ocupado !== null}
                                    onPress={() => void abrir(item, false)}
                                />
                            )}
                        </View>
                    </Card>
                ))}
            </View>
            {consulta.dados && (
                <View style={layout.acoes}>
                    <Botao
                        titulo="Anterior"
                        compacto
                        variante="contorno"
                        desabilitado={pagina === 0 || ocupado !== null}
                        onPress={() => setPagina((valor) => valor - 1)}
                    />
                    <Botao
                        titulo="Próxima"
                        compacto
                        variante="contorno"
                        desabilitado={pagina + 1 >= consulta.dados.totalPages || ocupado !== null}
                        onPress={() => setPagina((valor) => valor + 1)}
                    />
                </View>
            )}
        </Tela>
    );
}
