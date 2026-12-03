import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import BotaoSair from '../src/components/BotaoSair';
import AgendaScreen from '../src/screens/AgendaScreen';
import { sair } from '../src/services/authService';

jest.mock('../src/services/authService', () => ({
    sair: jest.fn(async () => {}),
    mensagemErro: () => 'Falha na operação.',
}));

jest.mock('../src/config/firebase', () => ({ auth: { currentUser: null } }));

jest.mock('../src/hooks/useConsulta', () => {
    const { hoje } = jest.requireActual<typeof import('../src/utils/datas')>('../src/utils/datas');

    return {
        useConsulta: () => ({
            dados: {
                horarios: [
                    {
                        id: 'horario-1',
                        data: hoje(),
                        horaInicio: '23:59:00',
                        capacidadeTotal: 3,
                        bloqueado: false,
                    },
                ],
                reservas: new Map(),
            },
            carregando: false,
            erro: null,
            recarregar: jest.fn(),
        }),
    };
});

const metrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

beforeEach(() => {
    jest.clearAllMocks();
});

test('sair só encerra a sessão depois da confirmação; permanecer cancela a saída', async () => {
    await render(
        <SafeAreaProvider initialMetrics={metrics}>
            <BotaoSair titulo="Sair" />
        </SafeAreaProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Sair' }));

    expect(sair).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Permanecer' }));

    expect(sair).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Sair' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sair da conta' }));

    expect(sair).toHaveBeenCalledTimes(1);
});

test('agenda só mostra ações em grupo depois de gerenciar e selecionar um horário', async () => {
    await render(
        <SafeAreaProvider initialMetrics={metrics}>
            <AgendaScreen />
        </SafeAreaProvider>,
    );

    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bloquear novas solicitações' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Gerenciar horários' }));

    expect(screen.queryByRole('button', { name: 'Ações dos selecionados' })).toBeNull();

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Selecionar horário 23:59' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ações dos selecionados' }));

    expect(screen.getByRole('button', { name: 'Bloquear novas solicitações' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Bloquear novas solicitações' }));

    expect(screen.getByRole('button', { name: 'Confirmar alteração' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Encerrar seleção' }));

    expect(screen.queryByRole('checkbox')).toBeNull();
});
