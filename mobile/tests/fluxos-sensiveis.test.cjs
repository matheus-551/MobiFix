const { test } = require('node:test');

const assert = require('node:assert/strict');

const { carregar } = require('./loader.cjs');

test('encerramento por credencial inválida não desconecta outra conta', async () => {
    let saidas = 0;

    const { encerrarSessao } = carregar('src/services/sessionService.ts', {
        '../config/firebase': { auth: { currentUser: { uid: 'conta-A' } } },
        'firebase/auth': {
            signOut: async () => {
                saidas++;
            },
        },
    });

    await encerrarSessao('conta-B');
    assert.equal(saidas, 0);
    await encerrarSessao('conta-A');
    assert.equal(saidas, 1);
});

test('verificação numérica envia código como texto e não envia links do Firebase', async () => {
    const chamadas = [];

    const { confirmarCodigo, reenviarVerificacao } = carregar('src/services/authService.ts', {
        '../config/firebase': { auth: { currentUser: { uid: 'A' } } },
        'firebase/auth': {},
        './api': {
            api: async (url, options) => {
                chamadas.push([url, options]);

                return {};
            },
        },
    });

    await confirmarCodigo('012345');
    await reenviarVerificacao();
    assert.equal(chamadas[0][0], '/autenticacao/email/confirmar');
    assert.deepEqual(JSON.parse(JSON.stringify(chamadas[0][1])), {
        method: 'POST',
        body: { codigo: '012345' },
    });
    assert.equal(chamadas[1][0], '/autenticacao/email/codigo');
});

test('agendamento envia vários serviços e descrição; ações usam PATCH sem preço inventado', async () => {
    const chamadas = [];

    const service = carregar('src/services/agendamentoService.ts', {
        './api': {
            api: async (url, options) => {
                chamadas.push([url, options]);

                return {};
            },
        },
    });

    const body = {
        veiculoId: 'veiculo',
        horarioId: 'horario',
        especialidadeIds: [2, 7],
        descricaoProblema: 'Ruído ao frear',
    };

    await service.criarAgendamento(body);
    await service.alterarAgendamento('agendamento', 'concluir');
    await service.remarcarAgendamento('agendamento', 'outro-horario');
    assert.deepEqual(chamadas[0][1].body, body);
    assert.equal(chamadas[1][0], '/agendamentos/agendamento/concluir');
    assert.equal(chamadas[1][1].method, 'PATCH');
    assert.equal(chamadas[1][1].body, undefined);
    assert.equal(chamadas[2][1].body.horarioId, 'outro-horario');
});

test('criar e editar horário afetam somente o recurso selecionado', async () => {
    const chamadas = [];

    const service = carregar('src/services/agendaService.ts', {
        './api': {
            api: async (url, options) => {
                chamadas.push([url, options]);

                return {};
            },
        },
    });

    await service.criarHorario({
        data: '2026-12-20',
        horaInicio: '18:00:00',
        capacidadeTotal: 3,
    });
    await service.editarHorario('horario-A', {
        capacidadeTotal: 0,
        bloqueado: true,
    });
    assert.equal(chamadas.length, 2);
    assert.equal(chamadas[0][1].method, 'POST');
    assert.equal(chamadas[1][0], '/prestadores/me/horarios/horario-A');
    assert.equal(chamadas[1][1].method, 'PUT');
    assert.equal(chamadas[1][1].body.capacidadeTotal, 0);
});

test('recuperação usa o e-mail estilizado da API sem exigir sessão', async () => {
    const { recuperarSenha } = carregar('src/services/authService.ts', {
        '../config/firebase': { auth: { currentUser: null } },
        'firebase/auth': {},
        './api': {
            api: async (caminho, opcoes) => {
                assert.equal(caminho, '/autenticacao/senha/recuperar');
                assert.equal(opcoes.publica, true);
                assert.equal(opcoes.method, 'POST');
                assert.equal(opcoes.body.email, 'conta@example.com');
            },
        },
    });

    await recuperarSenha(' Conta@Example.com ');
});
