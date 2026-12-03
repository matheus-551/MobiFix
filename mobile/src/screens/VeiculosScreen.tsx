import { useState } from 'react';
import { Text, View } from 'react-native';

import Tela from '../components/Tela';
import Campo from '../components/Campo';
import Card from '../components/Card';
import { ResumoVeiculo } from '../components/IconeVeiculo';
import Botao from '../components/Botao';
import EstadoConsulta from '../components/EstadoConsulta';
import ModalFormulario from '../components/ModalFormulario';
import SelecaoCatalogo from '../components/SelecaoCatalogo';
import { useConsulta } from '../hooks/useConsulta';
import { buscarCatalogos } from '../services/catalogoService';
import { meusVeiculos, criarVeiculo, editarVeiculo, excluirVeiculo } from '../services/veiculoService';
import { mensagemErro } from '../services/authService';
import type { VeiculoApi } from '../services/contratos';
import { layout } from '../theme/layout';

const VAZIO = { tipoVeiculoId: 0, marca: '', modelo: '', ano: '', placa: '' };

export default function VeiculosScreen() {
    const consulta = useConsulta(async () => {
        const [veiculos, catalogos] = await Promise.all([meusVeiculos(), buscarCatalogos()]);

        return { veiculos, catalogos };
    }, 'veiculos');

    const [aberto, setAberto] = useState(false);

    const [editando, setEditando] = useState<string | null>(null);

    const [remover, setRemover] = useState<VeiculoApi | null>(null);

    const [form, setForm] = useState(VAZIO);

    const [erro, setErro] = useState('');

    const [ocupado, setOcupado] = useState(false);

    function abrir(item?: VeiculoApi) {
        setEditando(item?.id ?? null);
        setForm(item ? { ...item, ano: String(item.ano), placa: item.placa ?? '' } : VAZIO);
        setErro('');
        setAberto(true);
    }

    async function salvar(exclusao = false) {
        if (
            !exclusao &&
            (!form.tipoVeiculoId ||
                !form.marca.trim() ||
                !form.modelo.trim() ||
                !/^\d{4}$/.test(form.ano) ||
                Number(form.ano) < 1886 ||
                Number(form.ano) > new Date().getFullYear() + 1)
        ) {
            setErro('Informe tipo, marca, modelo e um ano válido.');

            return;
        }

        setOcupado(true);
        setErro('');

        try {
            if (exclusao && remover) await excluirVeiculo(remover.id);
            else {
                const body = {
                    tipoVeiculoId: form.tipoVeiculoId,
                    marca: form.marca.trim(),
                    modelo: form.modelo.trim(),
                    ano: Number(form.ano),
                    placa: form.placa.replace(/[^A-Z0-9]/g, '') || null,
                };

                if (editando) await editarVeiculo(editando, body);
                else await criarVeiculo(body);
            }

            setAberto(false);
            setRemover(null);
            consulta.recarregar();
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>Meus veículos</Text>

            <Botao
                titulo="Adicionar veículo"
                icone="add-outline"
                onPress={() => abrir()}
                desabilitado={!consulta.dados}
            />

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {consulta.dados && !consulta.dados.veiculos.length && (
                <Text style={layout.discreto}>Você ainda não cadastrou veículos.</Text>
            )}

            <View style={layout.lista}>
                {consulta.dados?.veiculos.map((item) => (
                    <Card key={item.id}>
                        <ResumoVeiculo
                            tipo={
                                consulta.dados!.catalogos.tiposVeiculo.find(
                                    (tipo) => tipo.id === item.tipoVeiculoId,
                                )?.nome
                            }
                            modelo={`${item.marca} ${item.modelo}`}
                        />

                        <Text style={layout.discreto}>
                            {item.ano} · Placa: {item.placa || 'Não informada'}
                        </Text>

                        <View style={layout.acoes}>
                            <Botao
                                compacto
                                titulo="Editar"
                                icone="create-outline"
                                variante="contorno"
                                onPress={() => abrir(item)}
                            />

                            <Botao
                                compacto
                                titulo="Excluir"
                                icone="trash-outline"
                                variante="perigo"
                                onPress={() => {
                                    setErro('');
                                    setRemover(item);
                                }}
                            />
                        </View>
                    </Card>
                ))}
            </View>

            <ModalFormulario
                titulo={editando ? 'Editar veículo' : 'Novo veículo'}
                aberto={aberto}
                fechar={() => setAberto(false)}
                ocupado={ocupado}
            >
                <SelecaoCatalogo
                    titulo="Tipo de veículo"
                    veiculos
                    unica
                    itens={consulta.dados?.catalogos.tiposVeiculo ?? []}
                    valores={[form.tipoVeiculoId]}
                    alterar={(ids) => setForm((atual) => ({ ...atual, tipoVeiculoId: ids[0] ?? 0 }))}
                />

                {(['marca', 'modelo', 'ano', 'placa'] as const).map((campo) => (
                    <Campo
                        key={campo}
                        placeholder={
                            {
                                marca: 'Marca',
                                modelo: 'Modelo',
                                ano: 'Ano',
                                placa: 'Placa (opcional)',
                            }[campo]
                        }
                        value={form[campo]}
                        onChangeText={(valor) =>
                            setForm((atual) => ({
                                ...atual,
                                [campo]: campo === 'placa' ? valor.toUpperCase() : valor,
                            }))
                        }
                        keyboardType={campo === 'ano' ? 'number-pad' : 'default'}
                        maxLength={campo === 'ano' ? 4 : campo === 'placa' ? 8 : 100}
                    />
                ))}

                {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

                <Botao titulo="Salvar veículo" carregando={ocupado} onPress={() => void salvar()} />
            </ModalFormulario>

            <ModalFormulario
                titulo="Excluir veículo"
                aberto={Boolean(remover)}
                fechar={() => setRemover(null)}
                ocupado={ocupado}
            >
                <Text style={layout.texto}>
                    Excluir {remover?.marca} {remover?.modelo}? Os atendimentos anteriores serão preservados.
                </Text>

                {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

                <Botao
                    titulo="Excluir"
                    variante="perigo"
                    carregando={ocupado}
                    onPress={() => void salvar(true)}
                />
            </ModalFormulario>
        </Tela>
    );
}
