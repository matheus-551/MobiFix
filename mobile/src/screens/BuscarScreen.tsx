import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import Tela from '../components/Tela';
import SelectCampo from '../components/SelectCampo';
import { UFS } from '../constants/catalogo';
import Campo from '../components/Campo';
import Botao from '../components/Botao';
import Card from '../components/Card';
import EstadoConsulta from '../components/EstadoConsulta';
import SelecaoCatalogo from '../components/SelecaoCatalogo';
import { AvatarPrestador } from '../components/FotoPerfil';
import { useConsulta } from '../hooks/useConsulta';
import { buscarCatalogos } from '../services/catalogoService';
import { buscarPrestadores } from '../services/prestadorService';
import { notasPrestadores } from '../services/avaliacaoService';
import { layout } from '../theme/layout';

export default function BuscarScreen() {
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
  return (
    <Tela edges={[]}>
      <Text style={layout.titulo}>Encontre uma oficina</Text>
      <Campo
        placeholder="Filtrar os resultados desta página"
        value={busca}
        onChangeText={setBusca}
      />
      <Campo
        placeholder="Cidade de atendimento"
        value={cidade}
        onChangeText={setCidade}
        maxLength={100}
      />
      <SelectCampo
        placeholder="UF de atendimento"
        valor={uf || 'Todas'}
        opcoes={['Todas', ...UFS]}
        onChange={(valor) => setUf(valor === 'Todas' ? '' : valor)}
      />
      <Botao
        titulo="Aplicar localização"
        compacto
        icone="location-outline"
        variante="contorno"
        onPress={() => {
          setLocal({ cidade: cidade.trim(), uf });
          setPagina(0);
        }}
      />
      <EstadoConsulta
        carregando={catalogos.carregando}
        erro={catalogos.erro}
        tentar={catalogos.recarregar}
      />
      {catalogos.dados && (
        <>
          <SelecaoCatalogo
            titulo="Tipo de veículo"
            unica
            itens={catalogos.dados.tiposVeiculo}
            valores={tipo}
            alterar={(ids) => {
              setTipo(ids);
              setPagina(0);
            }}
          />
          <SelecaoCatalogo
            titulo="Serviço"
            unica
            itens={catalogos.dados.especialidades}
            valores={servico}
            alterar={(ids) => {
              setServico(ids);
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
          <Card key={item.id}>
            <AvatarPrestador id={item.id} nome={item.nomeExibicao} />
            <Text style={layout.subtitulo}>{item.nomeExibicao}</Text>
            <Text style={layout.texto}>
              {item.cidade} / {item.uf}
            </Text>
            <Text style={layout.discreto}>
              {item.especialidades.join(' · ')}
            </Text>
            <Text style={layout.texto}>
              {consulta.dados?.notas[item.id]?.mediaGeral?.toFixed(1) ??
                'Sem avaliações'}{' '}
              · {consulta.dados?.notas[item.id]?.quantidade ?? 0} avaliação(ões)
            </Text>
            <Botao
              titulo="Ver oficina"
              icone="eye-outline"
              onPress={() =>
                router.push({
                  pathname: '/cliente/prestador',
                  params: { id: item.id },
                })
              }
            />
          </Card>
        ))}
      </View>
      {consulta.dados && (
        <>
          <Text style={layout.discreto}>
            {consulta.dados.prestadores.totalElements} profissional(is)
            encontrados. Página {pagina + 1}.
          </Text>
          {!lista.length && (
            <Text style={layout.texto}>
              Nenhum profissional encontrado nesta página.
            </Text>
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
