const { test } = require('node:test');

const assert = require('node:assert/strict');

const { carregar } = require('./loader.cjs');

test('sessão expira em cinco horas do login, independentemente da renovação do token', async () => {
    const { sessaoExpirada, vencimentoSessao, SESSION_MS } = carregar('src/utils/sessionPolicy.ts');

    const authTime = new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString();

    assert.equal(SESSION_MS, 5 * 60 * 60 * 1000);
    assert.equal(sessaoExpirada(authTime), true);
    assert.equal(sessaoExpirada(new Date().toISOString()), false);
    assert.equal(sessaoExpirada('inválido'), true);
    assert.equal(vencimentoSessao(authTime), Date.parse(authTime) + SESSION_MS);

    let saídas = 0;

    const auth = { currentUser: { uid: 'conta-A' } };

    const { validarSessao, encerrarSessao } = carregar('src/services/sessionService.ts', {
        '../config/firebase': { auth },
        'firebase/auth': {
            signOut: async () => {
                saídas++;
            },
        },
    });

    await assert.rejects(
        validarSessao({
            uid: 'conta-A',
            getIdTokenResult: async () => ({ authTime }),
        }),
    );
    await encerrarSessao('conta-B');
    assert.equal(saídas, 1);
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
