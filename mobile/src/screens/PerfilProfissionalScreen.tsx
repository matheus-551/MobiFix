import { useState } from 'react';
import { Text } from 'react-native';

import Tela from '../components/Tela';
import Campo from '../components/Campo';
import Botao from '../components/Botao';
import EstadoConsulta from '../components/EstadoConsulta';
import EnderecoFields from '../components/EnderecoFields';
import SelecaoCatalogo from '../components/SelecaoCatalogo';
import { useConsulta } from '../hooks/useConsulta';
import { useAuth } from '../context/AuthContext';
import { buscarCatalogos } from '../services/catalogoService';
import { meuPerfilProfissional, editarPerfilProfissional } from '../services/prestadorService';
import { validarEndereco } from '../services/enderecoService';
import { mensagemErro } from '../services/authService';
import type { PerfilProfissionalApi, ItemCatalogo } from '../services/contratos';
import { layout } from '../theme/layout';

function Formulario({
    perfil,
    catalogos,
}: {
    perfil: PerfilProfissionalApi;
    catalogos: { tiposVeiculo: ItemCatalogo[]; especialidades: ItemCatalogo[] };
}) {
    const { recarregar } = useAuth();

    const [form, setForm] = useState({
        nomeFantasia: perfil.nomeFantasia ?? '',
        descricao: perfil.descricao ?? '',
        endereco: perfil.endereco,
        tiposVeiculoIds: perfil.tiposVeiculoIds,
        especialidadeIds: perfil.especialidadeIds,
    });

    const [ocupado, setOcupado] = useState(false);

    const [erro, setErro] = useState('');

    async function salvar() {
        const problema = validarEndereco(form.endereco);

        if (problema || !form.tiposVeiculoIds.length || !form.especialidadeIds.length) {
            setErro(problema || 'Selecione ao menos um tipo de veículo e um serviço.');

            return;
        }

        setOcupado(true);
        setErro('');

        try {
            await editarPerfilProfissional({
                ...form,
                nomeFantasia: form.nomeFantasia.trim() || null,
                descricao: form.descricao.trim() || null,
                endereco: {
                    ...form.endereco,
                    cep: form.endereco.cep.replace(/\D/g, ''),
                },
            });
            await recarregar();
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <>
            <Campo
                placeholder="Nome fantasia (opcional)"
                value={form.nomeFantasia}
                onChangeText={(valor) => setForm((atual) => ({ ...atual, nomeFantasia: valor }))}
                maxLength={150}
            />

            <Campo
                placeholder="Descrição dos serviços (opcional)"
                value={form.descricao}
                onChangeText={(valor) => setForm((atual) => ({ ...atual, descricao: valor }))}
                multiline
                maxLength={2000}
            />

            <EnderecoFields
                valor={form.endereco}
                alterar={(patch) =>
                    setForm((atual) => ({
                        ...atual,
                        endereco: { ...atual.endereco, ...patch },
                    }))
                }
            />

            <SelecaoCatalogo
                titulo="Tipos de veículo atendidos"
                veiculos
                itens={catalogos.tiposVeiculo}
                valores={form.tiposVeiculoIds}
                alterar={(ids) => setForm((atual) => ({ ...atual, tiposVeiculoIds: ids }))}
            />

            <SelecaoCatalogo
                titulo="Serviços oferecidos"
                itens={catalogos.especialidades}
                valores={form.especialidadeIds}
                alterar={(ids) => setForm((atual) => ({ ...atual, especialidadeIds: ids }))}
            />

            {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

            <Botao
                titulo="Salvar perfil da oficina"
                icone="save-outline"
                carregando={ocupado}
                onPress={() => void salvar()}
            />
        </>
    );
}

export default function PerfilProfissionalScreen() {
    const consulta = useConsulta(async () => {
        const [perfil, catalogos] = await Promise.all([meuPerfilProfissional(), buscarCatalogos()]);

        return { perfil, catalogos };
    }, 'perfil-profissional');

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>Perfil da oficina</Text>

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {consulta.dados && (
                <Formulario perfil={consulta.dados.perfil} catalogos={consulta.dados.catalogos} />
            )}
        </Tela>
    );
}
