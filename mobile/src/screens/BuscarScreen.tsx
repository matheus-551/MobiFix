import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import Tela from '../components/Tela';
import SelectCampo from '../components/SelectCampo';
import { UFS } from '../constants/catalogo';
import Campo from '../components/Campo';
import Botao from '../components/Botao';
import { abrirAssistente } from '../services/assistenteFlutuante';
import CartaoOficina from '../components/CartaoOficina';
import EstadoConsulta from '../components/EstadoConsulta';
import SelecaoCatalogo from '../components/SelecaoCatalogo';
import { ErroLocalizacao, localizarCidade } from '../services/localizacaoService';
import { useConsulta } from '../hooks/useConsulta';
import { buscarCatalogos } from '../services/catalogoService';
import { buscarPrestadores } from '../services/prestadorService';
import { notasPrestadores } from '../services/avaliacaoService';
import { layout } from '../theme/layout';

export default function BuscarScreen() {
    const emLocalizacao = useRef(false);

    const [localizando, setLocalizando] = useState(false);

    const [erroLocal, setErroLocal] = useState('');

    const [cidade, setCidade] = useState('');

    const [uf, setUf] = useState('');

    const [local, setLocal] = useState({ cidade: '', uf: '' });

    const [pagina, setPagina] = useState(0);

    const [tipo, setTipo] = useState<number[]>([]);

    const [servico, setServico] = useState<number[]>([]);

    const [busca, setBusca] = useState('');

    const catalogos = useConsulta(buscarCatalogos, 'catalogos');

    const consulta = useConsulta(async () => {
        const prestadores = await buscarPrestadores({
            page: pagina,
            cidade: local.cidade || undefined,
            uf: local.uf || undefined,
            tipoVeiculoId: tipo[0],
            especialidadeId: servico[0],
        });

        return {
            prestadores,
            notas: await notasPrestadores(prestadores.content.map((item) => item.id)),
        };
    }, `busca:${pagina}:${tipo}:${servico}:${local.cidade}:${local.uf}`);

    const lista =
        consulta.dados?.prestadores.content.filter((item) =>
            `${item.nomeExibicao} ${item.cidade} ${item.especialidades.join(' ')}`
                .toLocaleLowerCase('pt-BR')
                .includes(busca.trim().toLocaleLowerCase('pt-BR')),
        ) ?? [];

    async function usarLocalizacao() {
        if (emLocalizacao.current) return;

        emLocalizacao.current = true;
        setLocalizando(true);
        setErroLocal('');

        try {
            const resultado = await localizarCidade();

            setCidade(resultado.cidade);
            setUf(resultado.uf);
            setLocal(resultado);
            setPagina(0);
        } catch (erro) {
            setErroLocal(
                erro instanceof ErroLocalizacao ? erro.message : 'Não foi possível identificar sua cidade.',
            );
        } finally {
            emLocalizacao.current = false;
            setLocalizando(false);
        }
    }

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>Encontre uma oficina</Text>

            <View style={layout.acoes}>
                <Botao
                    titulo="Não sabe o problema? Fale com o assistente"
                    compacto
                    icone="chatbubbles-outline"
                    variante="contorno"
                    onPress={() => abrirAssistente()}
                />
            </View>

            <Campo placeholder="Filtrar as oficinas desta página" value={busca} onChangeText={setBusca} />

            <Text style={layout.subtitulo}>Filtros de busca</Text>

            <Text style={layout.discreto}>Localização</Text>

            <Campo
                placeholder="Cidade de atendimento"
                value={cidade}
                onChangeText={setCidade}
                maxLength={100}
                editable={!localizando}
            />

            <SelectCampo
                placeholder="UF de atendimento"
                desabilitado={localizando}
                valor={uf || 'Todas'}
                opcoes={['Todas', ...UFS]}
                onChange={(valor) => setUf(valor === 'Todas' ? '' : valor)}
            />

            <View style={layout.acoes}>
                <Botao
                    titulo="Buscar nesta região"
                    compacto
                    icone="search-outline"
                    variante="contorno"
                    desabilitado={localizando}
                    onPress={() => {
                        setLocal({ cidade: cidade.trim(), uf });
                        setPagina(0);
                        setErroLocal('');
                    }}
                />

                <Botao
                    titulo="Usar minha localização"
                    compacto
                    icone="locate-outline"
                    variante="texto"
                    carregando={localizando}
                    onPress={() => void usarLocalizacao()}
                />
            </View>

            {erroLocal !== '' && (
                <Text accessibilityRole="alert" style={layout.erro}>
                    {erroLocal}
                </Text>
            )}

            {(local.cidade || local.uf) && (
                <View style={layout.acoes}>
                    <Text style={layout.discreto}>
                        Buscando em {[local.cidade, local.uf].filter(Boolean).join(' / ')}
                    </Text>

                    <Botao
                        titulo="Limpar região"
                        variante="texto"
                        compacto
                        desabilitado={localizando}
                        onPress={() => {
                            setCidade('');
                            setUf('');
                            setLocal({ cidade: '', uf: '' });
                            setPagina(0);
                            setErroLocal('');
                        }}
                    />
                </View>
            )}

            <EstadoConsulta
                carregando={catalogos.carregando}
                erro={catalogos.erro}
                tentar={catalogos.recarregar}
            />

            {catalogos.dados && (
                <>
                    <SelecaoCatalogo
                        titulo="Tipo de veículo"
                        veiculos
                        unica
                        itens={catalogos.dados.tiposVeiculo}
                        valores={tipo}
                        alterar={(ids) => {
                            setTipo(ids);
                            setPagina(0);
                        }}
                    />

                    <SelecaoCatalogo
                        titulo="Serviços"
                        unica
                        itens={catalogos.dados.especialidades}
                        valores={servico}
                        alterar={(ids) => {
                            setServico(ids);
                            setPagina(0);
                        }}
                        permitirTodos
                        textoSelecionadoBranco
                        todosSelecionado={servico.length === 0}
                        selecionarTodos={() => {
                            setServico([]);
                            setPagina(0);
                        }}
                    />
                </>
            )}

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            <View style={layout.lista}>
                {lista.map((item) => (
                    <CartaoOficina
                        key={item.id}
                        oficina={{
                            id: item.id,
                            nome: item.nomeExibicao,
                            cidade: item.cidade,
                            uf: item.uf,
                            especialidades: item.especialidades,
                        }}
                        nota={consulta.dados?.notas[item.id]}
                    />
                ))}
            </View>

            {consulta.dados && (
                <>
                    <Text style={layout.discreto}>
                        {consulta.dados.prestadores.totalElements} profissional(is) encontrados. Página{' '}
                        {pagina + 1}.
                    </Text>

                    {!lista.length && (
                        <Text style={layout.texto}>Nenhum profissional encontrado nesta página.</Text>
                    )}

                    <View style={layout.acoes}>
                        <Botao
                            compacto
                            titulo="Anterior"
                            variante="contorno"
                            desabilitado={pagina === 0}
                            onPress={() => setPagina((valor) => valor - 1)}
                        />

                        <Botao
                            compacto
                            titulo="Próxima"
                            variante="contorno"
                            desabilitado={pagina + 1 >= consulta.dados.prestadores.totalPages}
                            onPress={() => setPagina((valor) => valor + 1)}
                        />
                    </View>
                </>
            )}
        </Tela>
    );
}
