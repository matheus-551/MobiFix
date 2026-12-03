import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Crypto from 'expo-crypto';
import type { User } from 'firebase/auth';
import { Platform } from 'react-native';

import { auth } from '../config/firebase';
import { vencimentoSessao } from '../utils/sessionPolicy';
import { api, enderecoApi } from './api';

const CHAVE_INSTALACAO = 'mobifix.push.instalacao.v1';

const CHAVE_REVOGACAO = 'mobifix.push.revogar.v1';

type Instalacao = { id: string; segredo: string; vinculo?: string };

let criandoInstalacao: Promise<Instalacao> | null = null;

let fila: Promise<unknown> = Promise.resolve();

let versaoConta = 0;

function serializar<T>(operacao: () => Promise<T>): Promise<T> {
    const tarefa = fila.then(operacao, operacao);

    fila = tarefa.catch(() => undefined);

    return tarefa;
}

export function configuracaoPush() {
    if (Platform.OS !== 'android')
        return 'As notificações push desta versão estão disponíveis apenas no Android.';

    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient)
        return 'Instale o APK Android para ativar push. O Expo Go não oferece suporte a esse recurso.';

    if (process.env.EXPO_PUBLIC_PUSH_ENABLED !== 'true')
        return 'O envio push não está habilitado neste build. O histórico continua disponível.';

    if (!process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim())
        return 'O projeto Expo/EAS ainda não foi configurado neste build.';

    return null;
}

export async function moduloNotificacoes() {
    if (configuracaoPush()) return null;

    return import('expo-notifications');
}

async function instalacao(): Promise<Instalacao> {
    if (criandoInstalacao) return criandoInstalacao;

    criandoInstalacao = (async () => {
        const existente = await AsyncStorage.getItem(CHAVE_INSTALACAO);

        if (existente) return JSON.parse(existente) as Instalacao;

        const bytes = await Crypto.getRandomBytesAsync(32);

        const valor = {
            id: Crypto.randomUUID(),
            segredo: Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(''),
        };

        await AsyncStorage.setItem(CHAVE_INSTALACAO, JSON.stringify(valor));

        return valor;
    })().finally(() => {
        criandoInstalacao = null;
    });

    return criandoInstalacao;
}

async function revogarPendente() {
    const valor = await AsyncStorage.getItem(CHAVE_REVOGACAO);

    if (!valor) return;

    const item = JSON.parse(valor) as Instalacao;

    const controller = new AbortController();

    const timer = setTimeout(() => controller.abort(), 3000);

    try {
        const resposta = await fetch(enderecoApi(`/notificacoes/dispositivos/${item.id}/revogar`), {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ segredo: item.segredo, vinculo: item.vinculo }),
        });

        if (resposta.ok && (await AsyncStorage.getItem(CHAVE_REVOGACAO)) === valor)
            await AsyncStorage.removeItem(CHAVE_REVOGACAO);
    } catch {
        // A revogação offline é retomada antes de vincular o aparelho novamente.
    } finally {
        clearTimeout(timer);
    }
}

export function desativarPush(): Promise<void> {
    versaoConta++;

    return desativarSemFila();
}

export function ativarPush(usuario: User, solicitarPermissao: boolean): Promise<string> {
    const versao = versaoConta;

    return serializar(async () => {
        const configuracao = configuracaoPush();

        if (configuracao) return configuracao;

        await revogarPendente();

        const notificacoes = await moduloNotificacoes();

        if (!notificacoes) return 'Push indisponível neste build.';

        await notificacoes.setNotificationChannelAsync('mobifix', {
            name: 'Atualizações do MobiFix',
            importance: notificacoes.AndroidImportance.DEFAULT,
        });

        let permissao = await notificacoes.getPermissionsAsync();

        if (solicitarPermissao && !permissao.granted)
            permissao = await notificacoes.requestPermissionsAsync();

        if (!permissao.granted) {
            await desativarSemFila();

            return 'Notificações não autorizadas. Você pode ativá-las nas configurações do Android e consultar o histórico abaixo.';
        }

        const token = await notificacoes.getExpoPushTokenAsync({
            projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID!.trim(),
        });

        if (auth.currentUser?.uid !== usuario.uid || versao !== versaoConta)
            return 'Entre novamente para ativar as notificações.';

        const prazo = vencimentoSessao((await usuario.getIdTokenResult()).authTime);

        const item = await instalacao();

        const resposta = await api<{ vinculo: string }>(`/notificacoes/me/dispositivos/${item.id}`, {
            method: 'PUT',
            uidEsperado: usuario.uid,
            body: { segredo: item.segredo, token: token.data, expiraEm: new Date(prazo).toISOString() },
        });

        const registro = JSON.stringify({ ...item, vinculo: resposta.vinculo });

        if (auth.currentUser?.uid !== usuario.uid || versao !== versaoConta) {
            await AsyncStorage.setItem(CHAVE_REVOGACAO, registro);
            await revogarPendente();

            return 'Entre novamente para ativar as notificações.';
        }

        await AsyncStorage.setItem(CHAVE_INSTALACAO, registro);

        return 'Notificações ativadas neste aparelho durante sua sessão.';
    });
}

async function desativarSemFila() {
    const valor = await AsyncStorage.getItem(CHAVE_INSTALACAO);

    if (!valor) return;

    const item = JSON.parse(valor) as Instalacao;

    if (item.vinculo) {
        await AsyncStorage.setItem(CHAVE_REVOGACAO, valor);
        await revogarPendente();
    }
}
