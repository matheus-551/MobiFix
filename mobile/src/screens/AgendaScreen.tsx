import { useState } from 'react';
import { Text, View } from 'react-native';
import Tela from '../components/Tela';
import Campo from '../components/Campo';
import Card from '../components/Card';
import Botao from '../components/Botao';
import EstadoConsulta from '../components/EstadoConsulta';
import ModalFormulario from '../components/ModalFormulario';
import { useConsulta } from '../hooks/useConsulta';
import {
  minhaAgenda,
  criarHorario,
  editarHorario,
} from '../services/agendaService';
import { mensagemErro } from '../services/authService';
import type { HorarioApi } from '../services/contratos';
import {
  hoje,
  somarDias,
  dataBr,
  dataValida,
  hora,
  futuro,
} from '../utils/datas';
import { layout } from '../theme/layout';

export default function AgendaScreen() {
  const [inicio, setInicio] = useState(hoje());
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<HorarioApi | null>(null);
  const [form, setForm] = useState({
    data: hoje(),
    horaInicio: '08:00',
    capacidade: '3',
    bloqueado: false,
  });
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const consulta = useConsulta(
    () => minhaAgenda(inicio, somarDias(inicio, 6)),
    `agenda:${inicio}`,
  );

  function abrir(item?: HorarioApi) {
    setEditando(item ?? null);
    setForm(
      item
        ? {
            data: item.data,
            horaInicio: hora(item.horaInicio),
            capacidade: String(item.capacidadeTotal),
            bloqueado: item.bloqueado,
          }
        : {
            data: inicio < hoje() ? hoje() : inicio,
            horaInicio: '08:00',
            capacidade: '3',
            bloqueado: false,
          },
    );
    setErro('');
    setAberto(true);
  }

  async function salvar() {
    if (
      !dataValida(form.data) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(form.horaInicio) ||
      !/^\d+$/.test(form.capacidade) ||
      Number(form.capacidade) < 0 ||
      !futuro(form.data, form.horaInicio)
    ) {
      setErro(
        'Informe data e horário futuros e uma capacidade inteira igual ou maior que zero.',
      );
      return;
    }
    setOcupado(true);
    setErro('');
    try {
      const body = {
        data: form.data,
        horaInicio: form.horaInicio + ':00',
        capacidadeTotal: Number(form.capacidade),
      };
      if (editando)
        await editarHorario(editando.id, {
          ...body,
          bloqueado: form.bloqueado,
        });
      else await criarHorario(body);
      setAberto(false);
      consulta.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <Tela edges={[]}>
      <Text style={layout.titulo}>Minha agenda</Text>
      <Text style={layout.discreto}>
        Cada alteração afeta apenas o horário selecionado. Horários com
        agendamentos possuem restrições de alteração.
      </Text>
      <Botao
        titulo="Criar horário"
        icone="add-outline"
        onPress={() => abrir()}
      />
      <View style={layout.acoes}>
        <Botao
          compacto
          titulo="Semana anterior"
          variante="contorno"
          onPress={() => setInicio((valor) => somarDias(valor, -7))}
        />
        <Botao
          compacto
          titulo="Hoje"
          variante="contorno"
          onPress={() => setInicio(hoje())}
        />
        <Botao
          compacto
          titulo="Próxima semana"
          variante="contorno"
          onPress={() => setInicio((valor) => somarDias(valor, 7))}
        />
      </View>
      <Text style={layout.subtitulo}>
        {dataBr(inicio)} a {dataBr(somarDias(inicio, 6))}
      </Text>
      <EstadoConsulta
        carregando={consulta.carregando}
        erro={consulta.erro}
        tentar={consulta.recarregar}
      />
      {consulta.dados &&
        Array.from({ length: 7 }, (_, i) => somarDias(inicio, i)).map(
          (data) => (
            <View key={data} style={{ marginBottom: 24 }}>
              <Text style={layout.subtitulo}>{dataBr(data)}</Text>
              <View style={layout.lista}>
                {consulta
                  .dados!.filter((item) => item.data === data)
                  .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))
                  .map((item) => (
                    <Card key={item.id}>
                      <Text style={layout.subtitulo}>
                        {hora(item.horaInicio)}
                      </Text>
                      <Text style={layout.texto}>
                        Capacidade: {item.capacidadeTotal} ·{' '}
                        {item.bloqueado ? 'Bloqueado' : 'Liberado'}
                      </Text>
                      {futuro(item.data, item.horaInicio) && (
                        <Botao
                          compacto
                          titulo="Editar horário / bloqueio"
                          icone="create-outline"
                          variante="contorno"
                          onPress={() => abrir(item)}
                        />
                      )}
                    </Card>
                  ))}
              </View>
              {!consulta.dados!.some((item) => item.data === data) && (
                <Text style={layout.discreto}>Nenhum horário cadastrado.</Text>
              )}
            </View>
          ),
        )}
      <ModalFormulario
        titulo={editando ? 'Editar horário' : 'Novo horário'}
        aberto={aberto}
        fechar={() => setAberto(false)}
        ocupado={ocupado}
      >
        <Campo
          placeholder="Data (AAAA-MM-DD)"
          value={form.data}
          onChangeText={(valor) =>
            setForm((atual) => ({ ...atual, data: valor }))
          }
          maxLength={10}
        />
        <Campo
          placeholder="Hora (HH:MM)"
          value={form.horaInicio}
          onChangeText={(valor) =>
            setForm((atual) => ({ ...atual, horaInicio: valor }))
          }
          maxLength={5}
        />
        <Campo
          placeholder="Capacidade total"
          keyboardType="number-pad"
          value={form.capacidade}
          onChangeText={(valor) =>
            setForm((atual) => ({ ...atual, capacidade: valor }))
          }
          maxLength={5}
        />
        {editando && (
          <Botao
            titulo={
              form.bloqueado
                ? 'Bloqueado · tocar para liberar'
                : 'Liberado · tocar para bloquear'
            }
            variante={form.bloqueado ? 'perigo' : 'contorno'}
            icone={form.bloqueado ? 'lock-closed-outline' : 'lock-open-outline'}
            onPress={() =>
              setForm((atual) => ({ ...atual, bloqueado: !atual.bloqueado }))
            }
          />
        )}
        {erro !== '' && <Text style={layout.erro}>{erro}</Text>}
        <Botao
          titulo="Salvar horário"
          carregando={ocupado}
          onPress={() => void salvar()}
        />
      </ModalFormulario>
    </Tela>
  );
}
