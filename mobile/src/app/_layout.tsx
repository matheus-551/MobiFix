import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '../context/AuthContext';
import { PushProvider } from '../context/PushContext';
import EstadoConsulta from '../components/EstadoConsulta';
import Tela from '../components/Tela';
import BotaoSair from '../components/BotaoSair';

function Navegacao() {
    const { carregando, usuario, verificado, sessao, erro, recarregar } = useAuth();

    if (carregando)
        return (
            <Tela centralizar>
                <EstadoConsulta carregando />
            </Tela>
        );

    if (usuario && erro)
        return (
            <Tela>
                <EstadoConsulta
                    erro={erro}
                    tentar={() => {
                        void recarregar();
                    }}
                />

                <BotaoSair titulo="Sair" />
            </Tela>
        );

    if (usuario && sessao?.estado === 'inativa')
        return (
            <Tela>
                <EstadoConsulta vazio="Sua conta está desativada." />

                <BotaoSair titulo="Sair" />
            </Tela>
        );

    const pronta = !!usuario && verificado && sessao?.estado === 'pronta';

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />

            <Stack.Screen name="termos" />

            <Stack.Screen name="privacidade" />

            <Stack.Protected guard={!usuario}>
                <Stack.Screen name="login" />

                <Stack.Screen name="cadastro" />

                <Stack.Screen name="recuperar-senha" />
            </Stack.Protected>

            <Stack.Protected guard={!!usuario && !verificado}>
                <Stack.Screen name="verificar-email" />
            </Stack.Protected>

            <Stack.Protected guard={!!usuario && verificado && sessao?.estado === 'cadastro'}>
                <Stack.Screen name="concluir-cadastro" />
            </Stack.Protected>

            <Stack.Protected
                guard={pronta && sessao?.estado === 'pronta' && sessao.perfil.papel === 'CLIENTE'}
            >
                <Stack.Screen name="cliente" />
            </Stack.Protected>

            <Stack.Protected
                guard={pronta && sessao?.estado === 'pronta' && sessao.perfil.papel === 'PRESTADOR'}
            >
                <Stack.Screen name="prestador" />
            </Stack.Protected>
        </Stack>
    );
}

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <AuthProvider>
                <PushProvider>
                    <StatusBar style="dark" />
                    <Navegacao />
                </PushProvider>
            </AuthProvider>
        </SafeAreaProvider>
    );
}
