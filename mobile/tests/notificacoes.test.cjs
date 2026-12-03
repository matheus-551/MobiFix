const { test } = require('node:test');

const assert = require('node:assert/strict');

const { carregar } = require('./loader.cjs');

test('abre somente o destino fixo da conta destinatária e rejeita payload inválido', () => {
    const { destinoNotificacao, identificarPush } = carregar('src/utils/destinoNotificacao.ts');

    const perfil = { id: '11111111-1111-4111-8111-111111111111', papel: 'PRESTADOR' };

    const item = {
        usuarioId: perfil.id,
        destinatario: 'PRESTADOR',
        tipo: 'AVALIACAO_RECEBIDA',
        referenciaId: 'avaliacao',
    };

    assert.equal(destinoNotificacao(item, perfil).pathname, '/prestador/avaliacoes');

    assert.equal(destinoNotificacao({ ...item, usuarioId: 'outra-conta' }, perfil), null);

    assert.equal(destinoNotificacao({ ...item, destinatario: 'CLIENTE' }, perfil), null);

    assert.equal(identificarPush({ notificacaoId: 'https://site.test', usuarioId: perfil.id }), null);

    assert.equal(identificarPush(null), null);

    const dados = identificarPush({
        notificacaoId: perfil.id,
        usuarioId: perfil.id,
        url: 'https://site.test',
    });

    assert.equal(dados.notificacaoId, perfil.id);

    assert.equal(dados.url, undefined);
});

test('logout desvincula uma vez mesmo com encerramentos simultâneos', async () => {
    const { antesDeSair, prepararSaida } = carregar('src/services/encerramentoSessao.ts');

    let chamadas = 0;

    const remover = antesDeSair(async () => {
        chamadas++;
    });

    await Promise.all([prepararSaida(), prepararSaida()]);

    assert.equal(chamadas, 1);

    remover();

    await prepararSaida();

    assert.equal(chamadas, 1);
});

test('troca de conta durante obtenção do token impede registrar o aparelho antigo', async () => {
    const storage = new Map();

    const auth = { currentUser: { uid: 'conta-antiga' } };

    let entregarToken;

    const token = new Promise((resolve) => {
        entregarToken = resolve;
    });

    let iniciouToken;

    const iniciado = new Promise((resolve) => {
        iniciouToken = resolve;
    });

    const { ativarPush, desativarPush } = carregar(
        'src/services/pushService.ts',
        {
            '@react-native-async-storage/async-storage': {
                __esModule: true,
                default: {
                    getItem: async (chave) => storage.get(chave) ?? null,
                    setItem: async (chave, valor) => storage.set(chave, valor),
                    removeItem: async (chave) => storage.delete(chave),
                },
            },
            'expo-constants': {
                __esModule: true,
                default: { executionEnvironment: 'standalone' },
                ExecutionEnvironment: { StoreClient: 'storeClient' },
            },
            'expo-crypto': {},
            'react-native': { Platform: { OS: 'android' } },
            '../config/firebase': { auth },
            './api': {
                api: () => assert.fail('não deve vincular a conta anterior'),
                enderecoApi: (caminho) => caminho,
            },
            'expo-notifications': {
                AndroidImportance: { DEFAULT: 3 },
                setNotificationChannelAsync: async () => undefined,
                getPermissionsAsync: async () => ({ granted: true }),
                getExpoPushTokenAsync: () => {
                    iniciouToken();

                    return token;
                },
            },
        },
        {
            process: {
                env: { EXPO_PUBLIC_PUSH_ENABLED: 'true', EXPO_PUBLIC_EAS_PROJECT_ID: 'projeto-teste' },
            },
        },
    );

    const registro = ativarPush(auth.currentUser, false);

    await iniciado;
    await desativarPush();
    auth.currentUser = { uid: 'conta-nova' };
    entregarToken({ data: 'ExpoPushToken[tokenanterior123]' });

    assert.match(await registro, /Entre novamente/);
});
