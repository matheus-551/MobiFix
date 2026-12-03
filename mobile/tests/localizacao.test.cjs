const { test } = require('node:test');

const assert = require('node:assert/strict');

const { carregar } = require('./loader.cjs');

test('converte cidade e estado brasileiros sem inventar região para endereços incompletos', () => {
    const { cidadeUf } = carregar('src/utils/localizacao.ts');

    assert.equal(cidadeUf({ city: 'Recife', region: 'Pernambuco', isoCountryCode: 'BR' }).uf, 'PE');
    assert.equal(cidadeUf({ city: 'São Paulo', region: 'São Paulo' }).uf, 'SP');
    assert.equal(cidadeUf({ subregion: 'Olinda', region: 'pe' }).cidade, 'Olinda');
    assert.equal(cidadeUf({ city: 'Recife' }), null);
    assert.equal(cidadeUf({ city: 'Miami', region: 'FL', isoCountryCode: 'US' }), null);
});

test('permissão negada não tenta acessar posição nem geocodificar', async () => {
    const { localizarCidade } = carregar('src/services/localizacaoService.ts', {
        'react-native': { Platform: { OS: 'ios' } },
        'expo-location': {
            requestForegroundPermissionsAsync: async () => ({ status: 'denied' }),
            getCurrentPositionAsync: () => assert.fail('não pode obter coordenadas sem permissão'),
            reverseGeocodeAsync: () => assert.fail('não pode consultar endereço sem permissão'),
        },
    });

    await assert.rejects(localizarCidade(), (erro) => erro.message.includes('Permissão'));
});

test('localização autorizada produz os filtros reais de cidade e UF', async () => {
    const { localizarCidade } = carregar('src/services/localizacaoService.ts', {
        'react-native': { Platform: { OS: 'android' } },
        'expo-location': {
            Accuracy: { Balanced: 3 },
            requestForegroundPermissionsAsync: async () => ({ status: 'granted' }),
            hasServicesEnabledAsync: async () => true,
            getCurrentPositionAsync: async () => ({ coords: { latitude: -8.05, longitude: -34.9 } }),
            reverseGeocodeAsync: async () => [{ city: 'Recife', region: 'Pernambuco', isoCountryCode: 'BR' }],
        },
    });

    const local = await localizarCidade();

    const { buscarPrestadores } = carregar('src/services/prestadorService.ts', {
        './api': {
            api: async (url, options) => {
                assert.ok(url.includes('cidade=Recife'));
                assert.ok(url.includes('uf=PE'));
                assert.ok(url.includes('tipoVeiculoId=2'));
                assert.equal(options.publica, true);

                return { content: [], totalPages: 0 };
            },
        },
    });

    await buscarPrestadores({ page: 0, ...local, tipoVeiculoId: 2 });
});
