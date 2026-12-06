import { expect, test } from '@jest/globals';
import { router, useLocalSearchParams } from 'expo-router';
import { fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Pressable, Text, View } from 'react-native';

import ClienteLayout from '../src/app/cliente/_layout';
import PrestadorLayout from '../src/app/prestador/_layout';

function Destino() {
    const { id } = useLocalSearchParams<{ id?: string }>();

    return <Text>Destino {id ?? 'sem ID'}</Text>;
}

function criarInicio(area: string, destinos: string[]) {
    return function Inicio() {
        return (
            <View>
                {destinos.map((destino) => (
                    <Pressable
                        key={destino}
                        accessibilityRole="button"
                        accessibilityLabel={`Abrir ${destino}`}
                        onPress={() =>
                            router.push({ pathname: `/${area}/${destino}`, params: { id: 'registro-123' } })
                        }
                    >
                        <Text>Abrir {destino}</Text>
                    </Pressable>
                ))}
            </View>
        );
    };
}

test('cliente abre oficina, agendamento, avaliação e notificações sem retornar ao início', async () => {
    const destinos = ['prestador', 'agendar', 'agendamento', 'avaliar', 'notificacoes'];

    const Inicio = criarInicio('cliente', destinos);

    await renderRouter(
        {
            'cliente/_layout': ClienteLayout,
            'cliente/index': Inicio,
            ...Object.fromEntries(
                ['buscar', 'agendamentos', 'veiculos', 'perfil', 'assistente', ...destinos, 'chat'].map((nome) => [
                    `cliente/${nome}`,
                    Destino,
                ]),
            ),
        },
        { initialUrl: '/cliente' },
    );

    for (const destino of destinos) {
        await fireEvent.press(screen.getByRole('button', { name: `Abrir ${destino}` }));

        expect(screen).toHavePathname(`/cliente/${destino}`);
        expect(screen.getByText('Destino registro-123')).toBeTruthy();

        await testRouter.back('/cliente');
    }
});

test('prestador abre detalhes, histórico e avaliações e consegue voltar', async () => {
    const destinos = ['solicitacao', 'historico', 'avaliacoes', 'perfil-profissional', 'notificacoes'];

    const Inicio = criarInicio('prestador', destinos);

    await renderRouter(
        {
            'prestador/_layout': PrestadorLayout,
            'prestador/index': Inicio,
            ...Object.fromEntries(
                ['solicitacoes', 'agenda', 'perfil', ...destinos, 'chat'].map((nome) => [
                    `prestador/${nome}`,
                    Destino,
                ]),
            ),
        },
        { initialUrl: '/prestador' },
    );

    for (const destino of destinos) {
        await fireEvent.press(screen.getByRole('button', { name: `Abrir ${destino}` }));

        expect(screen).toHavePathname(`/prestador/${destino}`);
        expect(screen.getByText('Destino registro-123')).toBeTruthy();

        await testRouter.back('/prestador');
    }
});
