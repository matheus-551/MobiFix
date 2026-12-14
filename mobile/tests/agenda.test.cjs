const { test } = require('node:test');

const assert = require('node:assert/strict');

const { carregar } = require('./loader.cjs');

test('calendário mantém datas corretas entre meses e anos, incluindo fevereiro bissexto', () => {
    const { celulasMes, fimMes, mudarMes } = carregar('src/utils/calendario.ts');

    assert.equal(fimMes('2028-02-01'), '2028-02-29');
    assert.equal(mudarMes('2026-12-01', 1), '2027-01-01');
    assert.equal(mudarMes('2027-01-01', -1), '2026-12-01');
    assert.equal(celulasMes('2026-12-01').filter(Boolean).length, 31);
    assert.equal(celulasMes('2026-12-01')[2], '2026-12-01');
});

test('agendamentos são agrupados por status antes da ordenação por data', () => {
    const { compararAgendamentos } = carregar('src/utils/ordenacaoAgendamentos.ts');

    const itens = [
        { status: 'CANCELADO', data: '2099-01-01', horaInicio: '08:00:00' },
        { status: 'CONCLUIDO', data: '2099-01-01', horaInicio: '08:00:00' },
        { status: 'CONFIRMADO', data: '2099-01-01', horaInicio: '08:00:00' },
        { status: 'PENDENTE', data: '2099-01-02', horaInicio: '08:00:00' },
        { status: 'PENDENTE', data: '2099-01-01', horaInicio: '08:00:00' },
    ];

    const ordenados = [...itens].sort(compararAgendamentos);

    assert.deepEqual(
        ordenados.map((item) => `${item.status}:${item.data}`),
        [
            'PENDENTE:2099-01-01',
            'PENDENTE:2099-01-02',
            'CONFIRMADO:2099-01-01',
            'CONCLUIDO:2099-01-01',
            'CANCELADO:2099-01-01',
        ],
    );
});

test('remover vagas preserva reservas e informa falhas parciais sem alterar outros horários', async () => {
    const agora = new Date();

    agora.setUTCFullYear(agora.getUTCFullYear() + 1);

    const data = agora.toISOString().slice(0, 10);

    const horarios = ['A', 'B'].map((id) => ({
        id,
        data,
        horaInicio: '10:00:00',
        capacidadeTotal: 3,
        bloqueado: false,
    }));

    const chamadas = [];

    const { contarReservas, vagasLivres } = carregar('src/utils/disponibilidadeAgenda.ts');

    const reservas = contarReservas([
        { horarioId: 'A', status: 'CONFIRMADO' },
        { horarioId: 'A', status: 'CANCELADO' },
        { horarioId: 'B', status: 'PENDENTE' },
    ]);

    assert.equal(vagasLivres(horarios[0], reservas), 2);
    assert.equal(vagasLivres({ ...horarios[0], bloqueado: true }, reservas), 0);

    const { aplicarDisponibilidade } = carregar('src/services/agendaService.ts', {
        './api': {
            api: async (url, options) => {
                chamadas.push([url, options]);

                if (url.endsWith('/B')) throw new Error('Reserva concorrente');
            },
        },
    });

    const resultado = await aplicarDisponibilidade(horarios, reservas, 'remover');

    assert.equal(chamadas.length, 2);
    assert.equal(chamadas[0][0], '/prestadores/me/horarios/A');
    assert.equal(chamadas[0][1].body.capacidadeTotal, 1);
    assert.equal(chamadas[0][1].body.bloqueado, true);
    assert.equal(resultado.alterados, 1);
    assert.equal(resultado.falhas[0].id, 'B');
});
