import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../context/AuthContext';
import EstadoConsulta from '../components/EstadoConsulta';
import Tela from '../components/Tela';
import Botao from '../components/Botao';
import { sair } from '../services/authService';

function Navegacao() {
  const { carregando, usuario, verificado, sessao, erro, recarregar } =
    useAuth();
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
        <Botao
          titulo="Sair"
          variante="contorno"
          onPress={() => {
            void sair();
          }}
        />
      </Tela>
    );
  if (usuario && sessao?.estado === 'inativa')
    return (
      <Tela>
        <EstadoConsulta vazio="Sua conta está desativada." />
        <Botao
          titulo="Sair"
          onPress={() => {
            void sair();
          }}
        />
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
      <Stack.Protected
        guard={!!usuario && verificado && sessao?.estado === 'cadastro'}
      >
        <Stack.Screen name="concluir-cadastro" />
      </Stack.Protected>
      <Stack.Protected
        guard={
          pronta &&
          sessao?.estado === 'pronta' &&
          sessao.perfil.papel === 'CLIENTE'
        }
      >
        <Stack.Screen name="cliente" />
      </Stack.Protected>
      <Stack.Protected
        guard={
          pronta &&
          sessao?.estado === 'pronta' &&
          sessao.perfil.papel === 'PRESTADOR'
        }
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
        <StatusBar style="dark" />
        <Navegacao />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
