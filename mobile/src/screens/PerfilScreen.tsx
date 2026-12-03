import { useState } from 'react';
import { router } from 'expo-router';
import { Text } from 'react-native';

import Tela from '../components/Tela';
import Campo from '../components/Campo';
import Botao from '../components/Botao';
import BotaoSair from '../components/BotaoSair';
import SelectCampo from '../components/SelectCampo';
import FotoPerfil from '../components/FotoPerfil';
import EnderecoFields from '../components/EnderecoFields';
import EstadoConsulta from '../components/EstadoConsulta';
import ModalFormulario from '../components/ModalFormulario';
import { useAuth } from '../context/AuthContext';
import { useConsulta } from '../hooks/useConsulta';
import { meuUsuario, editarUsuario, desativarUsuario } from '../services/perfilService';
import { meuEndereco, salvarEndereco, temEndereco, validarEndereco } from '../services/enderecoService';
import { mensagemErro, sair, recuperarSenha } from '../services/authService';
import type { UsuarioApi, Endereco } from '../services/contratos';
import { telefoneValido } from '../utils/validators';
import { UFS } from '../constants/catalogo';
import { layout } from '../theme/layout';

function Formulario({ usuario, endereco }: { usuario: UsuarioApi; endereco: Endereco }) {
    const { recarregar } = useAuth();

    const [form, setForm] = useState({
        nome: usuario.nome,
        sobrenome: usuario.sobrenome,
        telefone: usuario.telefone,
        uf: usuario.uf,
    });

    const [local, setLocal] = useState(endereco);

    const [ocupado, setOcupado] = useState(false);

    const [excluir, setExcluir] = useState(false);

    const [erro, setErro] = useState('');

    const [aviso, setAviso] = useState('');

    async function salvar() {
        const problema = temEndereco(local) ? validarEndereco(local) : null;

        if (
            !form.nome.trim() ||
            !form.sobrenome.trim() ||
            !telefoneValido(form.telefone) ||
            !UFS.includes(form.uf) ||
            problema
        ) {
            setErro(problema || 'Informe nome, sobrenome, telefone válido e UF.');

            return;
        }

        setOcupado(true);
        setErro('');
        setAviso('');

        try {
            await editarUsuario({
                ...form,
                nome: form.nome.trim(),
                sobrenome: form.sobrenome.trim(),
                telefone: form.telefone.replace(/\D/g, ''),
            });
            await salvarEndereco(local);
            setAviso('Perfil atualizado.');
            await recarregar();
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setOcupado(false);
        }
    }

    async function desativar() {
        setOcupado(true);
        setErro('');

        try {
            await desativarUsuario();
            await sair();
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setOcupado(false);
        }
    }

    async function redefinir() {
        setOcupado(true);
        setErro('');

        try {
            await recuperarSenha(usuario.email);
            setAviso('Enviamos as instruções de redefinição de senha ao seu e-mail.');
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <>
            <FotoPerfil nome={form.nome} />

            <Text style={layout.discreto}>
                {usuario.email} · {usuario.tipo === 'PRESTADOR' ? 'Prestador' : 'Cliente'}
            </Text>

            {(['nome', 'sobrenome', 'telefone'] as const).map((campo) => (
                <Campo
                    key={campo}
                    placeholder={
                        {
                            nome: 'Nome',
                            sobrenome: 'Sobrenome',
                            telefone: 'Telefone com DDD',
                        }[campo]
                    }
                    value={form[campo]}
                    keyboardType={campo === 'telefone' ? 'phone-pad' : 'default'}
                    maxLength={campo === 'telefone' ? 20 : 100}
                    onChangeText={(valor) => setForm((atual) => ({ ...atual, [campo]: valor }))}
                />
            ))}

            <SelectCampo
                placeholder="UF"
                valor={form.uf}
                opcoes={UFS}
                onChange={(valor) => setForm((atual) => ({ ...atual, uf: valor }))}
            />

            <Text style={layout.subtitulo}>Endereço pessoal (opcional)</Text>

            <EnderecoFields
                valor={local}
                alterar={(patch) => setLocal((atual) => ({ ...atual, ...patch }))}
            />

            {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

            {aviso !== '' && <Text style={layout.sucesso}>{aviso}</Text>}

            <Botao
                titulo="Salvar perfil"
                icone="save-outline"
                carregando={ocupado}
                onPress={() => void salvar()}
            />

            {usuario.tipo === 'PRESTADOR' && (
                <Botao
                    titulo="Editar perfil da oficina"
                    icone="business-outline"
                    variante="contorno"
                    onPress={() => router.push('/prestador/perfil-profissional')}
                />
            )}

            <Botao
                titulo="Redefinir senha"
                variante="contorno"
                icone="key-outline"
                desabilitado={ocupado}
                onPress={() => void redefinir()}
            />

            <BotaoSair desabilitado={ocupado} />

            <Botao
                titulo="Desativar conta"
                variante="perigo"
                icone="trash-outline"
                onPress={() => setExcluir(true)}
            />

            <ModalFormulario
                titulo="Desativar conta"
                aberto={excluir}
                fechar={() => setExcluir(false)}
                ocupado={ocupado}
            >
                <Text style={layout.texto}>
                    Sua conta ficará desativada no MobiFix. Confirme para prosseguir.
                </Text>

                {erro !== '' && <Text style={layout.erro}>{erro}</Text>}

                <Botao
                    titulo="Desativar"
                    variante="perigo"
                    carregando={ocupado}
                    onPress={() => void desativar()}
                />
            </ModalFormulario>
        </>
    );
}

export default function PerfilScreen() {
    const consulta = useConsulta(async () => {
        const [usuario, endereco] = await Promise.all([meuUsuario(), meuEndereco()]);

        return { usuario, endereco };
    }, 'perfil');

    return (
        <Tela edges={[]}>
            <Text style={layout.titulo}>Meu perfil</Text>

            <EstadoConsulta
                carregando={consulta.carregando}
                erro={consulta.erro}
                tentar={consulta.recarregar}
            />

            {consulta.dados && (
                <Formulario usuario={consulta.dados.usuario} endereco={consulta.dados.endereco} />
            )}
        </Tela>
    );
}
