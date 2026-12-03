import { Image, Platform, Text, View } from 'react-native';
import { useState } from 'react';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';

import { api, enderecoApi, ErroApi } from '../services/api';
import { mensagemErro } from '../services/authService';
import { useConsulta } from '../hooks/useConsulta';
import Botao from './Botao';
import { colors } from '../theme/colors';

export function AvatarPrestador({ id, nome }: { id: string; nome: string }) {
    const [falhou, setFalhou] = useState(false);

    return (
        <View
            style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: colors.primarySoft,
                justifyContent: 'center',
                alignItems: 'center',
                overflow: 'hidden',
            }}
        >
            {falhou ? (
                <Text style={{ color: colors.primary, fontSize: 24 }}>{nome.charAt(0)}</Text>
            ) : (
                <Image
                    accessibilityLabel={`Foto de ${nome}`}
                    source={{
                        uri: enderecoApi(`/prestadores/${encodeURIComponent(id)}/foto`),
                    }}
                    style={{ width: 64, height: 64 }}
                    onError={() => setFalhou(true)}
                />
            )}
        </View>
    );
}

export default function FotoPerfil({ nome }: { nome: string }) {
    const [ocupado, setOcupado] = useState(false);

    const [erro, setErro] = useState('');

    const foto = useConsulta(async () => {
        try {
            const blob = await api<Blob>('/usuarios/me/foto', { resposta: 'blob' });

            const uri = await new Promise<string>((resolve, reject) => {
                const leitor = new FileReader();

                leitor.onload = () => resolve(String(leitor.result));
                leitor.onerror = () => reject(new Error('Falha ao carregar a imagem.'));
                leitor.readAsDataURL(blob);
            });

            return { uri };
        } catch (falha) {
            if (falha instanceof ErroApi && falha.status === 404) return null;
            throw falha;
        }
    }, 'foto-perfil');

    async function selecionar() {
        if (ocupado) return;
        setErro('');

        const escolha = await launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (escolha.canceled) return;
        setOcupado(true);

        try {
            const original = escolha.assets[0];

            const contexto = ImageManipulator.manipulate(original.uri);

            const escala = Math.min(1, 512 / Math.max(original.width, original.height));

            contexto.resize({
                width: Math.max(1, Math.round(original.width * escala)),
                height: Math.max(1, Math.round(original.height * escala)),
            });

            const preparada = await (
                await contexto.renderAsync()
            ).saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });

            const arquivo =
                Platform.OS === 'web' ? await (await fetch(preparada.uri)).blob() : new File(preparada.uri);

            if (arquivo.size > 1024 * 1024)
                throw new ErroApi(400, 'A foto precisa ter até 1 MB. Escolha outra imagem.');

            const body = new FormData();

            body.append('arquivo', arquivo, 'perfil.jpg');
            await api<void>('/usuarios/me/foto', {
                method: 'PUT',
                body,
                transporte: expoFetch,
            });
            foto.recarregar();
        } catch (falha) {
            setErro(mensagemErro(falha));
        } finally {
            setOcupado(false);
        }
    }

    async function remover() {
        if (ocupado) return;
        setOcupado(true);
        setErro('');

        try {
            await api<void>('/usuarios/me/foto', { method: 'DELETE' });
            foto.recarregar();
        } catch (falha) {
            setErro(mensagemErro(falha));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <View style={{ marginBottom: 20 }}>
            {foto.dados ? (
                <Image
                    source={foto.dados}
                    accessibilityLabel={`Foto de ${nome}`}
                    style={{ width: 80, height: 80, borderRadius: 40 }}
                />
            ) : (
                <Text style={{ color: colors.primary, fontSize: 32 }}>{nome.charAt(0)}</Text>
            )}

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <Botao
                    titulo="Selecionar foto"
                    icone="image-outline"
                    compacto
                    variante="contorno"
                    onPress={() => {
                        void selecionar().catch((falha) => setErro(mensagemErro(falha)));
                    }}
                    desabilitado={ocupado}
                />

                {foto.dados && (
                    <Botao
                        titulo="Remover foto"
                        icone="trash-outline"
                        compacto
                        variante="perigo"
                        onPress={() => {
                            void remover();
                        }}
                        desabilitado={ocupado}
                    />
                )}
            </View>

            {erro || foto.erro ? (
                <Text accessibilityRole="alert" style={{ color: colors.error }}>
                    {erro || mensagemErro(foto.erro)}
                </Text>
            ) : null}
        </View>
    );
}
