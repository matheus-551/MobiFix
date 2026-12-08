-- Cadastra 30 prestadores de TESTE direto no PostgreSQL (sem Firebase).
-- Idempotente: pode rodar de novo; linhas que já existem (mesmo firebase_id ou e-mail) são ignoradas.
-- Pré-requisito: a API já subiu pelo menos uma vez (cria as tabelas e o catálogo de especialidades/tipos de veículo).
--
-- Windows/Linux (a partir da pasta api, com o banco do docker-compose no ar):
--   docker compose cp ../scripts/seed-prestadores-teste.sql postgres:/tmp/seed.sql
--   docker compose exec postgres psql -U mobifix -d mobifix -v ON_ERROR_STOP=1 -f /tmp/seed.sql

DO $$
DECLARE
    cidades text[] := ARRAY['Recife', 'Olinda', 'Jaboatão dos Guararapes', 'Caruaru', 'Petrolina', 'São Paulo',
                            'Campinas', 'Rio de Janeiro', 'Salvador', 'Fortaleza', 'Belo Horizonte', 'Curitiba'];
    ufs text[] := ARRAY['PE', 'PE', 'PE', 'PE', 'PE', 'SP', 'SP', 'RJ', 'BA', 'CE', 'MG', 'PR'];
    ddds text[] := ARRAY['81', '81', '81', '81', '87', '11', '19', '21', '71', '85', '31', '41'];
    ceps text[] := ARRAY['50030', '53020', '54100', '55010', '56300', '01310', '13010', '20040', '40020', '60110', '30110', '80010'];
    especialidades text[] := ARRAY['Freios', 'Suspensão', 'Elétrica', 'Troca de óleo', 'Motor', 'Transmissão', 'Pneus', 'Ar-condicionado'];
    tipos text[] := ARRAY['Carro', 'Carro,Moto', 'Carro,Van', 'Moto', 'Caminhão,Ônibus', 'Carro,Caminhão'];
    nomes text[] := ARRAY['Auto Center', 'Mecânica', 'Oficina', 'Center Car', 'Auto Peças e Serviços', 'Garage'];
    sobrenomes text[] := ARRAY['Silva', 'Souza', 'Oliveira', 'Santos', 'Lima', 'Pereira', 'Costa', 'Almeida'];
    i integer;
    k integer;
    local integer;
    qtd integer;
    sufixo text;
    usuario_uuid uuid;
    perfil_uuid uuid;
    linhas integer;
    lista_especialidades text[];
    nome_especialidade text;
    nome_tipo text;
BEGIN
    FOR i IN 1..30 LOOP
        local := ((i - 1) % 12) + 1;
        qtd := 1 + ((i - 1) % 3);
        sufixo := lpad(i::text, 2, '0');
        usuario_uuid := gen_random_uuid();
        perfil_uuid := gen_random_uuid();

        INSERT INTO usuario (id, firebase_id, nome, sobrenome, email, telefone, uf, tipo, ativo)
        VALUES (usuario_uuid,
                'seed-prestador-' || sufixo,
                'Responsável',
                sobrenomes[((i - 1) % 8) + 1] || ' ' || sufixo,
                'prestador' || sufixo || '@teste.mobifix.com',
                ddds[local] || '9' || lpad((88880000 + i - 1)::text, 8, '0'),
                ufs[local],
                'PRESTADOR',
                true)
        ON CONFLICT DO NOTHING;

        GET DIAGNOSTICS linhas = ROW_COUNT;

        IF linhas = 0 THEN
            CONTINUE;
        END IF;

        INSERT INTO dados_perfil_usuario (usuario_id, logradouro, numero, bairro, cidade, uf, cep)
        VALUES (usuario_uuid, 'Rua das Oficinas', (100 + i)::text, 'Centro', cidades[local], ufs[local],
                ceps[local] || right((100 + i)::text, 3));

        INSERT INTO perfil_prestador (id, usuario_id, nome_fantasia, descricao,
                                      logradouro, numero, bairro, cidade, uf, cep)
        VALUES (perfil_uuid, usuario_uuid,
                nomes[((i - 1) % 6) + 1] || ' ' || cidades[local] || ' ' || sufixo,
                'Oficina de teste em ' || cidades[local] || '/' || ufs[local],
                'Rua das Oficinas', (100 + i)::text, 'Centro', cidades[local], ufs[local],
                ceps[local] || right((100 + i)::text, 3));

        FOR k IN 0..(qtd - 1) LOOP
            nome_especialidade := especialidades[(((i - 1) + k * 3) % 8) + 1];

            INSERT INTO prestador_especialidade (prestador_id, especialidade_id)
            SELECT perfil_uuid, id FROM especialidade WHERE nome = nome_especialidade;
        END LOOP;

        FOREACH nome_tipo IN ARRAY string_to_array(tipos[((i - 1) % 6) + 1], ',') LOOP
            INSERT INTO prestador_tipo_veiculo (prestador_id, tipo_veiculo_id)
            SELECT perfil_uuid, id FROM tipo_veiculo WHERE nome = nome_tipo;
        END LOOP;
    END LOOP;
END
$$;

-- Conferência: deve mostrar 30 prestadores e quantos por especialidade.
SELECT count(*) AS prestadores_de_teste FROM usuario WHERE firebase_id LIKE 'seed-prestador-%';

SELECT e.nome AS especialidade, count(*) AS prestadores
FROM prestador_especialidade pe
JOIN especialidade e ON e.id = pe.especialidade_id
JOIN perfil_prestador p ON p.id = pe.prestador_id
JOIN usuario u ON u.id = p.usuario_id
WHERE u.firebase_id LIKE 'seed-prestador-%'
GROUP BY e.nome
ORDER BY e.nome;

-- Para APAGAR todos os prestadores de teste, rode o bloco abaixo (remova os "-- "):
-- DELETE FROM prestador_especialidade WHERE prestador_id IN (SELECT p.id FROM perfil_prestador p JOIN usuario u ON u.id = p.usuario_id WHERE u.firebase_id LIKE 'seed-prestador-%');
-- DELETE FROM prestador_tipo_veiculo WHERE prestador_id IN (SELECT p.id FROM perfil_prestador p JOIN usuario u ON u.id = p.usuario_id WHERE u.firebase_id LIKE 'seed-prestador-%');
-- DELETE FROM perfil_prestador WHERE usuario_id IN (SELECT id FROM usuario WHERE firebase_id LIKE 'seed-prestador-%');
-- DELETE FROM dados_perfil_usuario WHERE usuario_id IN (SELECT id FROM usuario WHERE firebase_id LIKE 'seed-prestador-%');
-- DELETE FROM usuario WHERE firebase_id LIKE 'seed-prestador-%';
